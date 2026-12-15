<script setup lang="ts">
/**
 * Incluir Relatório: o verificador preenche o relatório da entidade em três etapas.
 *
 * De onde vem cada etapa:
 *   1. Notas Fiscais          igual ao sistema, recriada do vídeo da reunião de 14/12/2026, com o que foi aprovado em
 *                             15/12 (o aviso na tabela e a janela de vínculo). Figma 6776:3093, L5.
 *   2. Documentos Obrigatórios   os três campos são os do manual do verificador, visto no mesmo vídeo.
 *   3. Revisar e Finalizar    ILUSTRATIVA: não vimos esta tela no sistema. Do manual vem só o botão "Finalizar e
 *                             Notificar Entidade". Serve para o caminho ter fim, não para o desenvolvimento copiar.
 */
import { computed, nextTick, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import GestoraShell from '@/components/gestora/GestoraShell.vue';
import JanelaVincularNoRelatorio from '@/components/verificador/JanelaVincularNoRelatorio.vue';
import VxDesfazer from '@/components/verificador/VxDesfazer.vue';
import VxSelo from '@/components/verificador/VxSelo.vue';
import { useRetiradas } from '@/composables/useRetiradas';
import { MATERIAIS, SELO_DA_LISTAGEM, chaveEmGrupos, mensagemNoVinculo } from '@/data/mocks/verificador';
import { useVerificadorStore } from '@/stores/verificador';

const route = useRoute();
const router = useRouter();
const store = useVerificadorStore();

const ETAPAS = [
  { id: 'notas', rotulo: 'Notas Fiscais' },
  { id: 'documentos', rotulo: 'Documentos Obrigatórios' },
  { id: 'revisar', rotulo: 'Revisar e Finalizar' },
] as const;

const id = computed(() => String(route.params.id));
const relatorio = computed(() => store.relatorioPorId(id.value));
const etapa = computed(() => Math.max(0, ETAPAS.findIndex((e) => e.id === route.params.etapa)));
function irPara(i: number) {
  void router.push({ name: 'verificador-relatorio-editar', params: { id: id.value, etapa: ETAPAS[i]!.id } });
}

/* ---------- 1. notas ---------- */

const notas = computed(() => store.notas.filter((n) => n.relatorioId === id.value));
const digitada = ref('');
const buscada = ref('');
/* O X da tabela é o mesmo da janela: desvincula na hora e a própria linha oferece desfazer. */
const { retiradas, retirar: contar, desfazer, pausar, total } = useRetiradas(() => undefined);
/** O foco segue na linha: do X para o Desfazer (pelo teclado) e de volta para o X. */
const focar = (nota: string, botao: string) => void nextTick(() => document.querySelector<HTMLElement>(`[data-nota="${nota}"] ${botao}`)?.focus({ preventScroll: true }));
function desvincular(nota: string, ev: MouseEvent) {
  const peloTeclado = (ev.currentTarget as HTMLElement).matches(':focus-visible');
  store.desvincular(nota);
  contar(nota);
  if (peloTeclado) focar(nota, '.vx-desfazer__botao');
}
function voltarAtras(nota: string) {
  store.vincular([nota], id.value);
  desfazer(nota);
  focar(nota, '.sx-redondo');
}

/** As com aviso primeiro: é o que a pessoa precisa resolver antes de enviar. A retirada guarda o lugar enquanto conta. */
const visiveis = computed(() => {
  const chave = buscada.value.replace(/\D/g, '');
  return store.notas
    .filter((n) => (n.relatorioId === id.value || retiradas[n.id]) && (!chave || n.chave.includes(chave)))
    .sort((a, b) => Number(!!b.aviso) - Number(!!a.aviso));
});
function limpar() {
  digitada.value = '';
  buscada.value = '';
}
const vinculando = ref(false);

/* ---------- 2. documentos ---------- */

const DOCUMENTOS = [
  { id: 'declaracao', rotulo: 'Declaração do Verificador de Resultados', obrigatorio: true, arquivo: 'declaracao-verificador-2026.pdf' },
  { id: 'auditoria', rotulo: 'Declaração de Auditoria de Terceira Parte', obrigatorio: true, arquivo: 'auditoria-terceira-parte-2026.pdf' },
  { id: 'cdf', rotulo: 'Certificado de Destinação Final', obrigatorio: false, arquivo: 'cdf-2026.pdf' },
];
const anexados = computed(() => store.documentosDo(id.value));
const faltam = computed(() => DOCUMENTOS.filter((d) => d.obrigatorio && !anexados.value[d.id]));
const tentou = ref(false);
function salvarDocumentos() {
  tentou.value = true;
  if (!faltam.value.length) irPara(2);
}

/* ---------- 3. revisar ---------- */

const comAviso = computed(() => notas.value.filter((n) => n.aviso).length);
const somaDe = (m: (typeof MATERIAIS)[number]['id']) => notas.value.reduce((t, n) => t + n.massas[m], 0);
function finalizar() {
  store.finalizarRelatorio(id.value);
  void router.push({ path: '/verificador/relatorios', query: { finalizado: relatorio.value?.gestora.nomeFantasia } });
}

watch(etapa, () => window.scrollTo({ top: 0 }));
const ordemDaLinha = (aviso: boolean, i: number) => ({ '--ordem': (aviso ? 1.5 : 3) + Math.min(i, 9) * 0.25 });
</script>

<template>
  <GestoraShell secao-ativa="Relatórios" :explorador="false">
    <template v-if="relatorio">
      <h1 class="sx-titulo rg-entra" style="--ordem: 0">Incluir Relatório</h1>

      <section class="ir-painel rg-entra" style="--ordem: 0.5" :aria-label="`Relatório de ${relatorio.gestora.nomeFantasia}`">
        <ol class="ir-etapas" aria-label="Etapas do relatório">
          <li v-for="(e, i) in ETAPAS" :key="e.id" :class="{ 'ir-etapa--atual': i === etapa, 'ir-etapa--feita': i < etapa }" :aria-current="i === etapa ? 'step' : undefined">
            <component :is="i < etapa ? 'button' : 'span'" :type="i < etapa ? 'button' : undefined" class="ir-etapa" @click="i < etapa && irPara(i)">
              <span class="ir-etapa__numero" aria-hidden="true">
                <v-icon v-if="i === etapa" icon="mdi-pencil" size="16" />
                <v-icon v-else-if="i < etapa" icon="mdi-check" size="16" />
                <template v-else>{{ i + 1 }}</template>
              </span>
              <span>{{ e.rotulo }}</span>
            </component>
          </li>
        </ol>

        <div :key="etapa" class="ir-corpo">
          <label class="sx-campo ir-plano rg-entra" style="--ordem: 1">
            <input :value="relatorio.plano" type="text" disabled placeholder=" " />
            <span class="sx-campo__rotulo">Plano Vinculado</span>
          </label>

          <!-- 1 -->
          <template v-if="etapa === 0">
            <form class="ir-busca rg-entra" style="--ordem: 4" @submit.prevent="buscada = digitada">
              <label class="ir-busca__campo">
                <span>Notas Fiscais:</span>
                <input v-model="digitada" type="text" inputmode="numeric" autocomplete="off" placeholder="Digite a Chave de Acesso para pesquisar" />
              </label>
              <button type="submit" class="sx-botao sx-botao--cheio"><v-icon icon="mdi-magnify" size="18" aria-hidden="true" />Buscar Nota</button>
              <button type="button" class="sx-botao sx-botao--contorno" @click="limpar"><v-icon icon="mdi-broom" size="18" aria-hidden="true" />Limpar</button>
              <button type="button" class="sx-botao sx-botao--contorno" @click="vinculando = true">
                <v-icon icon="mdi-link-variant" size="18" aria-hidden="true" />Vincular Nota
              </button>
            </form>

            <div class="sx-rolagem">
              <table class="sx-tabela">
                <caption class="sx-oculto">Notas fiscais vinculadas a este relatório</caption>
                <thead>
                  <tr>
                    <th scope="col" class="sx-esq">Chave de acesso</th>
                    <th v-for="m in MATERIAIS" :key="m.id" scope="col">{{ m.rotulo }}</th>
                    <th scope="col">Documentos</th>
                    <th scope="col">Ações</th>
                  </tr>
                </thead>
                <TransitionGroup tag="tbody" name="rg-linha">
                  <tr v-if="!visiveis.length" key="vazia">
                    <td colspan="8" class="sx-tabela__vazia">{{ notas.length ? 'Nenhuma nota com essa chave neste relatório' : 'Não há dados a serem exibidos' }}</td>
                  </tr>
                  <tr
                    v-for="(n, i) in visiveis"
                    :key="n.id"
                    :data-nota="n.id"
                    class="rg-entra"
                    :class="{ 'ir-linha--aviso': n.aviso && !retiradas[n.id], 'ir-linha--fora': retiradas[n.id] }"
                    :style="ordemDaLinha(!!n.aviso, i)"
                    @mouseenter="pausar(n.id, true)"
                    @mouseleave="pausar(n.id, false)"
                    @focusin="pausar(n.id, true)"
                    @focusout="pausar(n.id, false)"
                  >
                    <td class="sx-esq ir-chave">
                      <span v-if="n.aviso && !retiradas[n.id]" class="ir-linha__barra rg-barra" aria-hidden="true" />
                      <span class="sx-chave">{{ chaveEmGrupos(n.chave) }}</span>
                      <VxSelo v-if="n.aviso && !retiradas[n.id]" class="ir-linha__selo rg-surge" :texto="SELO_DA_LISTAGEM[n.aviso]" :mensagem="mensagemNoVinculo(n.aviso)" />
                    </td>
                    <td v-if="retiradas[n.id]" colspan="7">
                      <span class="ir-desfazer rg-aparece">
                        Retirada do relatório
                        <VxDesfazer :falta="retiradas[n.id]!.falta" :total="total" :nota="`de final ${n.chave.slice(-4)}`" @desfazer="voltarAtras(n.id)" />
                      </span>
                    </td>
                    <template v-else>
                    <td v-for="m in MATERIAIS" :key="m.id">{{ n.massas[m.id] }}</td>
                    <td>
                      <span v-if="n.cdf || n.mtr" class="ir-docs">
                        <v-icon v-if="n.cdf" icon="mdi-file-certificate-outline" size="20" :title="`CDF: ${n.cdf}`" :aria-label="`CDF: ${n.cdf}`" />
                        <v-icon v-if="n.mtr" icon="mdi-truck-outline" size="20" :title="`MTR: ${n.mtr}`" :aria-label="`MTR: ${n.mtr}`" />
                      </span>
                      <template v-else>-</template>
                    </td>
                    <td>
                      <button type="button" class="sx-redondo" title="Desvincular" :aria-label="`Desvincular a nota ${chaveEmGrupos(n.chave)}`" @click="desvincular(n.id, $event)">
                        <v-icon icon="mdi-close" size="20" aria-hidden="true" />
                      </button>
                    </td>
                    </template>
                  </tr>
                </TransitionGroup>
              </table>
            </div>

            <div class="ir-acoes rg-entra" style="--ordem: 6">
              <button type="button" class="sx-botao sx-botao--contorno" @click="router.push('/verificador/relatorios')">
                <v-icon icon="mdi-cancel" size="18" aria-hidden="true" />Cancelar
              </button>
              <button type="button" class="sx-botao sx-botao--cheio" @click="irPara(1)">
                Continuar<v-icon icon="mdi-arrow-right" size="18" aria-hidden="true" />
              </button>
            </div>
          </template>

          <!-- 2 -->
          <template v-else-if="etapa === 1">
            <ul class="ir-documentos">
              <li v-for="(d, i) in DOCUMENTOS" :key="d.id" class="rg-entra" :style="{ '--ordem': 1.5 + i * 0.6 }">
                <span class="ir-doc" :class="{ 'ir-doc--erro': tentou && d.obrigatorio && !anexados[d.id] }">
                  <v-icon icon="mdi-paperclip" size="22" aria-hidden="true" class="ir-doc__clipe" />
                  <span class="ir-doc__texto">
                    <span class="ir-doc__rotulo">{{ d.rotulo }}{{ d.obrigatorio ? ' *' : '' }}</span>
                    <span :key="anexados[d.id] ?? ''" class="rg-aparece">{{ anexados[d.id] ?? 'Nenhum arquivo anexado' }}</span>
                  </span>
                  <button
                    v-if="anexados[d.id]"
                    type="button"
                    class="sx-redondo"
                    :aria-label="`Tirar ${d.rotulo}`"
                    @click="store.anexarAoRelatorio(id, d.id, null)"
                  >
                    <v-icon icon="mdi-close" size="20" aria-hidden="true" />
                  </button>
                  <button v-else type="button" class="sx-botao sx-botao--contorno" :aria-label="`Anexar ${d.rotulo}`" @click="store.anexarAoRelatorio(id, d.id, d.arquivo)">
                    Anexar
                  </button>
                </span>
                <span class="ir-doc__ajuda" :role="tentou && d.obrigatorio && !anexados[d.id] ? 'alert' : undefined">
                  {{ tentou && d.obrigatorio && !anexados[d.id] ? 'Anexe este documento para continuar' : 'Tamanho máximo por arquivo: 10 MB' }}
                </span>
              </li>
            </ul>
            <div class="ir-acoes ir-acoes--pontas rg-entra" style="--ordem: 4">
              <button type="button" class="sx-botao sx-botao--contorno" @click="irPara(0)"><v-icon icon="mdi-arrow-left" size="18" aria-hidden="true" />Voltar</button>
              <button type="button" class="sx-botao sx-botao--cheio" @click="salvarDocumentos"><v-icon icon="mdi-content-save-outline" size="18" aria-hidden="true" />Salvar e continuar</button>
            </div>
          </template>

          <!-- 3 -->
          <template v-else>
            <p v-if="comAviso" class="ir-alerta rg-entra" style="--ordem: 1.5">
              <v-icon icon="mdi-alert-outline" size="22" aria-hidden="true" />
              <span
                ><strong>{{ comAviso }} {{ comAviso === 1 ? 'nota já cadastrada' : 'notas já cadastradas' }} por outro usuário.</strong> O relatório pode
                ficar não conforme por colidência.</span
              >
              <button type="button" class="sx-botao sx-botao--perigo" @click="irPara(0)">Ver notas</button>
            </p>
            <dl class="ir-resumo rg-entra" style="--ordem: 2.5">
              <div><dt>Entidade Gestora</dt><dd>{{ relatorio.gestora.nomeFantasia }}</dd></div>
              <div><dt>Notas vinculadas</dt><dd>{{ notas.length }}</dd></div>
              <div v-for="m in MATERIAIS" :key="m.id"><dt>Massa ({{ m.rotulo }})</dt><dd>{{ somaDe(m.id) }}</dd></div>
              <div v-for="d in DOCUMENTOS" :key="d.id"><dt>{{ d.rotulo }}</dt><dd>{{ anexados[d.id] ?? 'Não anexado' }}</dd></div>
            </dl>
            <p v-if="faltam.length || !notas.length" id="ir-falta" class="ir-falta rg-entra" style="--ordem: 3">
              Para finalizar, falta {{ notas.length ? 'anexar: ' + faltam.map((d) => d.rotulo).join(' e ') : 'vincular pelo menos uma nota' }}.
            </p>
            <div class="ir-acoes ir-acoes--pontas rg-entra" style="--ordem: 4">
              <button type="button" class="sx-botao sx-botao--contorno" @click="irPara(1)"><v-icon icon="mdi-arrow-left" size="18" aria-hidden="true" />Voltar</button>
              <button type="button" class="sx-botao sx-botao--cheio" :disabled="!notas.length || !!faltam.length" :aria-describedby="faltam.length || !notas.length ? 'ir-falta' : undefined" @click="finalizar">
                <v-icon icon="mdi-check-circle-outline" size="18" aria-hidden="true" />Finalizar e Notificar Entidade
              </button>
            </div>
          </template>
        </div>
      </section>

      <Transition name="rg-janela">
        <JanelaVincularNoRelatorio v-if="vinculando" :relatorio-id="id" @fechar="vinculando = false" />
      </Transition>
    </template>

    <section v-else class="sx-painel">
      <h1 class="sx-titulo">Relatório não encontrado</h1>
      <RouterLink to="/verificador/relatorios">Ver os relatórios</RouterLink>
    </section>
  </GestoraShell>
</template>

<style scoped>
.ir-painel {
  border-radius: 8px;
  background: var(--rg-sis-superficie);
}

/* ---------- etapas ---------- */

.ir-etapas {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 0 16px;
  padding: 20px 16px;
  border-bottom: 1px solid var(--rg-sis-linha);
  list-style: none;
}

.ir-etapas li {
  display: flex;
  align-items: center;
  gap: 12px;
}

.ir-etapas li:not(:last-child) {
  flex: 1;
}

/* a linha entre as etapas se preenche quando a etapa é concluída */
.ir-etapas li:not(:last-child)::after {
  content: '';
  flex: 1;
  height: 2px;
  background: linear-gradient(var(--rg-sis-marca), var(--rg-sis-marca)) 0 / 0 100% no-repeat, var(--rg-sis-linha);
  transition: background-size var(--rg-motion-duration-slower) var(--rg-motion-ease-emphasized);
}

.ir-etapas li.ir-etapa--feita:not(:last-child)::after {
  background-size: 100% 100%, auto;
}

.ir-etapas .ir-etapa {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 0;
  border: none;
  background: none;
  font: inherit;
  font-size: 14px;
  color: var(--rg-sis-texto-apoio);
  white-space: nowrap;
}

.ir-etapas button.ir-etapa {
  cursor: pointer;
}

.ir-etapas button.ir-etapa:hover {
  text-decoration: underline;
}

.ir-etapa--atual .ir-etapa {
  font-weight: 500;
  color: var(--rg-sis-texto-menu);
}

.ir-etapa__numero {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: #757575;
  font-size: 13px;
  font-weight: 500;
  color: #fff;
  transition: background-color var(--rg-motion-duration-slow) var(--rg-motion-ease-standard);
}

.ir-etapa--atual .ir-etapa__numero,
.ir-etapa--feita .ir-etapa__numero {
  background: var(--rg-sis-marca);
}

.ir-corpo {
  padding: 32px 32px 24px;
}

/* ---------- 1. notas ---------- */

.ir-busca {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 32px 0 20px;
}

.ir-busca__campo {
  display: flex;
  flex: 1 1 320px;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 500;
  white-space: nowrap;
}

.ir-busca__campo input {
  flex: 1;
  min-width: 0;
  height: 36px;
  border: none;
  border-bottom: 1px solid var(--rg-sis-campo-borda);
  background: none;
  font: inherit;
  font-weight: 400;
}

.ir-busca__campo input:focus-visible {
  border-bottom: 2px solid var(--rg-sis-marca);
  outline: none;
}

.ir-chave {
  position: relative;
}

.ir-linha--aviso td {
  height: 72px;
  background: var(--rg-color-feedback-danger-soft);
}

.ir-linha__barra {
  position: absolute;
  inset: 0 auto -1px 0;
  width: 4px;
  background: var(--rg-color-feedback-danger);
}

.ir-linha__selo {
  display: flex;
  margin-top: 6px;
}

.ir-docs {
  display: inline-flex;
  gap: 8px;
  color: var(--rg-sis-marca);
}

.ir-acoes {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
  padding-top: 24px;
}

.ir-acoes--pontas {
  justify-content: space-between;
}

/* ---------- 2. documentos ---------- */

.ir-documentos {
  display: grid;
  gap: 20px;
  margin: 0;
  padding: 28px 0 0;
  list-style: none;
}

.ir-doc {
  display: flex;
  align-items: center;
  gap: 16px;
  min-height: 64px;
  padding: 8px 12px 8px 16px;
  border: 1px solid var(--rg-sis-campo-borda);
  border-radius: 4px;
}

.ir-doc--erro {
  border-color: var(--rg-color-feedback-danger);
}

.ir-doc__clipe {
  color: var(--rg-sis-texto-apoio);
}

.ir-doc__texto {
  display: grid;
  flex: 1;
  min-width: 0;
  font-size: 16px;
  overflow-wrap: anywhere;
}

.ir-doc__rotulo {
  font-size: 12px;
  line-height: 18px;
  color: var(--rg-sis-texto-apoio);
}

.ir-doc__ajuda {
  display: block;
  padding: 4px 16px 0;
  font-size: 12px;
  color: var(--rg-sis-texto-apoio);
}

.ir-doc--erro + .ir-doc__ajuda {
  color: var(--rg-primitive-red-700);
}

/* ---------- 3. revisar ---------- */

.ir-alerta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin: 24px 0 0;
  padding: 12px 16px;
  border-left: 4px solid var(--rg-color-feedback-danger);
  border-radius: 6px;
  background: var(--rg-color-feedback-danger-soft);
  font-size: 15px;
  color: #7f1d1d;
}

.ir-alerta > span {
  flex: 1 1 240px;
}

.ir-resumo {
  margin: 24px 0 0;
}

.ir-resumo div {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  padding: 15px 16px;
  border-bottom: 1px solid var(--rg-sis-linha);
  font-size: 14px;
}

.ir-resumo div:nth-child(odd) {
  background: var(--rg-sis-zebra);
}

.ir-resumo dd {
  margin: 0;
  overflow-wrap: anywhere;
}

.ir-falta {
  margin: 20px 0 0;
  font-size: 14px;
  text-align: right;
  color: var(--rg-primitive-red-700);
}

/* ---------- nota retirada: riscada, no mesmo lugar, com o desfazer ---------- */

.ir-linha--fora td {
  background: var(--rg-color-surface-subtle);
}

.ir-linha--fora .sx-chave {
  text-decoration: line-through;
  color: var(--rg-sis-texto-apoio);
}

.ir-desfazer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  font-weight: 400;
  color: var(--rg-sis-texto-apoio);
}

@media (max-width: 900px) {
  .ir-etapas li:not(.ir-etapa--atual) .ir-etapa > span:last-child {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
  }

  .ir-corpo {
    padding: 24px 16px;
  }
}

@media (max-width: 720px) {
  .ir-etapas {
    gap: 8px;
    margin: 0 8px;
    padding: 16px 8px;
  }

  .ir-etapas li {
    gap: 8px;
    min-width: 0;
  }

  .ir-etapas .ir-etapa {
    font-size: 13px;
    line-height: 16px;
    white-space: normal;
  }

  .ir-etapa__numero {
    flex: none;
  }

  .ir-busca > .sx-botao {
    flex: 1 1 auto;
  }

  .ir-busca__campo {
    flex-basis: 100%;
    flex-direction: column;
    align-items: stretch;
  }
}
</style>
