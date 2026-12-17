<script setup lang="ts">
/**
 * Etapa 5 · Revisão e envio — a visualização em acordeão com o Editar em cada
 * bloco.
 *
 * Rodada de 16/10: a revisão é a mesma visualização do cadastro enviado (L2·2),
 * só leitura, um bloco por etapa e o primeiro aberto. O que falta aparece na
 * linha do bloco, pelo nome; quem trava o envio é a janela da página (L7).
 * Na correção, abre com o bloco que tinha pendência (L3·4).
 *
 * Desde 17/12/2026 a declaração não fica mais aqui: o Enviar cadastro abre o
 * termo de autodeclaração e responsabilidade (JanelaTermo), e o aceite é lá.
 *
 * Dentro de Minha Conta (planning de 13/11/2026) a etapa é só consulta: sem o
 * Editar e com o termo aceito no fim da lista. Não tem frame no Figma
 * (só Dados gerais foi desenhada na L5).
 */
import ComplementoVisualizacao from '@/components/operador/ComplementoVisualizacao.vue';
import { useComplementoStore } from '@/stores/complemento';

const emit = defineEmits<{ (e: 'editar', etapa: number): void }>();

const complemento = useComplementoStore();
const aberto = complemento.emCorrecao ? Math.min(...complemento.idsDevolvidos.map(complemento.etapaDoItem)) : 1;
</script>

<template>
  <div class="ox-etapa">
    <ComplementoVisualizacao :editavel="!complemento.naMinhaConta" :aberto="aberto" @editar="emit('editar', $event)" />
  </div>
</template>

<style scoped>
.ox-etapa {
  display: flex;
  flex-direction: column;
  gap: var(--rg-space-6);
}
</style>
