/**
 * Notas fiscais e relatórios do Verificador de Resultados: o estado editável do protótipo.
 *
 * A listagem, a janela Adicionar nota, a janela Vincular e o resumo do relatório leem e escrevem aqui. As regras do
 * aviso de nota já cadastrada também moram aqui, não nas telas:
 *   - chave já na própria listagem: não entra (retorno da Sarah, 07/12, ponto 4);
 *   - chave cadastrada por outro perfil: entra, com o aviso (decisão de 04/12, demanda 4, sem bloqueio);
 *   - cada nota adicionada já fica salva na listagem (janela aprovada em 08/12);
 *   - vínculo por dentro do relatório, uma nota por vez, salvo na hora e sem bloqueio (reunião de 14/12): a chave que
 *     a pessoa ainda não cadastrou pode ser cadastrada ali mesmo, e já entra vinculada.
 *
 * Persiste em `sessionStorage` (`rg:verificador:estado-v2`): a jornada guiada limpa pelo prefixo `rg:verificador:*`.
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
  type RelatorioDoVerificador,
} from '@/data/mocks/verificador';

/* v2: os dados de exemplo mudaram em 15/12; quem tinha a lista antiga na aba começa com a nova */
const CHAVE_STORAGE = 'rg:verificador:estado-v2';

/** O que a conferência da chave responde ao adicionar uma nota. */
export type SituacaoDaChave = 'propria' | OrigemDoAviso | null;

/** O que acontece ao digitar uma chave na janela do relatório. `outro`: a nota já está em outro relatório da pessoa. */
export type SituacaoDoVinculo =
  | { tipo: 'pronta'; nota: NotaDoVerificador }
  | { tipo: 'neste' }
  | { tipo: 'outro' }
  | { tipo: 'nao-cadastrada'; aviso: OrigemDoAviso | null };

export interface NotaNova {
  chave: string;
  massas: Massas;
  cdf: string | null;
  mtr: string | null;
}

const CHAVE_ANDAMENTO = 'rg:verificador:relatorios';
export interface AndamentoDoRelatorio {
  documentos: Record<string, string | null>;
  finalizado: boolean;
}
function carregarAndamento(): Record<string, AndamentoDoRelatorio> {
  try {
    return JSON.parse(sessionStorage.getItem(CHAVE_ANDAMENTO) ?? '{}') as Record<string, AndamentoDoRelatorio>;
  } catch {
    return {};
  }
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

  /* O que o verificador muda num relatório: os documentos da etapa 2 e a finalização da etapa 3. */
  const andamento = ref<Record<string, AndamentoDoRelatorio>>(carregarAndamento());
  watch(andamento, (v) => sessionStorage.setItem(CHAVE_ANDAMENTO, JSON.stringify(v)), { deep: true });

  const relatorios = computed<RelatorioDoVerificador[]>(() =>
    RELATORIOS.map((r) => (andamento.value[r.id]?.finalizado ? { ...r, statusVerificador: 'Finalizado' } : r)),
  );
  const relatorioPorId = (id: string | null | undefined) => relatorios.value.find((r) => r.id === id);
  const documentosDo = (id: string) => andamento.value[id]?.documentos ?? {};
  function anexarAoRelatorio(id: string, documento: string, arquivo: string | null) {
    const atual = andamento.value[id] ?? { documentos: {}, finalizado: false };
    andamento.value[id] = { ...atual, documentos: { ...atual.documentos, [documento]: arquivo } };
  }
  function finalizarRelatorio(id: string) {
    const atual = andamento.value[id] ?? { documentos: {}, finalizado: false };
    andamento.value[id] = { ...atual, finalizado: true };
  }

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

  function situacaoDoVinculo(chave: string, relatorioId: string): SituacaoDoVinculo {
    const nota = notas.value.find((n) => n.chave === chave);
    if (!nota) return { tipo: 'nao-cadastrada', aviso: CHAVES_EM_OUTROS_PERFIS[chave] ?? null };
    if (nota.relatorioId === relatorioId) return { tipo: 'neste' };
    if (nota.relatorioId) return { tipo: 'outro' };
    return { tipo: 'pronta', nota };
  }

  /**
   * Cadastra a chave e já vincula ao relatório, num clique, como o sistema faz. Os pesos entram zerados: de onde eles
   * vêm, quando só a chave é digitada, é a dúvida que foi para a Sarah em 15/12.
   */
  function cadastrarEVincular(chave: string, relatorioId: string): NotaDoVerificador {
    const nota = adicionar({ chave, massas: { papel: 0, plastico: 0, metal: 0, vidro: 0, outros: 0 }, cdf: null, mtr: null });
    vincular([nota.id], relatorioId);
    return nota;
  }

  function desvincular(id: string) {
    const nota = notas.value.find((n) => n.id === id);
    if (nota) nota.relatorioId = null;
  }

  function recomecar() {
    notas.value = notasIniciais();
    andamento.value = {};
  }

  return { notas, relatorios, relatorioPorId, documentosDo, anexarAoRelatorio, finalizarRelatorio, comAviso, situacaoDaChave, adicionar, editar, excluir, vincular, desvincular, situacaoDoVinculo, cadastrarEVincular, recomecar };
});
