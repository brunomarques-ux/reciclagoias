/**
 * Notas fiscais e relatórios do Verificador de Resultados: o estado editável do protótipo.
 *
 * A listagem, a janela Adicionar nota, a janela Vincular e o resumo do relatório leem e escrevem aqui. As regras do
 * aviso de nota já cadastrada também moram aqui, não nas telas:
 *   - chave já na própria listagem: não entra (retorno da Sarah, 07/12, ponto 4);
 *   - chave cadastrada por outro perfil: entra, com o aviso (decisão de 04/12, demanda 4, sem bloqueio);
 *   - cada nota adicionada já fica salva na listagem (janela aprovada em 08/12).
 *
 * Persiste em `sessionStorage` (`rg:verificador:estado`): a jornada guiada limpa pelo prefixo `rg:verificador:*`.
 */
import { defineStore } from 'pinia';
import { computed, ref, watch } from 'vue';

import {
  CHAVES_EM_OUTROS_PERFIS,
  RELATORIOS,
  notasIniciais,
  type Massas,
  type NotaDoVerificador,
  type OrigemDoAviso,
} from '@/data/mocks/verificador';

const CHAVE_STORAGE = 'rg:verificador:estado';

/** O que a conferência da chave responde ao adicionar uma nota. */
export type SituacaoDaChave = 'propria' | OrigemDoAviso | null;

export interface NotaNova {
  chave: string;
  massas: Massas;
  cdf: string | null;
  mtr: string | null;
}

function carregar(): NotaDoVerificador[] {
  try {
    const bruto = sessionStorage.getItem(CHAVE_STORAGE);
    if (bruto) return JSON.parse(bruto) as NotaDoVerificador[];
  } catch {
    /* estado corrompido: volta ao início */
  }
  return notasIniciais();
}

export const useVerificadorStore = defineStore('verificador', () => {
  const notas = ref<NotaDoVerificador[]>(carregar());

  watch(notas, (v) => sessionStorage.setItem(CHAVE_STORAGE, JSON.stringify(v)), { deep: true });

  const relatorios = RELATORIOS;
  const relatorioPorId = (id: string | null | undefined) => relatorios.find((r) => r.id === id);

  const comAviso = computed(() => notas.value.filter((n) => n.aviso));

  /** Confere a chave como o sistema faria no momento em que a nota é adicionada. `ignorar`: a nota em edição. */
  function situacaoDaChave(chave: string, ignorar?: string): SituacaoDaChave {
    if (notas.value.some((n) => n.chave === chave && n.id !== ignorar)) return 'propria';
    return CHAVES_EM_OUTROS_PERFIS[chave] ?? null;
  }

  let sequencia = 0;
  function adicionar(nova: NotaNova): NotaDoVerificador {
    const situacao = situacaoDaChave(nova.chave);
    if (situacao === 'propria') throw new Error('Chave já está na listagem');
    const nota: NotaDoVerificador = {
      id: `nf-nova-${Date.now().toString(36)}-${sequencia++}`,
      chave: nova.chave,
      status: 'Em análise',
      relatorioId: null,
      massas: { ...nova.massas },
      cdf: nova.cdf,
      mtr: nova.mtr,
      aviso: situacao,
      emOutroRelatorio: false,
    };
    // a nota nova entra no topo da listagem, como no sistema
    notas.value.unshift(nota);
    return nota;
  }

  function editar(id: string, dados: NotaNova) {
    const nota = notas.value.find((n) => n.id === id);
    if (!nota) return;
    const situacao = situacaoDaChave(dados.chave, id);
    if (situacao === 'propria') throw new Error('Chave já está na listagem');
    Object.assign(nota, { chave: dados.chave, massas: { ...dados.massas }, cdf: dados.cdf, mtr: dados.mtr, aviso: situacao });
  }

  /** Nota vinculada não pode ser excluída (confirmado pela Sarah em 18/11): só as sem vínculo saem. */
  function excluir(ids: string[]) {
    notas.value = notas.value.filter((n) => !ids.includes(n.id) || n.relatorioId !== null);
  }

  function vincular(ids: string[], relatorioId: string) {
    for (const n of notas.value) if (ids.includes(n.id) && !n.relatorioId) n.relatorioId = relatorioId;
  }

  function recomecar() {
    notas.value = notasIniciais();
  }

  return { notas, relatorios, relatorioPorId, comAviso, situacaoDaChave, adicionar, editar, excluir, vincular, recomecar };
});
