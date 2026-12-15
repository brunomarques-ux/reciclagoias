<script setup lang="ts">
/**
 * Selo de nota já cadastrada, abaixo da chave de acesso, com a dica que explica o aviso.
 *
 * O selo é da decisão de 04/12 (demanda 1): fundo branco, borda vermelha clara, a origem por extenso e a interrogação.
 * Até 15/12 o clique abria uma janela. Na reunião de 14/12 a Sarah pediu a mensagem ao passar o mouse, sem janela; o
 * desenho da dica (cartão claro, o risco em destaque) foi aprovado pelo Bruno em 15/12. Figma: seção 6776:3093, L1 e L2.
 *
 * A dica abre com o mouse, com o foco do teclado e com um toque. Dá para levar o mouse até ela sem fechar, e Esc fecha
 * (WCAG 1.4.13). Ela sai da tabela (Teleport) para a rolagem horizontal não cortar.
 */
import { computed, nextTick, onBeforeUnmount, ref } from 'vue';

import type { MensagemDoAviso } from '@/data/mocks/verificador';

const props = defineProps<{ texto: string; /** Sem mensagem, o selo é só texto. */ mensagem?: MensagemDoAviso }>();

const id = `vx-dica-${Math.random().toString(36).slice(2, 8)}`;
const aberta = ref(false);
const selo = ref<HTMLElement | null>(null);
const dica = ref<HTMLElement | null>(null);
const lugar = ref({ top: '0px', left: '0px' });
const seta = ref(24);
const emCima = ref(false);
let espera: number | undefined;

const MARGEM = 12;
function posicionar() {
  if (!selo.value || !dica.value) return;
  const s = selo.value.getBoundingClientRect();
  const d = dica.value;
  const left = Math.max(MARGEM, Math.min(s.left, window.innerWidth - d.offsetWidth - MARGEM));
  emCima.value = s.bottom + d.offsetHeight + MARGEM > window.innerHeight && s.top > d.offsetHeight + MARGEM;
  lugar.value = { top: `${emCima.value ? s.top - d.offsetHeight - 8 : s.bottom + 8}px`, left: `${left}px` };
  // a seta aponta para a interrogação, no fim do selo
  seta.value = Math.max(16, Math.min(s.right - 17 - left, d.offsetWidth - 28));
}
function ouvir(liga: boolean) {
  const f = liga ? 'addEventListener' : 'removeEventListener';
  window[f]('scroll', posicionar, true);
  window[f]('resize', posicionar);
  document[f]('pointerdown', fora as EventListener, true);
  document[f]('keydown', aoTeclar as EventListener, true);
}
function abrir() {
  window.clearTimeout(espera);
  if (aberta.value || !props.mensagem) return;
  aberta.value = true;
  ouvir(true);
  void nextTick(posicionar);
}
function fechar() {
  window.clearTimeout(espera);
  if (!aberta.value) return;
  aberta.value = false;
  ouvir(false);
}
/** Um respiro na entrada e na saída: cruzar a lista com o mouse não pisca dica, e dá tempo de ir até ela. */
function comEspera(f: () => void, ms: number) {
  window.clearTimeout(espera);
  espera = window.setTimeout(f, ms);
}
const entrou = (ev: PointerEvent) => ev.pointerType === 'mouse' && comEspera(abrir, 90);
const saiu = (ev: PointerEvent) => ev.pointerType === 'mouse' && comEspera(fechar, 180);
/** Só o foco do teclado abre: quando uma janela fecha e devolve o foco, a dica não aparece sozinha. */
const aoFocar = () => selo.value?.matches(':focus-visible') && abrir();
let toque = false;
const aoTocar = (ev: PointerEvent) => (toque = ev.pointerType !== 'mouse' && aberta.value);
function aoClicar() {
  if (toque) fechar();
  else abrir();
  toque = false;
}
function fora(ev: PointerEvent) {
  const alvo = ev.target as Node;
  if (!selo.value?.contains(alvo) && !dica.value?.contains(alvo)) fechar();
}
function aoTeclar(ev: KeyboardEvent) {
  if (ev.key !== 'Escape') return;
  ev.stopPropagation();
  fechar();
}
onBeforeUnmount(() => {
  window.clearTimeout(espera);
  ouvir(false);
});

const estilo = computed(() => ({ ...lugar.value, '--seta': `${seta.value}px` }));
</script>

<template>
  <span class="vx-selo__lugar">
    <span v-if="!mensagem" class="vx-selo vx-selo--estatico">{{ texto }}</span>
    <button
      v-else
      ref="selo"
      type="button"
      class="vx-selo"
      :aria-describedby="aberta ? id : undefined"
      @pointerenter="entrou"
      @pointerleave="saiu"
      @pointerdown="aoTocar"
      @focus="aoFocar"
      @blur="fechar"
      @click="aoClicar"
    >
      <v-icon icon="mdi-alert" size="14" aria-hidden="true" />
      <span>{{ texto }}</span>
      <v-icon icon="mdi-help-circle-outline" size="16" aria-hidden="true" />
      <span class="sx-oculto">: entenda o aviso</span>
    </button>

    <Teleport v-if="mensagem" to="body">
      <Transition name="vx-dica">
        <div
          v-if="aberta"
          :id="id"
          ref="dica"
          class="vx-dica"
          :class="{ 'vx-dica--em-cima': emCima }"
          role="tooltip"
          :style="estilo"
          @pointerenter="abrir"
          @pointerleave="saiu"
        >
          <p class="vx-dica__onde">{{ mensagem.onde }}</p>
          <p class="vx-dica__apoio">{{ mensagem.quem }}</p>
          <p class="vx-dica__risco">
            <v-icon icon="mdi-information-outline" size="16" aria-hidden="true" /><span>{{ mensagem.risco }}</span>
          </p>
          <p class="vx-dica__apoio">{{ mensagem.saida }}</p>
        </div>
      </Transition>
    </Teleport>
  </span>
</template>

<style scoped>
.vx-selo__lugar {
  display: inline-flex;
}

.vx-selo {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 24px;
  padding: 0 6px 0 8px;
  border: 1px solid #fca5a5;
  border-radius: var(--rg-radius-pill);
  background: var(--rg-color-surface-raised);
  font: inherit;
  font-size: 12px;
  line-height: 16px;
  font-weight: 500;
  color: var(--rg-primitive-red-700);
  white-space: nowrap;
  cursor: help;
}

button.vx-selo:hover,
button.vx-selo[aria-describedby] {
  border-color: var(--rg-primitive-red-500);
  box-shadow: 0 0 0 3px rgb(239 68 68 / 0.12);
}

button.vx-selo:focus-visible {
  outline: 2px solid var(--rg-primitive-red-600);
  outline-offset: 2px;
}

.vx-selo--estatico {
  padding: 0 10px;
  font-weight: 600;
  cursor: default;
}

.vx-dica {
  --rg-font-family-sans: var(--rg-sis-fonte-janela);
  position: fixed;
  z-index: 2200;
  display: flex;
  flex-direction: column;
  width: min(404px, calc(100vw - 24px));
  padding: 16px 16px 14px;
  border: 1px solid var(--rg-color-border-subtle);
  border-radius: 12px;
  background: var(--rg-color-surface-raised);
  box-shadow: 0 12px 24px rgb(15 23 42 / 0.12), 0 4px 8px rgb(15 23 42 / 0.06);
  font-family: var(--rg-sis-fonte-janela);
  text-align: left;
  transform-origin: var(--seta) top;
}

/* ponte invisível: o mouse vai do selo até a dica sem ela fechar */
.vx-dica::after {
  content: '';
  position: absolute;
  inset: -10px 0 auto;
  height: 10px;
}

.vx-dica::before {
  content: '';
  position: absolute;
  top: -6px;
  left: var(--seta);
  width: 11px;
  height: 11px;
  border: 1px solid var(--rg-color-border-subtle);
  border-right: none;
  border-bottom: none;
  border-top-left-radius: 2px;
  background: var(--rg-color-surface-raised);
  transform: rotate(45deg);
}

.vx-dica--em-cima {
  transform-origin: var(--seta) bottom;
}

.vx-dica--em-cima::before {
  top: auto;
  bottom: -6px;
  transform: rotate(225deg);
}

.vx-dica--em-cima::after {
  inset: auto 0 -10px;
}

.vx-dica p {
  margin: 0;
}

.vx-dica__onde {
  font-size: 14px;
  line-height: 20px;
  font-weight: 600;
  color: var(--rg-color-text-primary);
}

.vx-dica__apoio {
  font-size: 13px;
  line-height: 18px;
  color: var(--rg-color-text-secondary);
}

.vx-dica__onde + .vx-dica__apoio {
  margin-top: 2px;
}

.vx-dica .vx-dica__risco {
  display: flex;
  gap: 8px;
  margin: 12px 0;
  padding: 8px 10px;
  border-radius: 8px;
  background: var(--rg-color-feedback-danger-soft);
  font-size: 13px;
  line-height: 18px;
  color: var(--rg-primitive-red-700);
}

.vx-dica__risco .v-icon {
  flex: none;
  margin-top: 1px;
}

/* o cartão cresce a partir do selo e o risco, que é o que importa, chega por último, sozinho */
.vx-dica-enter-active {
  transition: opacity var(--rg-motion-duration-base) var(--rg-motion-ease-decelerate), transform var(--rg-motion-duration-slow) var(--rg-motion-ease-emphasized);
}
.vx-dica-enter-active .vx-dica__risco {
  animation: rg-surgir var(--rg-motion-duration-slow) var(--rg-motion-ease-emphasized) 110ms backwards;
}
.vx-dica-leave-active {
  transition: opacity var(--rg-motion-duration-fast) var(--rg-motion-ease-accelerate);
  pointer-events: none;
}
.vx-dica-enter-from {
  opacity: 0;
  transform: translateY(-4px) scale(0.97);
}
.vx-dica-leave-to {
  opacity: 0;
}
</style>
