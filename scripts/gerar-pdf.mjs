// Gera um PDF a partir de um documento Markdown do repositório (lacuna L27).
// Uso (na raiz):  npm run docs:pdf -- docs/ia/registro-uso-ia.md "Registro_de_Utilização_da_IA.pdf"
// Requer Google Chrome ou Chromium instalado (usa o modo headless para imprimir em PDF).
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { marked } from 'marked';

const REPOSITORIO = 'https://github.com/agenciasecreti/clara-gomes-studio';
const [entrada, saida] = process.argv.slice(2);
if (!entrada || !saida) {
  console.error('Uso: npm run docs:pdf -- <arquivo.md> <saida.pdf>');
  process.exit(1);
}

const base = path.posix.dirname(entrada.split(path.sep).join('/'));
// Imagens relativas apontam para o arquivo local (o Chrome lê do disco). Antes, viravam links
// "github.com/.../blob/...", que são páginas HTML, e a imagem saía quebrada no PDF (issue #17).
const arquivoLocal = (alvo) => pathToFileURL(path.resolve(base, alvo)).href;
const comImagensLocais = readFileSync(entrada, 'utf8')
  .replace(/!\[([^\]]*)\]\((?!https?:|data:)([^)\s]+)\)/g, (_m, alt, alvo) => `![${alt}](${arquivoLocal(alvo)})`)
  .replace(/(<img\b[^>]*\bsrc=")(?!https?:|data:)([^"]+)"/g, (_m, inicio, alvo) => `${inicio}${arquivoLocal(alvo)}"`);

// Links relativos viram links do GitHub (no PDF, caminhos locais não funcionam)
const md = comImagensLocais.replace(/\]\((?!https?:|#|mailto:|file:)([^)\s]+)\)/g, (_m, alvo) => {
  const [caminho, ancora] = alvo.split('#');
  const resolvido = path.posix.normalize(path.posix.join(base, caminho));
  return `](${REPOSITORIO}/blob/main/${encodeURI(resolvido)}${ancora ? `#${ancora}` : ''})`;
});

const css = `
@page { size: A4; margin: 18mm 16mm; }
body { font-family: -apple-system, "Helvetica Neue", Arial, sans-serif; font-size: 10.5pt; line-height: 1.45; color: #1e293b; }
h1 { color: #1e3a8a; font-size: 20pt; border-bottom: 3px solid #1e3a8a; padding-bottom: 6px; margin-top: 0; }
h2 { color: #1e3a8a; font-size: 14pt; margin-top: 22px; border-bottom: 1px solid #cbd5e1; padding-bottom: 3px; }
h3 { color: #1e40af; font-size: 11.5pt; margin-top: 18px; break-after: avoid; }
table { border-collapse: collapse; width: 100%; margin: 8px 0 12px; font-size: 9pt; }
th, td { border: 1px solid #cbd5e1; padding: 4px 6px; vertical-align: top; text-align: left; }
th { background: #eff6ff; }
tr { break-inside: avoid; }
code { font-family: Menlo, Consolas, monospace; font-size: 8.8pt; background: #f1f5f9; padding: 0 3px; border-radius: 3px; }
blockquote { border-left: 4px solid #93c5fd; margin: 10px 0; padding: 4px 12px; background: #f8fafc; color: #334155; }
a { color: #1d4ed8; text-decoration: none; }
ul { padding-left: 20px; } li { margin: 2px 0; }
img { width: auto; height: auto; max-width: 63mm; max-height: 235mm; border: 1px solid #cbd5e1; border-radius: 4px; break-inside: avoid; vertical-align: top; margin: 4px 6px 8px 0; }`;

const titulo = /^#\s+(.+)$/m.exec(md)?.[1] ?? 'Documento';
const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>${titulo}</title><style>${css}</style></head><body>${marked.parse(md, { gfm: true })}</body></html>`;
const arquivoHtml = path.join(mkdtempSync(path.join(tmpdir(), 'pdf-')), 'documento.html');
writeFileSync(arquivoHtml, html);

const candidatos = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
].filter(Boolean);
const chrome = candidatos.find((c) => existsSync(c));
if (!chrome) {
  console.error(`Chrome não encontrado. Defina CHROME_PATH ou abra ${arquivoHtml} e imprima em PDF.`);
  process.exit(1);
}

// Como root (contêineres e CI), o Chrome só abre sem o sandbox.
const semSandbox = process.getuid?.() === 0 ? ['--no-sandbox'] : [];
execFileSync(chrome, ['--headless=new', '--disable-gpu', ...semSandbox, '--no-pdf-header-footer', `--print-to-pdf=${path.resolve(saida)}`, pathToFileURL(arquivoHtml).href], {
  stdio: 'ignore',
});
console.info(`PDF gerado: ${saida}`);
