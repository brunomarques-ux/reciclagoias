<script setup lang="ts">
/**
 * Resumo do Relatório, visto pelo Verificador de Resultados (dossiê do Verificador 3.5).
 *
 * O bloco Listagem de Notas Fiscais marca a nota que também está em outro relatório (decisão de 04/12, demanda 3, com
 * o retorno da Sarah de 07/12, pontos 2 e 3). São duas situações, conforme o relatório já foi enviado ou não:
 *   enviado      selo "Colidência: nota usada em outro relatório" e a mensagem afirmativa;
 *   não enviado  selo "Nota usada em outro relatório" e a mensagem no condicional, dizendo o que fazer antes.
 * Em 15/12 as janelas viraram dica ao passar o mouse (reunião de 14/12). O desenho da tela é o do sistema (Figma 6610:386).
 * A origem (operador ou outro verificador) fica só na listagem de notas.
 *
 * Figma: página `06 · Telas · Verificador de Resultados`, seção 6684:2472, linhas L3 a L6.
 * Regra a confirmar com o desenvolvimento: se a colidência efetiva é mesmo com os dois relatórios enviados.
 */
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import GestoraShell from '@/components/gestora/GestoraShell.vue';
import VxSelo from '@/components/verificador/VxSelo.vue';
import { MATERIAIS, VERIFICADOR_CADASTRO, chaveEmGrupos, mensagemNoRelatorio } from '@/data/mocks/verificador';
import { useVerificadorStore } from '@/stores/verificador';

const route = useRoute();
const router = useRouter();
const store = useVerificadorStore();

const relatorio = computed(() => store.relatorioPorId(String(route.params.id)));
const notas = computed(() => store.notas.filter((n) => n.relatorioId === relatorio.value?.id));
const emOutro = computed(() => notas.value.filter((n) => n.emOutroRelatorio));
const expandidas = ref<string[]>([]);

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

/* Relatório enviado mostra o que foi na entrega; em preenchimento, o que já foi anexado na etapa 2 de Incluir Relatório. */
const documentos = computed(() => {
  const r = relatorio.value;
  const anexados = r ? store.documentosDo(r.id) : {};
  const falta = 'Arquivo não disponível';
  return [
    { rotulo: 'Declaração do Verificador de Resultados', arquivo: r?.enviado ? 'declaracao-verificador-2026.pdf' : anexados.declaracao, sem: falta },
    { rotulo: 'Declaração de Auditoria de Terceira Parte', arquivo: anexados.auditoria, sem: r?.enviado ? 'Documento já enviado pela Entidade Gestora' : falta },
    { rotulo: 'Certificado de Destinação Final', arquivo: anexados.cdf, sem: falta },
  ];
});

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
  <GestoraShell secao-ativa="Relatórios" :explorador="false" fundo="resumo">
    <template v-if="relatorio">
      <header class="rr-faixa rg-entra" style="--ordem: 0">
        <span class="rr-faixa__icone" aria-hidden="true"><v-icon icon="mdi-account-check-outline" size="22" /></span>
        <div>
          <p class="rr-faixa__olho">Relatórios</p>
          <h1 class="rr-faixa__titulo">Resumo do Relatório: {{ relatorio.titulo }}</h1>
        </div>
      </header>

      <section class="rr-bloco rg-entra" style="--ordem: 1" aria-labelledby="rr-vr">
        <h2 id="rr-vr" class="rr-bloco__titulo"><span class="rr-bloco__icone" aria-hidden="true"><v-icon icon="mdi-account-search-outline" size="18" /></span>Verificador de Resultados</h2>
        <dl class="rr-dados">
          <div v-for="[campo, valor] in VERIFICADOR" :key="campo"><dt>{{ campo }}</dt><dd>{{ valor }}</dd></div>
        </dl>
      </section>

      <section class="rr-bloco rg-entra" style="--ordem: 2" aria-labelledby="rr-eg">
        <h2 id="rr-eg" class="rr-bloco__titulo"><span class="rr-bloco__icone" aria-hidden="true"><v-icon icon="mdi-domain" size="18" /></span>Entidade Gestora</h2>
        <dl class="rr-dados">
          <div><dt>CNPJ</dt><dd>{{ relatorio.gestora.cnpj }}</dd></div>
          <div><dt>Nome Fantasia</dt><dd>{{ relatorio.gestora.nomeFantasia }}</dd></div>
          <div><dt>Razão Social</dt><dd>{{ relatorio.gestora.razaoSocial }}</dd></div>
        </dl>
      </section>

      <section class="rr-bloco rg-entra" style="--ordem: 3" aria-labelledby="rr-docs">
        <h2 id="rr-docs" class="rr-bloco__titulo"><span class="rr-bloco__icone" aria-hidden="true"><v-icon icon="mdi-file-document-outline" size="18" /></span>Documentos Obrigatórios</h2>
        <div class="rr-corpo">
          <table class="rr-tabela">
            <thead><tr><th scope="col">Documento</th><th scope="col">Arquivo</th></tr></thead>
            <tbody>
              <tr v-for="d in documentos" :key="d.rotulo">
                <td>{{ d.rotulo }}</td>
                <td><a v-if="d.arquivo" href="#" class="rr-link" @click.prevent>{{ d.arquivo }}</a><template v-else>{{ d.sem }}</template></td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="rr-bloco rg-entra" style="--ordem: 4" aria-labelledby="rr-notas">
        <h2 id="rr-notas" class="rr-bloco__titulo">
          <span class="rr-bloco__icone" aria-hidden="true"><v-icon icon="mdi-format-list-checks" size="18" /></span>
          Listagem de Notas Fiscais
          <span v-if="emOutro.length" class="rr-contagem"><v-icon icon="mdi-alert-outline" size="14" aria-hidden="true" />{{ contagem }}</span>
        </h2>
        <div class="rr-corpo sx-rolagem">
          <table class="rr-tabela rr-tabela--notas">
            <thead>
              <tr><th scope="col">Chave de acesso</th><th scope="col" class="rr-docs">Documentos</th><th scope="col"><span class="sx-oculto">Detalhes</span></th></tr>
            </thead>
            <tbody>
              <tr v-if="!notas.length"><td colspan="3" class="rr-vazia">Não há dados a serem exibidos</td></tr>
              <template v-for="n in notas" :key="n.id">
                <tr :class="{ 'rr-linha--aviso': n.emOutroRelatorio }">
                  <td>
                    <span v-if="n.emOutroRelatorio" class="rr-linha__barra" aria-hidden="true" />
                    <span class="rr-chave">{{ chaveEmGrupos(n.chave) }}</span>
                    <VxSelo v-if="n.emOutroRelatorio" class="rr-selo" :texto="textoDoSelo" :mensagem="mensagemNoRelatorio(relatorio.enviado)" />
                  </td>
                  <td class="rr-docs">
                    <v-icon icon="mdi-file-certificate-outline" size="20" :title="n.cdf ?? 'CDF não anexado'" :aria-label="n.cdf ? `CDF: ${n.cdf}` : 'CDF não anexado'" :class="{ 'rr-sem': !n.cdf }" />
                    <v-icon icon="mdi-truck-outline" size="20" :title="n.mtr ?? 'MTR não anexado'" :aria-label="n.mtr ? `MTR: ${n.mtr}` : 'MTR não anexado'" :class="{ 'rr-sem': !n.mtr }" />
                  </td>
                  <td class="rr-expandir">
                    <button type="button" class="sx-redondo" :aria-expanded="expandidas.includes(n.id)" :aria-label="`Massas da nota ${chaveEmGrupos(n.chave)}`" @click="alternar(n.id)">
                      <v-icon icon="mdi-chevron-down" size="22" aria-hidden="true" />
                    </button>
                  </td>
                </tr>
                <tr v-if="expandidas.includes(n.id)" class="rr-detalhe" :class="{ 'rr-linha--aviso': n.emOutroRelatorio }">
                  <td colspan="3">
                    <span v-if="n.emOutroRelatorio" class="rr-linha__barra" aria-hidden="true" />
                    <span class="rr-detalhe__pares rg-aparece">
                      <span v-for="m in MATERIAIS" :key="m.id"><b>{{ m.rotulo }}:</b> {{ n.massas[m.id] }}</span>
                    </span>
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
      </section>

      <section class="rr-bloco rg-entra" style="--ordem: 5" aria-labelledby="rr-massa">
        <h2 id="rr-massa" class="rr-bloco__titulo"><span class="rr-bloco__icone" aria-hidden="true"><v-icon icon="mdi-receipt-text-outline" size="18" /></span>Massa Notas Fiscais</h2>
        <dl class="rr-dados">
          <div v-for="[campo, valor] in massas" :key="campo"><dt>{{ campo }}</dt><dd>{{ valor }}</dd></div>
        </dl>
      </section>

      <div class="rr-rodape rg-entra" style="--ordem: 5">
        <button type="button" class="sx-botao sx-botao--cheio" @click="router.push('/verificador/relatorios')">
          <v-icon icon="mdi-close" size="18" aria-hidden="true" />Fechar
        </button>
      </div>
    </template>

    <section v-else class="sx-painel">
      <h1 class="sx-titulo">Relatório não encontrado</h1>
      <RouterLink to="/verificador/relatorios" class="rr-link">Ver os relatórios</RouterLink>
    </section>
  </GestoraShell>
</template>

<style scoped>
.rr-faixa {
  display: flex;
  align-items: center;
  gap: 14px;
  min-height: 84px;
  padding: 20px 24px;
  border-radius: 16px;
  background: var(--rg-sis-resumo-faixa);
  box-shadow: 0 4px 16px rgb(44 146 81 / 0.25);
  color: #fff;
}

.rr-faixa__icone {
  display: grid;
  place-items: center;
  flex: none;
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: rgb(255 255 255 / 0.18);
}

.rr-faixa__olho {
  margin: 0;
  font-size: 11.2px;
  line-height: 18px;
  font-weight: 600;
  letter-spacing: 1.3px;
  text-transform: uppercase;
  opacity: 0.85;
}

.rr-faixa__titulo {
  margin: 0;
  font-size: 20px;
  line-height: 24px;
  font-weight: 700;
}

.rr-bloco,
.rr-rodape {
  border-radius: 16px;
  background: var(--rg-sis-superficie);
  box-shadow: 0 2px 8px rgb(0 0 0 / 0.06);
}

.rr-bloco__titulo {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin: 0;
  padding: 14px 20px;
  border-bottom: 1px solid #f0f0f0;
  font-size: 15.2px;
  line-height: 25px;
  font-weight: 700;
  color: var(--rg-sis-resumo-titulo);
}

.rr-bloco__icone {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 9px;
  background: var(--rg-sis-resumo-caixa);
  color: #fff;
}

.rr-contagem {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 22px;
  padding: 0 12px 0 8px;
  border-radius: 14px;
  background: var(--rg-primitive-red-100);
  font-size: 12px;
  font-weight: 500;
  color: var(--rg-primitive-red-700);
}

.rr-dados,
.rr-corpo {
  margin: 0;
  padding: 20px;
}

.rr-dados > div {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  padding: 15px 16px;
  border-bottom: 1px solid var(--rg-sis-linha);
  font-size: 14px;
  line-height: 21px;
  color: var(--rg-sis-texto);
}

.rr-dados > div:last-child {
  border-bottom: none;
}

.rr-dados > div:nth-child(odd) {
  background: var(--rg-sis-zebra);
}

.rr-dados dt,
.rr-dados dd {
  margin: 0;
  overflow-wrap: anywhere;
}

.rr-tabela {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
  line-height: 21px;
  color: var(--rg-sis-texto);
}

.rr-tabela--notas {
  min-width: 560px;
}

.rr-tabela th {
  width: 50%;
  height: 56px;
  padding: 0 16px;
  border-bottom: 2px solid var(--rg-sis-linha-cabecalho);
  text-align: left;
  font-weight: 500;
  color: var(--rg-sis-texto-cabecalho);
}

.rr-tabela--notas th {
  width: auto;
}

.rr-tabela td {
  position: relative;
  height: 52px;
  padding: 8px 16px;
  border-bottom: 1px solid var(--rg-sis-linha);
}

.rr-tabela tbody tr:last-child td {
  border-bottom: none;
}

.rr-linha--aviso td {
  background: var(--rg-color-feedback-danger-soft);
}

.rr-linha__barra {
  position: absolute;
  inset: 0 auto 0 0;
  width: 4px;
  background: var(--rg-color-feedback-danger);
}

.rr-chave {
  display: block;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}

.rr-selo {
  margin-top: 6px;
}

.rr-tabela .rr-docs {
  width: 160px;
  text-align: center;
}

.rr-docs .v-icon + .v-icon {
  margin-left: 16px;
}

.rr-sem {
  opacity: 0.3;
}

.rr-expandir {
  width: 72px;
  text-align: center;
}

.rr-expandir .v-icon {
  transition: transform var(--rg-motion-duration-base) var(--rg-motion-ease-standard);
}

.rr-expandir [aria-expanded='true'] .v-icon {
  transform: rotate(180deg);
}

.rr-tabela .rr-detalhe td {
  height: auto;
  padding-block: 12px;
}

.rr-detalhe__pares {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 16px;
}

.rr-vazia {
  text-align: center;
}

.rr-link {
  color: var(--rg-primitive-blue-700);
}

.rr-rodape {
  padding: 14px 20px;
}

@media (max-width: 720px) {
  .rr-dados,
  .rr-corpo {
    padding: 12px;
  }
}
</style>
