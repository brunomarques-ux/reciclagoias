<script setup lang="ts">
/**
 * Os e-mails do complemento dentro de uma moldura de cliente de e-mail.
 *
 * É só visual: um frame para mostrar o e-mail como ele chega, com as proporções
 * reais (corpo de 680 px), igual ao mockup do Figma. Nada aqui funciona como caixa
 * de entrada. O e-mail de correção lista o que o analista devolveu na análise,
 * campos e documentos (rodada de 16/10), com o motivo de cada um; sem análise
 * feita, mostra o exemplo do Figma.
 *
 * Planning de 13/11/2026 (Figma `6507:5392` e `6507:5886`, L1·1 e L1·3): os dois
 * e-mails da validade dos documentos, o aviso a 30 dias e o de documento vencido.
 * Os botões levam à etapa Documentos, dentro de Minha Conta.
 *
 * Regras de 19/11/2026 (Figma: página `Novembro 2026 · Validade e bloqueio · Regras
 * de 19/11`, seção `6558:1924`): quatro e-mails da validade. Lembretes de 60 e 30
 * dias, aviso no dia do vencimento com o prazo de 10 dias e o que fica suspenso, e
 * o último aviso 5 dias antes do bloqueio. O e-mail de vencido deixa de dizer que o
 * cadastro está bloqueado. As datas saem do vencimento (prazosDaValidade).
 *
 * Reunião de 26/11/2026 com a SEMAD: textos revisados pela Thainá ("análise" no lugar
 * de "conferência", "documento atualizado" no lugar de "novo") e um quinto e-mail, no
 * dia do bloqueio.
 *
 * Pacote de 14 e 16/12/2026 (documento "Atualizações no Sistema Operador Logístico" da Thainá; modelos de comunicados
 * da SEMAD; prazos confirmados no grupo em 16/12):
 * - "Aprovação" vira "ativação". O cadastro aprovado vira cadastro ativo.
 * - Os e-mails de ativação e de pendências usam o texto dos modelos de comunicados. A pendência tem dois modelos: o da
 *   cooperativa, que explica para que servem as informações, e o do privado, mais curto.
 * - Vencido, o cadastro entra em pré-bloqueio por 30 dias (eram 10). Bloqueio total no 31º dia. O aviso de 5 dias
 *   continua, no 26º dia (leitura nossa, a confirmar com a SEMAD).
 * - Os passos encurtam: "Envie o documento.", "Faça o envio do documento.", "Envie o cadastro novamente."
 */
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { DOCUMENTOS_EXIGIDOS, CADASTROS_DE_EXEMPLO, PRE_CADASTRO, VALIDADE_DEMO } from '@/data/mocks/operador';
import { DIAS_DE_PRE_BLOQUEIO, prazosDaValidade, useComplementoStore } from '@/stores/complemento';

const route = useRoute();
const router = useRouter();
const c = useComplementoStore();

type Qual =
  | 'ativacao'
  | 'correcao'
  | 'correcao-privado'
  | 'aprovado'
  | 'vence-60'
  | 'vencendo'
  | 'vencido'
  | 'bloqueio-em-5-dias'
  | 'bloqueado';
const QUAIS: { id: Qual; rotulo: string }[] = [
  { id: 'ativacao', rotulo: 'Ativação' },
  { id: 'correcao', rotulo: 'Pendências (cooperativa)' },
  { id: 'correcao-privado', rotulo: 'Pendências (privado)' },
  { id: 'aprovado', rotulo: 'Cadastro ativo' },
  { id: 'vence-60', rotulo: 'Vence em 60 dias' },
  { id: 'vencendo', rotulo: 'Vence em 30 dias' },
  { id: 'vencido', rotulo: 'Venceu hoje' },
  { id: 'bloqueio-em-5-dias', rotulo: '5 dias para o bloqueio' },
  { id: 'bloqueado', rotulo: 'Bloqueado' },
];
const qual = computed<Qual>(() => QUAIS.find((q) => q.id === route.query.email)?.id ?? 'ativacao');

const ASSUNTO: Record<Qual, string> = {
  ativacao: 'Confirme seu e-mail para continuar o cadastro',
  correcao: 'Pendências no cadastro de operador logístico no RECICLA GOIÁS',
  'correcao-privado': 'Pendências no cadastro de operador logístico no RECICLA GOIÁS',
  aprovado: 'Ativação do cadastro de operador logístico no RECICLA GOIÁS',
  'vence-60': 'Documento vence em 60 dias no Recicla Goiás',
  vencendo: 'Documento vence em 30 dias no Recicla Goiás',
  vencido: `Documento vencido: ${DIAS_DE_PRE_BLOQUEIO} dias para regularizar no Recicla Goiás`,
  'bloqueio-em-5-dias': 'Faltam 5 dias para o bloqueio do cadastro no Recicla Goiás',
  bloqueado: 'Cadastro bloqueado por documentação vencida no Recicla Goiás',
};
/** "14/12/2026" vira "14 de dez. de 2026, 08:00", como o Gmail mostra. */
const MESES = ['jan.', 'fev.', 'mar.', 'abr.', 'maio', 'jun.', 'jul.', 'ago.', 'set.', 'out.', 'nov.', 'dez.'];
const porExtenso = (data: string) => {
  const [d, m, a] = data.split('/');
  return `${Number(d)} de ${MESES[Number(m) - 1]} de ${a}, 08:00`;
};
const QUANDO = computed<Record<Qual, string>>(() => ({
  ativacao: '08:02 (há 34 minutos)',
  correcao: '4 de set. de 2026, 16:20',
  'correcao-privado': '5 de set. de 2026, 11:40',
  aprovado: '8 de set. de 2026, 10:05',
  'vence-60': porExtenso(prazos.value.lembrete60),
  vencendo: porExtenso(prazos.value.lembrete30),
  vencido: porExtenso(prazos.value.venceEm),
  'bloqueio-em-5-dias': porExtenso(prazos.value.ultimoAviso),
  bloqueado: porExtenso(prazos.value.bloqueioEm),
}));

// ---- validade dos documentos: o documento e a data vêm da store; sem cenário, o exemplo do Figma ----
const docDaValidade = computed(
  () => DOCUMENTOS_EXIGIDOS.find((d) => d.id === (c.vencimento?.doc ?? VALIDADE_DEMO.doc)) ?? DOCUMENTOS_EXIGIDOS[0]!,
);
const rotuloMinusculo = computed(() => {
  const r = docDaValidade.value.rotulo;
  return r.charAt(0).toLowerCase() + r.slice(1);
});
const nomeCurto = computed(() => docDaValidade.value.nomeCurto ?? 'documento');
const venceEm = computed(() => c.vencimento?.venceEm ?? VALIDADE_DEMO.venceEm);
const prazos = computed(() => prazosDaValidade(venceEm.value));
/** Os dois lembretes antes de vencer: o mesmo e-mail, com o prazo de cada um. */
const diasParaVencer = computed(() => (qual.value === 'vence-60' ? 60 : 30));

/** Os dois e-mails da validade levam à etapa Documentos, em Minha Conta. */
function abrirDocumentos() {
  c.irPara(2);
  void router.push('/operador');
}

const itensCorrecao = computed(() => {
  const ids = Object.keys(c.devolvidos);
  if (!ids.length) {
    return [
      {
        nome: 'Alvará de funcionamento',
        motivo: 'o documento apresentado está vencido desde março de 2026. Anexe o alvará válido e atualizado.',
      },
      {
        nome: 'Telefone (com DDD)',
        motivo: 'o telefone informado não atende. Informe um número de contato ativo, com DDD.',
      },
    ];
  }
  return ids.map((id) => ({
    nome: c.rotuloDoItem(id),
    motivo: c.devolvidos[id] ?? '',
  }));
});

/** Data da ativação no histórico; sem ativação feita, a do exemplo do Figma. */
const aprovadoEm = computed(
  () => c.historico.find((h) => h.titulo === 'Cadastro ativado')?.data.split(',')[0] ?? '08/09/2026',
);

/** Pendências: a cooperativa é a Recicla Cerrado; o privado, uma empresa da lista do Admin (dados inventados). */
const privado = computed(() => qual.value === 'correcao-privado');
const EMPRESA_DE_EXEMPLO = CADASTROS_DE_EXEMPLO.find((p) => p.tipoOrganizacao === 'empresa')!;
const orgDaPendencia = computed(() => (privado.value ? EMPRESA_DE_EXEMPLO : PRE_CADASTRO));
/** Os modelos de comunicados assinam pelo Comitê; os demais e-mails, pela equipe do Recicla Goiás. */
const doComite = computed(() => qual.value === 'aprovado' || qual.value === 'correcao' || privado.value);

const PASTAS = ['Caixa de entrada', 'Com estrela', 'Adiados', 'Importante', 'Enviados', 'Rascunhos', 'Lixeira'];

/** Primeiro clique confirma; os seguintes dizem que já está confirmado (sessão da aba). */
function confirmarEmail() {
  let ja = false;
  try {
    ja = sessionStorage.getItem('rg:email-confirmado') === '1';
    sessionStorage.setItem('rg:email-confirmado', '1');
  } catch {
    /* ok */
  }
  void router.push({ name: 'entrar', query: { perfil: 'operador', destino: '/operador', confirmacao: ja ? 'ja' : 'ok' } });
}

function trocar(q: Qual) {
  void router.replace({ query: { email: q } });
}
</script>

<template>
  <div class="gm">
    <header class="gm__topo">
      <v-icon icon="mdi-menu" size="22" class="gm__ico" aria-hidden="true" />
      <span class="gm__logo" aria-hidden="true">
        <svg viewBox="0 0 48 36" width="28" height="21"><path d="M4 36h8V17L0 8v24a4 4 0 0 0 4 4z" fill="#4285f4" /><path d="M36 36h8a4 4 0 0 0 4-4V8l-12 9z" fill="#34a853" /><path d="M36 2v15l12-9V4c0-3.7-4.2-5.8-7.2-3.6z" fill="#fbbc04" /><path d="M12 17V2l12 9 12-9v15L24 26z" fill="#ea4335" /><path d="M0 4v4l12 9V2L7.2.4C4.2-1.8 0 .3 0 4z" fill="#c5221f" /></svg>
        Gmail
      </span>
      <div class="gm__busca"><v-icon icon="mdi-magnify" size="20" aria-hidden="true" /> Pesquisar e-mail</div>
      <span class="gm__avatar" aria-hidden="true">RC</span>
    </header>

    <div class="gm__corpo">
      <aside class="gm__lateral" aria-hidden="true">
        <span class="gm__escrever"><v-icon icon="mdi-pencil-outline" size="20" /> Escrever</span>
        <span v-for="(p, i) in PASTAS" :key="p" class="gm__pasta" :class="{ 'gm__pasta--ativa': i === 0 }">
          {{ p }}<small v-if="i === 0">3</small>
        </span>
      </aside>

      <main class="gm__painel">
        <div class="gm__acoes" aria-hidden="true">
          <v-icon icon="mdi-arrow-left" size="18" /><v-icon icon="mdi-archive-outline" size="18" /><v-icon icon="mdi-alert-octagon-outline" size="18" /><v-icon icon="mdi-delete-outline" size="18" />
          <span class="gm__pag">1 de 3</span>
        </div>

        <div class="gm__assunto">
          <h1>{{ ASSUNTO[qual] }}</h1>
          <span class="gm__etiqueta">Caixa de entrada ×</span>
        </div>

        <div class="gm__remetente">
          <span class="gm__foto" aria-hidden="true"><v-icon icon="mdi-account" size="22" /></span>
          <div>
            <p><strong>Recicla Goiás</strong> &lt;nao-responda@goias.gov.br&gt;</p>
            <p class="gm__para">para mim ▾</p>
          </div>
          <span class="gm__quando">{{ QUANDO[qual] }}</span>
        </div>

        <!-- o e-mail em tamanho real -->
        <div class="em">
          <article class="em__card">
            <img class="em__brasao" src="/img/emails/brasao-goias-transparente.png" alt="Brasão do Estado de Goiás" width="89" height="119" />

            <template v-if="qual === 'ativacao'">
              <h2 class="em__titulo">Confirme seu e-mail para continuar o cadastro</h2>
              <p class="em__saudacao">Prezado(a) representante da {{ PRE_CADASTRO.razaoSocial }},</p>
              <p>Seu pré-cadastro como operador logístico foi realizado no Recicla Goiás. Depois da confirmação, você poderá acessar o sistema e continuar com o preenchimento do cadastro.</p>
              <dl class="em__resumo">
                <div><dt>Organização</dt><dd>{{ PRE_CADASTRO.razaoSocial }}</dd></div>
                <div><dt>CNPJ</dt><dd>{{ PRE_CADASTRO.cnpj }}</dd></div>
                <div><dt>Perfil</dt><dd>Operador logístico</dd></div>
              </dl>
              <div class="em__caixa em__caixa--info">
                <strong>Documentos necessários</strong>
                <ul><li v-for="d in DOCUMENTOS_EXIGIDOS" :key="d.id">{{ d.rotulo }}</li></ul>
              </div>
              <p><strong class="em__forte">Não é necessário enviar esses documentos por e-mail.</strong> O envio é feito pelo sistema, no complemento de cadastro, em arquivos PDF.</p>
              <p>Para continuar, confirme o endereço de e-mail informado. O botão abre o módulo Operador Logístico; se o e-mail já estiver confirmado, ele leva direto ao acesso. Até a ativação, o acesso fica restrito ao complemento de cadastro.</p>
              <a class="em__botao" href="#" @click.prevent="confirmarEmail">Confirmar e-mail</a>
            </template>

            <!-- Modelos 2 (cooperativas e associações) e 3 (operadores privados) dos comunicados da SEMAD, 14/12/2026.
                 "Impedem sua aprovação" do modelo 2 virou "ativação", pela regra do mesmo pacote. -->
            <template v-else-if="qual === 'correcao' || qual === 'correcao-privado'">
              <h2 class="em__titulo">Pendências no cadastro</h2>
              <p class="em__saudacao">Prezado(a),</p>
              <p>O cadastro de operador logístico da {{ privado ? 'empresa' : 'organização' }} {{ orgDaPendencia.razaoSocial }}, inscrita no CNPJ sob o nº {{ orgDaPendencia.cnpj }}, consta no Sistema RECICLA GOIÁS com pendências que impedem sua ativação. O registro de notas fiscais eletrônicas e a transferência de massa ficarão indisponíveis até que sejam resolvidas as pendências indicadas abaixo.</p>
              <div class="em__caixa em__caixa--erro">
                <strong>Pendências</strong>
                <ul><li v-for="i in itensCorrecao" :key="i.nome"><b>{{ i.nome }}:</b> {{ i.motivo }}</li></ul>
              </div>
              <template v-if="!privado">
                <p>Ressaltamos que, embora o cadastro não possa ser ativado neste momento, o seu preenchimento representa uma etapa de grande importância. As informações fornecidas permitem ampliar o conhecimento sobre a realidade das cooperativas e associações de catadores em Goiás, possibilitando identificar suas principais fragilidades e necessidades. Esse diagnóstico constitui uma importante ferramenta para subsidiar o planejamento e a elaboração de políticas públicas, bem como direcionar ações de apoio, fortalecimento e desenvolvimento dessas organizações.</p>
                <p>Agradecemos a colaboração da organização no preenchimento do cadastro.</p>
              </template>
              <p class="em__saudacao">O que você deve fazer</p>
              <ol class="em__passos">
                <li>Corrija os dados e providencie os documentos válidos e atualizados.</li>
                <li>Atualize o cadastro no sistema.</li>
                <li>Envie o cadastro novamente.</li>
              </ol>
              <RouterLink class="em__botao" to="/operador">Corrigir o cadastro</RouterLink>
            </template>

            <template v-else-if="qual === 'vence-60' || qual === 'vencendo'">
              <h2 class="em__titulo">Documento vence em {{ diasParaVencer }} dias</h2>
              <p class="em__saudacao">Prezado(a) representante da {{ PRE_CADASTRO.razaoSocial }},</p>
              <p><strong class="em__forte">O {{ rotuloMinusculo }} da cooperativa vence em {{ diasParaVencer }} dias.</strong></p>
              <p>Para que seu cadastro continue ativo, envie o documento atualizado antes do vencimento.</p>
              <dl class="em__resumo">
                <div><dt>Organização</dt><dd>{{ PRE_CADASTRO.razaoSocial }}</dd></div>
                <div><dt>CNPJ</dt><dd>{{ PRE_CADASTRO.cnpj }}</dd></div>
                <div><dt>Documento</dt><dd>{{ docDaValidade.rotulo }}</dd></div>
                <div><dt>Vence em</dt><dd>{{ venceEm }}</dd></div>
              </dl>
              <p class="em__saudacao">O que fazer</p>
              <ol class="em__passos">
                <li>Acesse o sistema e abra a etapa Documentos, em Minha Conta.</li>
                <li>Anexe o {{ nomeCurto }} atualizado e informe a data de validade.</li>
                <li>Envie o documento.</li>
              </ol>
              <a class="em__botao" href="/operador" @click.prevent="abrirDocumentos">Atualizar documento</a>
              <div class="em__caixa em__caixa--atencao">
                <strong>Se o documento vencer</strong>
                <p>Após a data de validade, o cadastro entra em pré-bloqueio por {{ DIAS_DE_PRE_BLOQUEIO }} dias corridos, sem a inclusão de novas notas fiscais. Caso não seja regularizado nesse prazo, o seu cadastro será bloqueado.</p>
              </div>
              <p>Se o documento já foi atualizado, desconsidere este aviso.</p>
            </template>

            <template v-else-if="qual === 'vencido'">
              <h2 class="em__titulo">Documento vencido</h2>
              <p class="em__saudacao">Prezado(a) representante da {{ PRE_CADASTRO.razaoSocial }},</p>
              <p><strong class="em__forte">O {{ rotuloMinusculo }} da cooperativa venceu hoje, {{ venceEm }}.</strong></p>
              <p>O cadastro entrou em pré-bloqueio. Você tem {{ DIAS_DE_PRE_BLOQUEIO }} dias corridos, até {{ prazos.prazoAte }}, para enviar o documento atualizado.</p>
              <dl class="em__resumo">
                <div><dt>Organização</dt><dd>{{ PRE_CADASTRO.razaoSocial }}</dd></div>
                <div><dt>CNPJ</dt><dd>{{ PRE_CADASTRO.cnpj }}</dd></div>
                <div><dt>Documento</dt><dd>{{ docDaValidade.rotulo }}</dd></div>
                <div><dt>Venceu em</dt><dd>{{ venceEm }}</dd></div>
                <div><dt>Prazo para regularizar</dt><dd>{{ prazos.prazoAte }}</dd></div>
              </dl>
              <div class="em__caixa em__caixa--atencao">
                <strong>Pré-bloqueio até {{ prazos.prazoAte }}</strong>
                <ul>
                  <li>A transferência de créditos continua em operação.</li>
                  <li>A inclusão de novas notas fiscais está suspensa.</li>
                  <li>A partir de {{ prazos.bloqueioEm }}, caso o documento não seja atualizado dentro do prazo informado, o cadastro será bloqueado.</li>
                </ul>
              </div>
              <p class="em__saudacao">Como regularizar</p>
              <ol class="em__passos">
                <li>Acesse o sistema e abra a etapa Documentos, em Minha Conta.</li>
                <li>Anexe o {{ nomeCurto }} atualizado e informe a data de validade.</li>
                <li>Faça o envio do documento.</li>
              </ol>
              <a class="em__botao" href="/operador" @click.prevent="abrirDocumentos">Atualizar documento</a>
              <p>Os demais documentos não necessitam de atualização.</p>
            </template>

            <template v-else-if="qual === 'bloqueio-em-5-dias'">
              <h2 class="em__titulo">Faltam 5 dias para o bloqueio</h2>
              <p class="em__saudacao">Prezado(a) representante da {{ PRE_CADASTRO.razaoSocial }},</p>
              <p><strong class="em__forte">O {{ rotuloMinusculo }} da cooperativa venceu em {{ venceEm }} e ainda não foi atualizado.</strong></p>
              <dl class="em__resumo">
                <div><dt>Organização</dt><dd>{{ PRE_CADASTRO.razaoSocial }}</dd></div>
                <div><dt>CNPJ</dt><dd>{{ PRE_CADASTRO.cnpj }}</dd></div>
                <div><dt>Documento</dt><dd>{{ docDaValidade.rotulo }}</dd></div>
                <div><dt>Bloqueio em</dt><dd>{{ prazos.bloqueioEm }}</dd></div>
              </dl>
              <div class="em__caixa em__caixa--erro">
                <strong>Se o documento atualizado não for enviado até {{ prazos.prazoAte }}</strong>
                <ul>
                  <li>O cadastro será bloqueado a partir de {{ prazos.bloqueioEm }}.</li>
                  <li>Nenhuma operação poderá ser feita no sistema até a regularização.</li>
                </ul>
              </div>
              <p class="em__saudacao">Como regularizar</p>
              <ol class="em__passos">
                <li>Acesse o sistema e abra a etapa Documentos, em Minha Conta.</li>
                <li>Anexe o {{ nomeCurto }} atualizado e informe a data de validade.</li>
                <li>Envie o documento.</li>
              </ol>
              <a class="em__botao" href="/operador" @click.prevent="abrirDocumentos">Atualizar documento</a>
              <p>Se o documento já foi enviado, desconsidere este aviso.</p>
            </template>

            <!-- Reunião de 26/11 com a SEMAD: o bloqueio também avisa por e-mail. Texto nosso, a partir do aviso
                 da tela de cadastro bloqueado revisado pela Thainá. -->
            <template v-else-if="qual === 'bloqueado'">
              <h2 class="em__titulo">Cadastro bloqueado</h2>
              <p class="em__saudacao">Prezado(a) representante da {{ PRE_CADASTRO.razaoSocial }},</p>
              <p><strong class="em__forte">O cadastro da cooperativa foi bloqueado em {{ prazos.bloqueioEm }}.</strong></p>
              <p>O {{ rotuloMinusculo }} venceu em {{ venceEm }} e o prazo de {{ DIAS_DE_PRE_BLOQUEIO }} dias para regularização terminou em {{ prazos.prazoAte }}.</p>
              <dl class="em__resumo">
                <div><dt>Organização</dt><dd>{{ PRE_CADASTRO.razaoSocial }}</dd></div>
                <div><dt>CNPJ</dt><dd>{{ PRE_CADASTRO.cnpj }}</dd></div>
                <div><dt>Documento</dt><dd>{{ docDaValidade.rotulo }}</dd></div>
                <div><dt>Bloqueado em</dt><dd>{{ prazos.bloqueioEm }}</dd></div>
              </dl>
              <div class="em__caixa em__caixa--erro">
                <strong>Até a atualização do documento</strong>
                <ul>
                  <li>Nenhuma operação além da substituição do documento pode ser realizada no sistema.</li>
                  <li>A inclusão de notas fiscais e a transferência de créditos ficam suspensas.</li>
                </ul>
              </div>
              <p class="em__saudacao">Como regularizar</p>
              <ol class="em__passos">
                <li>Acesse o sistema e abra a etapa Documentos, em Minha Conta.</li>
                <li>Anexe o {{ nomeCurto }} atualizado e informe a data de validade.</li>
                <li>Faça o envio do documento.</li>
              </ol>
              <a class="em__botao" href="/operador" @click.prevent="abrirDocumentos">Atualizar documento</a>
              <p>Os demais documentos não necessitam de atualização.</p>
            </template>

            <!-- Modelo 1 dos comunicados da SEMAD, 14/12/2026. O título é o do documento da Thainá ("Cadastro ativo").
                 A linha do manual em anexo continua, do e-mail anterior. -->
            <template v-else>
              <h2 class="em__titulo">Cadastro ativo</h2>
              <p class="em__saudacao">Prezado(a),</p>
              <p><strong class="em__forte">O Comitê Estadual de Logística Reversa de Goiás informa que o cadastro de operador logístico da {{ PRE_CADASTRO.razaoSocial }}, inscrita no CNPJ sob o nº {{ PRE_CADASTRO.cnpj }}, foi ativado no Sistema RECICLA GOIÁS.</strong></p>
              <dl class="em__resumo">
                <div><dt>Organização</dt><dd>{{ PRE_CADASTRO.razaoSocial }}</dd></div>
                <div><dt>CNPJ</dt><dd>{{ PRE_CADASTRO.cnpj }}</dd></div>
                <div><dt>Protocolo</dt><dd>{{ c.protocolo }}</dd></div>
                <div><dt>Ativado em</dt><dd>{{ aprovadoEm }}</dd></div>
              </dl>
              <p>Com a ativação do cadastro, a organização já pode registrar suas notas fiscais eletrônicas no Módulo Operador Logístico. O registro poderá ser realizado a qualquer momento do ano, enquanto as transferências de massa ocorrerão no período de entrega dos relatórios de resultados dos sistemas de logística reversa.</p>
              <p>Ressaltamos que, conforme declarado no ato do cadastramento, a organização permanece responsável pela veracidade das informações fornecidas e pela autenticidade dos documentos apresentados.</p>
              <p>O manual em anexo mostra, passo a passo, como incluir notas fiscais e fazer transferências. Se preferir, o mesmo passo a passo está no <a href="#" @click.prevent>tutorial em vídeo</a>.</p>
              <RouterLink class="em__botao" to="/operador">Acessar o sistema</RouterLink>
              <p>Agradecemos a participação da organização no sistema de logística reversa de embalagens em Goiás.</p>
            </template>

            <p v-if="doComite">Em caso de dúvidas, entre em contato pelo WhatsApp institucional (62) 9 9975-4853 ou pelo e-mail <a href="#" @click.prevent>logisticareversa.meioambiente@goias.gov.br</a>.</p>
            <p v-else>Em caso de dúvidas ou dificuldades, entre em contato pelo canal de atendimento: <a href="#" @click.prevent>logisticareversa.meioambiente@goias.gov.br</a>.</p>
            <p>Atenciosamente,<br />{{ doComite ? 'Comitê Estadual de Logística Reversa de Goiás' : 'Equipe Recicla Goiás' }}</p>
            <p class="em__rodape">Mensagem automática, não é necessário responder.</p>
          </article>
        </div>

        <div v-if="qual === 'aprovado'" class="gm__anexos">
          <p>Um anexo · Verificado pelo Gmail</p>
          <div class="gm__anexo">
            <div class="gm__miniatura"><span>PDF</span></div>
            <span class="gm__nomearq">Manual do operador logístico.pdf</span>
          </div>
        </div>
      </main>
    </div>

    <!-- ferramenta de protótipo, fora da moldura -->
    <nav class="gm__troca" data-prototipo aria-label="Qual e-mail mostrar">
      <button v-for="q in QUAIS" :key="q.id" type="button" :class="{ ativo: q.id === qual }" @click="trocar(q.id)">
        {{ q.rotulo }}
      </button>
    </nav>
  </div>
</template>

<style scoped>
.gm { min-height: 100vh; background: #f6f8fc; font-family: Roboto, Arial, sans-serif; color: #1f1f1f; }
.gm__topo { display: flex; align-items: center; gap: 16px; height: 64px; padding: 0 16px; }
.gm__ico { color: #444746; }
.gm__logo { display: flex; align-items: center; gap: 8px; width: 170px; font-size: 22px; color: #444746; }
.gm__busca { display: flex; align-items: center; gap: 12px; flex: 0 1 720px; height: 48px; padding: 0 16px; border-radius: 24px; background: #eaf1fb; color: #444746; font-size: 16px; }
.gm__avatar { margin-left: auto; display: grid; place-items: center; width: 32px; height: 32px; border-radius: 50%; background: #1f8344; color: #fff; font-size: 13px; font-weight: 600; }
.gm__corpo { display: flex; }
.gm__lateral { flex: 0 0 256px; display: flex; flex-direction: column; gap: 2px; padding: 8px 16px 8px 8px; }
.gm__escrever { display: inline-flex; align-self: flex-start; align-items: center; gap: 12px; height: 56px; margin: 0 0 16px 8px; padding: 0 20px; border-radius: 16px; background: #c2e7ff; font-size: 14px; font-weight: 500; }
.gm__pasta { display: flex; justify-content: space-between; height: 32px; align-items: center; padding: 0 12px 0 26px; border-radius: 0 16px 16px 0; font-size: 14px; }
.gm__pasta--ativa { background: #d3e3fd; font-weight: 700; }
.gm__pasta small { font-size: 12px; }
.gm__painel { flex: 1; min-width: 0; margin: 0 16px 16px 0; padding-bottom: 32px; border-radius: 16px; background: #fff; }
.gm__acoes { display: flex; align-items: center; gap: 22px; height: 48px; padding: 0 16px; color: #444746; }
.gm__pag { margin-left: auto; font-size: 12px; }
.gm__assunto { display: flex; align-items: center; gap: 12px; padding: 12px 16px 12px 72px; }
.gm__assunto h1 { margin: 0; font-size: 22px; font-weight: 400; }
.gm__etiqueta { padding: 0 6px; border-radius: 4px; background: #ddd; font-size: 12px; color: #444746; }
.gm__remetente { display: flex; align-items: flex-start; gap: 12px; padding: 8px 24px 16px 16px; font-size: 14px; }
.gm__remetente p { margin: 0; }
.gm__foto { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 50%; background: #e8eaed; color: #9aa0a6; }
.gm__para { font-size: 12px; color: #5e5e5e; }
.gm__quando { margin-left: auto; font-size: 12px; color: #5e5e5e; }

.gm__anexos { margin: 24px 0 0 72px; font-size: 14px; color: #444746; }
.gm__anexos p { margin: 0 0 12px; }
.gm__anexo { width: 220px; border: 1px solid #dadce0; border-radius: 8px; overflow: hidden; }
.gm__miniatura { display: grid; place-items: center; height: 96px; background: #f1f3f4; }
.gm__miniatura span { padding: 4px 12px; border-radius: 6px; background: #dc2626; color: #fff; font-size: 13px; font-weight: 700; }
.gm__nomearq { display: block; padding: 8px 12px; font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.gm__troca { position: fixed; left: 16px; bottom: 16px; display: flex; gap: 4px; padding: 4px; border-radius: 999px; background: #1f1f1f; box-shadow: 0 4px 16px rgb(0 0 0 / 0.2); }
.gm__troca button { border: none; border-radius: 999px; padding: 6px 14px; background: none; color: #fff; font: 500 13px Roboto, Arial, sans-serif; cursor: pointer; }
.gm__troca button.ativo { background: #fff; color: #1f1f1f; }

/* e-mail: as mesmas medidas e cores do frame do Figma, com os tokens do protótipo */
.em { width: 680px; margin: 8px auto 0; padding: 40px; background: var(--rg-color-surface-muted); font-family: 'Inter Variable', Inter, sans-serif; }
.em__card { display: flex; flex-direction: column; gap: 20px; padding: 40px 40px 32px; background: var(--rg-color-surface-raised); border: 1px solid var(--rg-color-border-subtle); border-radius: 14px; font-size: 14px; line-height: 20px; color: var(--rg-color-text-secondary); }
.em__card p { margin: 0; }
.em__card a { color: var(--rg-color-text-brand); }
.em__brasao { align-self: center; }
.em__titulo { margin: 0; text-align: center; font-size: 20px; line-height: 26px; font-weight: 700; color: var(--rg-color-text-brand); }
.em__saudacao { font-weight: 600; color: var(--rg-color-text-primary); }
.em__forte { color: var(--rg-color-text-primary); }
.em__resumo { margin: 0; padding: 8px 20px; border-radius: 10px; background: var(--rg-color-surface-subtle); }
.em__resumo div { display: flex; justify-content: space-between; gap: 12px; padding: 12px 0; }
.em__resumo div + div { border-top: 1px solid var(--rg-color-border-subtle); }
.em__resumo dt { color: var(--rg-color-text-muted); }
.em__resumo dd { margin: 0; font-weight: 600; color: var(--rg-color-text-primary); text-align: right; }
.em__caixa { display: flex; flex-direction: column; gap: 8px; padding: 16px; border-radius: 10px; }
.em__caixa ul { margin: 0; padding-left: 20px; }
.em__caixa--info { background: var(--rg-color-feedback-info-soft); }
.em__caixa--info strong { color: var(--rg-color-feedback-info); }
.em__caixa--atencao { background: var(--rg-color-feedback-warning-soft); }
.em__caixa--atencao strong { color: var(--rg-color-text-primary); }
.em__caixa--erro { background: var(--rg-color-feedback-danger-soft); }
.em__caixa--erro strong { color: var(--rg-primitive-red-700); }
.em__caixa--erro b { color: var(--rg-color-text-primary); }
.em__passos { margin: -12px 0 0; padding-left: 20px; }
.em__passos li + li, .em__caixa li + li { margin-top: 6px; }
.em__botao { display: grid; place-items: center; height: 48px; border-radius: 10px; background: var(--rg-color-action-primary); color: var(--rg-color-text-on-brand) !important; font-size: 15px; font-weight: 600; text-decoration: none; }
.em__rodape { text-align: center; font-size: 12px; color: var(--rg-color-text-muted); }
</style>
