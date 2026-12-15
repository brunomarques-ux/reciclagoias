<script setup lang="ts">
/**
 * A etiqueta "Tela provisória", no pé da tela (camada do protótipo, fora do produto). Um clique abre o que já é do
 * sistema e o que foi montado por nós (telas.ts). Amarelo tracejado, igual à etiqueta do Figma: ninguém confunde com a
 * interface. Cores em hex de propósito, fora dos tokens do produto, como o resto da camada.
 */
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';

import { telaProvisoria } from './telas';

const route = useRoute();
const tela = computed(() => telaProvisoria(route.path));
const aberta = ref(false);
watch(tela, () => (aberta.value = false));
</script>

<template>
  <aside v-if="tela" class="pv" aria-label="Aviso do protótipo" @keydown.esc="aberta = false">
    <div v-if="aberta" id="pv-texto" class="pv__cartao">
      <p><strong>Já existe no sistema.</strong> {{ tela.sistema }}</p>
      <p><strong>Montado por nós.</strong> {{ tela.nosso }}</p>
      <p class="pv__fim">Onde o sistema for diferente, vale o sistema.</p>
    </div>
    <button type="button" class="pv__etiqueta" :aria-expanded="aberta" aria-controls="pv-texto" @click="aberta = !aberta">
      Tela provisória
      <v-icon :icon="aberta ? 'mdi-chevron-down' : 'mdi-chevron-up'" size="16" aria-hidden="true" />
    </button>
  </aside>
</template>

<style scoped>
.pv {
  position: fixed;
  bottom: 12px;
  left: 50%;
  z-index: 30;
  display: grid;
  justify-items: center;
  gap: 8px;
  width: min(420px, calc(100vw - 32px));
  font-family: var(--rg-sis-fonte-janela);
  pointer-events: none;
  transform: translateX(-50%);
}

.pv > * {
  pointer-events: auto;
}

.pv .pv__etiqueta[type] {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 12px 0 16px;
  border: 1.5px dashed #b45309;
  border-radius: 999px;
  background: #fef3c7;
  box-shadow: 0 4px 12px rgb(15 23 42 / 0.12);
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  color: #92400e;
  cursor: pointer;
}

.pv .pv__etiqueta[type]:hover {
  background: #fde68a;
}

.pv__etiqueta:focus-visible {
  outline: 2px solid #92400e;
  outline-offset: 2px;
}

.pv__cartao {
  padding: 16px;
  border: 1px solid #fcd34d;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 12px 24px rgb(15 23 42 / 0.16);
  font-size: 13px;
  line-height: 19px;
  color: #334155;
}

.pv__cartao p {
  margin: 0 0 8px;
}

.pv__cartao .pv__fim {
  margin: 0;
  color: #92400e;
}
</style>
