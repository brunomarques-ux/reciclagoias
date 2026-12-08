<script setup lang="ts">
/**
 * Janela de aviso do Verificador: faixa no topo, título centralizado, até três frases e os botões.
 *
 * É o padrão que o sistema já usa para explicar uma nota com problema (modal "Nota fiscal inconsistente", dossiê do
 * Verificador 3.2). As janelas do aviso de nota já cadastrada (decisão de 04/12, enxugadas para três frases) e de
 * colidência no relatório (retorno da Sarah, 07/12) seguem o mesmo molde.
 *
 * Abre com o foco no primeiro botão, prende o Tab dentro, fecha com Esc e no clique no véu e devolve o foco a quem abriu.
 */
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue';

withDefaults(defineProps<{ titulo: string; tom?: 'perigo' | 'atencao'; largura?: number }>(), {
  tom: 'perigo',
  largura: 500,
});
const emit = defineEmits<{ (e: 'fechar'): void }>();

const janela = ref<HTMLElement | null>(null);
const idTitulo = `vx-aviso-${Math.random().toString(36).slice(2, 8)}`;
let quemAbriu: HTMLElement | null = null;

function teclas(ev: KeyboardEvent) {
  if (ev.key === 'Escape') {
    ev.stopPropagation();
    emit('fechar');
    return;
  }
  if (ev.key !== 'Tab' || !janela.value) return;
  const lista = [...janela.value.querySelectorAll<HTMLElement>('button:not([disabled]), [href]')];
  if (!lista.length) return;
  const primeiro = lista[0]!;
  const ultimo = lista[lista.length - 1]!;
  if (ev.shiftKey && document.activeElement === primeiro) {
    ev.preventDefault();
    ultimo.focus();
  } else if (!ev.shiftKey && document.activeElement === ultimo) {
    ev.preventDefault();
    primeiro.focus();
  }
}

onMounted(() => {
  quemAbriu = document.activeElement as HTMLElement | null;
  void nextTick(() => janela.value?.querySelector<HTMLElement>('button')?.focus());
});
onBeforeUnmount(() => quemAbriu?.focus?.());
</script>

<template>
  <div class="vx-aviso__veu" @mousedown.self="emit('fechar')">
    <div
      ref="janela"
      class="vx-aviso"
      :class="`vx-aviso--${tom}`"
      role="alertdialog"
      aria-modal="true"
      :aria-labelledby="idTitulo"
      :style="{ width: `min(${largura}px, 100%)` }"
      @keydown="teclas"
    >
      <h2 :id="idTitulo" class="vx-aviso__titulo">{{ titulo }}</h2>
      <div class="vx-aviso__texto"><slot /></div>
      <div class="vx-aviso__acoes">
        <slot name="acoes">
          <button type="button" class="vx-aviso__botao" @click="emit('fechar')">Fechar</button>
        </slot>
      </div>
    </div>
  </div>
</template>

<style scoped>
.vx-aviso__veu {
  position: fixed;
  inset: 0;
  z-index: 2000;
  display: grid;
  place-items: center;
  padding: var(--rg-space-6);
  background: rgb(15 23 42 / 0.45);
}

.vx-aviso {
  overflow: hidden;
  border-top: 12px solid var(--rg-color-feedback-danger);
  border-radius: var(--rg-radius-md);
  background: var(--rg-color-surface-raised);
  box-shadow: 0 24px 48px -12px rgb(15 23 42 / 0.3);
}

.vx-aviso--atencao {
  border-top-color: var(--rg-color-feedback-warning);
}

.vx-aviso__titulo {
  margin: 0;
  padding: var(--rg-space-4) var(--rg-space-6);
  border-bottom: 1px solid var(--rg-color-border-subtle);
  font-size: 16px;
  line-height: 22px;
  font-weight: var(--rg-font-weight-semibold);
  text-align: center;
  color: var(--rg-color-text-primary);
}

.vx-aviso__texto {
  display: flex;
  flex-direction: column;
  gap: var(--rg-space-3);
  padding: var(--rg-space-5) var(--rg-space-6) 0;
  font-size: 14px;
  line-height: 21px;
  color: var(--rg-color-text-primary);
}

.vx-aviso__texto :deep(p) {
  margin: 0;
}

.vx-aviso__acoes {
  display: flex;
  justify-content: center;
  gap: var(--rg-space-3);
  padding: var(--rg-space-5) var(--rg-space-6) var(--rg-space-6);
}

.vx-aviso__botao,
.vx-aviso__acoes :deep(.vx-botao) {
  min-width: 140px;
  height: 40px;
  padding: 0 var(--rg-space-5);
  border: 1.5px solid var(--rg-color-border-brand);
  border-radius: var(--rg-radius-md);
  background: var(--rg-color-surface-raised);
  font: inherit;
  font-size: 14px;
  font-weight: var(--rg-font-weight-semibold);
  color: var(--rg-color-text-brand);
  cursor: pointer;
}

.vx-aviso__botao:hover {
  background: var(--rg-color-surface-brand);
}

.vx-aviso__botao:focus-visible,
.vx-aviso__acoes :deep(button:focus-visible) {
  outline: 2px solid var(--rg-color-action-primary);
  outline-offset: 2px;
}
</style>
