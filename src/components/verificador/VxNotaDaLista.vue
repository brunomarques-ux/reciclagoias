<script setup lang="ts">
/**
 * Uma nota na lista das janelas de vínculo, com os estados aprovados em 15/12 (Figma 6785:11219, L7):
 *   normal          a chave, com os quatro últimos números em destaque, e o X;
 *   já cadastrada   fundo rosado, a barra vermelha e o selo com a origem;
 *   retirada        riscada, no mesmo lugar, com a contagem e o Desfazer.
 * Em tela pequena o selo desce para baixo da chave.
 */
import { computed, nextTick, ref } from 'vue';

import { SELO_DA_LISTAGEM, chaveEmGrupos, type NotaDoVerificador } from '@/data/mocks/verificador';
import VxDesfazer from './VxDesfazer.vue';
import VxSelo from './VxSelo.vue';

const props = defineProps<{
  nota: Pick<NotaDoVerificador, 'id' | 'chave' | 'aviso'>;
  /** Milissegundos que faltam para desfazer; sem valor, a nota está na lista. */
  falta?: number;
  total: number;
  /** "Tirar da lista" ou "Desvincular": o que o X faz, para o leitor de tela e o título do botão. */
  acao: string;
  /** O que aparece na linha retirada. */
  retirada: string;
}>();
const emit = defineEmits<{ (e: 'retirar'): void; (e: 'desfazer'): void; (e: 'pausar', sim: boolean): void }>();

const inicio = computed(() => chaveEmGrupos(props.nota.chave).slice(0, -4));
const fim = computed(() => props.nota.chave.slice(-4));
const fora = computed(() => props.falta !== undefined);

/** Pelo teclado, o foco passa do X para o Desfazer, que aparece no lugar dele. Com o mouse, a contagem já começa. */
const linha = ref<HTMLElement | null>(null);
function retirar(ev: MouseEvent) {
  const peloTeclado = (ev.currentTarget as HTMLElement).matches(':focus-visible');
  emit('retirar');
  if (peloTeclado) void nextTick(() => linha.value?.querySelector<HTMLElement>('.vx-desfazer__botao')?.focus());
}
/** O Desfazer some ao ser usado: o foco volta para o X da mesma nota, para ninguém se perder na janela. */
function desfazer() {
  emit('desfazer');
  void nextTick(() => linha.value?.querySelector<HTMLElement>('.vx-nota__x')?.focus({ preventScroll: true }));
}
</script>

<template>
  <li
    ref="linha"
    class="vx-nota"
    :class="{ 'vx-nota--aviso': nota.aviso && !fora, 'vx-nota--fora': fora }"
    @mouseenter="$emit('pausar', true)"
    @mouseleave="$emit('pausar', false)"
    @focusin="$emit('pausar', true)"
    @focusout="$emit('pausar', false)"
  >
    <span v-if="nota.aviso && !fora" class="vx-nota__barra rg-barra" aria-hidden="true" />
    <span class="vx-nota__chave">{{ inicio }}<b>{{ fim }}</b></span>
    <span class="vx-nota__situacao">
      <span v-if="fora" key="fora" class="vx-nota__troca">{{ retirada }}</span>
      <VxSelo v-else-if="nota.aviso" key="aviso" class="vx-nota__troca" :texto="SELO_DA_LISTAGEM[nota.aviso]" />
    </span>
    <span class="vx-nota__fim">
      <VxDesfazer v-if="fora" class="vx-nota__troca" :falta="falta!" :total="total" :nota="`de final ${fim}`" @desfazer="desfazer" />
      <button v-else type="button" class="vx-nota__x" :title="acao" :aria-label="`${acao}: nota de final ${fim}`" @click="retirar">
        <v-icon icon="mdi-close" size="18" aria-hidden="true" />
      </button>
    </span>
  </li>
</template>

<style scoped>
.vx-nota {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 412px) minmax(0, 1fr) auto;
  align-items: center;
  gap: 4px 12px;
  min-height: 48px;
  padding: 4px 10px 4px 16px;
  border-bottom: 1px solid var(--rg-color-border-subtle);
  background: var(--rg-color-surface-raised);
  font-size: 14px;
  color: var(--rg-color-text-primary);
}

.vx-nota:last-child {
  border-bottom-color: transparent;
}

.vx-nota--aviso {
  background: var(--rg-color-feedback-danger-soft);
}

.vx-nota__barra {
  position: absolute;
  inset: 0 auto 0 0;
  width: 3px;
  background: var(--rg-color-feedback-danger);
}

.vx-nota__chave {
  justify-self: start;
  white-space: nowrap;
  background: linear-gradient(currentColor, currentColor) 0 52% / 0 1px no-repeat;
  transition:
    background-size var(--rg-motion-duration-slower) var(--rg-motion-ease-emphasized),
    color var(--rg-motion-duration-slow);
}

.vx-nota__chave b {
  font-weight: 600;
}

.vx-nota--fora {
  background: var(--rg-color-surface-subtle);
}

/* o risco corre da esquerda para a direita */
.vx-nota--fora .vx-nota__chave {
  background-size: 100% 1px;
  color: var(--rg-color-text-muted);
}

.vx-nota--fora .vx-nota__chave b {
  font-weight: 400;
}

.vx-nota__situacao {
  min-width: 0;
  font-size: 13px;
  color: var(--rg-color-text-secondary);
}

/* o que troca na linha (o X pelo Desfazer, o selo pela situação) aparece no lugar, sem piscar */
.vx-nota__troca {
  animation: rg-surgir var(--rg-motion-duration-slow) var(--rg-motion-ease-decelerate);
}

.vx-nota__fim {
  display: inline-flex;
  justify-content: flex-end;
}

.vx-nota .vx-nota__x {
  display: inline-grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border: none;
  border-radius: 8px;
  background: none;
  color: var(--rg-color-text-secondary);
  cursor: pointer;
}

.vx-nota .vx-nota__x:hover {
  background: rgb(15 23 42 / 0.07);
  color: var(--rg-color-text-primary);
}

.vx-nota__x:focus-visible {
  outline: 2px solid var(--rg-color-action-primary);
  outline-offset: -2px;
}

@media (max-width: 1080px) {
  .vx-nota {
    grid-template-columns: minmax(0, 1fr) auto;
    padding-block: 8px;
  }

  .vx-nota__chave {
    white-space: normal;
  }

  .vx-nota__situacao {
    grid-row: 2;
    grid-column: 1;
  }

  .vx-nota__situacao:not(:has(*)) {
    display: none;
  }

  .vx-nota__fim {
    grid-row: 1 / span 2;
    grid-column: 2;
  }
}

@media (max-width: 560px) {
  .vx-nota {
    font-size: 13px;
  }

  .vx-nota__situacao :deep(.vx-selo) {
    height: auto;
    padding-block: 3px;
    white-space: normal;
  }
}
</style>
