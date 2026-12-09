// Fluxos guiados · entrega "Verificador: nota já cadastrada" (dezembro de 2026). Contrato em src/prototipo/fluxos/tipos.ts;
// como escrever em docs/sistema/FLUXOS-GUIADOS.md. Os arquivos de dados importam só tipos.
//
// Jornadas de usuário: cada uma é uma coisa que o Renaldo, verificador de resultados, quer fazer ("quero adicionar as
// notas que auditei", "quero entender por que esta nota está vermelha"). Servem para validar os requisitos na tela: o
// que ele precisa ver aparece, o que ele precisa fazer tem caminho. Base: decisões de 04/12, retorno da Sarah de 07/12
// e a janela Adicionar nota fiscal aprovada em 08/12 (Figma `Recicla Goiás - Figma`, página 06, 6605:1169).
import type { Alvo, BlocoDeFluxos, Fluxo } from '../tipos';

export const BLOCO_VERIFICADOR_DEZ: BlocoDeFluxos = {
  id: 'verificador-dez',
  titulo: 'Verificador: nota já cadastrada',
  entrega: 'verificador-nota-ja-cadastrada',
};

const LIMPAR = ['rg:verificador:*'];
const NOTAS = '/verificador/notas-fiscais';
const JANELA: Alvo = { papel: 'dialog', nome: 'Adicionar notas fiscais' };
const NA_JANELA = (nome: string, exato = false): Alvo => ({ papel: 'textbox', nome, exato, dentro: JANELA });
const BOTAO_NA_JANELA = (nome: string, exato = true): Alvo => ({ papel: 'button', nome, exato, dentro: JANELA });

/** Chaves de exemplo (inventadas, formato real). A 0042 7316 5521 é a que um operador já cadastrou. */
const CHAVE_NOVA = '5226 1108 4512 3700 0141 5500 1000 0188 0057 1190 2287';
const CHAVE_DO_OPERADOR = '5226 1108 4512 3700 0141 5500 1000 0188 0042 7316 5521';
const CHAVE_JA_NA_LISTA = '5226 1108 4512 3700 0141 5500 1000 0187 4419 0761 3385';

const REGRA_SALVA = { ref: 'Bruno, 08/12', texto: 'Cada nota adicionada já fica salva na listagem. O rodapé tem só Concluir: sair no meio não perde nada.' };
const REGRA_AVISO = { ref: 'Decisão de 04/12 e Bruno, 08/12', texto: 'Nota já cadastrada por outro perfil entra, com aviso vermelho e texto completo. Não bloqueia.' };
const REGRA_PROPRIA = { ref: 'Sarah, 07/12, ponto 4', texto: 'Chave que já está na listagem do próprio verificador mostra o erro no campo e não entra.' };

export const FLUXOS_VERIFICADOR_DEZ: Fluxo[] = [
  {
    id: 'verificador-dez-adicionar',
    bloco: 'verificador-dez',
    tipo: 'principal',
    titulo: 'Adicionar as notas que auditei',
    apresentacao:
      'Sou o Renaldo, verificador de resultados. Quero cadastrar duas notas fiscais de uma vez. Uma delas um operador já tinha cadastrado, e o sistema me avisa sem me impedir.',
    regras: [REGRA_SALVA, REGRA_AVISO],
    inicio: { rota: NOTAS, perfil: 'verificador', limpar: LIMPAR },
    passos: [
      {
        fazer: 'Na Listagem de Notas Fiscais, clique em Cadastrar Nota.',
        observar: 'A janela abre com a nota à esquerda e a lista de notas adicionadas à direita, ainda vazia.',
        acoes: [
          { tipo: 'olhar', alvo: { papel: 'heading', nome: 'Listagem de Notas Fiscais' }, rotulo: 'As notas que já auditei', ms: 2000 },
          { tipo: 'clicar', alvo: { papel: 'button', nome: 'Cadastrar Nota' } },
        ],
      },
      {
        fazer: 'Digite a chave de acesso e a massa de papel e de metal.',
        observar: 'A chave se agrupa de 4 em 4. O total da nota soma sozinho.',
        acoes: [
          { tipo: 'digitar', alvo: NA_JANELA('Chave de acesso'), texto: CHAVE_NOVA, rotulo: 'Digite a chave de acesso' },
          { tipo: 'digitar', alvo: NA_JANELA('Papel', true), texto: '8', rotulo: 'Papel: 8 t' },
          { tipo: 'digitar', alvo: NA_JANELA('Metal', true), texto: '2', rotulo: 'Metal: 2 t' },
          { tipo: 'olhar', alvo: { texto: 'Total da nota', dentro: JANELA }, rotulo: 'Total da nota: 10 t', ms: 1800 },
        ],
      },
      {
        fazer: 'Anexe o CDF e o MTR.',
        observar: 'Um anexo por linha, com o nome do arquivo e o X para trocar.',
        acoes: [
          { tipo: 'clicar', alvo: { papel: 'button', nome: 'Anexar o CDF', dentro: JANELA }, rotulo: 'Anexe o CDF' },
          { tipo: 'clicar', alvo: { papel: 'button', nome: 'Anexar o MTR', dentro: JANELA }, rotulo: 'Anexe o MTR' },
        ],
      },
      {
        fazer: 'Clique em Adicionar nota.',
        observar: 'A nota entra na lista da direita e já fica salva. O formulário limpa para a próxima.',
        acoes: [
          { tipo: 'clicar', alvo: BOTAO_NA_JANELA('Adicionar nota') },
          { tipo: 'olhar', alvo: { texto: '0057 1190 2287', dentro: { papel: 'region', nome: 'Notas adicionadas' } }, rotulo: 'Salva e na lista' },
        ],
      },
      {
        fazer: 'Adicione a segunda nota: chave, papel, plástico e outros, e clique em Adicionar nota.',
        observar: 'Um operador já tinha cadastrado esta chave. A nota entra assim mesmo, com o aviso vermelho.',
        acoes: [
          { tipo: 'digitar', alvo: NA_JANELA('Chave de acesso'), texto: CHAVE_DO_OPERADOR, rotulo: 'Digite a chave de acesso' },
          { tipo: 'digitar', alvo: NA_JANELA('Papel', true), texto: '12', rotulo: 'Papel: 12 t' },
          { tipo: 'digitar', alvo: NA_JANELA('Plástico', true), texto: '4', rotulo: 'Plástico: 4 t' },
          { tipo: 'digitar', alvo: NA_JANELA('Outros', true), texto: '1', rotulo: 'Outros: 1 t' },
          { tipo: 'clicar', alvo: BOTAO_NA_JANELA('Adicionar nota') },
          { tipo: 'olhar', alvo: { texto: '1 nota já foi cadastrada por um operador', dentro: JANELA }, rotulo: 'Aviso, sem bloquear' },
        ],
      },
      {
        fazer: 'Clique em Concluir.',
        observar: 'As duas notas estão no topo da listagem. A do operador tem o selo e a linha rosada.',
        acoes: [
          { tipo: 'olhar', alvo: { texto: 'Total', exato: true, dentro: JANELA }, rotulo: 'Total das notas adicionadas', ms: 1800 },
          { tipo: 'clicar', alvo: BOTAO_NA_JANELA('Concluir') },
          { tipo: 'olhar', alvo: { papel: 'button', nome: 'Já cadastrada no operador' }, rotulo: 'A nota já está na listagem, com o aviso' },
        ],
      },
    ],
  },
  {
    id: 'verificador-dez-editar',
    bloco: 'verificador-dez',
    tipo: 'alternativo',
    titulo: 'Corrigir uma nota que acabei de adicionar',
    apresentacao:
      'Sou o Renaldo. Adicionei uma nota com a massa errada. Quero corrigir sem sair da janela e sem perder as outras.',
    regras: [
      { ref: 'Bruno, 08/12', texto: 'O lápis leva a nota de volta para o mesmo formulário, que vira Editar nota e fica verde. A nota fica marcada na lista.' },
      REGRA_SALVA,
    ],
    inicio: { rota: NOTAS, perfil: 'verificador', limpar: LIMPAR },
    passos: [
      {
        fazer: 'Abra a janela e adicione uma nota com 8 t de papel.',
        acoes: [
          { tipo: 'clicar', alvo: { papel: 'button', nome: 'Cadastrar Nota' } },
          { tipo: 'digitar', alvo: NA_JANELA('Chave de acesso'), texto: CHAVE_NOVA, rotulo: 'Digite a chave de acesso' },
          { tipo: 'digitar', alvo: NA_JANELA('Papel', true), texto: '8', rotulo: 'Papel: 8 t' },
          { tipo: 'clicar', alvo: BOTAO_NA_JANELA('Adicionar nota') },
        ],
      },
      {
        fazer: 'Na lista, clique no lápis da nota.',
        observar: 'O formulário vira Editar nota, com os dados dela. A nota fica marcada na lista.',
        acoes: [
          { tipo: 'clicar', alvo: { papel: 'button', nome: 'Editar a nota 0057 1190 2287', dentro: JANELA }, rotulo: 'Clique no lápis' },
          { tipo: 'olhar', alvo: { papel: 'heading', nome: 'Editar nota 0057 1190 2287' }, rotulo: 'Editar nota' },
        ],
      },
      {
        fazer: 'Troque o papel para 9 e clique em Salvar alterações.',
        observar: 'A lista mostra 9 t e o formulário volta para Nova nota.',
        acoes: [
          { tipo: 'digitar', alvo: NA_JANELA('Papel', true), texto: '9', rotulo: 'Papel: 9 t' },
          { tipo: 'clicar', alvo: BOTAO_NA_JANELA('Salvar alterações') },
          { tipo: 'olhar', alvo: { papel: 'heading', nome: 'Nova nota' }, rotulo: 'Pronto para a próxima' },
        ],
      },
    ],
  },
  {
    id: 'verificador-dez-chave-repetida',
    bloco: 'verificador-dez',
    tipo: 'excecao',
    titulo: 'Tentar cadastrar uma nota que já está na minha lista',
    apresentacao:
      'Sou o Renaldo. Sem perceber, digito a chave de uma nota que eu mesmo já cadastrei. O sistema não deixa a nota entrar duas vezes.',
    regras: [REGRA_PROPRIA, { ref: 'Em aberto', texto: 'Confirmar com o desenvolvimento se o sistema já bloqueia isso hoje no verificador.' }],
    inicio: { rota: NOTAS, perfil: 'verificador', limpar: LIMPAR },
    passos: [
      {
        fazer: 'Abra a janela, digite a chave e a massa e clique em Adicionar nota.',
        observar: 'O campo fica vermelho, a mensagem diz por quê e a nota não entra na lista.',
        acoes: [
          { tipo: 'clicar', alvo: { papel: 'button', nome: 'Cadastrar Nota' } },
          { tipo: 'digitar', alvo: NA_JANELA('Chave de acesso'), texto: CHAVE_JA_NA_LISTA, rotulo: 'Digite a chave de acesso' },
          { tipo: 'digitar', alvo: NA_JANELA('Papel', true), texto: '5', rotulo: 'Papel: 5 t' },
          { tipo: 'clicar', alvo: BOTAO_NA_JANELA('Adicionar nota') },
          { tipo: 'olhar', alvo: { texto: 'Esta nota já está na sua listagem', dentro: JANELA }, rotulo: 'Erro no campo' },
          { tipo: 'olhar', alvo: { texto: 'Nenhuma nota adicionada', dentro: JANELA }, rotulo: 'A nota não entrou', ms: 2200 },
        ],
      },
    ],
  },
  {
    id: 'verificador-dez-aviso-na-lista',
    bloco: 'verificador-dez',
    tipo: 'principal',
    titulo: 'Achar as notas com aviso e entender o aviso',
    apresentacao:
      'Sou o Renaldo. Quero saber quais notas da minha listagem já foram cadastradas por outra pessoa e o que eu faço com elas.',
    regras: [
      { ref: 'Decisão de 04/12, demanda 2', texto: 'A faixa conta as notas com aviso e diz em quantas páginas estão. Mostrar só essas preenche o filtro.' },
      { ref: 'Decisão de 04/12, demanda 1', texto: 'Selo abaixo da chave, com a origem por extenso. O selo inteiro abre a explicação.' },
      { ref: 'Sarah, 08/12', texto: 'A janela diz o que fazer para evitar a colidência: excluir a nota ou desvinculá-la do relatório.' },
    ],
    inicio: { rota: NOTAS, perfil: 'verificador', limpar: LIMPAR },
    passos: [
      {
        fazer: 'Leia a faixa e clique em Mostrar só essas.',
        observar: 'A listagem fica só com as 6 notas com aviso, e o filtro Nota já cadastrada mostra Com aviso.',
        acoes: [
          { tipo: 'olhar', alvo: { texto: '6 notas desta listagem' }, rotulo: 'Quantas e em quantas páginas' },
          { tipo: 'clicar', alvo: { papel: 'button', nome: 'Mostrar só essas' } },
          { tipo: 'olhar', alvo: { texto: 'Mostrando só as 6 notas' }, rotulo: 'Só as notas com aviso' },
        ],
      },
      {
        fazer: 'Clique no selo da segunda nota.',
        observar: 'A janela explica o aviso em três frases e diz o que fazer.',
        acoes: [
          { tipo: 'clicar', alvo: { papel: 'button', nome: 'Já cadastrada no operador' }, rotulo: 'Clique no selo' },
          { tipo: 'olhar', alvo: { texto: 'exclua ou desvincule do relatório' }, rotulo: 'O que fazer com a nota' },
        ],
      },
      {
        fazer: 'Clique em Fechar e depois em Mostrar todas.',
        acoes: [
          { tipo: 'clicar', alvo: { papel: 'button', nome: 'Fechar', exato: true } },
          { tipo: 'clicar', alvo: { papel: 'button', nome: 'Mostrar todas' } },
        ],
      },
    ],
  },
  {
    id: 'verificador-dez-ver-relatorio',
    bloco: 'verificador-dez',
    tipo: 'principal',
    titulo: 'Ver o relatório de uma nota vinculada',
    apresentacao:
      'Sou o Renaldo. Uma nota com aviso já está num relatório. Quero abrir esse relatório para decidir se troco a nota, em vez de desvinculá-la às cegas.',
    regras: [
      { ref: 'Sarah, 07/12, ponto 1', texto: 'Desvincular do relatório saiu do menu da nota. No lugar, Ver relatório, só na nota vinculada.' },
      { ref: 'Sarah, 07/12, pontos 2 e 3', texto: 'Com o relatório enviado, o selo diz colidência e a janela afirma a não conformidade. A origem fica só na listagem.' },
    ],
    inicio: { rota: NOTAS, perfil: 'verificador', limpar: LIMPAR },
    passos: [
      {
        fazer: 'Abra o menu de ações da nota enviada e clique em Ver relatório.',
        acoes: [
          { tipo: 'clicar', alvo: { papel: 'button', nome: 'Ações da nota 5226 1011 2290 4400 0168 5500 2000 0034 5520' }, rotulo: 'Abra o menu da nota' },
          { tipo: 'clicar', alvo: { papel: 'menuitem', nome: 'Ver relatório' } },
        ],
      },
      {
        fazer: 'No Resumo do Relatório, desça até a Listagem de Notas Fiscais.',
        observar: 'O relatório já foi enviado. A nota está marcada: colidência, nota usada em outro relatório.',
        acoes: [
          { tipo: 'olhar', alvo: { papel: 'heading', nome: 'Resumo do Relatório' }, rotulo: 'O relatório da nota', ms: 1800 },
          { tipo: 'rolar', alvo: { papel: 'heading', nome: 'Listagem de Notas Fiscais' } },
          { tipo: 'olhar', alvo: { texto: '1 nota em colidência' }, rotulo: 'A contagem do bloco' },
        ],
      },
      {
        fazer: 'Clique no selo da nota.',
        observar: 'A janela afirma: este relatório está não conforme por colidência.',
        acoes: [
          { tipo: 'clicar', alvo: { papel: 'button', nome: 'Colidência: nota usada em outro relatório' }, rotulo: 'Clique no selo' },
          { tipo: 'olhar', alvo: { texto: 'este relatório está não conforme por colidência' }, rotulo: 'Texto afirmativo' },
          { tipo: 'clicar', alvo: { papel: 'button', nome: 'Fechar', exato: true } },
        ],
      },
    ],
  },
  {
    id: 'verificador-dez-relatorio-nao-enviado',
    bloco: 'verificador-dez',
    tipo: 'alternativo',
    titulo: 'Conferir um relatório que ainda não foi enviado',
    apresentacao:
      'Sou o Renaldo. O relatório da Retorna Goiás ainda não foi enviado. Quero saber se alguma nota dele pode dar problema e o que fazer antes do envio.',
    regras: [{ ref: 'Sarah, 07/12, ponto 3', texto: 'Antes do envio ainda não há colidência, só o risco: selo e janela sem a palavra colidência, no condicional.' }],
    inicio: { rota: '/verificador/relatorios', perfil: 'verificador', limpar: LIMPAR },
    passos: [
      {
        fazer: 'Na Listagem de Relatórios, clique em Visualizar no relatório da Retorna Goiás.',
        acoes: [
          { tipo: 'olhar', alvo: { texto: 'Em preenchimento', exato: true }, rotulo: 'Ainda não enviado' },
          { tipo: 'clicar', alvo: { papel: 'link', nome: 'Visualizar o relatório de Retorna Goiás' }, rotulo: 'Clique em Visualizar' },
        ],
      },
      {
        fazer: 'Desça até a Listagem de Notas Fiscais e clique no selo da nota.',
        observar: 'O aviso diz o que acontece se os dois relatórios forem enviados e o que fazer antes.',
        acoes: [
          { tipo: 'rolar', alvo: { papel: 'heading', nome: 'Listagem de Notas Fiscais' } },
          { tipo: 'clicar', alvo: { papel: 'button', nome: 'Nota usada em outro relatório' }, rotulo: 'Clique no selo' },
          { tipo: 'olhar', alvo: { texto: 'desvincule do relatório antes do envio' }, rotulo: 'O que fazer antes do envio' },
          { tipo: 'clicar', alvo: { papel: 'button', nome: 'Fechar', exato: true } },
        ],
      },
    ],
  },
  {
    id: 'verificador-dez-vincular',
    bloco: 'verificador-dez',
    tipo: 'alternativo',
    titulo: 'Vincular notas a um relatório sabendo do risco',
    apresentacao:
      'Sou o Renaldo. Vou vincular duas notas ao relatório da Ciclo Embalagens. Uma delas já está em outro verificador, e eu quero ser avisado antes.',
    regras: [{ ref: 'Decisão de 04/12, demanda 3', texto: 'A janela Vincular lista cada nota com aviso pela chave e pela origem. Vincular continua liberado.' }],
    inicio: { rota: NOTAS, perfil: 'verificador', limpar: LIMPAR },
    passos: [
      {
        fazer: 'Marque as duas notas sem vínculo e clique em Vincular Notas Selecionadas.',
        acoes: [
          { tipo: 'marcar', alvo: { papel: 'checkbox', nome: 'Selecionar a nota 5226 1009 7735 1200 0103 5500 1000 0012 8836' }, rotulo: 'Marque a nota' },
          { tipo: 'marcar', alvo: { papel: 'checkbox', nome: 'Selecionar a nota 5226 1008 6618 9900 0122 5500 1000 0188 0107' }, rotulo: 'Marque a outra nota' },
          { tipo: 'clicar', alvo: { papel: 'button', nome: 'Vincular Notas Selecionadas' } },
        ],
      },
      {
        fazer: 'Escolha a Ciclo Embalagens e o Relatório anual 2026.',
        observar: 'O bloco vermelho mostra qual das notas já está cadastrada em outro lugar e o risco de colidência.',
        acoes: [
          { tipo: 'escolher', alvo: { papel: 'combobox', nome: 'Entidade Gestora' }, opcao: 'Ciclo Embalagens' },
          { tipo: 'escolher', alvo: { papel: 'combobox', nome: 'Relatório' }, opcao: 'Relatório anual 2026' },
          { tipo: 'olhar', alvo: { texto: '1 nota já cadastrada em outro lugar' }, rotulo: 'Aviso antes de vincular' },
        ],
      },
      {
        fazer: 'Clique em Vincular.',
        observar: 'As duas notas ganham o vínculo. O aviso não impediu.',
        acoes: [{ tipo: 'clicar', alvo: { papel: 'button', nome: 'Vincular', exato: true } }],
      },
    ],
  },
];
