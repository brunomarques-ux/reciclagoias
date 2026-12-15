<script setup lang="ts">
/**
 * O fim da linha de uma nota retirada: o anel que esvazia com os segundos e o Desfazer (Figma 6785:11219, L7).
 * O anel é desenho; quem usa leitor de tela ouve "Desfazer, 5 segundos" no botão.
 */
import { computed } from 'vue';

const props = defineProps<{ falta: number; total: number; nota: string }>();
defineEmits<{ (e: 'desfazer'): void }>();

const segundos = computed(() => Math.max(1, Math.ceil(props.falta / 1000)));
const VOLTA = 2 * Math.PI * 11.5;
const vazio = computed(() => VOLTA * (1 - Math.max(0, props.falta) / props.total));
</script>

<template>
  <span class="vx-desfazer">
    <span class="vx-desfazer__anel" aria-hidden="true">
      <svg viewBox="0 0 26 26" width="26" height="26">
        <circle cx="13" cy="13" r="11.5" class="vx-desfazer__trilho" />
        <circle cx="13" cy="13" r="11.5" class="vx-desfazer__tempo" :stroke-dasharray="VOLTA" :stroke-dashoffset="vazio" />
      </svg>
      <span :key="segundos" class="vx-desfazer__numero">{{ segundos }}</span>
    </span>
    <button type="button" class="vx-desfazer__botao" :aria-label="`Desfazer a retirada da nota ${nota}`" @click="$emit('desfazer')">
      Desfazer
    </button>
  </span>
</template>

<style scoped>
.vx-desfazer {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 8px;
}

.vx-desfazer__anel {
  position: relative;
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
}

.vx-desfazer__anel svg {
  position: absolute;
  inset: 0;
  transform: rotate(-90deg);
}

.vx-desfazer__anel circle {
  fill: none;
  stroke-width: 2.5;
}

.vx-desfazer__trilho {
  stroke: var(--rg-color-border-subtle);
}

.vx-desfazer__tempo {
  stroke: var(--rg-color-action-primary);
  stroke-linecap: round;
  transition: stroke-dashoffset 100ms linear;
}

.vx-desfazer__numero {
  font-size: 11px;
  font-weight: 600;
  color: var(--rg-color-text-primary);
  font-variant-numeric: tabular-nums;
  animation: rg-surgir var(--rg-motion-duration-base) var(--rg-motion-ease-decelerate);
}

.vx-desfazer .vx-desfazer__botao {
  height: 36px;
  padding: 0 10px;
  border: none;
  border-radius: 8px;
  background: none;
  font: inherit;
  font-size: 14px;
  font-weight: 600;
  color: var(--rg-color-text-brand);
  cursor: pointer;
}

.vx-desfazer__botao:hover {
  background: var(--rg-color-surface-brand);
}

.vx-desfazer__botao:focus-visible {
  outline: 2px solid var(--rg-color-action-primary);
  outline-offset: -2px;
}
</style>
