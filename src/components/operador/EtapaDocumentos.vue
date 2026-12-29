<script setup lang="ts">
/**
 * Etapa 2 · Documentos — os 11 itens do formulário da SIC, um anexo por item.
 *
 * Sarah, 28/12/2026, a última definição: na cooperativa os documentos não são obrigatórios. Cada um pergunta "Vai
 * enviar?", Sim ou Não; em Não, abre a justificativa daquele documento, obrigatória. O operador privado não tem a
 * pergunta nem a justificativa, e todos os documentos são obrigatórios. A observação única do fim da etapa saiu.
 * Os textos, o botão de anexar e a validade embaixo do arquivo seguem os prints do sistema que ela mandou no mesmo dia
 * (versão de 23/12), para o tutorial. A validade é opcional e só abre com o arquivo anexado.
 *
 * Anexo simulado: clicar no Dropzone anexa um arquivo de demonstração. O
 * FileRow da biblioteca tem baixar e lixeira, por ícone (nada de "substituir":
 * arquivo errado se apaga e anexa de novo).
 *
 * Correção (L3): o devolvido traz o motivo, o anexo recusado continua listado
 * (só com baixar) e o corrigido entra logo abaixo, com contorno tracejado. O
 * que a análise conferiu fica bloqueado, com o selo Conferido.
 *
 * Planning de 13/11/2026 (Figma: seção `6506:4284`, linha L1):
 * - Dentro de Minha Conta os documentos são só consulta, todos como Conferido.
 * - Bloqueado por documentação vencida (L1·4, `6507:6214`): só o documento vencido
 *   aceita troca. O arquivo vencido continua listado, o novo entra pelo mesmo
 *   Dropzone da correção e a validade é informada no campo ao lado.
 * - Enviado para conferência (L1·5, `6507:6524`): o documento novo fica só para
 *   consulta, com o chip Em conferência e a validade travada.
 * Regras de 19/11/2026 (Figma `6558:1924`): a troca abre também antes de vencer
 * (lembretes de 60 e 30 dias) e nos 10 dias de regularização, cada fase com o
 * seu texto. O envio continua o mesmo.
 * Na troca do documento vencido, o campo de validade segue PROVISÓRIO: os prints de 28/12 são só do preenchimento.
 *
 * O nome do licenciamento ganha "dispensa de licença ou protocolo de renovação" (marcação da Thainá, 16/12).
 */
import OxCampo from '@/components/operador/OxCampo.vue';
import { computed } from 'vue';

import OxCartao from '@/components/operador/OxCartao.vue';
import OxEscolhaSimNao from '@/components/operador/OxEscolhaSimNao.vue';
import { DOCUMENTOS_EXIGIDOS } from '@/data/mocks/operador';
import { useComplementoStore } from '@/stores/complemento';

const complemento = useComplementoStore();
const f = complemento.formulario;

const devolvido = (id: string) => complemento.emCorrecao && complemento.devolvidos[id] !== undefined;
/**
 * O documento acompanhado pela validade, enquanto aceita troca: antes de vencer, nos 10 dias de regularização e no
 * bloqueio total (regras de 19/11). É o único que aceita troca.
 */
const vencido = (id: string) => complemento.trocaAberta && complemento.vencimento?.doc === id;
/** O documento novo, enquanto o Admin confere. */
const emConferencia = (id: string) => complemento.emConferencia && complemento.vencimento?.doc === id;
const conferido = (id: string) =>
  (complemento.emCorrecao && complemento.devolvidos[id] === undefined) ||
  (complemento.naMinhaConta && !vencido(id) && !emConferencia(id));
/** Na correção e dentro de Minha Conta, o que já foi conferido não se altera. */
const soConsulta = computed(() => complemento.emCorrecao || complemento.naMinhaConta);

const descricao = computed(() => {
  if (complemento.bloqueado || complemento.emRegularizacao)
    return 'Somente o documento vencido pode ser alterado. Os demais continuam válidos e não precisam ser enviados novamente neste momento.';
  if (complemento.trocaAberta)
    return 'O documento perto do vencimento já pode ser atualizado. Os demais documentos permanecem válidos, sem necessidade de atualização neste momento.';
  if (complemento.emConferencia)
    return 'O documento enviado está em pré-análise. Os demais documentos não necessitam de atualização.';
  if (complemento.naMinhaConta) return 'Os documentos foram conferidos na pré-análise do cadastro e ficam só para consulta.';
  if (complemento.emCorrecao)
    return 'Os documentos conferidos pela pré-análise não podem ser alterados. No documento com pendência, o motivo aparece abaixo do nome.';
  if (!complemento.aceitaSemDocumento) return 'Todos os documentos são obrigatórios. Anexe cada documento em PDF. A validade é opcional: informe a data apenas se o documento tiver vencimento.';
  return 'Anexe cada documento em PDF. Se a cooperativa não vai enviar algum documento, marque “Não” e explique o motivo. A validade é opcional: informe a data apenas se o documento tiver vencimento.';
});

/** O motivo no documento vencido: a recusa da conferência, se houve, ou o vencimento. */
const motivoDoVencido = computed(() => {
  if (complemento.troca.recusa) return complemento.troca.recusa;
  const v = complemento.vencimento;
  const nome = DOCUMENTOS_EXIGIDOS.find((d) => d.id === v?.doc)?.nomeCurto ?? 'documento';
  if (complemento.emRegularizacao)
    return `o ${nome} venceu em ${v?.venceEm ?? ''}. Anexe o ${nome} atualizado e informe a nova data de validade até ${complemento.prazos?.prazoAte ?? ''} para evitar o bloqueio.`;
  if (!complemento.bloqueado)
    return `o ${nome} vence em ${v?.venceEm ?? ''}. Anexe o ${nome} atualizado e informe a nova data de validade.`;
  return `o ${nome} venceu em ${v?.venceEm ?? ''} e não foi atualizado no prazo. Anexe o ${nome} válido e informe a nova data de validade.`;
});
/** O rótulo da nota: antes de vencer não é motivo de recusa, é aviso. */
const rotuloDaNota = computed(() =>
  complemento.troca.recusa || complemento.bloqueado || complemento.emRegularizacao ? 'Motivo:' : 'Aviso:',
);
const erroDaTroca = (qual: 'arquivo' | 'validade') => complemento.errosDaTroca.includes(qual);
/**
 * Validade com calendário (Bruno, 26/11/2026): a entrada é de data nativa (AAAA-MM-DD), a store segue com DD/MM/AAAA,
 * que é como a conferência do Admin e os textos mostram a data.
 */
const paraIso = (v: string) => (/^\d{2}\/\d{2}\/\d{4}$/.test(v) ? v.split('/').reverse().join('-') : '');
const deIso = (v: string) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v.split('-').reverse().join('/') : '');
const emErro = (id: string) => complemento.camposEmErro.includes(id) && !f.documentos[id]?.arquivo && !complemento.naoPossui(id);
/** "Vai enviar?" só aparece para a cooperativa, enquanto o cadastro está aberto para preencher. */
const pergunta = computed(() => complemento.aceitaSemDocumento && !soConsulta.value);
/** O anexo e a validade: sempre no operador privado; na cooperativa, até a resposta ser Não. */
const pedeArquivo = (id: string) => !pergunta.value || f.documentos[id]?.possui !== 'nao';
const textoDoErro = computed(() =>
  complemento.aceitaSemDocumento
    ? 'Anexe o documento ou marque Não, se a cooperativa não vai enviar.'
    : 'Anexe o documento para enviar o cadastro.',
);
const erroDaJustificativa = (id: string) =>
  complemento.camposEmErro.includes(complemento.chaveDaJustificativa(id)) && !complemento.justificativaDe(id)
    ? 'Explique por que o documento não será enviado.'
    : undefined;
</script>

<template>
  <OxCartao
    :titulo="complemento.aceitaSemDocumento ? 'Documentos da cooperativa' : 'Documentos da empresa'"
    :descricao="descricao"
  >
    <ul class="ox-docs">
      <li v-for="doc in DOCUMENTOS_EXIGIDOS" :key="doc.id" class="ox-docs__item">
        <div class="ox-docs__cabeca" :class="{ 'ox-docs__cabeca--pergunta': pergunta }">
          <span :id="`doc-${doc.id}`" class="ox-docs__rotulo">
            {{ doc.rotulo }}<span v-if="!soConsulta" aria-hidden="true"> *</span>
          </span>
          <span v-if="emConferencia(doc.id)" class="ox-docs__em-conferencia">Pré-análise</span>
          <span v-else-if="conferido(doc.id)" class="ox-docs__conferido">Conferido</span>
          <div v-if="pergunta" class="ox-docs__pergunta">
            <span aria-hidden="true">Vai enviar?</span>
            <OxEscolhaSimNao
              :rotulo="`Vai enviar? ${doc.rotulo}`"
              :model-value="f.documentos[doc.id]?.possui ?? null"
              @update:model-value="complemento.responderPossui(doc.id, $event)"
            />
          </div>
        </div>

        <!-- Declaração simplificada (SEMAD, 09/12): baixar o modelo, preencher e anexar. -->
        <p v-if="doc.modelo && !soConsulta && pedeArquivo(doc.id)" class="ox-docs__modelo">
          <span>Baixe o modelo, preencha, assine e anexe aqui.</span>
          <a :href="complemento.aceitaSemDocumento ? doc.modelo.cooperativa : doc.modelo.empresa" class="ox-docs__baixar" download>
            <v-icon icon="mdi-tray-arrow-down" size="16" aria-hidden="true" />
            Baixar o modelo da declaração<span class="ox-oculto">
              {{ complemento.aceitaSemDocumento ? '(cooperativas)' : '(operador privado)' }}</span
            >
          </a>
        </p>

        <p
          v-if="vencido(doc.id)"
          class="ox-docs__nota"
          :class="{ 'ox-docs__nota--aviso': rotuloDaNota === 'Aviso:' }"
          role="note"
        >
          <v-icon icon="mdi-alert" size="16" aria-hidden="true" />
          <span><strong>{{ rotuloDaNota }}</strong> {{ motivoDoVencido }}</span>
        </p>

        <p v-if="devolvido(doc.id)" class="ox-docs__nota" role="note">
          <v-icon icon="mdi-alert" size="16" aria-hidden="true" />
          <span><strong>Motivo:</strong> {{ complemento.devolvidos[doc.id] }}</span>
        </p>

        <!-- Preenchendo: o arquivo e, embaixo, a validade. -->
        <div v-if="!soConsulta && pedeArquivo(doc.id)" class="ox-docs__envio">
          <div class="ox-docs__envio-arquivo">
            <div v-if="f.documentos[doc.id]?.arquivo" class="ox-docs__arquivo">
              <v-icon icon="mdi-paperclip" size="16" aria-hidden="true" />
              <span class="ox-docs__nome">{{ f.documentos[doc.id]?.arquivo }}</span>
              <button type="button" class="ox-docs__icone" :aria-label="`Baixar ${f.documentos[doc.id]?.arquivo}`">
                <v-icon icon="mdi-tray-arrow-down" size="16" aria-hidden="true" />
              </button>
              <button
                type="button"
                class="ox-docs__icone ox-docs__icone--remover"
                :aria-label="`Excluir o arquivo de ${doc.rotulo}`"
                @click="complemento.removerArquivo(doc.id)"
              >
                <v-icon icon="mdi-trash-can-outline" size="16" aria-hidden="true" />
              </button>
            </div>
            <button
              v-else
              type="button"
              class="ox-docs__anexar ox-docs__anexar--pdf"
              :class="{ 'ox-docs__anexar--erro': emErro(doc.id) }"
              :aria-describedby="`doc-${doc.id}`"
              @click="complemento.anexarArquivo(doc.id)"
            >
              <v-icon icon="mdi-paperclip" size="16" aria-hidden="true" />
              <span class="ox-docs__anexar-acao">Anexar PDF (máx. 10 MB)</span>
            </button>
            <p v-if="emErro(doc.id)" class="ox-docs__erro">{{ textoDoErro }}</p>
          </div>
          <OxCampo
            class="ox-docs__validade"
            rotulo="Validade (opcional)"
            tipo="date"
            opcional
            :travado="!f.documentos[doc.id]?.arquivo"
            :dica="f.documentos[doc.id]?.arquivo ? undefined : 'Anexe o documento para informar a validade.'"
            :model-value="paraIso(f.documentos[doc.id]?.validade ?? '')"
            @update:model-value="f.documentos[doc.id]!.validade = deIso($event)"
          />
        </div>

        <!-- Só consulta: o arquivo com o Baixar e a validade informada. -->
        <template v-else-if="f.documentos[doc.id]?.arquivo">
          <div class="ox-docs__arquivo">
            <v-icon icon="mdi-paperclip" size="16" aria-hidden="true" />
            <span class="ox-docs__nome">{{ f.documentos[doc.id]?.arquivo }}</span>
            <button type="button" class="ox-docs__icone" :aria-label="`Baixar ${f.documentos[doc.id]?.arquivo}`">
              <v-icon icon="mdi-tray-arrow-down" size="16" aria-hidden="true" />
            </button>
          </div>
          <p v-if="f.documentos[doc.id]?.validade && !vencido(doc.id) && !emConferencia(doc.id)" class="ox-docs__sem">
            Validade: {{ f.documentos[doc.id]?.validade }}
          </p>
        </template>

        <template v-if="devolvido(doc.id)">
          <div v-if="complemento.arquivoNovo(doc.id)" class="ox-docs__arquivo ox-docs__arquivo--novo">
            <v-icon icon="mdi-paperclip" size="16" aria-hidden="true" />
            <span class="ox-docs__nome">{{ complemento.arquivoNovo(doc.id) }}</span>
            <button type="button" class="ox-docs__icone" :aria-label="`Baixar ${complemento.arquivoNovo(doc.id)}`">
              <v-icon icon="mdi-tray-arrow-down" size="16" aria-hidden="true" />
            </button>
            <button
              type="button"
              class="ox-docs__icone ox-docs__icone--remover"
              :aria-label="`Excluir o arquivo corrigido de ${doc.rotulo}`"
              @click="complemento.removerArquivo(doc.id)"
            >
              <v-icon icon="mdi-trash-can-outline" size="16" aria-hidden="true" />
            </button>
          </div>
          <button v-else type="button" class="ox-docs__anexar" @click="complemento.anexarArquivo(doc.id)">
            <v-icon icon="mdi-tray-arrow-up" size="18" aria-hidden="true" />
            <span>Anexe o documento corrigido em PDF: arraste o arquivo aqui ou selecione do computador</span>
          </button>
        </template>

        <template v-else-if="vencido(doc.id)">
          <div v-if="complemento.troca.arquivo" class="ox-docs__arquivo ox-docs__arquivo--novo">
            <v-icon icon="mdi-paperclip" size="16" aria-hidden="true" />
            <span class="ox-docs__nome">{{ complemento.troca.arquivo }}</span>
            <button type="button" class="ox-docs__icone" :aria-label="`Baixar ${complemento.troca.arquivo}`">
              <v-icon icon="mdi-tray-arrow-down" size="16" aria-hidden="true" />
            </button>
            <button
              type="button"
              class="ox-docs__icone ox-docs__icone--remover"
              :aria-label="`Excluir o arquivo novo de ${doc.rotulo}`"
              @click="complemento.removerDocumentoNovo()"
            >
              <v-icon icon="mdi-trash-can-outline" size="16" aria-hidden="true" />
            </button>
          </div>
          <template v-else>
            <button
              type="button"
              class="ox-docs__anexar"
              :class="{ 'ox-docs__anexar--erro': erroDaTroca('arquivo') }"
              @click="complemento.anexarDocumentoNovo()"
            >
              <v-icon icon="mdi-tray-arrow-up" size="18" aria-hidden="true" />
              <span>Anexe o documento corrigido em PDF: arraste o arquivo aqui ou selecione do computador</span>
            </button>
            <p v-if="erroDaTroca('arquivo')" class="ox-docs__erro" role="alert">
              Anexe o documento atualizado para enviar para pré-análise.
            </p>
          </template>
          <OxCampo
            class="ox-docs__validade"
            rotulo="Validade do documento"
            tipo="date"
            :model-value="paraIso(complemento.troca.validade)"
            :erro="erroDaTroca('validade') ? 'Informe a data de validade do documento novo.' : undefined"
            @update:model-value="complemento.informarValidade(deIso($event))"
          />
        </template>

        <OxCampo
          v-else-if="emConferencia(doc.id)"
          class="ox-docs__validade"
          rotulo="Validade do documento"
          :model-value="complemento.troca.validade"
          travado
        />

        <p v-else-if="complemento.naoPossui(doc.id) && soConsulta" class="ox-docs__sem">
          <v-icon icon="mdi-file-hidden" size="16" aria-hidden="true" />
          <span>
            A cooperativa informou que não vai enviar o documento.
            <template v-if="complemento.justificativaDe(doc.id)">Justificativa: {{ complemento.justificativaDe(doc.id) }}</template>
          </span>
        </p>

        <template v-else-if="complemento.naoPossui(doc.id)">
          <p class="ox-docs__sem">Documento não anexado: fica registrado como pendência para a análise da administração.</p>
          <OxCampo
            class="ox-docs__justificativa"
            rotulo="Por que o documento não será enviado?"
            multilinha
            :model-value="f.documentos[doc.id]!.justificativa"
            :erro="erroDaJustificativa(doc.id)"
            @update:model-value="f.documentos[doc.id]!.justificativa = $event"
          />
        </template>
      </li>
    </ul>
  </OxCartao>
</template>

<style scoped>
.ox-docs {
  margin: 0;
  padding: 0;
  list-style: none;
}

.ox-docs__item {
  display: flex;
  flex-direction: column;
  gap: var(--rg-space-3);
  padding-block: var(--rg-space-4);
}

.ox-docs__modelo {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--rg-space-2) var(--rg-space-4);
  margin: 0;
  font-size: var(--rg-font-size-sm, 14px);
  color: var(--rg-color-text-secondary);
}

.ox-docs__baixar {
  display: inline-flex;
  align-items: center;
  gap: var(--rg-space-1);
  min-height: 32px;
  font-weight: 600;
  color: var(--rg-color-text-brand);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.ox-docs__baixar:hover {
  color: var(--rg-color-action-primary);
}

.ox-oculto {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

.ox-docs__sem {
  display: flex;
  align-items: center;
  gap: var(--rg-space-2);
  margin: 0;
  font-size: var(--rg-font-size-sm, 14px);
  color: var(--rg-color-text-secondary);
}

.ox-docs__item + .ox-docs__item {
  border-top: 1px solid var(--rg-color-border-subtle);
}

.ox-docs__cabeca {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--rg-space-4);
}

.ox-docs__rotulo {
  font-size: var(--rg-font-size-sm);
  font-weight: var(--rg-font-weight-medium);
  color: var(--rg-color-text-primary);
  line-height: var(--rg-line-height-snug);
}

.ox-docs__arquivo {
  display: flex;
  align-items: center;
  gap: var(--rg-space-2);
  padding: var(--rg-space-2) var(--rg-space-3);
  border: 1px solid transparent;
  border-radius: var(--rg-radius-md);
  background: var(--rg-color-surface-muted);
  color: var(--rg-color-text-muted);
}

.ox-docs__arquivo--novo {
  border: 1.5px dashed var(--rg-color-border-brand);
  background: var(--rg-color-surface-raised);
}

.ox-docs__nome {
  flex: 1;
  min-width: 0;
  font-size: var(--rg-font-size-sm);
  color: var(--rg-color-text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ox-docs__icone {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border: none;
  border-radius: var(--rg-radius-sm);
  background: transparent;
  color: var(--rg-color-text-muted);
  cursor: pointer;
}

.ox-docs__icone:hover {
  background: var(--rg-color-surface-subtle);
  color: var(--rg-color-text-brand);
}

.ox-docs__icone--remover:hover {
  color: var(--rg-color-feedback-danger);
}

.ox-docs__icone:focus-visible,
.ox-docs__anexar:focus-visible {
  outline: 2px solid var(--rg-color-action-primary);
  outline-offset: 2px;
}

.ox-docs__anexar {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--rg-space-2);
  min-height: 52px;
  padding-inline: var(--rg-space-4);
  border: 1.5px dashed var(--rg-color-border-base);
  border-radius: var(--rg-radius-md);
  background: var(--rg-color-surface-base);
  font-family: inherit;
  font-size: var(--rg-font-size-sm);
  color: var(--rg-color-text-muted);
  cursor: pointer;
  transition: border-color var(--rg-motion-duration-fast) var(--rg-motion-ease-standard);
}

.ox-docs__anexar:hover {
  border-color: var(--rg-color-border-brand);
}

.ox-docs__anexar--erro {
  border-color: var(--rg-color-feedback-danger);
}

.ox-docs__anexar-acao {
  color: var(--rg-color-text-brand);
  font-weight: var(--rg-font-weight-semibold);
}

.ox-docs__erro {
  margin: 0;
  font-size: var(--rg-font-size-xs);
  color: var(--rg-primitive-red-700);
}

.ox-docs__conferido {
  padding: 2px var(--rg-space-2);
  border-radius: var(--rg-radius-pill);
  background: var(--rg-color-feedback-success-soft);
  color: var(--rg-color-feedback-success);
  font-size: var(--rg-font-size-xs);
  font-weight: var(--rg-font-weight-semibold);
}

.ox-docs__em-conferencia {
  padding: var(--rg-space-1) 10px;
  border-radius: var(--rg-radius-pill);
  background: var(--rg-color-feedback-info-soft);
  color: var(--rg-color-feedback-info);
  font-size: var(--rg-font-size-xs);
  font-weight: var(--rg-font-weight-semibold);
  line-height: 16px;
}

/* Provisório: largura do campo no frame (240). */
.ox-docs__validade {
  width: 240px;
  max-width: 100%;
}

.ox-docs__nota {
  display: flex;
  align-items: flex-start;
  gap: var(--rg-space-2);
  margin: 0;
  padding: var(--rg-space-3) var(--rg-space-4);
  border-radius: var(--rg-radius-md);
  background: var(--rg-color-feedback-danger-soft);
  color: var(--rg-primitive-red-700);
  font-size: var(--rg-font-size-sm);
  line-height: var(--rg-line-height-base);
}

/* Antes de vencer não é recusa: o aviso vai no tom de atenção, como o aviso da Minha Conta. */
.ox-docs__nota--aviso {
  background: var(--rg-color-feedback-warning-soft);
  color: var(--rg-primitive-amber-700);
}

/* Sim ou Não à direita do nome, com a pergunta ao lado. */
.ox-docs__pergunta {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: var(--rg-space-3);
  font-size: var(--rg-font-size-xs);
  font-weight: var(--rg-font-weight-medium);
  color: var(--rg-color-text-secondary);
}

.ox-docs__envio {
  display: flex;
  flex-direction: column;
  gap: var(--rg-space-3);
}

.ox-docs__envio-arquivo {
  display: flex;
  flex-direction: column;
  gap: var(--rg-space-1);
  min-width: 0;
}

/* Anexar: à esquerda, com o clipe, como no sistema. */
.ox-docs__anexar--pdf {
  justify-content: flex-start;
  color: var(--rg-color-text-brand);
}

.ox-docs__envio .ox-docs__arquivo,
.ox-docs__envio .ox-docs__anexar {
  min-height: 44px;
}

@media (max-width: 720px) {
  .ox-docs__cabeca--pergunta {
    flex-direction: column;
    align-items: stretch;
    gap: var(--rg-space-3);
  }

  .ox-docs__pergunta {
    justify-content: space-between;
  }

  .ox-docs__envio .ox-docs__validade {
    width: 100%;
  }
}
</style>
