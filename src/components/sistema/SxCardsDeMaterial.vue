<script setup lang="ts">
/** Os cinco cards de massa do operador (dashboard, certificados e saldo), na ordem e nas cores do sistema. */
import { computed } from 'vue';

import SxNumero from '@/components/sistema/SxNumero.vue';
import { somaDaMassa, type MassaPorMaterial } from '@/data/mocks/operador-massas';

const props = defineProps<{ massa: MassaPorMaterial }>();
const cards = computed(() => [
  { id: 'massa', rotulo: 'Total geral', valor: somaDaMassa(props.massa), icone: 'mdi-sigma' },
  { id: 'papel', rotulo: 'Papel', valor: props.massa.papel, icone: 'mdi-newspaper-variant-outline' },
  { id: 'plastico', rotulo: 'Plástico', valor: props.massa.plastico, icone: 'mdi-recycle' },
  { id: 'metal', rotulo: 'Metal', valor: props.massa.metal, icone: 'mdi-cog-outline' },
  { id: 'vidro', rotulo: 'Vidro', valor: props.massa.vidro, icone: 'mdi-glass-fragile' },
]);
</script>

<template>
  <ul class="sx-cards" aria-label="Massa por material, em toneladas">
    <li v-for="c in cards" :key="c.id" class="sx-card" :class="`sx-card--${c.id}`">
      <span class="sx-card__rotulo">{{ c.rotulo }}</span>
      <SxNumero class="sx-card__valor" :valor="c.valor" :casas="2" />
      <span class="sx-card__unidade">toneladas</span>
      <v-icon :icon="c.icone" size="30" class="sx-card__icone" aria-hidden="true" />
    </li>
  </ul>
</template>
