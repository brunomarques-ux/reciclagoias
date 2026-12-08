// O que mudou na entrega "Verificador: nota já cadastrada": CAMADA DO PROTÓTIPO, FORA DO PRODUTO.
//
// Um registro por mudança, agrupado por dia. Cada registro tem a imagem de como era (com os pontos de mudança
// marcados) e o que destacar na tela codada: o botão "Ver na tela" abre a rota com o perfil, faz o preparo rápido
// (abre o menu, a janela...) e desenha só os destaques daquele registro (RealceDaMudanca.vue).
//
// As imagens de 08/12 saem da seção da Sarah no Figma (`Recicla Goiás - Figma`, página 06, seção 6684:2472) e já
// trazem os marcadores roxos do arquivo. As de 04/12 saem das réplicas do sistema atual (6606:2, 6608:204, 6608:624)
// e os marcadores são desenhados por cima, em porcentagem da imagem.
import type { Acao, Alvo } from '../fluxos/tipos';
import type { DiaDeMudancas } from './catalogo';

const NOTAS = '/verificador/notas-fiscais';
const LIMPAR = ['rg:verificador:*'];
const IMG = '/img/changelog/verificador';
const JANELA: Alvo = { papel: 'dialog', nome: 'Adicionar notas fiscais' };
const NA_JANELA = (nome: string, exato = false): Alvo => ({ papel: 'textbox', nome, exato, dentro: JANELA });

/** Chaves de exemplo (inventadas, formato real), as mesmas das jornadas. */
const CHAVE_ENVIADA = '5226 1011 2290 4400 0168 5500 2000 0034 5520';
const CHAVE_NOVA = '5226 1108 4512 3700 0141 5500 1000 0188 0057 1190 2287';
const CHAVE_DO_OPERADOR = '5226 1108 4512 3700 0141 5500 1000 0188 0042 7316 5521';
const CHAVE_JA_NA_LISTA = '5226 1108 4512 3700 0141 5500 1000 0187 4419 0761 3385';
const RELATORIO_ENVIADO = '/verificador/relatorios/a81d5e07-2c3b-4f96-8e1a-0b7c64f2d915';
const RELATORIO_NAO_ENVIADO = '/verificador/relatorios/c4b09e72-5f18-4d2a-b631-9e8a07d3c258';

/** Abre a janela Adicionar nota e adiciona duas notas, a segunda já cadastrada por um operador. */
const DUAS_NOTAS: Acao[] = [
  { tipo: 'clicar', alvo: { papel: 'button', nome: 'Cadastrar Nota' } },
  { tipo: 'digitar', alvo: NA_JANELA('Chave de acesso'), texto: CHAVE_NOVA },
  { tipo: 'digitar', alvo: NA_JANELA('Papel', true), texto: '8' },
  { tipo: 'digitar', alvo: NA_JANELA('Metal', true), texto: '2' },
  { tipo: 'clicar', alvo: { papel: 'button', nome: 'Adicionar nota', exato: true, dentro: JANELA } },
  { tipo: 'digitar', alvo: NA_JANELA('Chave de acesso'), texto: CHAVE_DO_OPERADOR },
  { tipo: 'digitar', alvo: NA_JANELA('Papel', true), texto: '12' },
  { tipo: 'digitar', alvo: NA_JANELA('Plástico', true), texto: '4' },
  { tipo: 'clicar', alvo: { papel: 'button', nome: 'Adicionar nota', exato: true, dentro: JANELA } },
];

export const MUDANCAS_VERIFICADOR: DiaDeMudancas[] = [
  {
    data: '08/12/2026',
    titulo: 'Retorno da Sarah e janela Adicionar nota',
    resumo:
      'Os quatro pontos que a Sarah levantou em 07/12 sobre o desenho de 04/12, em sete telas, e a janela de adicionar nota redesenhada e escolhida em 08/12.',
    mudancas: [
      {
        id: 'l1-ver-relatorio',
        codigo: 'L1',
        titulo: 'Ver relatório no menu da nota',
        pedido: 'Sarah, 07/12, ponto 1',
        antes: 'O menu da nota vinculada tinha Desvincular do relatório. Desvinculada ali, a nota perdia a referência do relatório e o verificador não achava onde trocá-la.',
        depois: 'Desvincular sai do menu. Entra Ver relatório, que abre o resumo do relatório onde a nota está, para resolver lá.',
        imagem: {
          src: `${IMG}/l1-menu-antes.png`,
          alt: 'Listagem de notas do desenho de 04/12, com o menu da nota aberto e Desvincular do relatório marcado',
          zoom: { x: 84, y: 63, escala: 2.8 },
        },
        tela: {
          rota: NOTAS,
          perfil: 'verificador',
          limpar: LIMPAR,
          preparo: [{ tipo: 'clicar', alvo: { papel: 'button', nome: `Ações da nota ${CHAVE_ENVIADA}` } }],
          destaques: [{ alvo: { papel: 'menuitem', nome: 'Ver relatório' }, rotulo: 'Novo: Ver relatório' }],
        },
      },
      {
        id: 'l2-janela-aviso',
        codigo: 'L2',
        titulo: 'A janela do aviso diz o que fazer',
        pedido: 'Sarah, 07/12, ponto 1 (achado nosso)',
        antes: 'A janela mandava excluir ou desvincular a nota, e a nota vinculada não pode ser excluída.',
        depois: 'A janela diz que, em disputa, a preferência é do operador; a nota que não é sua se exclui; a que já está num relatório se resolve pelo Ver relatório.',
        imagem: {
          src: `${IMG}/l2-janela-aviso-antes.png`,
          alt: 'Janela Nota fiscal já cadastrada do desenho de 04/12, com a última frase marcada',
          zoom: { x: 50, y: 48, escala: 2.6 },
        },
        tela: {
          rota: NOTAS,
          perfil: 'verificador',
          limpar: LIMPAR,
          preparo: [{ tipo: 'clicar', alvo: { papel: 'button', nome: 'Já cadastrada no operador' } }],
          destaques: [{ alvo: { texto: 'Em caso de disputa' }, rotulo: 'Novo: o que fazer com a nota' }],
        },
      },
      {
        id: 'l3-selo-enviado',
        codigo: 'L3',
        titulo: 'Selo do relatório enviado',
        pedido: 'Sarah, 07/12, ponto 2',
        antes: 'No relatório enviado, o selo dizia "Colidência: já cadastrada no operador", igual ao aviso preventivo da listagem.',
        depois: 'No relatório, o selo fala de relatório: "Colidência: nota usada em outro relatório".',
        imagem: {
          src: `${IMG}/l3-selo-enviado-antes.png`,
          alt: 'Resumo do relatório enviado do desenho de 04/12, com o selo da nota marcado',
          foco: 76,
          zoom: { x: 24, y: 75, escala: 2.8 },
        },
        tela: {
          rota: RELATORIO_ENVIADO,
          perfil: 'verificador',
          limpar: LIMPAR,
          preparo: [{ tipo: 'rolar', alvo: { papel: 'heading', nome: 'Listagem de Notas Fiscais' } }],
          destaques: [
            { alvo: { papel: 'button', nome: 'Colidência: nota usada em outro relatório' }, rotulo: 'Texto novo do selo' },
            { alvo: { texto: '1 nota em colidência' }, rotulo: 'Contagem do bloco' },
          ],
        },
      },
      {
        id: 'l4-selo-nao-enviado',
        codigo: 'L4',
        titulo: 'Selo do relatório ainda não enviado',
        pedido: 'Sarah, 07/12, pontos 2 e 3',
        antes: 'O relatório ainda não enviado mostrava o mesmo selo e a mesma contagem de colidência do relatório enviado.',
        depois: 'Antes do envio, sem a palavra colidência: o selo diz "Nota usada em outro relatório" e a contagem do bloco acompanha.',
        imagem: {
          src: `${IMG}/l4-selo-nao-enviado-antes.png`,
          alt: 'Resumo do relatório não enviado do desenho de 04/12, com a contagem e o selo marcados',
          foco: 72,
          zoom: { x: 26, y: 70, escala: 2.4 },
        },
        tela: {
          rota: RELATORIO_NAO_ENVIADO,
          perfil: 'verificador',
          limpar: LIMPAR,
          preparo: [{ tipo: 'rolar', alvo: { papel: 'heading', nome: 'Listagem de Notas Fiscais' } }],
          destaques: [
            { alvo: { papel: 'button', nome: 'Nota usada em outro relatório' }, rotulo: 'Selo sem colidência' },
            { alvo: { texto: '1 nota usada em outro relatório' }, rotulo: 'Contagem do bloco' },
          ],
        },
      },
      {
        id: 'l5-janela-enviado',
        codigo: 'L5',
        titulo: 'Janela do relatório enviado, afirmativa',
        pedido: 'Sarah, 07/12, ponto 3',
        antes: 'O título dizia colidência e o texto dizia que a nota "também está cadastrada" e que o relatório "pode ficar" não conforme: dois estados misturados.',
        depois: 'No relatório enviado, a janela afirma em duas frases: a nota foi usada em outro relatório e este relatório está não conforme por colidência.',
        imagem: {
          src: `${IMG}/l5-janela-enviado-antes.png`,
          alt: 'Janela Nota fiscal em colidência do desenho de 04/12, com as duas frases marcadas',
          foco: 50,
          zoom: { x: 50, y: 48, escala: 2.6 },
        },
        tela: {
          rota: RELATORIO_ENVIADO,
          perfil: 'verificador',
          limpar: LIMPAR,
          preparo: [
            { tipo: 'rolar', alvo: { papel: 'heading', nome: 'Listagem de Notas Fiscais' } },
            { tipo: 'clicar', alvo: { papel: 'button', nome: 'Colidência: nota usada em outro relatório' } },
          ],
          destaques: [{ alvo: { texto: 'este relatório está não conforme por colidência' }, rotulo: 'Texto afirmativo' }],
        },
      },
      {
        id: 'l6-janela-nao-enviado',
        codigo: 'L6',
        titulo: 'Janela do relatório não enviado, com a saída',
        pedido: 'Sarah, 07/12, ponto 3',
        antes: 'No relatório ainda não enviado, a mesma janela de colidência, que não dizia como evitar a não conformidade.',
        depois: 'Título próprio, "Nota usada em outro relatório", texto no condicional e o que fazer: desvincular a nota antes do envio.',
        imagem: {
          src: `${IMG}/l6-janela-nao-enviado-antes.png`,
          alt: 'Janela do relatório não enviado no desenho de 04/12, com o título e o texto marcados',
          foco: 50,
          zoom: { x: 50, y: 46, escala: 2.6 },
        },
        tela: {
          rota: RELATORIO_NAO_ENVIADO,
          perfil: 'verificador',
          limpar: LIMPAR,
          preparo: [
            { tipo: 'rolar', alvo: { papel: 'heading', nome: 'Listagem de Notas Fiscais' } },
            { tipo: 'clicar', alvo: { papel: 'button', nome: 'Nota usada em outro relatório' } },
          ],
          destaques: [
            { alvo: { papel: 'heading', nome: 'Nota usada em outro relatório', exato: true }, rotulo: 'Título próprio' },
            { alvo: { texto: 'desvincule do relatório antes do envio' }, rotulo: 'O que fazer antes do envio' },
          ],
        },
      },
      {
        id: 'l7-chave-repetida',
        codigo: 'L7',
        titulo: 'Chave repetida na própria listagem',
        pedido: 'Sarah, 07/12, ponto 4',
        antes: 'Não estava dito o que acontece quando o verificador digita a chave de uma nota que já está na listagem dele.',
        depois: 'Dentro da própria listagem, bloqueia, como no desenho de 2024: o erro aparece no campo e a nota não entra.',
        imagem: {
          src: `${IMG}/l7-chave-repetida-antes.png`,
          alt: 'Janela Cadastrar Nota Fiscal do desenho de 04/12, com o campo da chave marcado',
          zoom: { x: 50, y: 38, escala: 2.2 },
        },
        tela: {
          rota: NOTAS,
          perfil: 'verificador',
          limpar: LIMPAR,
          preparo: [
            { tipo: 'clicar', alvo: { papel: 'button', nome: 'Cadastrar Nota' } },
            { tipo: 'digitar', alvo: NA_JANELA('Chave de acesso'), texto: CHAVE_JA_NA_LISTA },
            { tipo: 'digitar', alvo: NA_JANELA('Papel', true), texto: '5' },
            { tipo: 'clicar', alvo: { papel: 'button', nome: 'Adicionar nota', exato: true, dentro: JANELA } },
          ],
          destaques: [{ alvo: { texto: 'Esta nota já está na sua listagem', dentro: JANELA }, rotulo: 'Erro no campo' }],
        },
      },
      {
        id: 'janela-adicionar-nota',
        codigo: 'J',
        titulo: 'Janela Adicionar nota redesenhada',
        pedido: 'Bruno, 08/12: alternativa B, duas colunas',
        antes: 'Janela estreita, com os campos em cima e as notas adicionadas embaixo; Voltar para Notas e Concluir no rodapé, sem dizer o que já estava salvo.',
        depois:
          'Duas colunas: a nota à esquerda e as notas adicionadas à direita. Cada nota já fica salva ao entrar, com lápis e lixeira; a nota de outro perfil entra com aviso vermelho e texto completo. O rodapé tem só Concluir.',
        imagem: {
          src: `${IMG}/cadastrar-real.png`,
          alt: 'Janela Cadastrar Nota Fiscal do sistema atual',
          marcas: [{ n: 1, x: 28, y: 12.8, w: 43.6, h: 46.8 }],
        },
        tela: {
          rota: NOTAS,
          perfil: 'verificador',
          limpar: LIMPAR,
          preparo: DUAS_NOTAS,
          destaques: [
            { alvo: { papel: 'heading', nome: 'Nova nota' }, rotulo: 'A nota, à esquerda' },
            { alvo: { papel: 'region', nome: 'Notas adicionadas' }, rotulo: 'Já salvas, à direita' },
            { alvo: { papel: 'button', nome: 'Editar a nota 0057 1190 2287', dentro: JANELA }, rotulo: 'Lápis para editar, lixeira ao lado' },
            { alvo: { papel: 'button', nome: 'Concluir', exato: true, dentro: JANELA }, rotulo: 'Só Concluir' },
          ],
        },
      },
    ],
  },
  {
    data: '04/12/2026',
    titulo: 'Decisões sobre a nota já cadastrada',
    resumo:
      'O que ficou decidido depois da reunião de 02/12: a nota que outro perfil já cadastrou entra, com aviso, e o verificador acha essas notas com facilidade.',
    mudancas: [
      {
        id: 'd1-selo-na-listagem',
        codigo: 'D1',
        titulo: 'Selo e linha vermelha na listagem',
        pedido: 'Reunião de 02/12, decidido em 04/12',
        antes: 'A listagem não mostrava se a nota já tinha sido cadastrada por um operador ou por outro verificador.',
        depois: 'A nota fica com a linha vermelha e um selo que diz onde ela já está. O selo abre a janela que explica.',
        imagem: {
          src: `${IMG}/listagem-real.png`,
          alt: 'Listagem de Notas Fiscais do sistema atual, sem o aviso',
          marcas: [{ n: 1, x: 19, y: 45, w: 25, h: 41 }],
        },
        tela: {
          rota: NOTAS,
          perfil: 'verificador',
          limpar: LIMPAR,
          destaques: [
            { alvo: { papel: 'button', nome: 'Já cadastrada no operador' }, rotulo: 'Selo, que abre a explicação' },
            { alvo: { papel: 'button', nome: 'Já cadastrada em outro verificador' }, rotulo: 'A origem no texto' },
          ],
        },
      },
      {
        id: 'd2-filtro-e-faixa',
        codigo: 'D2',
        titulo: 'Filtro e faixa para achar as notas',
        pedido: 'Reunião de 02/12, decidido em 04/12',
        antes: 'Para achar as notas com problema, o verificador tinha que olhar página por página.',
        depois: 'Uma faixa conta as notas com aviso e em quantas páginas estão, com Mostrar só essas. O filtro ganha Nota já cadastrada.',
        imagem: {
          src: `${IMG}/listagem-real.png`,
          alt: 'Listagem de Notas Fiscais do sistema atual, com o filtro marcado',
          marcas: [{ n: 1, x: 16.5, y: 26.7, w: 79.5, h: 9.8 }],
        },
        tela: {
          rota: NOTAS,
          perfil: 'verificador',
          limpar: LIMPAR,
          destaques: [
            { alvo: { papel: 'combobox', nome: 'Nota já cadastrada' }, rotulo: 'Filtro novo' },
            { alvo: { css: '.vx-faixa__texto' }, rotulo: 'Quantas notas e em quantas páginas' },
            { alvo: { papel: 'button', nome: 'Mostrar só essas' }, rotulo: 'Um clique filtra' },
          ],
        },
      },
      {
        id: 'd3-aviso-ao-vincular',
        codigo: 'D3',
        titulo: 'Aviso antes de vincular',
        pedido: 'Reunião de 02/12, decidido em 04/12',
        antes: 'A janela de vincular só contava as notas selecionadas.',
        depois: 'Se alguma nota selecionada já está cadastrada em outro lugar, a janela lista quais e avisa do risco de colidência. Não impede.',
        imagem: {
          src: `${IMG}/vincular-real.png`,
          alt: 'Janela Vincular Nota Fiscal do sistema atual, com a contagem marcada',
          marcas: [{ n: 1, x: 36.7, y: 44.5, w: 26.5, h: 5.3 }],
        },
        tela: {
          rota: NOTAS,
          perfil: 'verificador',
          limpar: LIMPAR,
          preparo: [
            { tipo: 'marcar', alvo: { papel: 'checkbox', nome: 'Selecionar a nota 5226 1009 7735 1200 0103 5500 1000 0012 8836' } },
            { tipo: 'clicar', alvo: { papel: 'button', nome: 'Vincular Notas Selecionadas' } },
          ],
          destaques: [{ alvo: { papel: 'region', nome: 'em outro lugar' }, rotulo: 'Aviso com a lista das notas' }],
        },
      },
      {
        id: 'd4-aviso-ao-cadastrar',
        codigo: 'D4',
        titulo: 'Aviso ao cadastrar uma nota já cadastrada',
        pedido: 'Leitura nossa, decidida em 04/12: avisa sem bloquear',
        antes: 'Ao cadastrar, nada dizia que a chave já tinha sido cadastrada por um operador ou por outro verificador.',
        depois: 'A nota entra assim mesmo, com o selo na lista e o aviso vermelho no topo. O sistema não diz quem cadastrou.',
        imagem: {
          src: `${IMG}/cadastrar-real.png`,
          alt: 'Janela Cadastrar Nota Fiscal do sistema atual, com a lista de notas adicionadas marcada',
          marcas: [{ n: 1, x: 28.5, y: 46.5, w: 42.5, h: 6.5 }],
        },
        tela: {
          rota: NOTAS,
          perfil: 'verificador',
          limpar: LIMPAR,
          preparo: DUAS_NOTAS,
          destaques: [
            { alvo: { texto: 'já foi cadastrada por um operador', dentro: JANELA }, rotulo: 'Aviso vermelho, sem bloquear' },
            { alvo: { texto: 'Já cadastrada por um operador', exato: true, dentro: JANELA }, rotulo: 'Selo na nota' },
          ],
        },
      },
    ],
  },
];
