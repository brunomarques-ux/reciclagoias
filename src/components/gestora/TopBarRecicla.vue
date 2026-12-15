<script setup lang="ts">
/**
 * Barra superior da área logada, igual à do sistema (homologação, 04/12/2026; réplica no Figma 6606:2).
 *
 * 64px de altura, o verde do topo do sistema, o botão do menu e a marca à esquerda, o avatar à direita. Até 15/12 era
 * a barra dos frames de agosto (56px, marca escrita e sino); o sistema não tem sino.
 *
 * O avatar é o único ponto de saída do protótipo: não existe menu de conta desenhado.
 */
defineProps<{ iniciais: string; menuAberto: boolean }>();

defineEmits<{ (e: 'sair'): void; (e: 'menu'): void }>();
</script>

<template>
  <header class="gx-topbar">
    <div class="gx-topbar__esquerda">
      <button
        type="button"
        class="gx-topbar__icone"
        :aria-label="menuAberto ? 'Recolher menu' : 'Abrir menu'"
        :aria-expanded="menuAberto"
        aria-controls="gx-menu"
        @click="$emit('menu')"
      >
        <v-icon icon="mdi-menu" size="24" aria-hidden="true" />
      </button>
      <img src="/brand/recicla-logo-horizontal-branco.svg" alt="Recicla Goiás" class="gx-topbar__logo" width="109" height="39" />
    </div>

    <button
      type="button"
      class="gx-topbar__avatar"
      :aria-label="`Sair do protótipo (${iniciais})`"
      title="Sair do protótipo"
      @click="$emit('sair')"
    >
      {{ iniciais }}
    </button>
  </header>
</template>

<style scoped>
.gx-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
  height: var(--rg-sis-topo-altura);
  padding: 0 var(--rg-space-4);
  background-color: var(--rg-sis-topo);
}

.gx-topbar__esquerda {
  display: flex;
  align-items: center;
  gap: var(--rg-space-3);
}

.gx-topbar__icone {
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: var(--rg-color-text-on-brand);
  cursor: pointer;
}

.gx-topbar__icone:hover {
  background: rgb(255 255 255 / 0.12);
}

.gx-topbar__logo {
  display: block;
  width: 109px;
  height: 39px;
  object-fit: contain;
}

.gx-topbar__icone:focus-visible,
.gx-topbar__avatar:focus-visible {
  outline: 2px solid var(--rg-color-text-on-brand);
  outline-offset: 2px;
}

.gx-topbar__avatar {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background-color: var(--rg-sis-marca);
  color: var(--rg-color-text-on-brand);
  font-family: inherit;
  font-size: 16px;
  font-weight: 500;
  letter-spacing: 1px;
  cursor: pointer;
}

.gx-topbar__avatar:hover {
  background-color: var(--rg-sis-marca-hover);
}
</style>
