<script setup lang="ts">
/** Título da tela e o ano de execução em abas, como nas listagens do sistema. Com `faixa`, a linha verde do ano vem junto. */
defineProps<{ titulo: string; anos: readonly number[]; faixa?: boolean }>();
const ano = defineModel<number>({ required: true });
</script>

<template>
  <header class="sx-cabecalho rg-entra" style="--ordem: 0">
    <h1 class="sx-titulo">{{ titulo }}</h1>
    <div class="sx-anos">
      <span id="sx-ano" class="sx-anos__rotulo">Ano de execução</span>
      <div class="sx-anos__trilho" role="group" aria-labelledby="sx-ano">
        <button v-for="a in anos" :key="a" type="button" :aria-pressed="ano === a" @click="ano = a">{{ a }}</button>
      </div>
    </div>
  </header>
  <p v-if="faixa" class="sx-faixa-ano rg-entra" style="--ordem: 3">
    <span>Ano de execução: <strong>{{ ano }}</strong> <small>recuperação das embalagens</small></span>
    <span>Ano base: <strong>{{ ano - 1 }}</strong> <small>embalagens colocadas no mercado</small></span>
  </p>
</template>
