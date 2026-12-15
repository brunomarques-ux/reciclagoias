<script setup lang="ts">
/**
 * Menu lateral da área logada, igual ao do sistema (homologação, 04/12/2026; réplica no Figma 6606:2).
 *
 * 256px, itens de 44px, ícone de contorno, o item da tela em verde com a barra na borda e a linha que separa a conta
 * do resto. Um item pode ter subitens (no Admin: Usuários, Documentação e Massas), que abrem no próprio menu.
 *
 * Item sem tela no protótipo fica visível, mas inerte: linkar para rota que não existe é pior do que não linkar.
 *
 * O botão da barra do topo recolhe o menu para a trilha de ícones. Abaixo de 1024px ele já começa recolhido e, aberto,
 * fica por cima do conteúdo. No pé do menu a camada do protótipo põe o atalho do simulador
 * (src/prototipo/fluxos/AtalhoDasJornadas.vue).
 */
import { computed, ref } from 'vue';

import type { ItemMenu } from '@/data/mocks/sessao';
import { useSessaoStore } from '@/stores/sessao';

const props = withDefaults(
  defineProps<{ ativo: string; explorador?: boolean; itens?: ItemMenu[]; recolhido?: boolean }>(),
  { explorador: true, itens: undefined, recolhido: false },
);
const emit = defineEmits<{ (e: 'abrir'): void }>();

const sessao = useSessaoStore();

/** Os itens vêm do perfil: o verificador tem Notas Fiscais onde a gestora tem Planos. */
const ITENS = computed(() => props.itens ?? sessao.menu);

const temAtivo = (item: ItemMenu) => !!item.filhos?.some((f) => f.rotulo === props.ativo);
const abertos = ref<string[]>(ITENS.value.filter(temAtivo).map((i) => i.rotulo));
function alternar(rotulo: string) {
  if (props.recolhido) emit('abrir');
  abertos.value =
    abertos.value.includes(rotulo) && !props.recolhido
      ? abertos.value.filter((r) => r !== rotulo)
      : [...new Set([...abertos.value, rotulo])];
}
</script>

<template>
  <div id="gx-menu" class="gx-menu" :class="{ 'gx-menu--trilha': recolhido }">
    <nav aria-label="Seções do sistema">
      <ul class="gx-menu__lista">
        <li v-for="item in ITENS" :key="item.rotulo" :class="{ 'gx-menu__separado': item.separar }">
          <template v-if="item.filhos">
            <button
              type="button"
              class="gx-menu__item"
              :class="{ 'gx-menu__item--ativo': temAtivo(item) }"
              :aria-expanded="abertos.includes(item.rotulo) && !recolhido"
              :title="item.rotulo"
              @click="alternar(item.rotulo)"
            >
              <v-icon :icon="item.icone" size="20" aria-hidden="true" />
              <span class="gx-menu__rotulo">{{ item.rotulo }}</span>
              <v-icon icon="mdi-chevron-down" size="18" class="gx-menu__seta" aria-hidden="true" />
            </button>
            <div class="gx-menu__sub" :class="{ 'gx-menu__sub--aberto': abertos.includes(item.rotulo) && !recolhido }">
              <ul class="gx-menu__lista">
                <li v-for="f in item.filhos" :key="f.rotulo">
                  <RouterLink
                    v-if="f.rota"
                    :to="f.rota"
                    class="gx-menu__item gx-menu__item--filho"
                    :class="{ 'gx-menu__item--ativo': f.rotulo === ativo }"
                    :aria-current="f.rotulo === ativo ? 'page' : undefined"
                    ><span class="gx-menu__rotulo">{{ f.rotulo }}</span></RouterLink
                  >
                  <span v-else class="gx-menu__item gx-menu__item--filho gx-menu__item--indisponivel" title="Sem tela no protótipo">
                    <span class="gx-menu__rotulo">{{ f.rotulo }}</span>
                  </span>
                </li>
              </ul>
            </div>
          </template>

          <RouterLink
            v-else-if="item.rota"
            :to="item.rota"
            class="gx-menu__item"
            :class="{ 'gx-menu__item--ativo': item.rotulo === ativo }"
            :aria-current="item.rotulo === ativo ? 'page' : undefined"
            :title="item.rotulo"
          >
            <v-icon :icon="item.icone" size="20" aria-hidden="true" />
            <span class="gx-menu__rotulo">{{ item.rotulo }}</span>
          </RouterLink>

          <span
            v-else
            class="gx-menu__item gx-menu__item--indisponivel"
            :class="{ 'gx-menu__item--ativo': item.rotulo === ativo }"
            :title="`${item.rotulo}: sem tela no protótipo`"
          >
            <v-icon :icon="item.icone" size="20" aria-hidden="true" />
            <span class="gx-menu__rotulo">{{ item.rotulo }}</span>
          </span>
        </li>
      </ul>
    </nav>
  </div>
</template>

<style scoped>
.gx-menu {
  position: sticky;
  top: var(--rg-sis-topo-altura); /* a barra do topo fica presa no GestoraShell */
  align-self: flex-start;
  flex-shrink: 0;
  width: var(--rg-sis-menu-largura);
  height: calc(100vh - var(--rg-sis-topo-altura));
  overflow: hidden auto;
  padding: 8px 8px 56px;
  border-right: 1px solid var(--rg-sis-linha);
  background-color: var(--rg-sis-superficie);
  transition: width var(--rg-motion-duration-slow) var(--rg-motion-ease-emphasized);
}

.gx-menu__lista {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.gx-menu__separado {
  margin-bottom: 0;
  padding-bottom: 4px;
  background: linear-gradient(var(--rg-sis-linha), var(--rg-sis-linha)) 22px 100% / calc(100% - 44px) 1px no-repeat;
}

.gx-menu__item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  height: 44px;
  padding: 4px 8px 4px 31px;
  border: none;
  border-radius: 4px;
  background: none;
  font: inherit;
  font-size: 14px;
  line-height: 16px;
  font-weight: 400;
  text-align: left;
  text-decoration: none;
  color: var(--rg-sis-texto-menu);
  cursor: pointer;
}

.gx-menu__item .v-icon {
  flex: none;
  color: rgb(0 0 0 / 0.6);
}

.gx-menu__item--filho {
  height: 40px;
  padding-left: 63px;
}

.gx-menu__item--ativo {
  font-weight: 900;
  color: var(--rg-sis-marca);
}

.gx-menu__item--ativo .v-icon {
  color: var(--rg-sis-marca);
}

.gx-menu__item--ativo::before {
  content: '';
  position: absolute;
  top: 3px;
  left: 0;
  width: 10px;
  height: 38px;
  background: var(--rg-sis-marca);
  animation: gx-marca-cresce var(--rg-motion-duration-slow) var(--rg-motion-ease-decelerate) backwards;
}

@keyframes gx-marca-cresce {
  from {
    transform: scaleY(0);
  }
}

a.gx-menu__item:hover:not(.gx-menu__item--ativo),
button.gx-menu__item:hover {
  background-color: rgb(0 0 0 / 0.04);
}

.gx-menu__item:focus-visible {
  outline: 2px solid var(--rg-sis-marca);
  outline-offset: -2px;
}

.gx-menu__item--indisponivel {
  cursor: default;
  color: var(--rg-sis-texto-apoio);
}

.gx-menu__seta {
  margin-left: auto;
  transition: transform var(--rg-motion-duration-base) var(--rg-motion-ease-standard);
}

.gx-menu__item[aria-expanded='true'] .gx-menu__seta {
  transform: rotate(180deg);
}

.gx-menu__sub {
  display: grid;
  grid-template-rows: 0fr;
  visibility: hidden;
  transition:
    grid-template-rows var(--rg-motion-duration-slow) var(--rg-motion-ease-emphasized),
    visibility 0s var(--rg-motion-duration-slow);
}

.gx-menu__sub > * {
  overflow: hidden;
}

.gx-menu__sub--aberto {
  grid-template-rows: 1fr;
  visibility: visible;
  transition: grid-template-rows var(--rg-motion-duration-slow) var(--rg-motion-ease-emphasized);
}

/* ── trilha de ícones ── */
.gx-menu--trilha {
  width: 72px;
}

.gx-menu--trilha .gx-menu__item {
  padding-left: 18px;
}

.gx-menu--trilha .gx-menu__rotulo,
.gx-menu--trilha .gx-menu__seta {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}

.gx-menu--trilha .gx-menu__item--ativo::before {
  width: 5px;
}

/* aberto em tela pequena: por cima do conteúdo, com a trilha guardando o lugar */
@media (max-width: 1023px) {
  .gx-menu:not(.gx-menu--trilha) {
    position: fixed;
    left: 0;
    z-index: 25;
    box-shadow: 8px 0 24px rgb(0 0 0 / 0.18);
  }
}
</style>
