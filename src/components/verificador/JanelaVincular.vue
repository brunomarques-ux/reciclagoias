<script setup lang="ts">
/**
 * Janela "Vincular Nota Fiscal" para várias notas, aberta pela listagem. Desenho aprovado em 15/12/2026, a partir da
 * reunião de 14/12 com a Sarah (Figma 6776:3093, L4).
 *
 *   à esquerda   o relatório de destino: só os dois campos que a pessoa preenche. O ano vem travado no sistema, então
 *                aqui é informação, não campo; e o aviso do que acontece ao vincular fica junto do relatório;
 *   à direita    todas as notas escolhidas, uma por linha, as com aviso primeiro. Só a lista rola.
 *
 * O X tira a nota com 5 segundos para desfazer, na própria linha. A nota retirada só sai da seleção da listagem quando
 * o tempo acaba, a janela fecha ou o vínculo é feito. Avisa, não bloqueia.
 *
 * Ordem de entrada, para guiar o olho: o relatório de destino, as notas com aviso, o alerta e depois as outras notas.
 */
import { computed, ref } from 'vue';

import { useJanela } from '@/composables/useJanela';
import { useRetiradas } from '@/composables/useRetiradas';
import { GESTORAS, type NotaDoVerificador } from '@/data/mocks/verificador';
import { useVerificadorStore } from '@/stores/verificador';
import VxNotaDaLista from './VxNotaDaLista.vue';

const props = defineProps<{ notas: NotaDoVerificador[] }>();
const emit = defineEmits<{
  (e: 'fechar'): void;
  (e: 'retirar', id: string): void;
  (e: 'vincular', relatorioId: string): void;
}>();

const store = useVerificadorStore();
const gestora = ref('');
const relatorio = ref('');
const relatoriosDaGestora = computed(() => store.relatorios.filter((r) => r.gestora.cnpj === gestora.value));

const { retiradas, retirar, desfazer, pausar, acabarTodas, total } = useRetiradas((id) => emit('retirar', id));

/** As com aviso em cima; dentro de cada grupo, a ordem da listagem. */
const emOrdem = computed(() => [...props.notas].sort((a, b) => Number(!!b.aviso) - Number(!!a.aviso)));
const naLista = computed(() => props.notas.filter((n) => !retiradas[n.id]));
const comAviso = computed(() => naLista.value.filter((n) => n.aviso).length);
const rotuloDoBotao = computed(() => {
  const n = naLista.value.length;
  return n ? `Vincular ${n} ${n === 1 ? 'nota' : 'notas'}` : 'Vincular';
});

function fechar() {
  acabarTodas();
  emit('fechar');
}
function vincular() {
  acabarTodas();
  emit('vincular', relatorio.value);
}

const { janela, teclas } = useJanela(fechar, 'select');
</script>

<template>
  <div class="vj-veu" @mousedown.self="fechar">
    <div ref="janela" class="vj" role="dialog" aria-modal="true" aria-labelledby="vj-massa-titulo" tabindex="-1" @keydown="teclas">
      <header class="vj__topo">
        <div>
          <h2 id="vj-massa-titulo" class="vj__titulo">Vincular Nota Fiscal</h2>
          <p class="vj__sub">Escolha o relatório e confira as notas antes de vincular.</p>
        </div>
        <button type="button" class="vj__fechar" aria-label="Fechar a janela" @click="fechar">
          <v-icon icon="mdi-close" size="20" aria-hidden="true" />
        </button>
      </header>

      <div class="vm-corpo">
        <section class="vj__area vm-destino" aria-labelledby="vj-massa-destino">
          <header class="vm-destino__topo">
            <span class="vm-destino__icone" aria-hidden="true"><v-icon icon="mdi-link-variant" size="18" /></span>
            <div>
              <h3 id="vj-massa-destino" class="vm-destino__titulo">Relatório de destino</h3>
              <p class="vm-destino__ano">Ano de exercício 2026</p>
            </div>
          </header>

          <label class="vj-campo">
            <span class="vj-campo__rotulo">Entidade Gestora</span>
            <select v-model="gestora" @change="relatorio = ''">
              <option value="" disabled>Escolha a entidade gestora</option>
              <option v-for="g in GESTORAS" :key="g.cnpj" :value="g.cnpj">{{ g.nomeFantasia }}</option>
            </select>
          </label>

          <label class="vj-campo">
            <span class="vj-campo__rotulo">Relatório</span>
            <select v-model="relatorio" :disabled="!gestora">
              <option value="" disabled>{{ gestora ? 'Escolha o relatório' : 'Escolha antes a entidade' }}</option>
              <option v-for="r in relatoriosDaGestora" :key="r.id" :value="r.id">{{ r.titulo }}</option>
            </select>
          </label>

          <div class="vm-destino__aviso" role="status">
            <Transition name="rg-abre">
              <div v-if="comAviso">
                <div class="vj-faixa vj-faixa--perigo vm-aviso rg-surge" style="--ordem: 2">
                  <v-icon icon="mdi-information-outline" size="18" aria-hidden="true" />
                  <div>
                    <p class="vm-aviso__forte">
                      {{ comAviso }} {{ comAviso === 1 ? 'nota já cadastrada' : 'notas já cadastradas' }} por outro usuário
                    </p>
                    <p class="vm-aviso__texto">Ao vincular, o relatório pode ficar não conforme por colidência.</p>
                  </div>
                </div>
              </div>
            </Transition>
          </div>
        </section>

        <section class="vm-notas" aria-labelledby="vj-massa-notas">
          <h3 id="vj-massa-notas" class="vj__lista-topo">
            Notas selecionadas
            <span :key="naLista.length" class="vj__conta rg-surge">{{ naLista.length }}</span>
          </h3>
          <TransitionGroup v-if="notas.length" tag="ul" name="rg-linha" class="vj__lista">
            <VxNotaDaLista
              v-for="(n, i) in emOrdem"
              :key="n.id"
              class="rg-entra"
              :style="{ '--ordem': (n.aviso ? 1 : 3) + Math.min(i, 9) * 0.3 }"
              :nota="n"
              :falta="retiradas[n.id]?.falta"
              :total="total"
              acao="Tirar da lista"
              retirada="Retirada da lista"
              @retirar="retirar(n.id)"
              @desfazer="desfazer(n.id)"
              @pausar="pausar(n.id, $event)"
            />
          </TransitionGroup>
          <div v-else class="vj__lista rg-aparece">
            <p class="vj__vazia">
              <v-icon icon="mdi-receipt-text-outline" size="32" aria-hidden="true" />
              <strong>Nenhuma nota na lista</strong>
              <span>Volte para a listagem e selecione as notas que quer vincular.</span>
            </p>
          </div>
        </section>
      </div>

      <footer class="vj__rodape">
        <button type="button" class="vj-botao vj-botao--contorno" @click="fechar">Voltar para notas</button>
        <button type="button" class="vj-botao vj-botao--cheio" :disabled="!relatorio || !naLista.length" @click="vincular">
          {{ rotuloDoBotao }}
        </button>
      </footer>
    </div>
  </div>
</template>

<style scoped>
.vm-corpo {
  display: grid;
  grid-template-columns: 308px minmax(0, 1fr);
  gap: 24px;
  height: 412px;
  min-height: 0;
}

.vm-destino {
  gap: 16px;
}

.vm-destino__topo {
  display: flex;
  align-items: center;
  gap: 10px;
}

.vm-destino__icone {
  display: grid;
  place-items: center;
  flex: none;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: var(--rg-color-surface-brand);
  color: var(--rg-color-text-brand);
}

.vm-destino__titulo {
  margin: 0;
  font-size: 16px;
  line-height: 22px;
  font-weight: 600;
}

.vm-destino__ano {
  margin: 0;
  font-size: 13px;
  line-height: 18px;
  color: var(--rg-color-text-secondary);
}

.vm-destino__aviso {
  margin-top: auto;
}

.vm-aviso {
  border: 1px solid var(--rg-primitive-red-100);
}

.vm-aviso p {
  margin: 0;
}

.vm-aviso__forte {
  font-weight: 600;
}

.vm-aviso .vm-aviso__texto {
  margin-top: 4px;
  font-size: 13px;
  line-height: 18px;
  font-weight: 400;
}

.vm-notas {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  min-height: 0;
}

.vm-notas .vj__lista {
  flex: 1;
}

@media (max-height: 700px) and (min-width: 901px) {
  .vm-corpo {
    height: max(340px, calc(100vh - 250px));
  }
}

@media (max-width: 900px) {
  .vm-corpo {
    display: flex;
    flex-direction: column;
    height: auto;
  }

  .vm-notas .vj__lista {
    flex: none;
    max-height: 50vh;
  }
}
</style>
