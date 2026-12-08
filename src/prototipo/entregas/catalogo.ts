// O catálogo das entregas do protótipo: CAMADA DO PROTÓTIPO, FORA DO PRODUTO.
//
// Uma entrega é um escopo macro que o time recebe de uma vez (uma reunião, uma rodada, uma funcionalidade). A página
// /fluxos mostra um card por entrega; ao abrir, a entrega lista as jornadas dela, na ordem em que foram pedidas. Cada
// jornada é um fluxo guiado de src/prototipo/fluxos/dados, apontado pelo id.
//
// Entrega nova: um item aqui, um bloco com `entrega: '<id>'` em fluxos/dados e os fluxos dele. Os nove fluxos de
// antes das entregas continuam em /fluxos/anteriores, sem entrar em nenhuma.
import type { PerfilId } from '@/data/mocks/sessao';

import type { Acao, Alvo } from '../fluxos/tipos';
import { MUDANCAS_VERIFICADOR } from './mudancas-verificador';

export type NaturezaDoItem = 'Fluxo novo' | 'Ajuste' | 'Proposta';

export interface ItemDaEntrega {
  /** A linha do Figma: L1, L2... */
  codigo: string;
  /** O minuto da gravação em que o pedido aparece (ou outra referência curta de origem). */
  minuto: string;
  natureza: NaturezaDoItem;
  titulo: string;
  /** O que muda, em uma frase. */
  muda: string;
  /** Quem vê a mudança. */
  perfil: string;
  /** O id do fluxo guiado (src/prototipo/fluxos/dados). */
  fluxo: string;
}

export interface EntregaDoPrototipo {
  /** Vai no endereço: /fluxos/<id>. */
  id: string;
  titulo: string;
  /** De onde veio: a reunião, a data, a duração. */
  origem: string;
  resumo: string;
  /** Onde estão as telas no Figma. */
  figma: string;
  /**
   * A jornada de apresentação (opcional): a entrega inteira numa jornada só, em capítulos, para apresentar numa
   * reunião. Aparece em destaque acima das linhas.
   */
  apresentacao?: {
    fluxo: string;
    titulo: string;
    resumo: string;
    /** A rota da apresentação em slides que embute a jornada (src/prototipo/apresentacao), se houver. */
    slides?: string;
  };
  itens: ItemDaEntrega[];
  /**
   * O que mudou (opcional), por dia: abre a aba "O que mudou" na página da entrega. Cada registro mostra como era e
   * leva à tela codada com só aquele ponto destacado.
   */
  mudancas?: DiaDeMudancas[];
}

/** Um ponto marcado na imagem de antes, em porcentagem da largura e da altura da imagem. */
export interface MarcaNaImagem {
  n: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface MudancaDaEntrega {
  /** Vai no endereço: ?mudanca=<id>. Único em todo o catálogo. */
  id: string;
  /** A linha do Figma ou da decisão: L1, D1... */
  codigo: string;
  titulo: string;
  /** Quem pediu e quando. */
  pedido: string;
  antes: string;
  depois: string;
  imagem: {
    src: string;
    alt: string;
    /** Marcas desenhadas por cima (a imagem que já traz as marcas do Figma não precisa). */
    marcas?: MarcaNaImagem[];
    /** Imagem alta: a altura, em %, que fica no centro do recorte (padrão 0, o topo). */
    foco?: number;
    /** A miniatura aproxima no ponto marcado: x e y em % do recorte, escala 1,5 a 3. A imagem ampliada vem inteira. */
    zoom?: { x: number; y: number; escala: number };
  };
  /** A tela codada: a rota, o perfil, o que limpar, o preparo (rápido, sem cursor) e só o que destacar. */
  tela: {
    rota: string;
    perfil: PerfilId;
    limpar?: string[];
    preparo?: Acao[];
    destaques: { alvo: Alvo; rotulo: string }[];
  };
}

export interface DiaDeMudancas {
  /** DD/MM/AAAA. */
  data: string;
  titulo: string;
  resumo: string;
  mudancas: MudancaDaEntrega[];
}

export const ENTREGAS: readonly EntregaDoPrototipo[] = [
  {
    id: 'verificador-nota-ja-cadastrada',
    titulo: 'Verificador: nota já cadastrada',
    origem: 'Reunião de 02/12/2026, decisões de 04/12, retorno da Sarah de 07/12 e janela aprovada em 08/12',
    resumo:
      'A nota fiscal que o verificador de resultados cadastra e que um operador ou outro verificador já tinha cadastrado: entra com aviso, aparece marcada na listagem, avisa antes de vincular e, no relatório, diz o que fazer. Inclui a janela Adicionar nota redesenhada.',
    figma: 'Recicla Goiás - Figma · página 06 · Verificador de Resultados',
    itens: [
      {
        codigo: 'J1',
        minuto: '08/12',
        natureza: 'Fluxo novo',
        titulo: 'Adicionar as notas que auditei',
        muda: 'A janela nova: cada nota já fica salva ao entrar, e a que um operador já cadastrou entra com o aviso vermelho.',
        perfil: 'Verificador de resultados',
        fluxo: 'verificador-dez-adicionar',
      },
      {
        codigo: 'J2',
        minuto: '08/12',
        natureza: 'Fluxo novo',
        titulo: 'Corrigir uma nota que acabei de adicionar',
        muda: 'O lápis leva a nota de volta ao formulário, em modo de edição, sem sair da janela.',
        perfil: 'Verificador de resultados',
        fluxo: 'verificador-dez-editar',
      },
      {
        codigo: 'J3',
        minuto: 'Sarah, 07/12',
        natureza: 'Ajuste',
        titulo: 'Tentar cadastrar uma nota que já está na minha lista',
        muda: 'A chave que já está na listagem do verificador mostra o erro no campo e não entra.',
        perfil: 'Verificador de resultados',
        fluxo: 'verificador-dez-chave-repetida',
      },
      {
        codigo: 'J4',
        minuto: '04/12',
        natureza: 'Fluxo novo',
        titulo: 'Achar as notas com aviso e entender o aviso',
        muda: 'A faixa conta as notas com aviso, Mostrar só essas filtra, e o selo abre a explicação com o que fazer.',
        perfil: 'Verificador de resultados',
        fluxo: 'verificador-dez-aviso-na-lista',
      },
      {
        codigo: 'J5',
        minuto: 'Sarah, 07/12',
        natureza: 'Ajuste',
        titulo: 'Ver o relatório de uma nota vinculada',
        muda: 'Ver relatório no menu da nota abre o resumo; no relatório enviado, o selo e a janela afirmam a colidência.',
        perfil: 'Verificador de resultados',
        fluxo: 'verificador-dez-ver-relatorio',
      },
      {
        codigo: 'J6',
        minuto: 'Sarah, 07/12',
        natureza: 'Ajuste',
        titulo: 'Conferir um relatório que ainda não foi enviado',
        muda: 'Antes do envio o selo diz "Nota usada em outro relatório" e a janela diz para desvincular a nota.',
        perfil: 'Verificador de resultados',
        fluxo: 'verificador-dez-relatorio-nao-enviado',
      },
      {
        codigo: 'J7',
        minuto: '04/12',
        natureza: 'Ajuste',
        titulo: 'Vincular notas a um relatório sabendo do risco',
        muda: 'A janela de vincular lista as notas já cadastradas em outro lugar e avisa do risco antes de vincular.',
        perfil: 'Verificador de resultados',
        fluxo: 'verificador-dez-vincular',
      },
    ],
    mudancas: MUDANCAS_VERIFICADOR,
  },
  {
    id: 'validade-19nov',
    titulo: 'Validade: regras de 19/11',
    origem: 'Mensagem da Claudia no grupo HOMOLOGAÇÃO RECICLAGO, 19/11/2026 · os itens são os da mensagem',
    resumo:
      'O que acontece com o operador logístico quando um documento com validade vai vencer e vence: dois lembretes, 10 dias com o cadastro parcialmente ativo, bloqueio total no 11º dia e a conferência do documento novo. Substitui o aviso único e o bloqueio no vencimento de 13/11.',
    figma: 'Recicla Goiás - Figma · página Novembro 2026 · Validade e bloqueio · Regras de 19/11',
    apresentacao: {
      fluxo: 'validade-19nov-apresentacao',
      titulo: 'Apresentação: do lembrete ao acesso de volta',
      resumo:
        'A história inteira do alvará que vence em 14/12, na ordem do tempo. Em slides, com o quadro dos seis ajustes e a tela ao vivo a cada play. Ou só a jornada, em 9 capítulos, direto no protótipo.',
      slides: '/apresentacao-validade',
    },
    itens: [
      {
        codigo: 'L1',
        minuto: 'item 1',
        natureza: 'Ajuste',
        titulo: 'Antes de vencer: dois lembretes',
        muda: 'O aviso único de 30 dias vira dois e-mails, a 60 e a 30 dias. O documento já pode ser trocado antes de vencer.',
        perfil: 'Operador logístico',
        fluxo: 'validade-19nov-l1-antes-de-vencer',
      },
      {
        codigo: 'L2',
        minuto: 'itens 1, 2 e 4',
        natureza: 'Fluxo novo',
        titulo: 'Vencido: 10 dias para regularizar',
        muda: 'No vencimento o cadastro não bloqueia: fica parcialmente ativo por 10 dias, sem nota fiscal nova e com a transferência de créditos liberada.',
        perfil: 'Operador logístico',
        fluxo: 'validade-19nov-l2-regularizacao',
      },
      {
        codigo: 'L3',
        minuto: 'item 3',
        natureza: 'Ajuste',
        titulo: 'Bloqueio total a partir do 11º dia',
        muda: 'O bloqueio passa para o 11º dia e fica total: o menu fica inerte e só a troca do documento abre.',
        perfil: 'Operador logístico',
        fluxo: 'validade-19nov-l3-bloqueio-total',
      },
      {
        codigo: 'L4',
        minuto: 'item 3',
        natureza: 'Ajuste',
        titulo: 'Admin: situação nova e conferência',
        muda: 'A lista ganha a situação Parcialmente ativo; a conferência do documento novo diz de onde a troca partiu.',
        perfil: 'Admin',
        fluxo: 'validade-19nov-l4-admin',
      },
    ],
  },
  {
    id: 'ajustes-13nov',
    titulo: 'Ajustes da reunião de 13/11',
    origem: 'Planning de 13/11/2026 com o desenvolvimento · os minutos são os da gravação',
    resumo:
      'O que o desenvolvimento pediu para o operador logístico e para a análise do Admin: a validade dos documentos, o botão que diz que salva, a análise do Admin só com documentos e a Minha Conta com o complemento dentro.',
    figma: 'Recicla Goiás - Figma · página Novembro 2026 · Ajustes da planning de 13/11',
    itens: [
      {
        codigo: 'L1',
        minuto: '27:28',
        natureza: 'Fluxo novo',
        titulo: 'Validade dos documentos: aviso, bloqueio e reenvio',
        muda: 'O operador é avisado 30 dias antes de o documento vencer; vencido, o cadastro fica bloqueado e só a etapa Documentos abre para a troca.',
        perfil: 'Operador logístico',
        fluxo: 'ajustes-13nov-l1-validade-operador',
      },
      {
        codigo: 'L2',
        minuto: '27:28',
        natureza: 'Fluxo novo',
        titulo: 'Validade dos documentos: conferência do documento novo',
        muda: 'O cadastro volta para a mesma lista como Documento atualizado e o analista confere só o documento trocado.',
        perfil: 'Admin',
        fluxo: 'ajustes-13nov-l2-validade-admin',
      },
      {
        codigo: 'L3',
        minuto: '52:32',
        natureza: 'Ajuste',
        titulo: 'Avançar vira Salvar e avançar',
        muda: 'O botão principal das etapas 1 a 4 passa a dizer que a etapa é salva ao avançar.',
        perfil: 'Operador logístico',
        fluxo: 'ajustes-13nov-l3-salvar-e-avancar',
      },
      {
        codigo: 'L4',
        minuto: '58:07',
        natureza: 'Ajuste',
        titulo: 'Análise do Admin: conferência só em Documentos',
        muda: 'Os dados ficam só para leitura, sem aceite campo a campo; o Sim ou Não continua em cada documento e o analista aponta problema por bloco.',
        perfil: 'Admin',
        fluxo: 'ajustes-13nov-l4-conferencia-so-documentos',
      },
      {
        codigo: 'L5',
        minuto: '1:26:27',
        natureza: 'Ajuste',
        titulo: 'Minha Conta com o complemento dentro',
        muda: 'Com o cadastro aprovado, os dados do operador ficam dentro de Minha Conta, só para consulta, nas mesmas cinco etapas.',
        perfil: 'Operador logístico',
        fluxo: 'ajustes-13nov-l5-minha-conta',
      },
    ],
  },
];

export const entregaPorId = (id: unknown) => ENTREGAS.find((e) => e.id === id);

/** Uma mudança pelo id, com a entrega dela (o realce na tela e o "Voltar ao que mudou"). */
export function mudancaPorId(id: unknown): { entrega: EntregaDoPrototipo; dia: DiaDeMudancas; mudanca: MudancaDaEntrega } | undefined {
  for (const entrega of ENTREGAS) {
    for (const dia of entrega.mudancas ?? []) {
      const mudanca = dia.mudancas.find((m) => m.id === id);
      if (mudanca) return { entrega, dia, mudanca };
    }
  }
  return undefined;
}
