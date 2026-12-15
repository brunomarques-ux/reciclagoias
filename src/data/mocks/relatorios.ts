/**
 * Relatórios vistos pela Entidade Gestora e pela Administração, e as não conformidades de cada um, como no sistema
 * (homologação, 04/12/2026, prints eg-* e admin-*). Dado inventado, no formato real.
 *
 * Os três primeiros são os mesmos relatórios do Verificador (`verificador.ts`): o que ele vê enviado, a SIC vê aqui.
 */
import { RELATORIOS } from './verificador';

export type StatusDoRelatorio = 'Enviado' | 'Em preenchimento' | 'Retificação em preenchimento' | 'Inativo devido a retificação de plano';

export interface Divergencia {
  chave: string;
  materiais: { nome: string; declarada: number; disponivel: number }[];
}

export interface RelatorioDaGestora {
  id: string;
  cnpj: string;
  fantasia: string;
  nome: string;
  vigencia: string;
  status: StatusDoRelatorio;
  /** Sem situação enquanto o relatório não é enviado. */
  situacao: 'Conforme' | 'Não conforme' | null;
  empresas?: { cnpj: string; nome: string; tipos: ('Papel' | 'Plástico' | 'Metal' | 'Vidro')[] }[];
  notas?: Divergencia[];
}

const cnpjFormatado = (c: string) => c.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
const div = (nome: string, declarada: number, disponivel: number) => ({ nome, declarada, disponivel });
const PROPRIA = { cnpj: '41.536.241/0001-37', fantasia: 'Testador Company', vigencia: '2026' };

const NOTA_DIVERGENTE: Divergencia = {
  chave: '52261011229044000168550020000034552088141077',
  materiais: [div('Papel', 45, 31), div('Plástico', 38, 20), div('Metal', 8, 0), div('Vidro', 95, 62)],
};

export const RELATORIOS_DAS_GESTORAS: RelatorioDaGestora[] = [
  ...RELATORIOS.map<RelatorioDaGestora>((r, i) => ({
    id: r.id,
    cnpj: cnpjFormatado(r.gestora.cnpj),
    fantasia: r.gestora.nomeFantasia,
    nome: r.titulo,
    vigencia: r.vigencia,
    status: r.enviado ? 'Enviado' : 'Em preenchimento',
    situacao: r.enviado ? (i === 0 ? 'Não conforme' : 'Conforme') : null,
    notas: i === 0 ? [NOTA_DIVERGENTE] : undefined,
  })),
  {
    ...PROPRIA,
    id: 'd90e4c17-3ab2-4f58-b6e1-72c5f8a0d364',
    nome: 'Relatório anual 2026',
    status: 'Enviado',
    situacao: 'Não conforme',
    empresas: [{ cnpj: '08.245.771/0001-90', nome: 'Bebidas Araguaia', tipos: ['Papel', 'Plástico'] }],
    notas: [
      {
        chave: '52260931870245000155550010000007761902443318',
        materiais: [div('Vidro', 21, 12), div('Metal', 34, 20), div('Papel', 22, 22 - 9), div('Plástico', 13, 5)],
      },
    ],
  },
  { ...PROPRIA, id: 'e21b7f50-96cd-4a03-8d7e-1fa46c93b285', nome: 'Relatório do plano regional norte', status: 'Enviado', situacao: 'Conforme' },
  { ...PROPRIA, id: 'f5c83a6d-07e9-4b14-a2d5-c80b91e7f436', nome: 'Relatório do plano regional sul', status: 'Retificação em preenchimento', situacao: null },
  { ...PROPRIA, id: '04d6b9e2-5f71-4c8a-9e30-6ba2d7f1c508', nome: 'Relatório do plano regional sul (anterior)', status: 'Inativo devido a retificação de plano', situacao: null },
];

export const CNPJ_DA_GESTORA = PROPRIA.cnpj;
export const ANOS_DOS_RELATORIOS = [2027, 2026, 2025, 2024, 2023];
