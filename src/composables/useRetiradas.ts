/**
 * Tirar uma nota da lista com tempo para desfazer (reunião de 14/12; o tempo e o lugar, Bruno, 15/12).
 *
 * Ao tirar, a linha fica no lugar, riscada, com a contagem e o Desfazer. A contagem para enquanto o mouse ou o teclado
 * estiver na linha, para ninguém perder o prazo lendo. No fim do tempo, `aoAcabar` recebe o id e a linha sai.
 */
import { onBeforeUnmount, reactive } from 'vue';

import { SEGUNDOS_PARA_DESFAZER } from '@/data/mocks/verificador';

interface Retirada {
  /** Milissegundos que faltam. */
  falta: number;
  pausada: boolean;
}

const TOTAL = SEGUNDOS_PARA_DESFAZER * 1000;

export function useRetiradas(aoAcabar: (id: string) => void) {
  const retiradas = reactive<Record<string, Retirada>>({});
  let relogio: number | undefined;
  let antes = 0;

  function bater() {
    const agora = performance.now();
    const passou = agora - antes;
    antes = agora;
    for (const [id, r] of Object.entries(retiradas)) {
      if (r.pausada) continue;
      r.falta -= passou;
      if (r.falta <= 0) acabar(id);
    }
    if (!Object.keys(retiradas).length) parar();
  }
  function parar() {
    window.clearInterval(relogio);
    relogio = undefined;
  }
  function acabar(id: string) {
    if (!retiradas[id]) return;
    delete retiradas[id];
    aoAcabar(id);
  }

  function retirar(id: string) {
    retiradas[id] = { falta: TOTAL, pausada: false };
    if (relogio !== undefined) return;
    antes = performance.now();
    relogio = window.setInterval(bater, 100);
  }
  function desfazer(id: string) {
    delete retiradas[id];
  }
  function pausar(id: string, sim: boolean) {
    if (retiradas[id]) retiradas[id].pausada = sim;
  }
  /** A janela fecha ou a ação é confirmada: o que estava contando vale na hora. */
  function acabarTodas() {
    Object.keys(retiradas).forEach(acabar);
    parar();
  }

  onBeforeUnmount(parar);
  return { retiradas, retirar, desfazer, pausar, acabarTodas, total: TOTAL };
}
