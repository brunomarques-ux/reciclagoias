/**
 * O que toda janela do sistema faz: leva o foco para dentro, prende o Tab, fecha com Esc e devolve o foco a quem abriu.
 */
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue';

const FOCAVEIS = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), [tabindex="0"]';

export function useJanela(fechar: () => void, primeiroFoco?: string) {
  const janela = ref<HTMLElement | null>(null);
  let quemAbriu: HTMLElement | null = null;

  function teclas(ev: KeyboardEvent) {
    if (ev.key === 'Escape') {
      ev.stopPropagation();
      fechar();
      return;
    }
    if (ev.key !== 'Tab' || !janela.value) return;
    const lista = [...janela.value.querySelectorAll<HTMLElement>(FOCAVEIS)].filter((e) => e.offsetParent !== null);
    if (!lista.length) return;
    const primeiro = lista[0]!;
    const ultimo = lista[lista.length - 1]!;
    const atual = document.activeElement;
    if (ev.shiftKey && (atual === primeiro || atual === janela.value)) {
      ev.preventDefault();
      ultimo.focus();
    } else if (!ev.shiftKey && atual === ultimo) {
      ev.preventDefault();
      primeiro.focus();
    }
  }

  /** Um botão que some ao ser clicado leva o foco para fora da janela: o Esc continua fechando mesmo assim. */
  const escDeFora = (ev: KeyboardEvent) => {
    if (ev.key === 'Escape' && !ev.defaultPrevented && document.activeElement === document.body) fechar();
  };

  onMounted(() => {
    document.addEventListener('keydown', escDeFora);
    quemAbriu = document.activeElement as HTMLElement | null;
    void nextTick(() => {
      const alvo = primeiroFoco ? janela.value?.querySelector<HTMLElement>(primeiroFoco) : null;
      (alvo ?? janela.value)?.focus({ preventScroll: true });
    });
  });
  onBeforeUnmount(() => {
    document.removeEventListener('keydown', escDeFora);
    quemAbriu?.focus?.({ preventScroll: true });
  });

  return { janela, teclas };
}
