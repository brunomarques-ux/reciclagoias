<script setup lang="ts">
/**
 * Selo de nota já cadastrada, abaixo da chave de acesso (decisão de 04/12, demanda 1).
 *
 * Fundo branco, borda vermelha clara, ícone de alerta, a origem por extenso e o ícone de interrogação no fim. O selo
 * inteiro é o botão que abre a janela explicativa: o ícone nunca fica sozinho (regra de acessibilidade do projeto).
 * Contraste do texto: #B91C1C sobre branco, 6,5 para 1.
 *
 * No relatório o mesmo selo fala do outro relatório (retorno da Sarah, 07/12): "Colidência: nota usada em outro
 * relatório" com o relatório enviado, "Nota usada em outro relatório" enquanto não foi.
 */
defineProps<{ texto: string; /** Sem a janela (dentro da janela Vincular), o selo é só texto. */ estatico?: boolean }>();
defineEmits<{ (e: 'abrir'): void }>();
</script>

<template>
  <span v-if="estatico" class="vx-selo vx-selo--estatico">
    <v-icon icon="mdi-alert" size="14" aria-hidden="true" />{{ texto }}
  </span>
  <button v-else type="button" class="vx-selo" aria-haspopup="dialog" @click="$emit('abrir')">
    <v-icon icon="mdi-alert" size="14" aria-hidden="true" />
    <span>{{ texto }}</span>
    <v-icon icon="mdi-help-circle-outline" size="14" aria-hidden="true" />
    <span class="vx-selo__oculto">: entenda o aviso</span>
  </button>
</template>

<style scoped>
.vx-selo {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 22px;
  padding: 0 8px;
  border: 1px solid var(--rg-primitive-red-100);
  border-radius: var(--rg-radius-pill);
  background: var(--rg-color-surface-raised);
  font: inherit;
  font-size: 12px;
  line-height: 16px;
  font-weight: var(--rg-font-weight-medium);
  color: var(--rg-primitive-red-700);
  white-space: nowrap;
  cursor: pointer;
}

button.vx-selo:hover {
  border-color: var(--rg-primitive-red-500);
  background: var(--rg-color-feedback-danger-soft);
}

button.vx-selo:focus-visible {
  outline: 2px solid var(--rg-primitive-red-600);
  outline-offset: 2px;
}

.vx-selo--estatico {
  cursor: default;
}

.vx-selo__oculto {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}
</style>
