import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import * as api from '../services/api';
import type { Profissional } from '../services/tipos';
import { corDoIndice } from '../utils/cores';

/**
 * Profissionais cadastrados (só ADMIN carrega a lista) e a cor de cada um.
 * A cor sai da posição na ordem de cadastro (campo `ordem`), então é a MESMA em todas as telas
 * (defeito DEF-04: a agenda e o financeiro calculavam a cor de jeitos diferentes).
 * Quem não está na lista (ex.: visão da profissional) entra pela ordem de aparição.
 */
export function useProfissionaisComCor(idsVisiveis: string[]) {
  const { ehAdmin } = useAuth();
  const [profissionais, setProfissionais] = useState<Profissional[]>([]);

  useEffect(() => {
    if (!ehAdmin) return;
    let ativo = true;
    Promise.resolve(api.listarProfissionais())
      .then((lista) => ativo && setProfissionais([...(lista ?? [])].sort((a, b) => a.ordem - b.ordem)))
      .catch(() => ativo && setProfissionais([]));
    return () => {
      ativo = false;
    };
  }, [ehAdmin]);

  const chave = idsVisiveis.join(',');
  const corDe = useMemo(() => {
    const ids = profissionais.map((p) => p.id);
    for (const id of chave ? chave.split(',') : []) if (!ids.includes(id)) ids.push(id);
    return (id: string) => corDoIndice(ids.indexOf(id));
  }, [profissionais, chave]);

  return { profissionais, corDe };
}
