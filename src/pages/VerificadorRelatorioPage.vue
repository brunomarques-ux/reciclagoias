<script setup lang="ts">
/**
 * Resumo do Relatório, visto pelo Verificador de Resultados (dossiê do Verificador 3.5).
 *
 * O bloco Listagem de Notas Fiscais marca a nota que também está em outro relatório (decisão de 04/12, demanda 3, com
 * o retorno da Sarah de 07/12, pontos 2 e 3). São duas situações, conforme o relatório já foi enviado ou não:
 *   enviado      selo "Colidência: nota usada em outro relatório" e janela "Nota fiscal em colidência", afirmativa;
 *   não enviado  selo "Nota usada em outro relatório" e janela de aviso no condicional, dizendo o que fazer antes.
 * A origem (operador ou outro verificador) fica só na listagem de notas.
 *
 * Figma: página `06 · Telas · Verificador de Resultados`, seção 6684:2472, linhas L3 a L6.
 * Regra a confirmar com o desenvolvimento: se a colidência efetiva é mesmo com os dois relatórios enviados.
 */
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import GestoraShell from '@/components/gestora/GestoraShell.vue';
import VxJanelaAviso from '@/components/verificador/VxJanelaAviso.vue';
import VxSelo from '@/components/verificador/VxSelo.vue';
import { MATERIAIS, VERIFICADOR_CADASTRO, chaveEmGrupos, totalDaNota } from '@/data/mocks/verificador';
import { useVerificadorStore } from '@/stores/verificador';

const route = useRoute();
const router = useRouter();
const store = useVerificadorStore();

const relatorio = computed(() => store.relatorioPorId(String(route.params.id)));
const notas = computed(() => store.notas.filter((n) => n.relatorioId === relatorio.value?.id));
const emOutro = computed(() => notas.value.filter((n) => n.emOutroRelatorio));
const expandidas = ref<string[]>([]);
const janela = ref(false);

const textoDoSelo = computed(() =>
  relatorio.value?.enviado ? 'Colidência: nota usada em outro relatório' : 'Nota usada em outro relatório',
);
const contagem = computed(() => {
  const n = emOutro.value.length;
  if (relatorio.value?.enviado) return n === 1 ? '1 nota em colidência' : `${n} notas em colidência`;
  return n === 1 ? '1 nota usada em outro relatório' : `${n} notas usadas em outro relatório`;
});

const VERIFICADOR = [
  ['CNPJ', VERIFICADOR_CADASTRO.cnpj],
  ['Nome Fantasia', VERIFICADOR_CADASTRO.nomeFantasia],
  ['Razão Social', VERIFICADOR_CADASTRO.razaoSocial],
  ['CNAE', VERIFICADOR_CADASTRO.cnae],
  ['E-mail', VERIFICADOR_CADASTRO.email],
  ['CEP', VERIFICADOR_CADASTRO.cep],
  ['Logradouro', VERIFICADOR_CADASTRO.logradouro],
  ['Nº', VERIFICADOR_CADASTRO.numero],
  ['Bairro', VERIFICADOR_CADASTRO.bairro],
  ['Complemento', VERIFICADOR_CADASTRO.complemento],
  ['Cidade', VERIFICADOR_CADASTRO.cidade],
];

const massas = computed(() => {
  const soma = (k: (typeof MATERIAIS)[number]['id']) => notas.value.reduce((t, n) => t + n.massas[k], 0);
  return [
    ['Total de Notas Lançadas', String(notas.value.length)],
    ...MATERIAIS.map((m) => [`Massa (${m.rotulo})`, String(soma(m.id))]),
  ];
});
const alternar = (id: string) =>
  (expandidas.value = expandidas.value.includes(id) ? expandidas.value.filter((x) => x !== id) : [...expandidas.value, id]);
</script>

<template>
  <GestoraShell secao-ativa="Relatórios" :explorador="false">
    <template v-if="relatorio">
      <header class="rr-faixa">
        <span class="rr-faixa__icone" aria-hidden="true"><v-icon icon="mdi-file-sign" size="22" /></span>
        <div>
          <p class="rr-faixa__olho">Relatórios</p>
          <h1 class="rr-faixa__titulo">Resumo do Relatório · {{ relatorio.titulo }}</h1>
        </div>
        <span class="rr-faixa__situacao">
          {{ relatorio.enviado ? 'Enviado pela entidade gestora' : 'Ainda não enviado pela entidade gestora' }}
        </span>
      </header>

      <section class="rr-bloco" aria-labelledby="rr-vr">
        <h2 id="rr-vr" class="rr-bloco__titulo"><span class="rr-bloco__icone" aria-hidden="true"><v-icon icon="mdi-account-search-outline" size="18" /></span>Verificador de Resultados</h2>
        <dl class="rr-dados">
          <div v-for="[campo, valor] in VERIFICADOR" :key="campo"><dt>{{ campo }}</dt><dd>{{ valor }}</dd></div>
        </dl>
      </section>

      <section class="rr-bloco" aria-labelledby="rr-eg">
        <h2 id="rr-eg" class="rr-bloco__titulo"><span class="rr-bloco__icone" aria-hidden="true"><v-icon icon="mdi-domain" size="18" /></span>Entidade Gestora</h2>
        <dl class="rr-dados">
          <div><dt>CNPJ</dt><dd>{{ relatorio.gestora.cnpj }}</dd></div>
          <div><dt>Nome Fantasia</dt><dd>{{ relatorio.gestora.nomeFantasia }}</dd></div>
          <div><dt>Razão Social</dt><dd>{{ relatorio.gestora.razaoSocial }}</dd></div>
        </dl>
      </section>

      <section class="rr-bloco" aria-labelledby="rr-docs">
        <h2 id="rr-docs" class="rr-bloco__titulo"><span class="rr-bloco__icone" aria-hidden="true"><v-icon icon="mdi-file-document-outline" size="18" /></span>Documentos Obrigatórios</h2>
        <table class="rr-tabela">
          <thead><tr><th scope="col">Documento</th><th scope="col">Arquivo</th></tr></thead>
          <tbody>
            <tr><td>Declaração do Verificador de Resultados</td><td><a href="#" class="rr-link" @click.prevent>declaracao-verificador-2026.pdf</a></td></tr>
            <tr><td>Declaração de Auditoria de Terceira Parte</td><td>Documento já enviado pela Entidade Gestora</td></tr>
            <tr><td>Certificado de Destinação Final</td><td>Arquivo não disponível</td></tr>
          </tbody>
        </table>
      </section>

      <section class="rr-bloco" aria-labelledby="rr-notas">
        <h2 id="rr-notas" class="rr-bloco__titulo">
          <span class="rr-bloco__icone" aria-hidden="true"><v-icon icon="mdi-format-list-checks" size="18" /></span>
          Listagem de Notas Fiscais
          <span v-if="emOutro.length" class="rr-contagem"><v-icon icon="mdi-alert-outline" size="14" aria-hidden="true" />{{ contagem }}</span>
        </h2>
        <table class="rr-tabela">
          <thead>
            <tr><th scope="col">Chave de acesso</th><th scope="col" class="rr-docs">Documentos</th><th scope="col"><span class="rr-oculto">Detalhes</span></th></tr>
          </thead>
          <tbody>
            <tr v-if="!notas.length"><td colspan="3" class="rr-vazia">Nenhuma nota vinculada a este relatório.</td></tr>
            <template v-for="n in notas" :key="n.id">
              <tr :class="{ 'rr-linha--aviso': n.emOutroRelatorio }">
                <td>
                  <span class="rr-chave">{{ chaveEmGrupos(n.chave) }}</span>
                  <VxSelo v-if="n.emOutroRelatorio" class="rr-selo" :texto="textoDoSelo" @abrir="janela = true" />
                </td>
                <td class="rr-docs">
                  <v-icon icon="mdi-file-certificate-outline" size="18" :title="n.cdf ?? 'CDF não anexado'" :aria-label="n.cdf ? `CDF: ${n.cdf}` : 'CDF não anexado'" :class="{ 'rr-sem': !n.cdf }" />
                  <v-icon icon="mdi-truck-outline" size="18" :title="n.mtr ?? 'MTR não anexado'" :aria-label="n.mtr ? `MTR: ${n.mtr}` : 'MTR não anexado'" :class="{ 'rr-sem': !n.mtr }" />
                </td>
                <td class="rr-expandir">
                  <button type="button" :aria-expanded="expandidas.includes(n.id)" :aria-label="`Massas da nota ${chaveEmGrupos(n.chave)}`" @click="alternar(n.id)">
                    <v-icon :icon="expandidas.includes(n.id) ? 'mdi-chevron-up' : 'mdi-chevron-down'" size="20" aria-hidden="true" />
                  </button>
                </td>
              </tr>
              <tr v-if="expandidas.includes(n.id)" class="rr-detalhe" :class="{ 'rr-linha--aviso': n.emOutroRelatorio }">
                <td colspan="3">
                  <span v-for="m in MATERIAIS" :key="m.id">{{ m.rotulo }}: {{ n.massas[m.id] }} · </span>Total: {{ totalDaNota(n.massas) }}
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </section>

      <section class="rr-bloco" aria-labelledby="rr-massa">
        <h2 id="rr-massa" class="rr-bloco__titulo"><span class="rr-bloco__icone" aria-hidden="true"><v-icon icon="mdi-scale-balance" size="18" /></span>Massa Notas Fiscais</h2>
        <dl class="rr-dados">
          <div v-for="[campo, valor] in massas" :key="campo"><dt>{{ campo }}</dt><dd>{{ valor }}</dd></div>
        </dl>
      </section>

      <div class="rr-rodape">
        <button type="button" class="rr-fechar" @click="router.push('/verificador/relatorios')">
          <v-icon icon="mdi-close" size="18" aria-hidden="true" />Fechar
        </button>
      </div>

      <Transition name="rg-janela" mode="out-in">
      <VxJanelaAviso v-if="janela && relatorio.enviado" titulo="Nota fiscal em colidência" @fechar="janela = false">
        <p>Esta nota também está em outro relatório enviado. O sistema não informa de quem é.</p>
        <p>Por isso, este relatório está não conforme por colidência.</p>
      </VxJanelaAviso>
      <VxJanelaAviso v-else-if="janela" titulo="Nota usada em outro relatório" @fechar="janela = false">
        <p>Esta nota também está em outro relatório. O sistema não informa de quem é.</p>
        <p>Se os dois relatórios forem enviados com esta nota, este ficará não conforme por colidência.</p>
        <p>Em caso de disputa, a preferência é do operador logístico. Se a nota não for sua, desvincule do relatório antes do envio.</p>
      </VxJanelaAviso>
      </Transition>
    </template>

    <section v-else class="rr-bloco">
      <h1 class="rr-bloco__titulo">Relatório não encontrado</h1>
      <RouterLink to="/verificador/relatorios" class="rr-link">Ver os relatórios</RouterLink>
    </section>
  </GestoraShell>
</template>

<style scoped>
.rr-faixa {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--rg-space-4);
  padding: var(--rg-space-4) var(--rg-space-5);
  border-radius: var(--rg-radius-lg);
  background: linear-gradient(90deg, var(--rg-primitive-brand-700), var(--rg-primitive-brand-600));
  color: var(--rg-color-text-on-brand);
}

.rr-faixa__icone {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: var(--rg-radius-md);
  background: rgb(255 255 255 / 0.16);
}

.rr-faixa__olho {
  margin: 0;
  font-size: 11px;
  font-weight: var(--rg-font-weight-semibold);
  letter-spacing: 0.08em;
  text-transform: uppercase;
  opacity: 0.85;
}

.rr-faixa__titulo {
  margin: 2px 0 0;
  font-size: 20px;
  line-height: 26px;
  font-weight: var(--rg-font-weight-semibold);
}

.rr-faixa__situacao {
  margin-left: auto;
  padding: 4px 12px;
  border-radius: var(--rg-radius-pill);
  background: rgb(255 255 255 / 0.16);
  font-size: 13px;
  font-weight: var(--rg-font-weight-medium);
}

.rr-bloco {
  padding: var(--rg-space-5);
  border-radius: var(--rg-radius-lg);
  background: var(--rg-color-surface-raised);
}

.rr-bloco__titulo {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--rg-space-3);
  margin: 0 0 var(--rg-space-4);
  font-size: 15px;
  font-weight: var(--rg-font-weight-semibold);
}

.rr-bloco__icone {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border-radius: var(--rg-radius-sm);
  background: var(--rg-color-action-primary);
  color: var(--rg-color-text-on-brand);
}

.rr-contagem {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 22px;
  padding: 0 8px;
  border: 1px solid var(--rg-primitive-red-100);
  border-radius: var(--rg-radius-pill);
  background: var(--rg-color-feedback-danger-soft);
  font-size: 12px;
  font-weight: var(--rg-font-weight-medium);
  color: var(--rg-primitive-red-700);
}

.rr-dados {
  margin: 0;
}

.rr-dados > div {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--rg-space-4);
  padding: var(--rg-space-3) var(--rg-space-4);
  font-size: 14px;
}

.rr-dados > div:nth-child(odd) {
  background: var(--rg-color-surface-muted);
}

.rr-dados dt,
.rr-dados dd {
  margin: 0;
}

.rr-tabela {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
}

.rr-tabela th {
  height: 44px;
  padding: 0 var(--rg-space-4);
  border-bottom: 1px solid var(--rg-color-border-strong);
  text-align: left;
  font-weight: var(--rg-font-weight-medium);
}

.rr-tabela td {
  padding: var(--rg-space-3) var(--rg-space-4);
  border-bottom: 1px solid var(--rg-color-border-subtle);
}

.rr-linha--aviso td {
  background: var(--rg-color-feedback-danger-soft);
}

.rr-linha--aviso td:first-child {
  box-shadow: inset 4px 0 0 var(--rg-color-feedback-danger);
}

.rr-chave {
  display: block;
  font-variant-numeric: tabular-nums;
}

.rr-selo {
  margin-top: 6px;
}

.rr-docs {
  width: 140px;
  text-align: center !important;
}

.rr-docs .v-icon + .v-icon {
  margin-left: var(--rg-space-3);
}

.rr-sem {
  opacity: 0.3;
}

.rr-expandir {
  width: 56px;
  text-align: center;
}

.rr-expandir button {
  display: inline-grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border: none;
  border-radius: 50%;
  background: none;
  cursor: pointer;
}

.rr-expandir button:hover {
  background: rgb(15 23 42 / 0.06);
}

.rr-detalhe td {
  padding-top: 0;
  font-size: 13px;
  color: var(--rg-color-text-secondary);
}

.rr-vazia {
  text-align: center;
  color: var(--rg-color-text-muted);
}

.rr-link {
  color: var(--rg-primitive-blue-700);
}

.rr-rodape {
  padding: var(--rg-space-4) var(--rg-space-5);
  border-radius: var(--rg-radius-lg);
  background: var(--rg-color-surface-raised);
}

.rr-fechar {
  display: inline-flex;
  align-items: center;
  gap: var(--rg-space-2);
  height: 40px;
  padding: 0 var(--rg-space-5);
  border: none;
  border-radius: var(--rg-radius-xs);
  background: var(--rg-color-action-primary);
  font: inherit;
  font-size: 14px;
  font-weight: var(--rg-font-weight-semibold);
  color: var(--rg-color-text-on-brand);
  cursor: pointer;
}

.rr-fechar:focus-visible,
.rr-expandir button:focus-visible {
  outline: 2px solid var(--rg-color-action-primary);
  outline-offset: 2px;
}

.rr-oculto {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}
</style>
