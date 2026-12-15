<script setup lang="ts">
/**
 * Moldura da área logada, igual à do sistema (homologação, 04/12/2026): barra do topo de 64px, menu de 256px e o
 * conteúdo com 16px de recuo, na letra do sistema. Até 15/12 eram as medidas dos frames de agosto (56, 260 e 40).
 *
 * O conteúdo **ocupa a largura toda**, em qualquer tela: é assim no sistema, e travar numa largura fixa faria um
 * monitor grande parecer vazio.
 *
 * O botão do topo recolhe o menu para a trilha de ícones. Abaixo de 1024px ele começa recolhido e abre por cima do
 * conteúdo; tocar no conteúdo fecha.
 */
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';

import type { ItemMenu } from '@/data/mocks/sessao';
import { useSessaoStore } from '@/stores/sessao';
import SideMenuRecicla from './SideMenuRecicla.vue';
import TopBarRecicla from './TopBarRecicla.vue';

/* `withDefaults` porque prop booleana ausente vira `false` no Vue: sem isso o explorador sumiria justamente na tela
   que o usa.
   `itensDoMenu`: a tela troca o menu do perfil quando a situação muda o que a pessoa enxerga (o operador aprovado
   ganha as funções dele, planning de 13/11/2026).
   `fundo`: o Resumo do Relatório tem um fundo esverdeado no sistema. */
withDefaults(
  defineProps<{ secaoAtiva: string; explorador?: boolean; itensDoMenu?: ItemMenu[]; fundo?: 'pagina' | 'resumo' }>(),
  { explorador: true, itensDoMenu: undefined, fundo: 'pagina' },
);

const router = useRouter();
const sessao = useSessaoStore();

function sair() {
  sessao.sair();
  void router.push({ name: 'entrar' });
}

/* A marca no <html> é para o atalho do simulador, que fica no pé do menu, acompanhar a largura. */
const estreita = window.matchMedia('(max-width: 1023px)');
const recolhido = ref(estreita.matches);
const aoMudarLargura = (ev: MediaQueryListEvent) => (recolhido.value = ev.matches);
watch(recolhido, (v) => (document.documentElement.dataset.menu = v ? 'trilha' : 'aberto'), { immediate: true });
function aoTocarNoConteudo() {
  if (estreita.matches) recolhido.value = true;
}

/* A tela abre com os blocos subindo em sequência (styles/movimento.css). A marca fica só o tempo da entrada: o que
   aparece depois (uma janela, um recado) tem a passagem dele. O menu e a barra do topo ficam parados. */
const entrando = ref(true);
let fimDaEntrada: number | undefined;
onMounted(() => {
  estreita.addEventListener('change', aoMudarLargura);
  fimDaEntrada = window.setTimeout(() => (entrando.value = false), 1600);
});
onBeforeUnmount(() => {
  window.clearTimeout(fimDaEntrada);
  estreita.removeEventListener('change', aoMudarLargura);
});
</script>

<template>
  <div class="gx-shell" :class="`gx-shell--${fundo}`">
    <a class="gx-shell__pular" href="#gx-conteudo">Ir para o conteúdo</a>

    <div class="gx-shell__topo">
      <TopBarRecicla
        :iniciais="sessao.usuario?.iniciais ?? ''"
        :menu-aberto="!recolhido"
        @menu="recolhido = !recolhido"
        @sair="sair"
      />
    </div>

    <div class="gx-shell__body">
      <SideMenuRecicla
        :ativo="secaoAtiva"
        :explorador="explorador"
        :itens="itensDoMenu"
        :recolhido="recolhido"
        @abrir="recolhido = false"
      />

      <main id="gx-conteudo" class="gx-shell__area" tabindex="-1" @pointerdown="aoTocarNoConteudo">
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
  background-color: var(--rg-sis-pagina);
  /* globals.css aplica esta variável em tudo: trocar aqui troca a letra da área logada inteira */
  --rg-font-family-sans: var(--rg-sis-fonte);
  font-family: var(--rg-sis-fonte);
}

.gx-shell--resumo {
  background-color: var(--rg-sis-resumo-fundo);
}

/* WCAG 2.4.1: atalho para quem navega pelo teclado */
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

/* A barra fica presa no topo e o menu logo abaixo dela, na altura da janela (16/11/2026): só o conteúdo rola. */
.gx-shell__topo {
  position: sticky;
  top: 0;
  z-index: 30;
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
}

.gx-shell__content {
  display: flex;
  flex-direction: column;
  gap: var(--rg-space-4);
  width: 100%;
  min-width: 0;
  padding: var(--rg-space-4) var(--rg-space-4) var(--rg-space-10);
}

/* tela pequena: a trilha guarda o lugar do menu, que abre por cima do conteúdo */
@media (max-width: 1023px) {
  .gx-shell__body {
    padding-left: 72px;
  }

  .gx-shell__body :deep(.gx-menu--trilha) {
    margin-left: -72px;
  }
}

@media (max-width: 720px) {
  .gx-shell__body {
    padding-left: 56px;
  }

  .gx-shell__body :deep(.gx-menu--trilha) {
    width: 56px;
    margin-left: -56px;
    padding-inline: 0;
  }

  .gx-shell__content {
    padding: var(--rg-space-3) var(--rg-space-3) var(--rg-space-8);
  }
}
</style>
