<script setup lang="ts">
/**
 * Chrome da área logada: TopBar (56px) + SideMenu (260px, altura toda) + conteúdo.
 * O conteúdo recebe o padding do Figma (32 topo / 40 laterais / 48 base) e gap 24
 * entre blocos — frames REC-01…REC-06.
 *
 * O conteúdo **ocupa a largura toda**: começa no recuo depois do menu e termina no
 * recuo da direita, em qualquer tela. Travar numa largura fixa e centralizar fazia a
 * tela cheia parecer que não foi feita sob medida — e num 4K ficaria pior ainda.
 * O que cresce com a tela é o recuo lateral, de 40px (o do frame de 1440) até 80px.
 */
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import type { ItemMenu } from '@/data/mocks/sessao';
import { useSessaoStore } from '@/stores/sessao';
import SideMenuRecicla from './SideMenuRecicla.vue';
import TopBarRecicla from './TopBarRecicla.vue';

/* `withDefaults` porque prop booleana ausente vira `false` no Vue — sem isso o
   explorador sumiria justamente na tela que o usa. */
/* `itensDoMenu`: a tela troca o menu do perfil quando a situação muda o que a pessoa
   enxerga (o operador aprovado ganha as funções dele, planning de 13/11/2026). */
withDefaults(defineProps<{ secaoAtiva: string; explorador?: boolean; itensDoMenu?: ItemMenu[] }>(), {
  explorador: true,
  itensDoMenu: undefined,
});

const router = useRouter();
const sessao = useSessaoStore();

function sair() {
  sessao.sair();
  void router.push({ name: 'entrar' });
}

/* A tela abre com os blocos subindo em sequência (styles/movimento.css). A marca fica só o tempo da entrada: o que
   aparece depois (uma janela, um recado) tem a passagem dele. O menu e a barra do topo ficam parados. */
const entrando = ref(true);
let fimDaEntrada: number | undefined;
onMounted(() => {
  fimDaEntrada = window.setTimeout(() => (entrando.value = false), 900);
});
onBeforeUnmount(() => window.clearTimeout(fimDaEntrada));
</script>

<template>
  <div class="gx-shell">
    <a class="gx-shell__pular" href="#gx-conteudo">Ir para o conteúdo</a>

    <div class="gx-shell__topo">
      <TopBarRecicla :iniciais="sessao.usuario?.iniciais ?? ''" @sair="sair" />
    </div>

    <div class="gx-shell__body">
      <SideMenuRecicla :ativo="secaoAtiva" :explorador="explorador" :itens="itensDoMenu" />

      <main id="gx-conteudo" class="gx-shell__area" tabindex="-1">
        <div class="gx-shell__content" :data-entrando="entrando || undefined">
          <slot />
        </div>
      </main>
    </div>
  </div>
</template>

<style scoped>
.gx-shell {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background-color: var(--rg-color-surface-muted);
}

/* WCAG 2.4.1: hoje o menu tem um item clicável só, mas este shell é o molde das
   três telas e vai para o sistema real. */
.gx-shell__pular {
  position: absolute;
  left: var(--rg-space-3);
  top: var(--rg-space-3);
  z-index: 60;
  padding: var(--rg-space-2) var(--rg-space-4);
  border-radius: var(--rg-radius-md);
  background-color: var(--rg-color-surface-raised);
  font-size: 13px;
  line-height: 18px;
  font-weight: var(--rg-font-weight-semibold);
  color: var(--rg-color-text-brand);
  box-shadow: var(--rg-elevation-3);
  transform: translateY(-200%);
}

.gx-shell__pular:focus-visible {
  outline: 2px solid var(--rg-color-action-primary);
  outline-offset: 2px;
  transform: translateY(0);
}

.gx-shell__area:focus-visible {
  outline: none;
}

/* A TopBar fica presa no topo e o menu logo abaixo dela, na altura da janela (16/11/2026): só o conteúdo rola. */
.gx-shell__topo {
  position: sticky;
  top: 0;
  z-index: 20;
}

.gx-shell__body {
  display: flex;
  align-items: stretch;
  flex: 1;
  min-height: 0;
}

.gx-shell__area {
  display: flex;
  flex: 1;
  min-width: 0;
  background-color: var(--rg-color-surface-muted);
}

.gx-shell__content {
  display: flex;
  flex-direction: column;
  gap: var(--rg-space-6);
  width: 100%;
  min-width: 0;
  /* 40px é o recuo do frame de 1440 e é o piso. Acima disso o recuo respira com a
     tela até 80px, para o conteúdo não colar na borda de um monitor grande. */
  padding-block: var(--rg-space-8) var(--rg-space-12);
  padding-inline: max(var(--rg-space-10), min(2.5vw, 80px));
}

@media (max-width: 1023px) {
  .gx-shell__content {
    padding: var(--rg-space-6) var(--rg-space-6) var(--rg-space-10);
  }
}

@media (max-width: 720px) {
  .gx-shell__content {
    padding: var(--rg-space-5) var(--rg-space-4) var(--rg-space-8);
    gap: var(--rg-space-5);
  }
}
</style>
