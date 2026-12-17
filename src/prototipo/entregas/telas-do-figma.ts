// As telas do Figma que abrem direto no protótipo: CAMADA DO PROTÓTIPO, FORA DO PRODUTO.
//
// A pílula "Ver no protótipo", na legenda de cada tela do Figma, leva a `<rota>?tela=<id>`. A camada limpa o estado,
// abre a rota e refaz rápido os gestos que deixam a tela igual ao desenho (abrir a janela, marcar as notas...). Sem
// destaque e sem painel: a tela fica livre para usar. É o mesmo preparo do "Ver na tela" das mudanças.
//
// O id é a seção e a linha do Figma: s14dez = "Ajustes da reunião com a Sarah, 14/12" (6776:3093); s04dez e s07dez, as
// decisões de 04/12 e o retorno de 07/12; j08dez, a janela Adicionar nota; base, as réplicas do sistema. As telas do
// operador e da administração não precisam de registro aqui: abrem pelos cenários que já existem (`?demo=`).
import type { PerfilId } from '@/data/mocks/sessao';
import type { Cenario } from '../cenarios/complemento';
import type { Acao, Alvo } from '../fluxos/tipos';

export interface TelaDoFigma {
  rota: string;
  perfil: PerfilId;
  limpar: string[];
  preparo: Acao[];
  /** Ponto de partida (o mesmo do ?demo=), para a tela que não parte do zero. */
  demo?: Cenario;
}

const NOTAS = '/verificador/notas-fiscais';
const RELATORIOS = '/verificador/relatorios';
const ENVIADO = `${RELATORIOS}/a81d5e07-2c3b-4f96-8e1a-0b7c64f2d915`;
const NAO_ENVIADO = `${RELATORIOS}/c4b09e72-5f18-4d2a-b631-9e8a07d3c258`;

/** Chaves de exemplo (inventadas, formato real). */
const C = {
  enviada: '5226 1011 2290 4400 0168 5500 2000 0034 5520',
  inconsistente: '5226 1009 7735 1200 0103 5500 1000 0012 8836',
  semRelatorio: '5226 1010 6618 9900 0122 5500 1000 0188 0121',
  comum: '5226 1008 6618 9900 0122 5500 1000 0188 0107',
  jaNaLista: '5226 1108 4512 3700 0141 5500 1000 0187 4419 0761 3385',
  nova: '5226 1108 4512 3700 0141 5500 1000 0188 0057 1190 2287',
  doOperador: '5226 1108 4512 3700 0141 5500 1000 0188 0042 7316 5521',
  cadastradaComAviso: '5226 1009 7735 1200 0103 5500 1000 0012 8836 2290 4416',
};

const tela = (rota: string, preparo: Acao[] = []): TelaDoFigma => ({ rota, perfil: 'verificador', limpar: ['rg:verificador:*'], preparo });

const botao = (nome: string, exato = false): Acao => ({ tipo: 'clicar', alvo: { papel: 'button', nome, exato } });
const marcar = (chave: string): Acao => ({ tipo: 'marcar', alvo: { papel: 'checkbox', nome: `Selecionar a nota ${chave}` } });
const escolher = (campo: string, opcao: string): Acao => ({ tipo: 'escolher', alvo: { papel: 'combobox', nome: campo }, opcao });

/* ---------- a listagem e a janela em massa ---------- */

const TRES_NOTAS = [marcar(C.inconsistente), marcar(C.semRelatorio), marcar(C.comum)];
const VINCULAR = botao('Vincular Notas Selecionadas');
const DESTINO = [escolher('Entidade Gestora', 'Ciclo Embalagens'), escolher('Relatório', 'Relatório anual 2026')];
const TIRAR = botao('Tirar da lista');

/* ---------- a janela do relatório ---------- */

const DO_RELATORIO: Alvo = { papel: 'dialog', nome: 'Vincular Nota Fiscal' };
const digitarChave = (texto: string): Acao[] => [
  botao('Vincular Nota', true),
  { tipo: 'digitar', alvo: { papel: 'textbox', nome: 'Chave de acesso', dentro: DO_RELATORIO }, texto },
];
const CONFIRMAR: Acao = { tipo: 'clicar', alvo: { papel: 'button', nome: 'Vincular', exato: true, dentro: DO_RELATORIO } };
const CADASTRAR: Acao = { tipo: 'clicar', alvo: { papel: 'button', nome: 'Cadastrar nota', dentro: DO_RELATORIO } };

/* ---------- a janela Adicionar notas ---------- */

const ADICIONAR: Alvo = { papel: 'dialog', nome: 'Adicionar notas fiscais' };
const ABRIR_ADICIONAR = botao('Cadastrar Nota');
const preencher = (chave: string, papel: string): Acao[] => [
  { tipo: 'digitar', alvo: { papel: 'textbox', nome: 'Chave de acesso', dentro: ADICIONAR }, texto: chave },
  { tipo: 'digitar', alvo: { papel: 'textbox', nome: 'Papel', exato: true, dentro: ADICIONAR }, texto: papel },
];
const SALVAR: Acao = { tipo: 'clicar', alvo: { papel: 'button', nome: 'Adicionar nota', exato: true, dentro: ADICIONAR } };
const DUAS = [ABRIR_ADICIONAR, ...preencher(C.nova, '8'), SALVAR, ...preencher(C.doOperador, '12'), SALVAR];

/* ---------- o resumo do relatório ---------- */

const ATE_AS_NOTAS: Acao = { tipo: 'rolar', alvo: { papel: 'heading', nome: 'Listagem de Notas Fiscais' } };
const MENU_DA_ENVIADA = botao(`Ações da nota ${C.enviada}`);
const DOZE_CHAVES = Array.from({ length: 12 }, (_, i) => `5226 1108 4512 3700 0141 5500 1000 02${String(10 + i)} 0057 1190 ${2300 + i * 7}`);

/* ---------- o termo do operador, variantes de 17/12 ---------- */

const ANALISE = '/admin/cadastros/OPL-2026-00184';
const JANELA_DO_TERMO: Alvo = { papel: 'dialog', nome: 'Termo de autodeclaração' };
const doTermo = (demo: Cenario, preparo: Acao[], rota = '/operador'): TelaDoFigma => ({
  rota,
  perfil: rota === ANALISE ? 'admin' : 'operador',
  limpar: ['rg:complemento:*'],
  demo,
  preparo,
});
const ABRIR_O_TERMO = botao('Enviar cadastro');
const VER_O_TERMO = botao('Ver termo');
const ABRIR_O_REGISTRO = botao('Expandir Termo de autodeclaração');
const noTermo = (nome: string, texto: string): Acao => ({ tipo: 'digitar', alvo: { papel: 'textbox', nome, dentro: JANELA_DO_TERMO }, texto });
const QUEM_DECLARA = [noTermo('Nome do representante legal', 'Helena Prado Martins'), noTermo('CPF', '111.444.777-35')];

export const TELAS_DO_FIGMA: Record<string, TelaDoFigma> = {
  // Operador: o termo aberto antes do envio (SEMAD, 16/12)
  'operador-termo': {
    rota: '/operador',
    perfil: 'operador',
    limpar: ['rg:complemento:*'],
    preparo: [
      botao('Estrutura e capacidade'),
      { tipo: 'digitar', alvo: { papel: 'textbox', nome: 'Capacidade de beneficiamento' }, texto: '8 toneladas por mês' },
      botao('Revisão e envio'),
      botao('Enviar cadastro'),
    ],
  },

  // Variantes do termo, 17/12: com a identificação de quem declara, e o termo na análise do Admin
  'termo-dados-1': doTermo('pronto-com-dados', [ABRIR_O_TERMO]),
  'termo-dados-2': doTermo('pronto-com-dados', [
    ABRIR_O_TERMO,
    { tipo: 'clicar', alvo: { papel: 'button', nome: 'Enviar para análise', dentro: JANELA_DO_TERMO } },
  ]),
  'termo-dados-3': doTermo('pronto-com-dados', [
    ABRIR_O_TERMO,
    ...QUEM_DECLARA,
    { tipo: 'marcar', alvo: { papel: 'checkbox', nome: 'Li e concordo com os termos', dentro: JANELA_DO_TERMO } },
  ]),
  'termo-dados-4': doTermo('enviado-com-dados', [VER_O_TERMO]),
  'termo-admin-1': doTermo('enviado', [], ANALISE),
  'termo-admin-2': doTermo('enviado', [ABRIR_O_REGISTRO], ANALISE),
  'termo-admin-3': doTermo('enviado', [VER_O_TERMO], ANALISE),
  'termo-admin-4': doTermo('enviado-com-dados', [ABRIR_O_REGISTRO], ANALISE),
  'termo-admin-5': doTermo('enviado-com-dados', [VER_O_TERMO], ANALISE),

  // Réplicas do sistema (6605:1170)
  'base-1': tela(NOTAS),
  'base-2': tela(NOTAS, [botao(`Massas da nota ${C.enviada}`), MENU_DA_ENVIADA]),
  'base-3': tela(NOTAS, [botao(`Ações da nota ${C.inconsistente}`), { tipo: 'clicar', alvo: { papel: 'menuitem', nome: 'Visualizar' } }]),
  'base-4': tela(NOTAS, [...TRES_NOTAS, VINCULAR]),
  'base-5': tela(NOTAS, [ABRIR_ADICIONAR]),
  'base-6': tela(RELATORIOS, [botao('Ações do relatório de Retorna Goiás')]),
  'base-7': tela(NAO_ENVIADO),

  // Decisões de 04/12 (6638:1607, 6643:1799, 6648:1485, 6652:1313)
  's04dez-aviso-1': tela(NOTAS),
  's04dez-aviso-2': tela(NOTAS, [botao('Já cadastrada no operador')]),
  's04dez-filtro-1': tela(NOTAS),
  's04dez-filtro-2': tela(NOTAS, [botao('Mostrar só essas')]),
  's04dez-filtro-3': tela(NOTAS, [botao('Mostrar só essas'), MENU_DA_ENVIADA]),
  's04dez-vincular-1': tela(NOTAS, TRES_NOTAS),
  's04dez-vincular-2': tela(NOTAS, [...TRES_NOTAS, VINCULAR, ...DESTINO]),
  's04dez-cadastrar-1': tela(NOTAS),
  's04dez-cadastrar-2': tela(NOTAS, DUAS),
  's04dez-cadastrar-3': tela(NOTAS, [...DUAS, { tipo: 'clicar', alvo: { papel: 'button', nome: 'Concluir', exato: true, dentro: ADICIONAR } }]),

  // Retorno da Sarah, 07/12 (6684:2472)
  's07dez-l1': tela(NOTAS, [MENU_DA_ENVIADA]),
  's07dez-l3': tela(ENVIADO, [ATE_AS_NOTAS]),
  's07dez-l4': tela(NAO_ENVIADO, [ATE_AS_NOTAS]),
  's07dez-l5': tela(ENVIADO, [ATE_AS_NOTAS, botao('Colidência: nota usada em outro relatório')]),
  's07dez-l6': tela(NAO_ENVIADO, [ATE_AS_NOTAS, botao('Nota usada em outro relatório')]),
  's07dez-l7': tela(NOTAS, [ABRIR_ADICIONAR, ...preencher(C.jaNaLista, '5'), SALVAR]),

  // Janela Adicionar nota fiscal, 08/12 (6713:169)
  'j08dez-l1-1': tela(NOTAS, [ABRIR_ADICIONAR]),
  'j08dez-l1-2': tela(NOTAS, DUAS),
  'j08dez-l1-3': tela(NOTAS, [ABRIR_ADICIONAR, ...preencher(C.jaNaLista, '5'), SALVAR]),
  'j08dez-l1-4': tela(NOTAS, [...DUAS, { tipo: 'clicar', alvo: { papel: 'button', nome: 'Editar a nota 0057 1190 2287', dentro: ADICIONAR } }]),
  'j08dez-l1-5': tela(NOTAS, [ABRIR_ADICIONAR, ...DOZE_CHAVES.flatMap((c, i) => [...preencher(c, String(3 + i)), SALVAR])]),

  // Reunião com a Sarah, 14/12 (6776:3093)
  's14dez-l1-1': tela(NOTAS, [botao('Já cadastrada no operador')]),
  's14dez-l1-2': tela(NOTAS, [{ tipo: 'clicar', alvo: { papel: 'combobox', nome: 'Nota já cadastrada' } }]),
  's14dez-l1-3': tela(NOTAS, [botao('Mostrar só essas')]),
  's14dez-l2-1': tela(NOTAS, [botao('Já cadastrada no operador')]),
  's14dez-l2-2': tela(NOTAS, [botao('Já cadastrada em outro verificador')]),
  's14dez-l2-3': tela(NOTAS, [botao('Já cadastrada no operador e em outro verificador')]),
  's14dez-l2-4': tela(NAO_ENVIADO, [ATE_AS_NOTAS, botao('Nota usada em outro relatório')]),
  's14dez-l2-5': tela(ENVIADO, [ATE_AS_NOTAS, botao('Colidência: nota usada em outro relatório')]),
  's14dez-l3-1': tela(NOTAS, [botao(`Massas da nota ${C.enviada}`)]),
  's14dez-l4-1': tela(NOTAS, TRES_NOTAS),
  's14dez-l4-2': tela(NOTAS, [...TRES_NOTAS, VINCULAR, ...DESTINO]),
  // o protótipo tem 18 notas sem relatório: é a janela com a lista longa, rolando
  's14dez-l4-3': tela(NOTAS, [
    escolher('Linhas por página', '50'),
    { tipo: 'marcar', alvo: { papel: 'checkbox', nome: 'Selecionar as notas sem vínculo desta página' } },
    VINCULAR,
    ...DESTINO,
  ]),
  's14dez-l4-4': tela(NOTAS, [...TRES_NOTAS, VINCULAR, ...DESTINO, TIRAR]),
  's14dez-l4-5': tela(NOTAS, [marcar(C.comum), VINCULAR, TIRAR]),
  's14dez-l5-1': tela(`${NAO_ENVIADO}/editar`),
  's14dez-l5-2': tela(`${NAO_ENVIADO}/editar`, digitarChave(C.cadastradaComAviso)),
  's14dez-l5-3': tela(`${NAO_ENVIADO}/editar`, [...digitarChave(C.cadastradaComAviso), CONFIRMAR]),
  's14dez-l5-4': tela(`${NAO_ENVIADO}/editar`, [...digitarChave(C.cadastradaComAviso), CONFIRMAR, { tipo: 'clicar', alvo: { papel: 'button', nome: 'Desvincular', dentro: DO_RELATORIO } }]),
  's14dez-l5-5': tela(`${NAO_ENVIADO}/editar`, [botao('Já cadastrada no operador e em outro verificador')]),
  's14dez-l6-1': tela(`${NAO_ENVIADO}/editar`, [...digitarChave(C.nova), CONFIRMAR]),
  's14dez-l6-2': tela(`${NAO_ENVIADO}/editar`, [...digitarChave(C.doOperador), CONFIRMAR]),
  's14dez-l6-3': tela(`${NAO_ENVIADO}/editar`, [...digitarChave(C.nova), CONFIRMAR, CADASTRAR]),
  's14dez-l6-4': tela(`${NAO_ENVIADO}/editar`, [...digitarChave(C.doOperador), CONFIRMAR, CADASTRAR]),
};

export const telaDoFigma = (id: unknown): TelaDoFigma | undefined => (typeof id === 'string' ? TELAS_DO_FIGMA[id] : undefined);
