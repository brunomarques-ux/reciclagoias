<script setup lang="ts">
/**
 * Janela "Vincular Nota Fiscal" por dentro do relatório: uma nota por vez, salva na hora, sem bloqueio. Desenho
 * aprovado em 15/12/2026, a partir da reunião de 14/12 com a Sarah (Figma 6776:3093, L5 e L6).
 *
 * O que acontece com a chave digitada:
 *   já cadastrada pela pessoa       entra na lista, com o aviso se outro perfil também cadastrou;
 *   ainda não cadastrada            a mensagem embaixo do campo oferece Cadastrar nota, que cadastra e já vincula;
 *   não cadastrada, mas de outro    a mesma mensagem, em vermelho, dizendo onde ela já está;
 *   já está neste relatório, ou em outro da própria pessoa: erro no campo [leitura nossa, a confirmar].
 *
 * O X desfaz o vínculo na hora, com 5 segundos para voltar atrás na própria linha.
 */
import { computed, nextTick, ref } from 'vue';

import { useJanela } from '@/composables/useJanela';
import { useRetiradas } from '@/composables/useRetiradas';
import { ONDE_JA_FOI, chaveEmGrupos, type NotaDoVerificador, type OrigemDoAviso } from '@/data/mocks/verificador';
import { useVerificadorStore } from '@/stores/verificador';
import VxNotaDaLista from './VxNotaDaLista.vue';

const props = defineProps<{ relatorioId: string }>();
const emit = defineEmits<{ (e: 'fechar'): void }>();

const store = useVerificadorStore();

/* ---------- a lista: a última que entrou fica em cima; a retirada guarda o lugar enquanto conta ---------- */

const ordem = ref(store.notas.filter((n) => n.relatorioId === props.relatorioId).map((n) => n.id));
const { retiradas, retirar, desfazer, pausar, acabarTodas, total } = useRetiradas(
  (id) => (ordem.value = ordem.value.filter((x) => x !== id)),
);
const linhas = computed(() =>
  ordem.value.map((id) => store.notas.find((n) => n.id === id)).filter((n): n is NotaDoVerificador => !!n),
);
const vinculadas = computed(() => linhas.value.filter((n) => !retiradas[n.id]));
const comAviso = computed(() => vinculadas.value.filter((n) => n.aviso).length);
const recem = ref<string | null>(null);

function entrar(id: string) {
  ordem.value = [id, ...ordem.value.filter((x) => x !== id)];
  recem.value = id;
}
function desvincular(id: string) {
  store.desvincular(id);
  retirar(id);
}
function voltarAtras(id: string) {
  store.vincular([id], props.relatorioId);
  desfazer(id);
}

/* ---------- o campo ---------- */

type Retorno =
  | { tipo: 'erro'; texto: string }
  | { tipo: 'cadastrar'; aviso: OrigemDoAviso | null }
  | { tipo: 'feito'; texto: string };

const campo = ref<HTMLInputElement | null>(null);
const digitado = ref('');
const retorno = ref<Retorno | null>(null);
const chave = computed(() => digitado.value.replace(/\D/g, ''));
const pronta = computed(() => chave.value.length === 44);

function aoDigitar(ev: Event) {
  const entrada = ev.target as HTMLInputElement;
  digitado.value = chaveEmGrupos(entrada.value.replace(/\D/g, '').slice(0, 44));
  entrada.value = digitado.value;
  retorno.value = null;
}
function limparCampo(texto: string) {
  digitado.value = '';
  retorno.value = { tipo: 'feito', texto };
  void nextTick(() => campo.value?.focus());
}
function vincular() {
  if (!pronta.value) return;
  const s = store.situacaoDoVinculo(chave.value, props.relatorioId);
  if (s.tipo === 'pronta') {
    store.vincular([s.nota.id], props.relatorioId);
    desfazer(s.nota.id);
    entrar(s.nota.id);
    limparCampo('Nota vinculada a este relatório.');
  } else if (s.tipo === 'neste') retorno.value = { tipo: 'erro', texto: 'Esta nota já está vinculada a este relatório.' };
  else if (s.tipo === 'outro') retorno.value = { tipo: 'erro', texto: 'Esta nota já está vinculada a outro relatório seu.' };
  else retorno.value = { tipo: 'cadastrar', aviso: s.aviso };
}
function cadastrar() {
  const nota = store.cadastrarEVincular(chave.value, props.relatorioId);
  entrar(nota.id);
  limparCampo('Nota cadastrada e vinculada a este relatório.');
}

function fechar() {
  acabarTodas();
  emit('fechar');
}
const { janela, teclas } = useJanela(fechar, 'input');
</script>

<template>
  <div class="vj-veu" @mousedown.self="fechar">
    <div ref="janela" class="vj vj--menor" role="dialog" aria-modal="true" aria-labelledby="vj-uma-titulo" tabindex="-1" @keydown="teclas">
      <header class="vj__topo">
        <h2 id="vj-uma-titulo" class="vj__titulo">Vincular Nota Fiscal</h2>
        <button type="button" class="vj__fechar" aria-label="Fechar a janela" @click="fechar">
          <v-icon icon="mdi-close" size="20" aria-hidden="true" />
        </button>
      </header>

      <div class="vj__area">
        <form class="vu-linha" @submit.prevent="vincular">
          <label class="vj-campo">
            <span class="vj-campo__rotulo">Chave de acesso</span>
            <input
              ref="campo"
              :value="digitado"
              type="text"
              inputmode="numeric"
              autocomplete="off"
              placeholder="Digite os 44 números"
              :aria-invalid="retorno?.tipo === 'erro' || undefined"
              aria-describedby="vu-retorno"
              @input="aoDigitar"
            />
          </label>
          <button type="submit" class="vj-botao vj-botao--cheio vu-vincular" :disabled="!pronta || retorno?.tipo === 'cadastrar'">
            Vincular
          </button>
        </form>

        <div id="vu-retorno" role="status">
          <Transition name="rg-abre">
            <div v-if="retorno">
              <div class="vu-respiro">
                <p v-if="retorno.tipo === 'erro'" class="vu-erro">{{ retorno.texto }}</p>
                <p v-else-if="retorno.tipo === 'feito'" class="vj-faixa vj-faixa--ok">
                  <v-icon icon="mdi-check-circle-outline" size="18" aria-hidden="true" />{{ retorno.texto }}
                </p>
                <div v-else class="vj-faixa vj-faixa--com-botao" :class="retorno.aviso ? 'vj-faixa--perigo' : 'vj-faixa--neutra'">
                  <v-icon icon="mdi-information-outline" size="18" aria-hidden="true" />
                  <span v-if="retorno.aviso"
                    >Esta nota ainda não está cadastrada por você e já foi cadastrada {{ ONDE_JA_FOI[retorno.aviso] }}. Ao
                    vincular, o relatório pode ficar não conforme por colidência.</span
                  >
                  <span v-else>Esta nota ainda não está cadastrada por você.</span>
                  <button type="button" class="vj-botao vj-botao--marca" @click="cadastrar">Cadastrar nota</button>
                </div>
              </div>
            </div>
          </Transition>
        </div>
      </div>

      <section class="vu-notas" aria-labelledby="vj-uma-notas">
        <h3 id="vj-uma-notas" class="vj__lista-topo">
          Notas vinculadas
          <span :key="vinculadas.length" class="vj__conta rg-surge">{{ vinculadas.length }}</span>
        </h3>

        <Transition name="rg-abre">
          <div v-if="comAviso">
            <p class="vj-faixa vj-faixa--perigo vu-faixa">
              <v-icon icon="mdi-information-outline" size="18" aria-hidden="true" />
              <span
                >{{ comAviso }} {{ comAviso === 1 ? 'nota já cadastrada' : 'notas já cadastradas' }} por outro usuário. O
                relatório pode ficar não conforme por colidência.</span
              >
            </p>
          </div>
        </Transition>

        <TransitionGroup v-if="linhas.length" tag="ul" name="rg-linha" class="vj__lista">
          <VxNotaDaLista
            v-for="n in linhas"
            :key="n.id"
            :class="{ 'rg-acende': recem === n.id && !n.aviso }"
            :nota="n"
            :falta="retiradas[n.id]?.falta"
            :total="total"
            acao="Desvincular"
            retirada="Retirada do relatório"
            @retirar="desvincular(n.id)"
            @desfazer="voltarAtras(n.id)"
            @pausar="pausar(n.id, $event)"
          />
        </TransitionGroup>
        <div v-else class="vj__lista rg-aparece"><p class="vj__vazia">Nenhuma nota vinculada</p></div>
      </section>

      <footer class="vj__rodape">
        <button type="button" class="vj-botao vj-botao--contorno" @click="fechar">Voltar para notas</button>
      </footer>
    </div>
  </div>
</template>

<style scoped>
.vu-linha {
  display: flex;
  align-items: flex-end;
  gap: 12px;
}

.vu-linha .vj-campo {
  flex: 1;
}

.vu-vincular {
  height: 44px;
}

.vu-respiro {
  padding-top: 12px;
}

.vu-respiro p {
  margin: 0;
}

.vu-erro {
  font-size: 13px;
  line-height: 18px;
  font-weight: 500;
  color: var(--rg-primitive-red-700);
}

.vu-notas {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: 0;
}

.vu-faixa {
  margin: 0;
  padding-block: 10px;
}

.vu-notas .vj__lista {
  max-height: min(344px, 42vh);
}

@media (max-width: 560px) {
  .vu-linha {
    flex-direction: column;
    align-items: stretch;
  }
}
</style>
