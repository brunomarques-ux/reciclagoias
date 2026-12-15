/** Notas do operador na sessão do protótipo: a nota cadastrada na lista aparece no dashboard, e o saldo sai das aprovadas. */
import { defineStore } from 'pinia';
import { computed, ref, watch } from 'vue';

import { SEM_MASSA, notasDoOperadorIniciais, type MassaPorMaterial, type NotaDoOperador } from '@/data/mocks/operador-massas';

const CHAVE_STORAGE = 'rg:operador:notas';

function carregar(): NotaDoOperador[] {
  try {
    const bruto = sessionStorage.getItem(CHAVE_STORAGE);
    if (bruto) return JSON.parse(bruto) as NotaDoOperador[];
  } catch {
    /* estado corrompido: volta ao início */
  }
  return notasDoOperadorIniciais();
}

export const useMassasDoOperador = defineStore('massas-do-operador', () => {
  const notas = ref<NotaDoOperador[]>(carregar());
  watch(notas, (v) => sessionStorage.setItem(CHAVE_STORAGE, JSON.stringify(v)), { deep: true });

  const aprovadas = computed(() => notas.value.filter((n) => n.status === 'Aprovado'));
  const saldo = computed<MassaPorMaterial>(() =>
    aprovadas.value.reduce(
      (s, n) => ({
        papel: s.papel + n.disponivel.papel,
        plastico: s.plastico + n.disponivel.plastico,
        metal: s.metal + n.disponivel.metal,
        vidro: s.vidro + n.disponivel.vidro,
      }),
      SEM_MASSA,
    ),
  );

  const temChave = (chave: string) => notas.value.some((n) => n.chave === chave);
  function cadastrar(chave: string, cdf: string | null, mtr: string | null) {
    notas.value.unshift({ id: crypto.randomUUID(), chave, status: 'Em análise', cdf, mtr, disponivel: { ...SEM_MASSA } });
  }
  function excluir(id: string) {
    notas.value = notas.value.filter((n) => n.id !== id);
  }
  function recomecar() {
    notas.value = notasDoOperadorIniciais();
  }

  return { notas, aprovadas, saldo, temChave, cadastrar, excluir, recomecar };
});
