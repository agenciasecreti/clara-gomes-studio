import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Aviso } from '../../components/Aviso';
import { Cabecalho } from '../../components/Cabecalho';
import { CampoSenha } from '../../components/CampoSenha';
import { classeBotaoPrimario, classeBotaoSecundario, classeCampo, classeRotulo } from '../../components/estilos';
import { useAuth } from '../../contexts/AuthContext';
import * as api from '../../services/api';
import { mensagemDoErro } from '../../services/erros';

const TAMANHO_MINIMO = 8;

/** Minha conta (issue #12): dados da sessão, troca da própria senha e Sair. ADMIN e PROFISSIONAL. */
export function Conta() {
  const { usuario, ehAdmin, sair } = useAuth();
  const navegar = useNavigate();

  const [senhaAtual, setSenhaAtual] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    setSucesso('');
    // As mesmas regras da API (zod), checadas antes para poupar a ida ao servidor.
    if (!senhaAtual || !novaSenha || !confirmacao) return setErro('Preencha os três campos.');
    if (novaSenha.length < TAMANHO_MINIMO) return setErro(`A nova senha precisa ter ao menos ${TAMANHO_MINIMO} caracteres.`);
    if (novaSenha !== confirmacao) return setErro('A confirmação não confere com a nova senha.');
    if (novaSenha === senhaAtual) return setErro('A nova senha precisa ser diferente da atual.');

    setEnviando(true);
    setErro('');
    try {
      await api.alterarSenha(senhaAtual, novaSenha);
      setSenhaAtual('');
      setNovaSenha('');
      setConfirmacao('');
      setSucesso('Senha alterada com sucesso.');
    } catch (e) {
      setErro(mensagemDoErro(e, 'Não foi possível alterar a senha.'));
    } finally {
      setEnviando(false);
    }
  }

  function aoSair() {
    sair();
    navegar('/admin/login', { replace: true });
  }

  return (
    <>
      <Cabecalho titulo="Minha conta" comoH1 />
      <main className="mx-auto max-w-md space-y-4 px-4 pt-4">
        <section aria-labelledby="titulo-dados" className="rounded-lg bg-white p-4 shadow-sm">
          <h2 id="titulo-dados" className="mb-2 text-base font-bold text-marca-800">
            Seus dados
          </h2>
          <dl className="space-y-1 text-sm text-stone-700">
            <div className="flex gap-2">
              <dt className="font-semibold">Nome:</dt>
              <dd>{usuario?.nome}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="font-semibold">E-mail:</dt>
              <dd className="break-all">{usuario?.email}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="font-semibold">Perfil:</dt>
              <dd>{ehAdmin ? 'Administradora' : 'Profissional'}</dd>
            </div>
          </dl>
        </section>

        <section aria-labelledby="titulo-senha" className="rounded-lg bg-white p-4 shadow-sm">
          <h2 id="titulo-senha" className="mb-3 text-base font-bold text-marca-800">
            Alterar senha
          </h2>
          <form onSubmit={enviar} noValidate className="space-y-4">
            <div>
              <label htmlFor="senha-atual" className={classeRotulo}>
                Senha atual
              </label>
              <CampoSenha
                id="senha-atual"
                nomeDoCampo="senha atual"
                autoComplete="current-password"
                className={classeCampo}
                value={senhaAtual}
                onChange={(e) => setSenhaAtual(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="nova-senha" className={classeRotulo}>
                Nova senha
              </label>
              <CampoSenha
                id="nova-senha"
                nomeDoCampo="nova senha"
                autoComplete="new-password"
                aria-describedby="dica-nova-senha"
                className={classeCampo}
                value={novaSenha}
                onChange={(e) => setNovaSenha(e.target.value)}
              />
              <p id="dica-nova-senha" className="mt-1 text-xs text-stone-600">
                Mínimo de {TAMANHO_MINIMO} caracteres, diferente da atual.
              </p>
            </div>
            <div>
              <label htmlFor="confirmacao-senha" className={classeRotulo}>
                Confirme a nova senha
              </label>
              <CampoSenha
                id="confirmacao-senha"
                nomeDoCampo="confirmação da senha"
                autoComplete="new-password"
                className={classeCampo}
                value={confirmacao}
                onChange={(e) => setConfirmacao(e.target.value)}
              />
            </div>
            <Aviso tipo="erro">{erro}</Aviso>
            <Aviso tipo="sucesso">{sucesso}</Aviso>
            <button type="submit" disabled={enviando} className={classeBotaoPrimario}>
              {enviando ? 'Alterando…' : 'Alterar senha'}
            </button>
          </form>
        </section>

        <button type="button" onClick={aoSair} className={classeBotaoSecundario}>
          Sair
        </button>
      </main>
    </>
  );
}
