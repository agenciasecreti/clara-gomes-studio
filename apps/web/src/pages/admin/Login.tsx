import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Cabecalho } from '../../components/Cabecalho';
import { Aviso } from '../../components/Aviso';
import { CampoSenha } from '../../components/CampoSenha';
import { useAuth } from '../../contexts/AuthContext';
import { mensagemDoErro, statusDoErro } from '../../services/erros';

const campo =
  'mt-1 block h-12 w-full rounded-lg border border-stone-500 bg-white px-3 text-base focus:border-marca-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-marca-600';

/** Login do painel (ADMIN ou PROFISSIONAL). */
export function Login() {
  const { usuario, entrar } = useAuth();
  const navegar = useNavigate();
  const local = useLocation();
  const destino = (local.state as { de?: string } | null)?.de ?? '/admin/agenda';

  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');

  if (usuario) return <Navigate to={destino} replace />;

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    if (!email.trim() || !senha) {
      setErro('Informe e-mail e senha.');
      return;
    }
    setEnviando(true);
    setErro('');
    try {
      await entrar(email.trim(), senha);
      navegar(destino, { replace: true });
    } catch (e) {
      setErro(statusDoErro(e) === 401 ? 'E-mail ou senha inválidos.' : mensagemDoErro(e, 'Não foi possível entrar.'));
      setEnviando(false);
    }
  }

  return (
    <div className="min-h-screen bg-creme-50">
      <Cabecalho titulo="Clara Gomes Studio" subtitulo="Área do estúdio" />
      <main className="mx-auto max-w-md px-4 pb-10 pt-6">
        <h1 className="mb-4 font-titulo text-2xl font-semibold text-marca-800">Entrar no painel</h1>
        <form onSubmit={enviar} noValidate className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-semibold text-stone-700">
              E-mail
            </label>
            <input id="email" type="email" autoComplete="username" className={campo} value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label htmlFor="senha" className="block text-sm font-semibold text-stone-700">
              Senha
            </label>
            <CampoSenha id="senha" autoComplete="current-password" className={campo} value={senha} onChange={(e) => setSenha(e.target.value)} />
          </div>
          <Aviso tipo="erro">{erro}</Aviso>
          <button
            type="submit"
            disabled={enviando}
            className="h-12 w-full rounded-lg bg-marca-600 text-base font-semibold text-white hover:bg-marca-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-marca-600 focus-visible:ring-offset-2 disabled:bg-stone-200 disabled:text-stone-600"
          >
            {enviando ? 'Entrando…' : 'Entrar'}
          </button>
        </form>

        {/* DEF-03: credenciais de demonstração só aparecem se o ambiente pedir explicitamente. */}
        {import.meta.env.VITE_MOSTRAR_ACESSO_DEMO === 'true' && (
          <div className="mt-6 rounded-lg border border-stone-200 bg-white p-3 text-xs text-stone-600">
            <p className="font-semibold text-stone-600">Ambiente de demonstração (dados fictícios)</p>
            <p className="mt-1">Administradora: admin@exemplo.com / admin123</p>
            <p>Profissional (Ana): ana@exemplo.com / prof123</p>
          </div>
        )}

        <p className="mt-6 text-center text-sm">
          <Link to="/" className="inline-block min-h-[44px] px-2 py-3 text-marca-700 underline">
            Voltar ao agendamento
          </Link>
        </p>
      </main>
    </div>
  );
}
