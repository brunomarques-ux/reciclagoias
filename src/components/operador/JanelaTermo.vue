<script setup lang="ts">
/**
 * Janela do termo de autodeclaração e responsabilidade: a última etapa antes de o cadastro ir para a análise.
 *
 * Pedida pela SEMAD (reuniões de 09 e 16/12/2026): ao finalizar, a pessoa lê o termo, marca que concorda e confirma.
 * Sem concordar, o cadastro não vai. Não se usa "assinar" nem se pede para digitar uma palavra.
 *
 * Ela ocupa o lugar de duas peças: a caixinha de declaração que ficava na revisão e a janela "Enviar o cadastro para
 * análise?". Assim o envio continua com uma confirmação só.
 *
 * - O termo rola dentro da janela; a caixinha e os botões ficam sempre à vista.
 * - O botão de enviar não nasce apagado: clicado sem a caixinha marcada, a mensagem diz o que falta.
 * - Com `aceitoEm`, a janela é só leitura: é como a pessoa relê, depois, o que aceitou, e como o Admin lê.
 *
 * Para o desenvolvimento: com o aceite, o sistema guarda a conta, o CPF vinculado, o e-mail, o IP, a data e a hora
 * (reunião de 16/12) e a versão do texto (`termo.versao`).
 */
import { onBeforeUnmount, onMounted, ref } from 'vue';

import { useJanela } from '@/composables/useJanela';
import type { TermoDoOperador } from '@/data/mocks/termo-operador';

defineProps<{
  termo: TermoDoOperador;
  /** O cadastro devolvido e corrigido volta para a análise: só muda o nome do botão. */
  reenvio?: boolean;
  /** Data do aceite: a janela abre só para leitura. */
  aceitoEm?: string | null;
}>();
const emit = defineEmits<{ (e: 'fechar'): void; (e: 'aceitar'): void }>();

const { janela, teclas } = useJanela(() => emit('fechar'));

const concordo = ref(false);
const falta = ref(false);
const caixa = ref<HTMLInputElement | null>(null);

function marcar() {
  concordo.value = !concordo.value;
  falta.value = false;
}
function confirmar() {
  if (concordo.value) emit('aceitar');
  else {
    falta.value = true;
    caixa.value?.focus();
  }
}

/* A sombra no pé do texto avisa que o termo continua; some quando a leitura chega ao fim. */
const texto = ref<HTMLElement | null>(null);
const continua = ref(false);
function medir() {
  const el = texto.value;
  if (el) continua.value = el.scrollHeight - el.clientHeight - el.scrollTop > 8;
}
let vigia: ResizeObserver | null = null;
onMounted(() => {
  vigia = new ResizeObserver(medir);
  if (texto.value) vigia.observe(texto.value);
});
onBeforeUnmount(() => vigia?.disconnect());
</script>

<template>
  <div class="vj-veu" @mousedown.self="emit('fechar')">
    <div ref="janela" class="vj jt" role="dialog" aria-modal="true" aria-labelledby="jt-titulo" tabindex="-1" @keydown="teclas">
      <header class="vj__topo">
        <div>
          <h2 id="jt-titulo" class="vj__titulo">{{ termo.titulo }}</h2>
          <p class="vj__sub">{{ termo.publico }}</p>
        </div>
        <button type="button" class="vj__fechar" aria-label="Fechar a janela" @click="emit('fechar')">
          <v-icon icon="mdi-close" size="20" aria-hidden="true" />
        </button>
      </header>

      <div class="jt__leitura" :class="{ 'jt__leitura--continua': continua }">
        <div ref="texto" class="jt__texto" role="region" aria-label="Texto do termo" tabindex="0" @scroll.passive="medir">
          <p>{{ termo.abertura }}</p>
          <ol>
            <li v-for="item in termo.itens" :key="item">{{ item }}</li>
          </ol>
          <p>{{ termo.fecho }}</p>
        </div>
      </div>

      <template v-if="aceitoEm">
        <p class="vj-faixa vj-faixa--ok jt__aceito">
          <v-icon icon="mdi-check-circle-outline" size="18" aria-hidden="true" />Aceito em {{ aceitoEm }}
        </p>
        <footer class="vj__rodape">
          <button type="button" class="vj-botao vj-botao--contorno" @click="emit('fechar')">Fechar</button>
        </footer>
      </template>

      <template v-else>
        <div class="jt__aceite">
          <label class="jt__caixa" :class="{ 'jt__caixa--marcada': concordo, 'jt__caixa--falta': falta }">
            <input
              ref="caixa"
              type="checkbox"
              :checked="concordo"
              :aria-invalid="falta || undefined"
              aria-describedby="jt-falta"
              @change="marcar"
            />
            <span>Li e concordo com os termos.</span>
          </label>
          <p id="jt-falta" class="jt__falta" role="alert">
            <template v-if="falta">Para enviar o cadastro, marque que leu e concorda com os termos.</template>
          </p>
        </div>
        <footer class="vj__rodape">
          <button type="button" class="vj-botao vj-botao--contorno" @click="emit('fechar')">Voltar e revisar</button>
          <button type="button" class="vj-botao vj-botao--cheio" @click="confirmar">
            {{ reenvio ? 'Reenviar para pré-análise' : 'Enviar para pré-análise' }}
          </button>
        </footer>
      </template>
    </div>
  </div>
</template>

<style scoped>
.jt {
  gap: 20px;
  width: min(760px, 100%);
  max-height: min(860px, 100%);
  overflow: hidden;
}

.jt > * {
  flex: none;
}

.jt > .jt__leitura {
  position: relative;
  display: flex;
  flex: 0 1 auto;
  min-height: 0;
  overflow: hidden;
  border: 1px solid var(--rg-color-border-subtle);
  border-radius: 12px;
  background: var(--rg-color-surface-muted);
}

.jt__leitura::after {
  content: '';
  position: absolute;
  inset: auto 0 0;
  height: 56px;
  background: linear-gradient(to top, var(--rg-color-surface-muted), transparent);
  opacity: 0;
  pointer-events: none;
  transition: opacity var(--rg-motion-duration-fast) var(--rg-motion-ease-standard);
}

.jt__leitura--continua::after {
  opacity: 1;
}

.jt__texto {
  flex: 1;
  padding: 20px 24px;
  overflow-y: auto;
  border-radius: 12px;
  font-size: 15px;
  line-height: 24px;
  color: var(--rg-color-text-primary);
  scrollbar-width: thin;
}

.jt__texto:focus-visible {
  outline: 2px solid var(--rg-color-action-primary);
  outline-offset: -2px;
}

.jt__texto p {
  margin: 0;
}

.jt__texto ol {
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin: 16px 0;
  padding: 0;
  list-style: none;
  counter-reset: item;
}

.jt__texto li {
  display: grid;
  grid-template-columns: 32px minmax(0, 1fr);
  counter-increment: item;
}

.jt__texto li::before {
  content: counter(item, upper-roman);
  font-weight: 600;
  color: var(--rg-color-text-brand);
}

.jt__caixa {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 52px;
  padding: 12px 16px;
  border: 1px solid var(--rg-primitive-neutral-500);
  border-radius: 10px;
  font-size: 15px;
  line-height: 22px;
  font-weight: 600;
  color: var(--rg-color-text-primary);
  cursor: pointer;
  transition:
    background-color var(--rg-motion-duration-fast) var(--rg-motion-ease-standard),
    border-color var(--rg-motion-duration-fast) var(--rg-motion-ease-standard);
}

.jt__caixa:hover {
  background: var(--rg-color-surface-subtle);
}

.jt__caixa.jt__caixa--marcada {
  border-color: var(--rg-color-action-primary);
  background: var(--rg-color-surface-brand);
}

.jt__caixa.jt__caixa--falta {
  border-color: var(--rg-color-feedback-danger);
}

.jt__caixa input {
  flex: none;
  width: 20px;
  height: 20px;
  margin: 0;
  accent-color: var(--rg-color-action-primary);
  cursor: pointer;
}

.jt__caixa:has(input:focus-visible) {
  outline: 2px solid var(--rg-color-action-primary);
  outline-offset: 2px;
}

.jt__caixa--falta:has(input:focus-visible) {
  outline-color: var(--rg-color-feedback-danger);
}

.jt__caixa input:focus-visible {
  outline: none;
}

.jt__falta {
  margin: 0;
  font-size: 13px;
  line-height: 18px;
  font-weight: 500;
  color: var(--rg-primitive-red-700);
}

.jt__falta:not(:empty) {
  margin-top: 6px;
}

.jt__aceito {
  margin: 0;
}

@media (max-width: 720px) {
  .jt {
    gap: 16px;
    width: 100%;
    max-height: 96dvh;
  }

  .jt__texto {
    padding: 16px;
  }

  .jt__texto li {
    grid-template-columns: 28px minmax(0, 1fr);
  }
}

/* Tela baixa (celular deitado, zoom alto): a janela inteira rola, para o termo não virar uma fresta. */
@media (max-height: 560px) {
  .jt {
    overflow-y: auto;
  }

  .jt > .jt__leitura {
    flex: none;
  }
}
</style>
