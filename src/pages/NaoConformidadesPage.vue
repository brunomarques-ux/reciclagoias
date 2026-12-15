<script setup lang="ts">
/**
 * Verificação de não conformidades de um relatório, igual à do sistema (homologação, 04/12/2026, prints
 * eg-relatorio-nao-conformidades e admin-nao-conformidades-massa-duplicada). A mesma tela para a gestora e a
 * Administração: só aparecem os blocos em que há algo errado.
 */
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import GestoraShell from '@/components/gestora/GestoraShell.vue';
import { RELATORIOS_DAS_GESTORAS, type Divergencia } from '@/data/mocks/relatorios';
import { chaveEmGrupos } from '@/data/mocks/verificador';
import { useSessaoStore } from '@/stores/sessao';

const route = useRoute();
const router = useRouter();
const sessao = useSessaoStore();

const relatorio = computed(() => RELATORIOS_DAS_GESTORAS.find((r) => r.id === route.params.id));
const empresas = computed(() => relatorio.value?.empresas ?? []);
const notas = computed(() => relatorio.value?.notas ?? []);

const faixa = ref(true);
const abertas = ref(notas.value.map((n) => n.chave));
const alternar = (c: string) => (abertas.value = abertas.value.includes(c) ? abertas.value.filter((x) => x !== c) : [...abertas.value, c]);

const totalDe = (n: Divergencia) => n.materiais.reduce((t, m) => t + m.declarada - m.disponivel, 0);
const divergencias = computed(() => notas.value.reduce((t, n) => t + n.materiais.length, 0));
const COR = { Papel: 'papel', Plástico: 'plastico', Metal: 'metal', Vidro: 'vidro' };

const copiado = ref('');
async function copiar(texto: string) {
  try {
    await navigator.clipboard.writeText(texto);
    copiado.value = texto;
    window.setTimeout(() => (copiado.value = ''), 2000);
  } catch {
    /* sem permissão para a área de transferência: o texto continua selecionável na tela */
  }
}
const voltar = () => router.push(`/${sessao.perfil?.id}/relatorios`);
</script>

<template>
  <GestoraShell secao-ativa="Relatórios" :explorador="false">
    <section class="nc rg-entra" style="--ordem: 0" aria-labelledby="nc-titulo">
      <h1 id="nc-titulo" class="sx-titulo nc__titulo">Verificação de não conformidades</h1>

      <Transition name="rg-abre">
        <div v-if="faixa">
          <p class="nc__faixa">
            <span>A situação do relatório é atualizada automaticamente conforme análises periódicas do sistema e pode mudar a qualquer momento.</span>
            <button type="button" @click="faixa = false">Fechar</button>
          </p>
        </div>
      </Transition>

      <div v-if="empresas.length" class="nc__bloco rg-entra" style="--ordem: 1">
        <header>
          <v-icon icon="mdi-domain" size="22" aria-hidden="true" />
          <h2>Empresas Aderentes com tipo de massa duplicado</h2>
          <p>Estas empresas foram identificadas com tipo de massa duplicado no relatório</p>
        </header>
        <div class="nc__quadro sx-rolagem">
          <table class="sx-tabela nc__tabela">
            <thead>
              <tr>
                <th scope="col" class="sx-esq">#</th>
                <th scope="col" class="sx-esq">Empresa</th>
                <th scope="col" class="sx-esq">Tipos de Massa</th>
                <th scope="col"><span class="sx-oculto">Copiar</span></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(e, i) in empresas" :key="e.cnpj">
                <td class="sx-esq nc__numero">{{ i + 1 }}</td>
                <td class="sx-esq">{{ e.cnpj }} - {{ e.nome }}</td>
                <td class="sx-esq">
                  <span v-for="t in e.tipos" :key="t" class="nc__tipo" :style="{ color: `var(--rg-sis-${COR[t]})` }">{{ t }}</span>
                </td>
                <td>
                  <button type="button" class="sx-redondo" :aria-label="`Copiar o CNPJ de ${e.nome}`" @click="copiar(e.cnpj)">
                    <v-icon :icon="copiado === e.cnpj ? 'mdi-check' : 'mdi-content-copy'" size="18" aria-hidden="true" />
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div v-if="notas.length" class="nc__bloco rg-entra" style="--ordem: 2">
        <header>
          <v-icon icon="mdi-file-document-alert-outline" size="22" aria-hidden="true" />
          <h2>Notas Fiscais com divergência de massa</h2>
          <p>Estas notas fiscais foram lançadas pelo verificador de resultados, porém apresentam divergência de massa em comparação com os registros da SEFAZ</p>
        </header>
        <div class="nc__quadro">
          <div class="sx-rolagem">
            <table class="sx-tabela nc__tabela">
              <thead>
                <tr>
                  <th scope="col" class="sx-esq">#</th>
                  <th scope="col" class="sx-esq">Chave NF-e</th>
                  <th scope="col" class="sx-esq">Divergências</th>
                  <th scope="col" class="sx-esq">Resumo de massa</th>
                  <th scope="col"><span class="sx-oculto">Copiar e abrir</span></th>
                </tr>
              </thead>
              <tbody>
                <template v-for="(n, i) in notas" :key="n.chave">
                  <tr>
                    <td class="sx-esq nc__numero">{{ i + 1 }}</td>
                    <td class="sx-esq sx-chave">{{ chaveEmGrupos(n.chave) }}</td>
                    <td class="sx-esq"><span class="nc__conta">{{ n.materiais.length }} {{ n.materiais.length === 1 ? 'material' : 'materiais' }}</span></td>
                    <td class="sx-esq nc__forte">{{ totalDe(n) }} T divergentes</td>
                    <td class="nc__botoes">
                      <button type="button" class="sx-redondo" :aria-label="`Copiar a chave ${chaveEmGrupos(n.chave)}`" @click="copiar(n.chave)">
                        <v-icon :icon="copiado === n.chave ? 'mdi-check' : 'mdi-content-copy'" size="18" aria-hidden="true" />
                      </button>
                      <button type="button" class="sx-redondo nc__abre" :aria-expanded="abertas.includes(n.chave)" aria-label="Divergências por material" @click="alternar(n.chave)">
                        <v-icon icon="mdi-chevron-down" size="22" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                  <tr v-if="abertas.includes(n.chave)">
                    <td colspan="5" class="nc__detalhe">
                      <table class="rg-aparece">
                        <thead>
                          <tr>
                            <th scope="col">Material</th>
                            <th scope="col">Massa declarada</th>
                            <th scope="col">Massa disponível</th>
                            <th scope="col">Diferença</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr v-for="m in n.materiais" :key="m.nome">
                            <td>{{ m.nome }}</td>
                            <td>{{ m.declarada }} T</td>
                            <td>{{ m.disponivel }} T</td>
                            <td class="nc__forte">{{ m.declarada - m.disponivel }} T</td>
                          </tr>
                        </tbody>
                      </table>
                    </td>
                  </tr>
                </template>
              </tbody>
            </table>
          </div>
          <p class="nc__rodape">
            {{ notas.length }} {{ notas.length === 1 ? 'nota fiscal' : 'notas fiscais' }} · {{ divergencias }} divergências nesta página
          </p>
        </div>
      </div>

      <p v-if="!empresas.length && !notas.length" class="nc__vazio rg-entra" style="--ordem: 1">
        <v-icon icon="mdi-check-circle-outline" size="22" aria-hidden="true" />
        {{ relatorio ? 'Nenhuma não conformidade encontrada neste relatório.' : 'Relatório não encontrado.' }}
      </p>

      <footer class="nc__acoes rg-entra" style="--ordem: 3">
        <button type="button" class="sx-botao sx-botao--cheio" @click="voltar"><v-icon icon="mdi-arrow-left" size="18" aria-hidden="true" />Voltar</button>
      </footer>
      <p class="sx-oculto" role="status" aria-live="polite">{{ copiado ? 'Copiado.' : '' }}</p>
    </section>
  </GestoraShell>
</template>

<style scoped>
.nc {
  margin-top: 24px;
  border-radius: 8px;
  background: var(--rg-sis-superficie);
}

.nc__titulo {
  padding: 20px 24px;
  border-bottom: 1px solid var(--rg-sis-linha);
}

.nc__faixa {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  margin: 0;
  padding: 18px 24px;
  background: #fffbd1;
  font-size: 15px;
  color: var(--rg-sis-st-amarelo-texto);
}

.nc__faixa button[type] {
  flex: none;
  padding: 8px;
  border: none;
  border-radius: 4px;
  background: none;
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: inherit;
  cursor: pointer;
}

.nc__faixa button:hover {
  background: rgb(0 0 0 / 0.05);
}

.nc__faixa button:focus-visible {
  outline: 2px solid currentColor;
}

.nc__bloco {
  margin: 0 24px;
  padding: 36px 24px 20px;
  border-bottom: 1px solid var(--rg-sis-linha);
}

.nc__bloco header {
  display: grid;
  grid-template-columns: 22px 1fr;
  gap: 2px 10px;
  margin-bottom: 16px;
}

.nc__bloco header .v-icon {
  color: var(--rg-color-feedback-danger);
}

.nc__bloco h2 {
  margin: 0;
  font-size: 18px;
  line-height: 24px;
  font-weight: 600;
}

.nc__bloco header p {
  grid-column: 2;
  margin: 0;
  font-size: 13px;
  color: var(--rg-sis-texto-apoio);
}

.nc__quadro {
  border: 1px solid var(--rg-sis-linha);
  border-radius: 8px;
}

.nc__tabela {
  min-width: 720px;
  border-top: none;
}

.nc__numero {
  width: 60px;
  color: var(--rg-sis-texto-apoio);
}

.nc__tipo {
  display: inline-block;
  margin-right: 8px;
  padding: 3px 12px;
  border: 1px solid currentColor;
  border-radius: 14px;
  font-size: 14px;
}

.nc__conta {
  padding: 4px 10px;
  border-radius: 12px;
  background: var(--rg-color-feedback-warning-soft);
  font-size: 13px;
  color: var(--rg-primitive-amber-700);
}

.nc__forte {
  font-weight: 600;
  color: #c81e1e !important;
}

.nc__botoes {
  width: 120px;
  white-space: nowrap;
}

.nc__abre .v-icon {
  transition: transform var(--rg-motion-duration-base) var(--rg-motion-ease-standard);
}

.nc__abre[aria-expanded='true'] .v-icon {
  transform: rotate(180deg);
}

.nc__tabela .nc__detalhe {
  padding: 0 16px 16px 60px;
}

.nc__detalhe table {
  width: min(760px, 100%);
  border-left: 2px solid var(--rg-color-feedback-danger);
  border-collapse: collapse;
}

.nc__tabela .nc__detalhe th,
.nc__tabela .nc__detalhe td {
  height: 36px;
  text-align: right;
}

.nc__tabela .nc__detalhe :is(th, td):first-child {
  text-align: left;
}

.nc__rodape {
  margin: 0;
  padding: 18px 16px;
  font-size: 13px;
  color: var(--rg-sis-texto-apoio);
}

.nc__vazio {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0 24px;
  padding: 40px 0;
  border-bottom: 1px solid var(--rg-sis-linha);
  font-size: 16px;
}

.nc__vazio .v-icon {
  color: var(--rg-sis-marca);
}

.nc__acoes {
  display: flex;
  justify-content: flex-end;
  padding: 20px 24px;
}

@media (max-width: 720px) {
  .nc__bloco {
    margin-inline: 0;
    padding-inline: 12px;
  }
}
</style>
