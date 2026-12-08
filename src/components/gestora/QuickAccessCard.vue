<script setup lang="ts">
/**
 * Card "Acesso Rápido" da coluna lateral: atalhos para as listagens do perfil.
 *
 * O último botão é o preenchido, porque é o destino mais provável. Atalho com `rota`
 * leva à tela; sem tela de destino ainda, o botão fica inerte com `aria-disabled`.
 * (Notas Fiscais e Relatórios do Verificador ganharam tela em dezembro/2026.)
 */
defineProps<{ acoes: { rotulo: string; primario?: boolean; rota?: string }[] }>();
</script>

<template>
  <section class="gx-quick">
    <h2 class="gx-quick__titulo">Acesso Rápido</h2>

    <ul class="gx-quick__lista">
      <li v-for="acao in acoes" :key="acao.rotulo">
        <RouterLink
          v-if="acao.rota"
          :to="acao.rota"
          class="gx-quick__botao"
          :class="{ 'gx-quick__botao--primario': acao.primario }"
        >
          {{ acao.rotulo }}
        </RouterLink>
        <button
          v-else
          type="button"
          class="gx-quick__botao"
          :class="{ 'gx-quick__botao--primario': acao.primario }"
          aria-disabled="true"
        >
          {{ acao.rotulo }}
        </button>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.gx-quick {
  display: flex;
  flex-direction: column;
  gap: var(--rg-space-4);
  padding: var(--rg-space-5);
  border: 1px solid var(--rg-color-border-subtle);
  border-radius: var(--rg-radius-lg);
  background-color: var(--rg-color-surface-raised);
}

.gx-quick__titulo {
  margin: 0;
  font-size: var(--rg-font-size-md);
  line-height: 22px;
  font-weight: var(--rg-font-weight-semibold);
  color: var(--rg-color-text-primary);
}

.gx-quick__lista {
  display: flex;
  flex-direction: column;
  gap: var(--rg-space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}

.gx-quick__botao {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--rg-space-2);
  width: 100%;
  height: 48px;
  padding: 0 var(--rg-space-5);
  border: 1.5px solid var(--rg-color-border-brand);
  border-radius: var(--rg-radius-md);
  background-color: transparent;
  font-family: inherit;
  font-size: 15px;
  line-height: 20px;
  font-weight: var(--rg-font-weight-semibold);
  color: var(--rg-color-text-brand);
  cursor: default;
}

a.gx-quick__botao {
  text-decoration: none;
  cursor: pointer;
  transition: background-color 0.15s ease;
}

a.gx-quick__botao:hover {
  background-color: var(--rg-color-surface-brand);
}

a.gx-quick__botao.gx-quick__botao--primario:hover {
  background-color: var(--rg-color-action-primary-hover);
}

a.gx-quick__botao:focus-visible {
  outline: 2px solid var(--rg-color-action-primary);
  outline-offset: 2px;
}

.gx-quick__botao--primario {
  border-color: var(--rg-color-action-primary);
  background-color: var(--rg-color-action-primary);
  color: var(--rg-color-text-on-brand);
}

/* `outline` transparente em vez de `none`: em alto contraste do Windows o
   box-shadow é descartado e o foco sumiria. */
.gx-quick__botao:focus-visible {
  outline: 2px solid transparent;
  outline-offset: 2px;
  box-shadow: var(--rg-ring-focus);
}
</style>
