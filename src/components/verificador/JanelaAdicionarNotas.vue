<script setup lang="ts">
/**
 * Janela "Adicionar notas fiscais" do Verificador de Resultados.
 *
 * Figma: `Recicla Goiás - Figma`, página `06 · Telas · Verificador de Resultados`, seção
 * `Nova proposta · Adicionar nota fiscal (aprovada em 08/12)` (6713:169): L1 com as cinco situações
 * (vazia, com 2 notas, chave já na lista, editando, com 12 notas) e L2 nas telas de 1366 e 1024.
 *
 * PEÇA PARA O DESENVOLVIMENTO. Este arquivo não depende de nada do protótipo: só do Vue 3 e dos ícones
 * `@mdi/font` (as classes `mdi mdi-*`). As cores usam as variáveis do Recicla com o valor de reserva ao lado,
 * então a janela fica igual mesmo onde as variáveis não existem. Quem usa liga quatro funções na API:
 *
 *   conferirChave(chave, idEmEdicao?)  responde onde mais a chave está: 'propria' (já na listagem deste verificador:
 *                                      não entra), 'operador', 'verificador', 'ambos' (entra com o aviso) ou null
 *   adicionar(nota)                    salva a nota na listagem e devolve a nota salva, com id e aviso
 *   salvar(id, nota) / excluir(id)     editam ou tiram uma nota que já entrou
 *
 * Regras (aprovadas pelo Bruno em 08/12 e retorno da Sarah de 07/12):
 *   - cada nota adicionada já fica salva: por isso o rodapé tem só "Concluir", que fecha a janela;
 *   - chave já na listagem do próprio verificador: erro no campo e a nota não entra;
 *   - chave cadastrada por um operador ou por outro verificador: a nota entra, com o aviso vermelho e o texto completo;
 *   - para editar, a nota volta para o mesmo formulário, que vira "Editar nota" e fica marcada na lista;
 *   - com muitas notas, só a lista rola: formulário, total e Concluir ficam no lugar;
 *   - sair com uma nota preenchida e não adicionada (ou com uma edição não salva) não fecha a janela: o rodapé avisa e
 *     pergunta o que fazer. Vale para Concluir, X, clique fora e Esc. Com o formulário vazio, a janela fecha direto
 *     (homologação, 23/12; Figma `05 · Rascunhos`, seção 6940:1554, linha L2, aprovada em 28/12).
 */
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';

export type AvisoDaNota = 'operador' | 'verificador' | 'ambos' | null;
export type SituacaoDaChave = 'propria' | Exclude<AvisoDaNota, null>;

export interface MassasDaNota {
  papel: number;
  plastico: number;
  metal: number;
  vidro: number;
  outros: number;
}

export interface AnexoDaNota {
  nome: string;
  /** O arquivo escolhido no computador (ausente quando a nota veio da API). */
  arquivo?: File;
}

export interface NotaDaJanela {
  id: string;
  /** 44 números, sem espaço. */
  chave: string;
  massas: MassasDaNota;
  cdf: AnexoDaNota | null;
  mtr: AnexoDaNota | null;
  aviso: AvisoDaNota;
}

export type DadosDaNota = Omit<NotaDaJanela, 'id' | 'aviso'>;

const props = withDefaults(
  defineProps<{
    /** Nome do plano vinculado, mostrado no subtítulo. */
    plano: string;
    /** As notas adicionadas nesta janela, já salvas (quem usa a janela guarda a lista). */
    notas: NotaDaJanela[];
    conferirChave: (chave: string, idEmEdicao?: string) => SituacaoDaChave | null | Promise<SituacaoDaChave | null>;
    adicionar: (nota: DadosDaNota) => NotaDaJanela | void | Promise<NotaDaJanela | void>;
    salvar: (id: string, nota: DadosDaNota) => void | Promise<void>;
    excluir: (id: string) => void | Promise<void>;
    /** Abre a escolha do PDF. Sem esta função, a janela usa o seletor de arquivos do navegador. */
    escolherArquivo?: (tipo: 'cdf' | 'mtr') => Promise<AnexoDaNota | null>;
  }>(),
  { escolherArquivo: undefined },
);

const emit = defineEmits<{ (e: 'concluir'): void; (e: 'fechar'): void }>();

const MATERIAIS = [
  { id: 'papel', rotulo: 'Papel', icone: 'mdi-newspaper-variant-outline' },
  { id: 'plastico', rotulo: 'Plástico', icone: 'mdi-recycle' },
  { id: 'metal', rotulo: 'Metal', icone: 'mdi-cog-outline' },
  { id: 'vidro', rotulo: 'Vidro', icone: 'mdi-glass-wine' },
  { id: 'outros', rotulo: 'Outros', icone: 'mdi-dots-horizontal' },
] as const;
type MaterialId = (typeof MATERIAIS)[number]['id'];

const ANEXOS = [
  { id: 'cdf', sigla: 'CDF', nome: 'Certificado de Destinação Final' },
  { id: 'mtr', sigla: 'MTR', nome: 'Manifesto de Transporte de Resíduos' },
] as const;

const SELO: Record<Exclude<AvisoDaNota, null>, string> = {
  operador: 'Já cadastrada por um operador',
  verificador: 'Já cadastrada por outro verificador',
  ambos: 'Já cadastrada por um operador e por outro verificador',
};

const uid = Math.random().toString(36).slice(2, 8);
const id = (sufixo: string) => `jan-nf-${uid}-${sufixo}`;

/* ---------- formulário ---------- */

const form = reactive({
  chave: '',
  massas: { papel: '', plastico: '', metal: '', vidro: '', outros: '' } as Record<MaterialId, string>,
  cdf: null as AnexoDaNota | null,
  mtr: null as AnexoDaNota | null,
});
const ERRO_DA_CHAVE = 'A chave de acesso tem 44 números.';
const ERRO_DA_MASSA = 'Informe a massa de ao menos um material.';
const erroDaChave = ref('');
const erroDaMassa = ref('');
const emEdicao = ref<string | null>(null);
const ocupado = ref(false);

const soNumeros = (v: string) => v.replace(/\D/g, '').slice(0, 44);
const emGrupos = (v: string) => v.replace(/(\d{4})(?=\d)/g, '$1 ');
const chaveLimpa = computed(() => soNumeros(form.chave));

function aoDigitarChave(ev: Event) {
  const campo = ev.target as HTMLInputElement;
  form.chave = emGrupos(soNumeros(campo.value));
  campo.value = form.chave;
  erroDaChave.value = '';
}

const lerMassa = (v: string) => {
  const n = Number.parseFloat(v.replace(/\./g, '').replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : 0;
};
function aoDigitarMassa(material: MaterialId, ev: Event) {
  const campo = ev.target as HTMLInputElement;
  // só números e uma vírgula
  const limpo = campo.value.replace(/[^\d,]/g, '').replace(/,(?=.*,)/g, '');
  form.massas[material] = limpo;
  campo.value = limpo;
  erroDaMassa.value = '';
}

const massasDoForm = computed<MassasDaNota>(() => ({
  papel: lerMassa(form.massas.papel),
  plastico: lerMassa(form.massas.plastico),
  metal: lerMassa(form.massas.metal),
  vidro: lerMassa(form.massas.vidro),
  outros: lerMassa(form.massas.outros),
}));
const somar = (m: MassasDaNota) => m.papel + m.plastico + m.metal + m.vidro + m.outros;
const toneladas = (n: number) => `${n.toLocaleString('pt-BR', { maximumFractionDigits: 3 })} t`;
const totalDoForm = computed(() => somar(massasDoForm.value));

/** Os últimos 12 números da chave, como o título da edição mostra ("Editar nota 0057 1190 2287"). */
const finalDaChave = (chave: string) => emGrupos(chave.slice(-12));

function limparForm() {
  form.chave = '';
  for (const m of MATERIAIS) form.massas[m.id] = '';
  form.cdf = null;
  form.mtr = null;
  erroDaChave.value = '';
  erroDaMassa.value = '';
  emEdicao.value = null;
}

/** Salva a nota do formulário. Devolve true quando ela entrou (ou a edição foi salva). */
async function enviar(): Promise<boolean> {
  if (ocupado.value) return false;
  const chave = chaveLimpa.value;
  if (chave.length !== 44) {
    erroDaChave.value = ERRO_DA_CHAVE;
    campoChave.value?.focus();
    return false;
  }
  if (totalDoForm.value === 0) {
    erroDaMassa.value = ERRO_DA_MASSA;
    return false;
  }
  ocupado.value = true;
  try {
    const situacao = await props.conferirChave(chave, emEdicao.value ?? undefined);
    if (situacao === 'propria') {
      erroDaChave.value = 'Esta nota já está na sua listagem. Não é possível cadastrá-la de novo.';
      saindo.value = false;
      await nextTick();
      campoChave.value?.focus();
      return false;
    }
    const dados: DadosDaNota = { chave, massas: { ...massasDoForm.value }, cdf: form.cdf, mtr: form.mtr };
    if (emEdicao.value) {
      await props.salvar(emEdicao.value, dados);
      anunciar(`Nota ${finalDaChave(chave)} salva.`);
    } else {
      await props.adicionar(dados);
      anunciar(
        situacao ? `Nota adicionada. ${SELO[situacao]}.` : 'Nota adicionada e salva na listagem.',
      );
      await nextTick();
      listaRolavel.value?.scrollTo({ top: 0, behavior: 'smooth' });
    }
    limparForm();
    campoChave.value?.focus();
    return true;
  } finally {
    ocupado.value = false;
  }
}

function editar(nota: NotaDaJanela) {
  confirmandoExclusao.value = null;
  emEdicao.value = nota.id;
  form.chave = emGrupos(nota.chave);
  for (const m of MATERIAIS) form.massas[m.id] = nota.massas[m.id] ? String(nota.massas[m.id]).replace('.', ',') : '';
  form.cdf = nota.cdf;
  form.mtr = nota.mtr;
  erroDaChave.value = '';
  erroDaMassa.value = '';
  comoEstava.value = retratoDoForm();
  aba.value = 'nota';
  void nextTick(() => campoChave.value?.focus());
}

function cancelarEdicao() {
  const editada = emEdicao.value;
  limparForm();
  void nextTick(() => document.getElementById(id(`editar-${editada}`))?.focus());
}

/* ---------- sair com uma nota pela metade ---------- */

/** O formulário como estava quando a edição começou: sem mudança, não há o que perder. */
const comoEstava = ref('');
const retratoDoForm = () => JSON.stringify([chaveLimpa.value, massasDoForm.value, form.cdf?.nome, form.mtr?.nome]);

const temAlgoASalvar = () =>
  emEdicao.value
    ? retratoDoForm() !== comoEstava.value
    : !!(chaveLimpa.value || MATERIAIS.some((m) => form.massas[m.id]) || form.cdf || form.mtr);

/** Verdadeiro enquanto o rodapé pergunta o que fazer com a nota do formulário. */
const saindo = ref(false);
const botaoPrincipal = ref<HTMLButtonElement | null>(null);

const faltaChave = computed(() => chaveLimpa.value.length !== 44);
const faltaMassa = computed(() => totalDoForm.value === 0);
const incompleta = computed(() => faltaChave.value || faltaMassa.value);

const avisoDaSaida = computed(() => {
  const nota = faltaChave.value ? 'A nota' : `A nota ${finalDaChave(chaveLimpa.value)}`;
  if (incompleta.value) {
    const chave = 'a chave de acesso com 44 números';
    const massa = 'a massa de ao menos um material';
    return {
      titulo: `${nota} está incompleta.`,
      texto: faltaChave.value && faltaMassa.value ? `Faltam ${chave} e ${massa}.` : `Falta ${faltaChave.value ? chave : massa}.`,
    };
  }
  return emEdicao.value
    ? {
        titulo: `As alterações da nota ${finalDaChave(chaveLimpa.value)} não foram salvas.`,
        texto: 'Se você sair agora, a nota fica como estava.',
      }
    : { titulo: `${nota} ainda não foi adicionada.`, texto: 'Se você sair agora, ela não entra na listagem.' };
});

/** Toda saída da janela passa por aqui: Concluir, X, clique fora e Esc. */
function pedirSaida(como: 'concluir' | 'fechar') {
  if (ocupado.value) return;
  if (!temAlgoASalvar()) {
    if (como === 'concluir') emit('concluir');
    else emit('fechar');
    return;
  }
  confirmandoExclusao.value = null;
  if (faltaChave.value) erroDaChave.value = ERRO_DA_CHAVE;
  if (faltaMassa.value) erroDaMassa.value = ERRO_DA_MASSA;
  aba.value = 'nota';
  saindo.value = true;
  void nextTick(() => botaoPrincipal.value?.focus());
}

/** Fecha a pergunta e leva o foco ao campo que falta (Completar a nota) ou à chave (Esc). Nada se perde. */
function voltarAoForm() {
  const alvo = !faltaChave.value && faltaMassa.value ? id(MATERIAIS[0].id) : id('chave');
  saindo.value = false;
  void nextTick(() => document.getElementById(alvo)?.focus());
}

async function salvarESair() {
  if (await enviar()) emit('concluir');
}

// o formulário segue aberto durante a pergunta: quem mexe nele continua a nota, e o rodapé volta a ter só Concluir
watch(form, () => (saindo.value = false));

/* ---------- anexos ---------- */

function seletorDoNavegador(): Promise<AnexoDaNota | null> {
  return new Promise((resolve) => {
    const campo = document.createElement('input');
    campo.type = 'file';
    campo.accept = 'application/pdf';
    campo.addEventListener('change', () => {
      const arquivo = campo.files?.[0];
      resolve(arquivo ? { nome: arquivo.name, arquivo } : null);
    });
    campo.addEventListener('cancel', () => resolve(null));
    campo.click();
  });
}

async function anexar(tipo: 'cdf' | 'mtr') {
  const anexo = await (props.escolherArquivo ?? seletorDoNavegador)(tipo);
  if (anexo) form[tipo] = anexo;
}

/* ---------- lista ---------- */

const confirmandoExclusao = ref<string | null>(null);
async function confirmarExclusao(nota: NotaDaJanela) {
  await props.excluir(nota.id);
  confirmandoExclusao.value = null;
  if (emEdicao.value === nota.id) limparForm();
  anunciar(`Nota ${finalDaChave(nota.chave)} tirada da lista.`);
}

const materiaisDa = (m: MassasDaNota) => MATERIAIS.filter((x) => m[x.id] > 0);
const totalDaLista = computed<MassasDaNota>(() =>
  props.notas.reduce(
    (t, n) => ({
      papel: t.papel + n.massas.papel,
      plastico: t.plastico + n.massas.plastico,
      metal: t.metal + n.massas.metal,
      vidro: t.vidro + n.massas.vidro,
      outros: t.outros + n.massas.outros,
    }),
    { papel: 0, plastico: 0, metal: 0, vidro: 0, outros: 0 },
  ),
);

const comAviso = computed(() => props.notas.filter((n) => n.aviso));
const textoDoAviso = computed(() => {
  const n = comAviso.value.length;
  if (!n) return '';
  const origens = new Set(comAviso.value.map((x) => x.aviso));
  const onde = origens.size === 1 && origens.has('operador')
    ? 'por um operador'
    : origens.size === 1 && origens.has('verificador')
      ? 'por outro verificador'
      : 'em outro lugar';
  return n === 1
    ? `1 nota já foi cadastrada ${onde}. Você pode concluir mesmo assim.`
    : `${n} notas já foram cadastradas ${onde}. Você pode concluir mesmo assim.`;
});

/* ---------- janela: foco, teclado e telas estreitas ---------- */

const janela = ref<HTMLElement | null>(null);
const campoChave = ref<HTMLInputElement | null>(null);
const listaRolavel = ref<HTMLElement | null>(null);
const aviso = ref('');
let quemAbriu: HTMLElement | null = null;

/** Abaixo de 1000 px a janela ocupa a tela e as duas colunas viram abas. */
const aba = ref<'nota' | 'lista'>('nota');

function anunciar(texto: string) {
  aviso.value = '';
  void nextTick(() => (aviso.value = texto));
}

const FOCAVEIS = 'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';
function teclas(ev: KeyboardEvent) {
  if (ev.key === 'Escape') {
    ev.stopPropagation();
    if (confirmandoExclusao.value) confirmandoExclusao.value = null;
    else if (saindo.value) voltarAoForm();
    else pedirSaida('fechar');
    return;
  }
  if (ev.key !== 'Tab' || !janela.value) return;
  const lista = [...janela.value.querySelectorAll<HTMLElement>(FOCAVEIS)].filter((el) => el.offsetParent !== null);
  if (!lista.length) return;
  const primeiro = lista[0]!;
  const ultimo = lista[lista.length - 1]!;
  if (ev.shiftKey && document.activeElement === primeiro) {
    ev.preventDefault();
    ultimo.focus();
  } else if (!ev.shiftKey && document.activeElement === ultimo) {
    ev.preventDefault();
    primeiro.focus();
  }
}

onMounted(() => {
  quemAbriu = document.activeElement as HTMLElement | null;
  document.body.style.overflow = 'hidden';
  void nextTick(() => campoChave.value?.focus());
});
onBeforeUnmount(() => {
  document.body.style.overflow = '';
  quemAbriu?.focus?.();
});
</script>

<template>
  <div class="jan-nf__veu" @mousedown.self.prevent="pedirSaida('fechar')">
    <div
      ref="janela"
      class="jan-nf"
      role="dialog"
      aria-modal="true"
      :aria-labelledby="id('titulo')"
      :aria-describedby="id('plano')"
      @keydown="teclas"
    >
      <header class="jan-nf__topo">
        <div>
          <h2 :id="id('titulo')" class="jan-nf__titulo">Adicionar notas fiscais</h2>
          <p :id="id('plano')" class="jan-nf__plano">Plano: {{ plano }}</p>
        </div>
        <button type="button" class="jan-nf__fechar" aria-label="Fechar a janela" @click="pedirSaida('fechar')">
          <i class="mdi mdi-close" aria-hidden="true" />
        </button>
      </header>

      <!-- abas: só abaixo de 1000 px -->
      <div class="jan-nf__abas" role="tablist" aria-label="Partes da janela">
        <button
          :id="id('aba-nota')"
          type="button"
          role="tab"
          :aria-selected="aba === 'nota'"
          :aria-controls="id('painel-nota')"
          @click="aba = 'nota'"
        >
          {{ emEdicao ? 'Editar nota' : 'Nova nota' }}
        </button>
        <button
          :id="id('aba-lista')"
          type="button"
          role="tab"
          :aria-selected="aba === 'lista'"
          :aria-controls="id('painel-lista')"
          @click="aba = 'lista'"
        >
          Notas adicionadas <span class="jan-nf__contador">{{ notas.length }}</span>
        </button>
      </div>

      <div class="jan-nf__corpo">
        <!-- ===== formulário ===== -->
        <form
          :id="id('painel-nota')"
          class="jan-nf__nota"
          :class="{ 'jan-nf__nota--edicao': emEdicao, 'jan-nf__painel--fora': aba !== 'nota' }"
          :aria-labelledby="id('titulo-nota')"
          novalidate
          @submit.prevent="enviar"
        >
          <div class="jan-nf__cabecalho">
            <span class="jan-nf__icone-redondo" aria-hidden="true">
              <i :class="['mdi', emEdicao ? 'mdi-pencil-outline' : 'mdi-file-document-outline']" />
            </span>
            <h3 :id="id('titulo-nota')" class="jan-nf__subtitulo">
              <template v-if="emEdicao">Editar nota {{ finalDaChave(chaveLimpa) }}</template>
              <template v-else>Nova nota</template>
            </h3>
          </div>

          <div class="jan-nf__campo">
            <label :for="id('chave')" class="jan-nf__rotulo">Chave de acesso</label>
            <input
              :id="id('chave')"
              ref="campoChave"
              class="jan-nf__entrada"
              :class="{ 'jan-nf__entrada--erro': erroDaChave }"
              type="text"
              inputmode="numeric"
              autocomplete="off"
              placeholder="Digite os 44 números"
              :value="form.chave"
              :aria-invalid="!!erroDaChave"
              :aria-describedby="erroDaChave ? id('erro-chave') : undefined"
              @input="aoDigitarChave"
            />
            <p v-if="erroDaChave" :id="id('erro-chave')" class="jan-nf__erro">
              <i class="mdi mdi-alert-circle-outline" aria-hidden="true" />{{ erroDaChave }}
            </p>
          </div>

          <fieldset class="jan-nf__massas" :aria-describedby="erroDaMassa ? id('erro-massa') : undefined">
            <legend class="jan-nf__rotulo">Massa em toneladas</legend>
            <div class="jan-nf__materiais">
              <div v-for="mat in MATERIAIS" :key="mat.id" class="jan-nf__material">
                <label :for="id(mat.id)" class="jan-nf__material-rotulo">
                  <i :class="['mdi', mat.icone, `jan-nf__cor--${mat.id}`]" aria-hidden="true" />{{ mat.rotulo }}
                </label>
                <input
                  :id="id(mat.id)"
                  class="jan-nf__entrada jan-nf__entrada--massa"
                  :class="{ 'jan-nf__entrada--erro': erroDaMassa }"
                  type="text"
                  inputmode="decimal"
                  autocomplete="off"
                  placeholder="0"
                  :value="form.massas[mat.id]"
                  :aria-invalid="!!erroDaMassa"
                  @input="aoDigitarMassa(mat.id, $event)"
                />
              </div>
            </div>
            <p v-if="erroDaMassa" :id="id('erro-massa')" class="jan-nf__erro">
              <i class="mdi mdi-alert-circle-outline" aria-hidden="true" />{{ erroDaMassa }}
            </p>
            <p class="jan-nf__total-da-nota">
              <span>Total da nota</span>
              <strong>{{ toneladas(totalDoForm) }}</strong>
            </p>
          </fieldset>

          <ul class="jan-nf__anexos" aria-label="Anexos da nota">
            <li v-for="a in ANEXOS" :key="a.id" class="jan-nf__anexo">
              <span class="jan-nf__anexo-icone" aria-hidden="true"><i class="mdi mdi-file-pdf-box" /></span>
              <span class="jan-nf__anexo-textos">
                <span class="jan-nf__anexo-nome">{{ a.sigla }} · {{ a.nome }}</span>
                <span class="jan-nf__anexo-arquivo" :class="{ 'jan-nf__anexo-arquivo--vazio': !form[a.id] }">
                  {{ form[a.id]?.nome ?? 'Nenhum arquivo anexado' }}
                </span>
              </span>
              <button
                v-if="form[a.id]"
                type="button"
                class="jan-nf__icone-botao"
                :aria-label="`Remover o ${a.sigla}`"
                @click="form[a.id] = null"
              >
                <i class="mdi mdi-close" aria-hidden="true" />
              </button>
              <button
                v-else
                type="button"
                class="jan-nf__anexar"
                :aria-label="`Anexar o ${a.sigla}, ${a.nome}`"
                @click="anexar(a.id)"
              >
                <i class="mdi mdi-paperclip" aria-hidden="true" />Anexar
              </button>
            </li>
          </ul>

          <div class="jan-nf__acoes">
            <template v-if="emEdicao">
              <button type="button" class="jan-nf__botao jan-nf__botao--neutro" @click="cancelarEdicao">
                Cancelar edição
              </button>
              <button type="submit" class="jan-nf__botao jan-nf__botao--contorno jan-nf__botao--largo" :disabled="ocupado">
                Salvar alterações
              </button>
            </template>
            <button v-else type="submit" class="jan-nf__botao jan-nf__botao--contorno jan-nf__botao--largo" :disabled="ocupado">
              Adicionar nota
            </button>
          </div>
        </form>

        <!-- ===== lista ===== -->
        <section
          :id="id('painel-lista')"
          class="jan-nf__lista"
          :class="{ 'jan-nf__painel--fora': aba !== 'lista' }"
          :aria-labelledby="id('titulo-lista')"
        >
          <div class="jan-nf__lista-topo">
            <h3 :id="id('titulo-lista')" class="jan-nf__subtitulo">Notas adicionadas</h3>
            <span class="jan-nf__contador" :aria-label="`${notas.length} ${notas.length === 1 ? 'nota' : 'notas'}`">
              {{ notas.length }}
            </span>
          </div>

          <p v-if="textoDoAviso" class="jan-nf__aviso" role="status">
            <i class="mdi mdi-information-outline" aria-hidden="true" />{{ textoDoAviso }}
          </p>

          <div class="jan-nf__caixa">
            <div ref="listaRolavel" class="jan-nf__rolagem" tabindex="-1">
              <p v-if="!notas.length" class="jan-nf__vazia">
                <i class="mdi mdi-file-document-multiple-outline" aria-hidden="true" />
                Nenhuma nota adicionada
              </p>
              <ul v-else class="jan-nf__itens">
                <li
                  v-for="nota in notas"
                  :key="nota.id"
                  class="jan-nf__item"
                  :class="{ 'jan-nf__item--aviso': nota.aviso, 'jan-nf__item--edicao': emEdicao === nota.id }"
                  :aria-current="emEdicao === nota.id ? 'true' : undefined"
                >
                  <template v-if="confirmandoExclusao === nota.id">
                    <p class="jan-nf__confirmar">
                      Tirar a nota {{ finalDaChave(nota.chave) }} da lista? Ela sai também da listagem de notas.
                    </p>
                    <div class="jan-nf__confirmar-acoes">
                      <button type="button" class="jan-nf__botao jan-nf__botao--pequeno jan-nf__botao--neutro" @click="confirmandoExclusao = null">
                        Cancelar
                      </button>
                      <button type="button" class="jan-nf__botao jan-nf__botao--pequeno jan-nf__botao--perigo" @click="confirmarExclusao(nota)">
                        Excluir
                      </button>
                    </div>
                  </template>
                  <template v-else>
                    <div class="jan-nf__item-dados">
                      <span class="jan-nf__chave">{{ emGrupos(nota.chave) }}</span>
                      <span class="jan-nf__selos">
                        <span
                          v-for="mat in materiaisDa(nota.massas)"
                          :key="mat.id"
                          class="jan-nf__massa"
                          :class="`jan-nf__massa--${mat.id}`"
                        >
                          <i :class="['mdi', mat.icone]" aria-hidden="true" />
                          <span class="jan-nf__oculto">{{ mat.rotulo }}: </span>{{ toneladas(nota.massas[mat.id]) }}
                        </span>
                        <span v-if="nota.aviso" class="jan-nf__selo-aviso">
                          <i class="mdi mdi-alert-outline" aria-hidden="true" />{{ SELO[nota.aviso] }}
                        </span>
                      </span>
                    </div>
                    <strong class="jan-nf__item-total">{{ toneladas(somar(nota.massas)) }}</strong>
                    <button
                      :id="id(`editar-${nota.id}`)"
                      type="button"
                      class="jan-nf__icone-botao"
                      :aria-label="`Editar a nota ${finalDaChave(nota.chave)}`"
                      @click="editar(nota)"
                    >
                      <i class="mdi mdi-pencil" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      class="jan-nf__icone-botao jan-nf__icone-botao--perigo"
                      :aria-label="`Excluir a nota ${finalDaChave(nota.chave)}`"
                      @click="confirmandoExclusao = nota.id"
                    >
                      <i class="mdi mdi-delete" aria-hidden="true" />
                    </button>
                  </template>
                </li>
              </ul>
            </div>

            <p class="jan-nf__total">
              <strong>Total</strong>
              <span class="jan-nf__selos jan-nf__selos--total">
                <span
                  v-for="mat in materiaisDa(totalDaLista)"
                  :key="mat.id"
                  class="jan-nf__massa"
                  :class="`jan-nf__massa--${mat.id}`"
                >
                  <i :class="['mdi', mat.icone]" aria-hidden="true" />
                  <span class="jan-nf__oculto">{{ mat.rotulo }}: </span>{{ toneladas(totalDaLista[mat.id]) }}
                </span>
              </span>
              <strong>{{ toneladas(somar(totalDaLista)) }}</strong>
            </p>
          </div>
        </section>
      </div>

      <footer v-if="saindo" class="jan-nf__rodape jan-nf__rodape--saida">
        <div class="jan-nf__saida" role="alert">
          <i class="mdi mdi-information-outline" aria-hidden="true" />
          <p>
            <strong>{{ avisoDaSaida.titulo }}</strong>
            <span>{{ avisoDaSaida.texto }}</span>
          </p>
        </div>
        <div class="jan-nf__saida-acoes">
          <button type="button" class="jan-nf__botao jan-nf__botao--contorno-perigo" :disabled="ocupado" @click="emit('fechar')">
            {{ emEdicao ? 'Sair sem salvar' : 'Sair sem adicionar' }}
          </button>
          <button
            v-if="incompleta"
            ref="botaoPrincipal"
            type="button"
            class="jan-nf__botao jan-nf__botao--primario"
            @click="voltarAoForm"
          >
            Completar a nota
          </button>
          <button
            v-else
            ref="botaoPrincipal"
            type="button"
            class="jan-nf__botao jan-nf__botao--primario"
            :disabled="ocupado"
            @click="salvarESair"
          >
            {{ emEdicao ? 'Salvar e concluir' : 'Adicionar e concluir' }}
          </button>
        </div>
      </footer>
      <footer v-else class="jan-nf__rodape">
        <button type="button" class="jan-nf__botao jan-nf__botao--primario" @click="pedirSaida('concluir')">Concluir</button>
      </footer>

      <p class="jan-nf__oculto" role="status" aria-live="polite">{{ aviso }}</p>
    </div>
  </div>
</template>

<style scoped>
/* As variáveis do Recicla com o valor de reserva: a janela fica igual fora do protótipo. */
.jan-nf__veu {
  --jn-marca: var(--rg-color-action-primary, #187e29);
  --jn-marca-forte: var(--rg-color-action-primary-hover, #146b23);
  --jn-marca-texto: var(--rg-color-text-brand, #15702a);
  --jn-marca-borda: var(--rg-color-border-brand, #1d9531);
  --jn-marca-suave: var(--rg-color-surface-brand, #e9f7ee);
  --jn-texto: var(--rg-color-text-primary, #0f172a);
  --jn-texto-2: var(--rg-color-text-secondary, #475569);
  --jn-texto-3: var(--rg-color-text-muted, #64748b);
  --jn-borda: var(--rg-color-border-subtle, #e2e8f0);
  --jn-borda-campo: var(--rg-color-border-base, #cbd5e1);
  --jn-fundo: var(--rg-color-surface-raised, #ffffff);
  --jn-fundo-2: var(--rg-color-surface-subtle, #f1f5f9);
  --jn-fundo-form: var(--rg-color-surface-muted, #f8fafc);
  --jn-perigo: var(--rg-color-feedback-danger, #dc2626);
  --jn-perigo-forte: var(--rg-primitive-red-700, #b91c1c);
  --jn-perigo-suave: var(--rg-color-feedback-danger-soft, #fef2f2);
  --jn-perigo-borda: var(--rg-primitive-red-100, #fee2e2);

  position: fixed;
  inset: 0;
  z-index: 2000;
  display: grid;
  place-items: center;
  padding: 20px 24px;
  background: rgb(15 23 42 / 0.45);
  --rg-font-family-sans: 'Inter Variable', Inter, system-ui, sans-serif;
  font-family: var(--rg-font-family-sans);
  color: var(--jn-texto);
}

.jan-nf {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 24px;
  width: min(1200px, 100%);
  max-height: 100%;
  padding: 28px;
  overflow: auto;
  background: var(--jn-fundo);
  border-radius: 12px;
  box-shadow: 0 24px 48px -12px rgb(15 23 42 / 0.3);
}

.jan-nf *,
.jan-nf *::before,
.jan-nf *::after {
  box-sizing: border-box;
}

.jan-nf__topo {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.jan-nf__titulo {
  margin: 0;
  font-size: 20px;
  line-height: 26px;
  font-weight: 700;
}

.jan-nf__plano {
  margin: 6px 0 0;
  font-size: 13px;
  line-height: 18px;
  color: var(--jn-texto-3);
}

.jan-nf__fechar,
.jan-nf__icone-botao {
  display: inline-grid;
  place-items: center;
  flex: none;
  width: 36px;
  height: 36px;
  margin: -8px -8px 0 0;
  padding: 0;
  border: none;
  border-radius: 8px;
  background: none;
  color: var(--jn-texto-3);
  font-size: 20px;
  cursor: pointer;
}

.jan-nf__icone-botao {
  width: 28px;
  height: 28px;
  margin: 0;
  font-size: 18px;
  color: var(--jn-texto-2);
}

.jan-nf__fechar:hover,
.jan-nf__icone-botao:hover {
  background: var(--jn-fundo-2);
  color: var(--jn-texto);
}

.jan-nf__icone-botao--perigo:hover {
  background: var(--jn-perigo-suave);
  color: var(--jn-perigo-forte);
}

.jan-nf button:focus-visible {
  outline: 2px solid var(--jn-marca);
  outline-offset: 2px;
}

.jan-nf__abas {
  display: none;
}

.jan-nf__corpo {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  flex: none;
  gap: 24px;
}

/* ---------- formulário ---------- */

.jan-nf__nota {
  display: flex;
  flex-direction: column;
  gap: 20px;
  margin: 0;
  padding: 20px;
  background: var(--jn-fundo-form);
  border: 1.5px solid transparent;
  border-radius: 12px;
  transition: background-color 0.2s ease, border-color 0.2s ease;
}

.jan-nf__nota--edicao {
  background: var(--jn-marca-suave);
  border-color: var(--jn-marca-borda);
}

.jan-nf__cabecalho {
  display: flex;
  align-items: center;
  gap: 10px;
}

.jan-nf__icone-redondo {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: var(--jn-fundo);
  color: var(--jn-marca);
  font-size: 18px;
}

.jan-nf__subtitulo {
  margin: 0;
  font-size: 16px;
  line-height: 22px;
  font-weight: 600;
}

.jan-nf__campo {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.jan-nf__rotulo {
  padding: 0;
  font-size: 12px;
  line-height: 16px;
  font-weight: 500;
  color: var(--jn-texto-2);
}

.jan-nf__entrada {
  width: 100%;
  height: 44px;
  padding: 0 14px;
  border: 1px solid var(--jn-borda-campo);
  border-radius: 8px;
  background: var(--jn-fundo);
  font: inherit;
  font-size: 14px;
  color: var(--jn-texto);
  font-variant-numeric: tabular-nums;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.jan-nf__entrada::placeholder {
  color: var(--jn-texto-3);
  opacity: 0.7;
}

.jan-nf__entrada:hover {
  border-color: var(--jn-texto-3);
}

.jan-nf__entrada:focus {
  border-color: var(--jn-marca);
  box-shadow: 0 0 0 3px rgb(24 126 41 / 0.15);
  outline: none;
}

.jan-nf__entrada--erro,
.jan-nf__entrada--erro:hover,
.jan-nf__entrada--erro:focus {
  border-color: var(--jn-perigo);
  box-shadow: 0 0 0 3px rgb(220 38 38 / 0.12);
}

.jan-nf__erro {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin: 0;
  font-size: 13px;
  line-height: 18px;
  font-weight: 500;
  color: var(--jn-perigo-forte);
}

.jan-nf__erro .mdi {
  font-size: 16px;
  line-height: 18px;
}

.jan-nf__massas {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: none;
}

.jan-nf__massas > legend {
  margin-bottom: 8px;
}

.jan-nf__materiais {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 10px;
}

.jan-nf__material {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.jan-nf__material-rotulo {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  line-height: 20px;
  color: var(--jn-texto);
  white-space: nowrap;
}

.jan-nf__material-rotulo .mdi {
  font-size: 16px;
}

.jan-nf__entrada--massa {
  padding: 0 12px;
}

.jan-nf__total-da-nota {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin: 0;
  padding: 4px 0;
  font-size: 14px;
  line-height: 20px;
  color: var(--jn-texto-2);
}

.jan-nf__total-da-nota strong {
  font-weight: 600;
  color: var(--jn-texto);
  font-variant-numeric: tabular-nums;
}

.jan-nf__anexos {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.jan-nf__anexo {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 60px;
  padding: 10px 12px;
  background: var(--jn-fundo);
  border: 1px solid var(--jn-borda);
  border-radius: 8px;
}

.jan-nf__anexo-icone {
  display: grid;
  place-items: center;
  flex: none;
  width: 36px;
  height: 36px;
  border-radius: 8px;
  background: var(--jn-fundo-2);
  color: var(--jn-texto-2);
  font-size: 20px;
}

.jan-nf__anexo-textos {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 1;
  min-width: 0;
}

.jan-nf__anexo-nome {
  font-size: 14px;
  line-height: 20px;
  font-weight: 500;
}

.jan-nf__anexo-arquivo {
  overflow: hidden;
  font-size: 12px;
  line-height: 16px;
  color: var(--jn-texto-2);
  white-space: nowrap;
  text-overflow: ellipsis;
}

.jan-nf__anexo-arquivo--vazio {
  color: var(--jn-texto-3);
}

.jan-nf__anexar {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex: none;
  height: 32px;
  padding: 0 12px;
  border: 1px solid var(--jn-borda-campo);
  border-radius: 8px;
  background: var(--jn-fundo);
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  color: var(--jn-marca-texto);
  cursor: pointer;
}

.jan-nf__anexar:hover {
  border-color: var(--jn-marca-borda);
  background: var(--jn-marca-suave);
}

.jan-nf__acoes {
  display: flex;
  gap: 12px;
  margin-top: auto;
}

/* ---------- botões ---------- */

.jan-nf__botao {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 48px;
  padding: 0 28px;
  border: 1.5px solid transparent;
  border-radius: 8px;
  font: inherit;
  font-size: 15px;
  line-height: 20px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

.jan-nf__botao:disabled {
  opacity: 0.55;
  cursor: progress;
}

.jan-nf__botao--largo {
  flex: 1;
}

.jan-nf__botao--primario {
  background: var(--jn-marca);
  color: #fff;
}

.jan-nf__botao--primario:hover {
  background: var(--jn-marca-forte);
}

.jan-nf__botao--contorno {
  border-color: var(--jn-marca-borda);
  background: var(--jn-fundo);
  color: var(--jn-marca-texto);
}

.jan-nf__botao--contorno:hover:not(:disabled) {
  background: var(--jn-marca-suave);
}

.jan-nf__botao--neutro {
  border-color: var(--jn-borda-campo);
  background: var(--jn-fundo);
  color: var(--jn-texto-2);
}

.jan-nf__botao--neutro:hover {
  border-color: var(--jn-texto-3);
  color: var(--jn-texto);
}

.jan-nf__botao--perigo {
  background: var(--jn-perigo);
  color: #fff;
}

.jan-nf__botao--perigo:hover {
  background: var(--jn-perigo-forte);
}

.jan-nf__botao--contorno-perigo {
  border-color: var(--jn-perigo);
  background: var(--jn-fundo);
  color: var(--jn-perigo-forte);
}

.jan-nf__botao--contorno-perigo:hover:not(:disabled) {
  background: var(--jn-perigo-suave);
}

.jan-nf__botao--pequeno {
  height: 32px;
  padding: 0 14px;
  font-size: 13px;
}

/* ---------- lista ---------- */

.jan-nf__lista {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  min-height: 0;
  /* a altura da linha vem do formulário: a lista ocupa o que sobra e só ela rola */
  contain: size;
}

.jan-nf__lista-topo {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 24px;
}

.jan-nf__contador {
  display: inline-grid;
  place-items: center;
  min-width: 28px;
  height: 24px;
  padding: 0 10px;
  border-radius: 999px;
  background: var(--jn-fundo-2);
  font-size: 12px;
  font-weight: 600;
  color: var(--jn-texto-2);
  font-variant-numeric: tabular-nums;
}

.jan-nf__aviso {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin: 0;
  padding: 10px 12px;
  border-radius: 8px;
  background: var(--jn-perigo-suave);
  font-size: 14px;
  line-height: 20px;
  font-weight: 500;
  color: var(--jn-perigo-forte);
}

.jan-nf__aviso .mdi {
  font-size: 18px;
  line-height: 20px;
}

.jan-nf__caixa {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  overflow: hidden;
  border: 1px solid var(--jn-borda);
  border-radius: 8px;
  background: var(--jn-fundo);
}

.jan-nf__rolagem {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.jan-nf__rolagem:focus {
  outline: none;
}

.jan-nf__vazia {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 100%;
  min-height: 160px;
  margin: 0;
  font-size: 14px;
  color: var(--jn-texto-3);
}

.jan-nf__vazia .mdi {
  font-size: 32px;
  color: var(--jn-borda-campo);
}

.jan-nf__itens {
  margin: 0;
  padding: 0;
  list-style: none;
}

.jan-nf__item {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 75px;
  padding: 12px 16px;
  border-bottom: 1px solid var(--jn-borda);
  box-shadow: inset 0 0 0 0 transparent;
  animation: jan-nf-entra 0.35s ease;
}

.jan-nf__item--aviso {
  background: var(--jn-perigo-suave);
}

.jan-nf__item--edicao {
  background: var(--jn-marca-suave);
  box-shadow: inset 0 0 0 1.5px var(--jn-marca-borda);
}

@keyframes jan-nf-entra {
  from {
    background-color: var(--jn-marca-suave);
  }
}

.jan-nf__item-dados {
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex: 1;
  min-width: 0;
}

.jan-nf__chave {
  font-size: 13.5px;
  line-height: 20px;
  letter-spacing: -0.025em;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}

.jan-nf__selos {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 8px;
}

.jan-nf__massa {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 22px;
  padding: 0 8px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.jan-nf__massa .mdi {
  font-size: 13px;
}

.jan-nf__cor--papel,
.jan-nf__massa--papel { color: var(--rg-data-material-paper-strong, #1d4ed8); }
.jan-nf__cor--plastico,
.jan-nf__massa--plastico { color: var(--rg-data-material-plastic-strong, #be185d); }
.jan-nf__cor--metal,
.jan-nf__massa--metal { color: var(--rg-data-material-metal-strong, #b45309); }
.jan-nf__cor--vidro,
.jan-nf__massa--vidro { color: var(--rg-data-material-glass-strong, #047857); }
.jan-nf__cor--outros,
.jan-nf__massa--outros { color: var(--jn-texto-2); }

.jan-nf__massa--papel { background: var(--rg-data-material-paper-soft, #dbeafe); }
.jan-nf__massa--plastico { background: var(--rg-data-material-plastic-soft, #fce7f3); }
.jan-nf__massa--metal { background: var(--rg-data-material-metal-soft, #fef3c7); }
.jan-nf__massa--vidro { background: var(--rg-data-material-glass-soft, #d1fae5); }
.jan-nf__massa--outros { background: var(--jn-fundo-2); }

.jan-nf__selo-aviso {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 22px;
  padding: 0 8px;
  border: 1px solid var(--jn-perigo-borda);
  border-radius: 999px;
  background: var(--jn-fundo);
  font-size: 12px;
  font-weight: 600;
  color: var(--jn-perigo-forte);
  white-space: nowrap;
}

.jan-nf__item-total {
  flex: none;
  margin: 0 4px 0 8px;
  font-size: 14px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.jan-nf__confirmar {
  flex: 1;
  margin: 0;
  font-size: 14px;
  line-height: 20px;
  font-weight: 500;
}

.jan-nf__confirmar-acoes {
  display: flex;
  gap: 8px;
}

.jan-nf__total {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0;
  padding: 12px 16px;
  border-top: 1px solid var(--jn-borda);
  background: var(--jn-fundo-2);
  font-size: 14px;
  line-height: 20px;
}

.jan-nf__total strong {
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.jan-nf__selos--total {
  flex: 1;
  padding: 0 8px;
}

/* Em tela baixa, a janela rola por trás do rodapé: Concluir e a pergunta estão sempre à vista. */
.jan-nf__rodape {
  position: sticky;
  bottom: -28px;
  z-index: 1;
  display: flex;
  justify-content: flex-end;
  margin: -12px -28px -28px;
  padding: 12px 28px 28px;
  background: var(--jn-fundo);
}

/* A pergunta ocupa o lugar do Concluir, na mesma altura: a janela não pula. */
.jan-nf__rodape--saida {
  align-items: stretch;
  gap: 12px;
}

.jan-nf__saida {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 12px;
  min-width: 0;
  min-height: 48px;
  padding: 4px 12px;
  border-radius: 8px;
  background: var(--jn-perigo-suave);
  color: var(--jn-perigo-forte);
  animation: jan-nf-pergunta 0.2s ease;
}

.jan-nf__saida .mdi {
  font-size: 20px;
}

.jan-nf__saida p {
  margin: 0;
  font-size: 13px;
  line-height: 18px;
}

.jan-nf__saida strong,
.jan-nf__saida span {
  display: block;
}

.jan-nf__saida strong {
  font-size: 14px;
  line-height: 20px;
  font-weight: 600;
}

.jan-nf__saida-acoes {
  display: flex;
  flex: none;
  align-items: center;
  gap: 12px;
}

.jan-nf__saida-acoes .jan-nf__botao {
  white-space: nowrap;
}

@keyframes jan-nf-pergunta {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
}

.jan-nf__oculto {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

/* De 1000 a 1279 px: duas colunas, lista mais estreita, a chave quebra entre grupos. */
@media (max-width: 1279px) {
  .jan-nf__corpo {
    grid-template-columns: minmax(0, 1fr) 416px;
  }
}

/* Abaixo de 1000 px: tela cheia, Nova nota e Notas adicionadas em abas (proposta de 08/12, sem desenho). */
@media (max-width: 999px) {
  .jan-nf__veu {
    padding: 0;
  }

  .jan-nf {
    width: 100%;
    height: 100%;
    max-height: none;
    padding: 20px 16px;
    gap: 16px;
    border-radius: 0;
  }

  .jan-nf__abas {
    display: flex;
    gap: 4px;
    padding: 4px;
    border-radius: 10px;
    background: var(--jn-fundo-2);
  }

  .jan-nf__abas button {
    display: inline-flex;
    flex: 1;
    align-items: center;
    justify-content: center;
    gap: 6px;
    height: 40px;
    border: none;
    border-radius: 8px;
    background: none;
    font: inherit;
    font-size: 14px;
    font-weight: 600;
    color: var(--jn-texto-2);
    cursor: pointer;
  }

  .jan-nf__abas button[aria-selected='true'] {
    background: var(--jn-fundo);
    color: var(--jn-texto);
    box-shadow: 0 1px 2px rgb(15 23 42 / 0.12);
  }

  .jan-nf__corpo {
    display: flex;
    flex: 1 0 auto;
    flex-direction: column;
  }

  .jan-nf__lista {
    flex: 1;
    contain: none;
  }

  .jan-nf__painel--fora {
    display: none;
  }

  .jan-nf__materiais {
    grid-template-columns: repeat(auto-fit, minmax(96px, 1fr));
  }

  .jan-nf__rodape {
    bottom: -20px;
    margin: -4px -16px -20px;
    padding: 12px 16px 20px;
    border-top: 1px solid var(--jn-borda);
  }

  .jan-nf__rodape .jan-nf__botao {
    flex: 1;
  }

  .jan-nf__rodape--saida {
    flex-direction: column;
  }
}

/* No celular, a ação principal ocupa a primeira linha e a outra, a segunda. */
@media (max-width: 639px) {
  .jan-nf__saida-acoes {
    flex-wrap: wrap-reverse;
    gap: 8px;
  }

  .jan-nf__saida-acoes .jan-nf__botao {
    flex: 1 1 auto;
    padding-inline: 12px;
  }

  .jan-nf__saida-acoes .jan-nf__botao--primario {
    flex-basis: 100%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .jan-nf__item,
  .jan-nf__saida {
    animation: none;
  }

  .jan-nf__nota,
  .jan-nf__entrada,
  .jan-nf__botao {
    transition: none;
  }
}
</style>
