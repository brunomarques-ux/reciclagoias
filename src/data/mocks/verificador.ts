/**
 * Notas fiscais e relatórios do Verificador de Resultados (dezembro de 2026).
 *
 * Base: as telas reais da homologação (dossiê do Verificador, 04/12) e as decisões do aviso de nota já cadastrada
 * (reunião de 02/12, decisões de 04/12, retorno da Sarah de 07/12, janela Adicionar nota aprovada em 08/12).
 * Figma: `Recicla Goiás - Figma`, página `06 · Telas · Verificador de Resultados` (6605:1169).
 *
 * Dado de exemplo inventado, no formato real: chave de acesso de 44 números, id técnico do relatório.
 */

export type StatusDaNota = 'Aprovado' | 'Inconsistente' | 'Enviado' | 'Em análise';

/** Onde mais a mesma chave está cadastrada. `null`: só aqui. */
export type OrigemDoAviso = 'operador' | 'verificador' | 'ambos';

export interface Massas {
  papel: number;
  plastico: number;
  metal: number;
  vidro: number;
  outros: number;
}

export interface NotaDoVerificador {
  id: string;
  /** 44 números, sem espaço. */
  chave: string;
  status: StatusDaNota;
  /** Id técnico do relatório em que a nota está vinculada. */
  relatorioId: string | null;
  massas: Massas;
  cdf: string | null;
  mtr: string | null;
  aviso: OrigemDoAviso | null;
  /** A nota também está em outro relatório (risco de colidência, ou colidência se os dois foram enviados). */
  emOutroRelatorio: boolean;
  motivo?: string;
}

export interface RelatorioDoVerificador {
  id: string;
  titulo: string;
  gestora: { nomeFantasia: string; razaoSocial: string; cnpj: string };
  vigencia: string;
  /** Enviado pela entidade gestora. Enquanto não, ainda não há colidência, só o risco. */
  enviado: boolean;
  statusVerificador: 'Finalizado' | 'Não finalizado';
}

export const PLANO_VINCULADO = 'Nome do plano não informado';

export const VERIFICADOR_CADASTRO = {
  cnpj: '18236120000158',
  nomeFantasia: 'Verifica Ambiental',
  razaoSocial: 'Verifica Consultoria Ambiental Ltda',
  cnae: '7119-7/03',
  email: 'contato@verifica.exemplo',
  cep: '74215-010',
  logradouro: 'Rua 9',
  numero: '120',
  bairro: 'Setor Oeste',
  complemento: 'Sala 304',
  cidade: 'Goiânia',
};

export const RELATORIOS: RelatorioDoVerificador[] = [
  {
    id: 'a81d5e07-2c3b-4f96-8e1a-0b7c64f2d915',
    titulo: 'Relatório anual 2026',
    gestora: { nomeFantasia: 'Ciclo Embalagens', razaoSocial: 'Ciclo Gestão de Embalagens S.A.', cnpj: '27450318000190' },
    vigencia: '01/01/2026 a 31/12/2026',
    enviado: true,
    statusVerificador: 'Finalizado',
  },
  {
    id: 'c4b09e72-5f18-4d2a-b631-9e8a07d3c258',
    titulo: 'Relatório anual 2026',
    gestora: { nomeFantasia: 'Retorna Goiás', razaoSocial: 'Retorna Goiás Gestão Ambiental Ltda', cnpj: '33918274000106' },
    vigencia: '01/01/2026 a 31/12/2026',
    enviado: false,
    statusVerificador: 'Não finalizado',
  },
  {
    id: 'b7d31a58-e46c-4f02-9d7b-28c0a5f1e396',
    titulo: 'Relatório anual 2026',
    gestora: { nomeFantasia: 'Verde Volta', razaoSocial: 'Verde Volta Logística Reversa Ltda', cnpj: '40712563000144' },
    vigencia: '01/01/2026 a 31/12/2026',
    enviado: true,
    statusVerificador: 'Finalizado',
  },
];

export const GESTORAS = RELATORIOS.map((r) => r.gestora);

/**
 * Chaves cadastradas por outros perfis (o operador e outros verificadores), para a janela Adicionar nota avisar na
 * hora em que a nota entra. A primeira é a das telas de 08/12.
 */
export const CHAVES_EM_OUTROS_PERFIS: Record<string, OrigemDoAviso> = {
  '52261108451237000141550010000188004273165521': 'operador',
  '52261108451237000141550010000188007122904436': 'operador',
  '52261108451237000141550010000188013388062271': 'verificador',
};

const m = (papel: number, plastico: number, metal: number, vidro: number, outros = 0): Massas => ({
  papel,
  plastico,
  metal,
  vidro,
  outros,
});

/** As seis notas com aviso das telas de 04/12 e 07/12 (as chaves e os vínculos são os do Figma). */
const NOTAS_COM_AVISO: NotaDoVerificador[] = [
  {
    id: 'nf-4419',
    chave: '52261108451237000141550010000187441907613385',
    status: 'Inconsistente',
    relatorioId: 'a81d5e07-2c3b-4f96-8e1a-0b7c64f2d915',
    massas: m(120, 45, 30, 15, 5),
    cdf: 'cdf-4419.pdf',
    mtr: 'mtr-4419.pdf',
    aviso: 'verificador',
    emOutroRelatorio: false,
    motivo: 'Rejeição: Erro não catalogado',
  },
  {
    id: 'nf-5520',
    chave: '52261011229044000168550020000034552088141077',
    status: 'Enviado',
    relatorioId: 'a81d5e07-2c3b-4f96-8e1a-0b7c64f2d915',
    massas: m(45, 38, 8, 95),
    cdf: 'cdf-5520.pdf',
    mtr: 'mtr-5520.pdf',
    aviso: 'operador',
    emOutroRelatorio: true,
  },
  {
    id: 'nf-8836',
    chave: '52261009773512000103550010000012883622904416',
    status: 'Inconsistente',
    relatorioId: null,
    massas: m(80, 0, 12, 0, 2),
    cdf: null,
    mtr: null,
    aviso: 'verificador',
    emOutroRelatorio: false,
    motivo: 'CNPJ do recebedor bloqueado',
  },
  {
    id: 'nf-1102',
    chave: '52261011229044000168550020000035110244786650',
    status: 'Inconsistente',
    relatorioId: 'c4b09e72-5f18-4d2a-b631-9e8a07d3c258',
    massas: m(60, 22, 0, 40),
    cdf: 'cdf-1102.pdf',
    mtr: null,
    aviso: 'ambos',
    emOutroRelatorio: true,
    motivo: 'Rejeição: Erro não catalogado',
  },
  {
    id: 'nf-5567',
    chave: '52261203331866000142550010000231556712903318',
    status: 'Inconsistente',
    relatorioId: null,
    massas: m(18, 64, 5, 0),
    cdf: null,
    mtr: null,
    aviso: 'operador',
    emOutroRelatorio: false,
    motivo: 'Rejeição: Erro não catalogado',
  },
  {
    id: 'nf-7788',
    chave: '52261105440122000175550010000412778830216604',
    status: 'Inconsistente',
    relatorioId: 'b7d31a58-e46c-4f02-9d7b-28c0a5f1e396',
    massas: m(33, 12, 21, 8),
    cdf: 'cdf-7788.pdf',
    mtr: 'mtr-7788.pdf',
    aviso: 'verificador',
    emOutroRelatorio: false,
    motivo: 'Rejeição: Erro não catalogado',
  },
];

/** As outras 32 notas, sem aviso, geradas em ordem fixa (mesmo resultado a cada carga). */
function notasSemAviso(): NotaDoVerificador[] {
  const status: StatusDaNota[] = ['Inconsistente', 'Aprovado', 'Enviado', 'Em análise', 'Inconsistente', 'Aprovado'];
  const vinculos = [RELATORIOS[0]!.id, null, RELATORIOS[2]!.id, null, null, RELATORIOS[1]!.id];
  const lista: NotaDoVerificador[] = [];
  for (let i = 0; i < 32; i++) {
    const serie = String(100 + i * 7).padStart(4, '0');
    const fim = String((i * 7919 + 1234567) % 100000000).padStart(8, '0');
    // 4 + 4 + 24 + 4 + 8 = 44 números
    const chave = `5226${String(1007 + (i % 6)).padStart(4, '0')}661899000122550010000188${serie}${fim}`;
    const comDocumento = i % 3 === 0;
    lista.push({
      id: `nf-s${i}`,
      chave,
      status: status[i % status.length]!,
      relatorioId: vinculos[i % vinculos.length] ?? null,
      massas: m((i * 37) % 140, (i * 23) % 90, (i * 11) % 60, (i * 17) % 70, i % 4),
      cdf: comDocumento ? `cdf-${fim.slice(-4)}.pdf` : null,
      mtr: comDocumento ? `mtr-${fim.slice(-4)}.pdf` : null,
      aviso: null,
      emOutroRelatorio: false,
      motivo: status[i % status.length] === 'Inconsistente' ? 'Rejeição: Erro não catalogado' : undefined,
    });
  }
  return lista;
}

/**
 * A listagem como ela abre: as notas com aviso espalhadas em 3 das 4 páginas (10 por página), como na faixa de 04/12
 * ("Elas estão em 3 das 4 páginas").
 */
export function notasIniciais(): NotaDoVerificador[] {
  const sem = notasSemAviso();
  const posicoes = [1, 2, 4, 6, 13, 24];
  const lista = [...sem];
  posicoes.forEach((p, i) => lista.splice(p, 0, NOTAS_COM_AVISO[i]!));
  return lista;
}

export const MATERIAIS = [
  { id: 'papel', rotulo: 'Papel', icone: 'mdi-newspaper-variant-outline' },
  { id: 'plastico', rotulo: 'Plástico', icone: 'mdi-recycle' },
  { id: 'metal', rotulo: 'Metal', icone: 'mdi-cog-outline' },
  { id: 'vidro', rotulo: 'Vidro', icone: 'mdi-glass-wine' },
  { id: 'outros', rotulo: 'Outros', icone: 'mdi-dots-horizontal' },
] as const satisfies readonly { id: keyof Massas; rotulo: string; icone: string }[];

/** A chave em grupos de 4, como o sistema mostra. */
export const chaveEmGrupos = (chave: string) => chave.replace(/(\d{4})(?=\d)/g, '$1 ');

export const totalDaNota = (ms: Massas) => ms.papel + ms.plastico + ms.metal + ms.vidro + ms.outros;

/** Texto do selo da listagem de notas (decisão de 04/12). */
export const SELO_DA_LISTAGEM: Record<OrigemDoAviso, string> = {
  operador: 'Já cadastrada no operador',
  verificador: 'Já cadastrada em outro verificador',
  ambos: 'Já cadastrada no operador e em outro verificador',
};

/** Primeira frase da janela Nota fiscal já cadastrada, por origem. */
export const ORIGEM_NA_JANELA: Record<OrigemDoAviso, string> = {
  operador: 'Esta nota também está cadastrada no operador logístico.',
  verificador: 'Esta nota também está cadastrada em outro verificador de resultados.',
  ambos: 'Esta nota também está cadastrada no operador logístico e em outro verificador de resultados.',
};
