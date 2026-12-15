<script setup lang="ts">
/**
 * Menu de ações da linha (os três pontos do sistema). Abre por clique, navega pelas setas, fecha com Esc, Tab e clique
 * fora, e devolve o foco ao botão. Ao rolar, acompanha o botão; quando o botão sai da tela, fecha.
 *
 * O menu sai da tabela (Teleport): dentro dela, a rolagem horizontal cortava o menu das últimas linhas.
 */
import { nextTick, onBeforeUnmount, ref } from 'vue';

export interface AcaoDaLinha {
  id: string;
  rotulo: string;
  icone: string;
}

defineProps<{ nome: string; acoes: AcaoDaLinha[] }>();
const emit = defineEmits<{ (e: 'escolher', id: string): void }>();

const aberto = ref(false);
const botao = ref<HTMLButtonElement | null>(null);
const menu = ref<HTMLElement | null>(null);
const lugar = ref({ top: '0px', left: '0px' });

function ouvir(liga: boolean) {
  const f = liga ? 'addEventListener' : 'removeEventListener';
  document[f]('pointerdown', fora as EventListener, true);
  window[f]('scroll', aoRolar, true);
  window[f]('resize', aoRolar);
}
function posicionar() {
  const b = botao.value!.getBoundingClientRect();
  const m = menu.value!;
  const cabeEmbaixo = b.bottom + m.offsetHeight + 8 < window.innerHeight;
  lugar.value = {
    top: `${cabeEmbaixo ? b.bottom - 4 : b.top - m.offsetHeight + 4}px`,
    left: `${Math.max(8, Math.min(b.right - m.offsetWidth, window.innerWidth - m.offsetWidth - 8))}px`,
  };
}
function aoRolar() {
  const b = botao.value?.getBoundingClientRect();
  if (!b || !menu.value || b.bottom < 64 || b.top > window.innerHeight) fechar(false);
  else posicionar();
}
function fora(ev: PointerEvent) {
  const alvo = ev.target as Node;
  if (!menu.value?.contains(alvo) && !botao.value?.contains(alvo)) fechar(false);
}

async function abrir() {
  if (aberto.value) return fechar();
  aberto.value = true;
  await nextTick();
  posicionar();
  menu.value?.querySelector<HTMLElement>('[role="menuitem"]')?.focus({ preventScroll: true });
  ouvir(true);
}
function fechar(devolverFoco = true) {
  if (!aberto.value) return;
  aberto.value = false;
  ouvir(false);
  if (devolverFoco) botao.value?.focus();
}
function escolher(id: string) {
  fechar();
  emit('escolher', id);
}
function teclas(ev: KeyboardEvent) {
  const itens = [...menu.value!.querySelectorAll<HTMLElement>('[role="menuitem"]')];
  const i = itens.indexOf(document.activeElement as HTMLElement);
  if (ev.key === 'Escape') {
    ev.preventDefault();
    ev.stopPropagation();
    fechar();
  } else if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
    ev.preventDefault();
    itens[(i + (ev.key === 'ArrowDown' ? 1 : -1) + itens.length) % itens.length]?.focus();
  } else if (ev.key === 'Tab') fechar();
}
onBeforeUnmount(() => ouvir(false));
</script>

<template>
  <button ref="botao" type="button" class="sx-redondo" aria-haspopup="menu" :aria-expanded="aberto" :aria-label="nome" @click="abrir">
    <v-icon icon="mdi-dots-vertical" size="22" aria-hidden="true" />
  </button>
  <Teleport to="body">
    <Transition name="rg-menu">
      <ul v-if="aberto" ref="menu" class="sx-menu sx-menu--solto" role="menu" :aria-label="nome" :style="lugar" @keydown="teclas">
        <li v-for="a in acoes" :key="a.id" role="none">
          <button type="button" role="menuitem" tabindex="-1" class="sx-menu__item" @click="escolher(a.id)">
            <v-icon :icon="a.icone" size="20" aria-hidden="true" />{{ a.rotulo }}
          </button>
        </li>
      </ul>
    </Transition>
  </Teleport>
</template>

<style scoped>
.sx-menu--solto {
  --rg-font-family-sans: var(--rg-sis-fonte);
  position: fixed;
  z-index: 40;
  font-family: var(--rg-sis-fonte);
}
</style>
