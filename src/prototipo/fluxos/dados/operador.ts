// Fluxos guiados · bloco "Operador logístico". Contrato em src/fluxos/tipos.ts; como escrever em
// docs/sistema/FLUXOS-GUIADOS.md. Os arquivos de dados importam só tipos.
//
// Um fluxo por linha da seção do operador no Figma (arquivo Recicla Goiás - Figma, página Complemento de Cadastro -
// Operador Logístico), na rodada da planning de 16/10 fechada em 18/10. O estado do complemento vive na chave
// rg:complemento:v3; cada fluxo limpa e parte de um cenário conhecido (?demo= da store complemento).
import type { Acao, Alvo, BlocoDeFluxos, Fluxo } from '../tipos';

export const BLOCO_OPERADOR: BlocoDeFluxos = {
  id: 'operador',
  titulo: 'Operador logístico',
  resumo: 'O complemento de cadastro: preencher, enviar, corrigir antes da análise e responder à devolução.',
};

const LIMPAR = ['rg:complemento:*'];
const AVANCAR: Alvo = { papel: 'button', nome: 'Salvar e avançar', exato: true };
const JANELA: Alvo = { papel: 'dialog', nome: '' };
const LI_E_CONCORDO: Acao = { tipo: 'marcar', alvo: { papel: 'checkbox', nome: 'Li e concordo com os termos', dentro: JANELA }, rotulo: 'Marque que leu e concorda' };

/** Na ordem em que aparecem na página /fluxos (dentro do bloco, os principais e alternativos vêm antes das exceções). */
export const FLUXOS_OPERADOR: Fluxo[] = [
  {
    id: 'operador-preencher-e-enviar',
    bloco: 'operador',
    tipo: 'principal',
    titulo: 'Preencher o complemento e enviar',
    apresentacao:
      'A organização completa o cadastro em cinco etapas. Tudo é obrigatório, cada etapa fica salva ao avançar e só o envio final confere se falta alguma coisa.',
    regras: [
      { ref: 'Planning 16/10', texto: 'Todos os campos e os 11 documentos são obrigatórios.' },
      { ref: 'SIC 28/12', texto: 'Na cooperativa, cada documento pergunta se ela possui: Sim abre o anexo, Não abre a justificativa.' },
      { ref: 'Planning 16/10', texto: 'Salvamento por etapa: avançar é livre, só o envio trava.' },
      { ref: 'Decisão 18/10', texto: 'A revisão é visualização em acordeão, rótulo e valor, nunca campo desativado.' },
      { ref: 'SEMAD 16/12', texto: 'Antes do envio, a pessoa lê o termo de autodeclaração e responsabilidade, marca que concorda e confirma.' },
    ],
    inicio: { rota: '/operador', perfil: 'operador', limpar: LIMPAR },
    passos: [
      {
        fazer: 'Confira os dados que vieram do pré-cadastro e clique em Salvar e avançar.',
        observar: 'Razão social, CNPJ, e-mail e tipo chegam bloqueados. Todo campo aberto leva o asterisco.',
        acoes: [
          { tipo: 'olhar', alvo: { papel: 'textbox', nome: 'Razão social' }, rotulo: 'Vem do pré-cadastro' },
          { tipo: 'clicar', alvo: AVANCAR, rotulo: 'Clique em Salvar e avançar' },
        ],
      },
      {
        fazer: 'Veja os documentos anexados e clique em Salvar e avançar.',
        observar: 'Cada documento pergunta se a cooperativa vai enviar, Sim ou Não. No lugar da licença vai o protocolo de renovação.',
        acoes: [
          { tipo: 'olhar', alvo: { texto: 'protocolo-renovacao-licenca.pdf' }, rotulo: 'Protocolo no lugar da licença' },
          { tipo: 'olhar', alvo: { css: '[role=radiogroup][aria-label*="Licenciamento ambiental"]' }, rotulo: 'Sim ou Não em cada documento' },
          { tipo: 'clicar', alvo: AVANCAR, rotulo: 'Clique em Salvar e avançar' },
        ],
      },
      {
        fazer: 'Em Operação, clique em Salvar e avançar.',
        observar: 'As perguntas levam o asterisco. O botão diz o que faz: salva a etapa e avança.',
        acoes: [{ tipo: 'clicar', alvo: AVANCAR, rotulo: 'Clique em Salvar e avançar' }],
      },
      {
        fazer: 'Preencha a capacidade de beneficiamento do vidro com 8 toneladas por mês e clique em Salvar e avançar.',
        acoes: [
          { tipo: 'digitar', alvo: { papel: 'textbox', nome: 'Capacidade de beneficiamento' }, texto: '8 toneladas por mês', rotulo: 'Digite a capacidade' },
          { tipo: 'clicar', alvo: AVANCAR, rotulo: 'Clique em Salvar e avançar' },
        ],
      },
      {
        fazer: 'Confira a revisão e clique em Enviar cadastro.',
        observar: 'Um bloco por etapa, em acordeão, com o Editar que leva à etapa.',
        acoes: [
          { tipo: 'olhar', alvo: { texto: '11 documentos anexados' }, rotulo: 'Resumo do bloco' },
          { tipo: 'clicar', alvo: { papel: 'button', nome: 'Enviar cadastro' }, rotulo: 'Clique em Enviar cadastro' },
        ],
      },
      {
        fazer: 'Leia o termo, marque que concorda e clique em Enviar para pré-análise.',
        observar: 'Com tudo preenchido, o termo abre antes do envio. Sem marcar, o cadastro não vai.',
        acoes: [
          { tipo: 'olhar', alvo: { papel: 'region', nome: 'Texto do termo' }, rotulo: 'O termo inteiro, para ler' },
          LI_E_CONCORDO,
          { tipo: 'clicar', alvo: { papel: 'button', nome: 'Enviar para pré-análise', dentro: JANELA }, rotulo: 'Clique em Enviar para pré-análise' },
        ],
      },
      {
        fazer: 'Veja o cadastro enviado.',
        observar: 'A situação Enviado no topo e o Editar em cada bloco, enquanto a análise não começa.',
        acoes: [
          { tipo: 'olhar', alvo: { texto: 'Cadastro enviado para pré-análise' }, rotulo: 'Confirmação do envio' },
          { tipo: 'olhar', alvo: { papel: 'button', nome: 'Editar Dados gerais' }, rotulo: 'Ainda dá para editar' },
          { tipo: 'olhar', alvo: { papel: 'button', nome: 'Ver termo' }, rotulo: 'O termo aceito, para reler' },
        ],
      },
    ],
  },
  {
    id: 'operador-editar-antes-da-analise',
    bloco: 'operador',
    tipo: 'alternativo',
    titulo: 'Corrigir um dado depois do envio',
    apresentacao:
      'Enviado, o cadastro ainda pode ser corrigido pelo Editar de cada bloco, enquanto nenhum analista começou a análise.',
    regras: [{ ref: 'Planning 16/10', texto: 'Na situação Enviado, a organização ainda edita.' }],
    inicio: { rota: '/operador?demo=enviado', perfil: 'operador', limpar: LIMPAR },
    passos: [
      {
        fazer: 'Clique em Editar, no bloco Dados gerais.',
        acoes: [{ tipo: 'clicar', alvo: { papel: 'button', nome: 'Editar Dados gerais' }, rotulo: 'Clique em Editar' }],
      },
      {
        fazer: 'Troque o telefone para (62) 3555-0198 e clique em Salvar alterações.',
        observar: 'A edição usa a mesma etapa do formulário, com Cancelar e Salvar alterações.',
        acoes: [
          { tipo: 'digitar', alvo: { papel: 'textbox', nome: 'Telefone (com DDD)' }, texto: '(62) 3555-0198', rotulo: 'Digite o telefone' },
          { tipo: 'clicar', alvo: { papel: 'button', nome: 'Salvar alterações' }, rotulo: 'Clique em Salvar alterações' },
        ],
      },
      {
        fazer: 'Veja o telefone novo no cadastro.',
        acoes: [{ tipo: 'olhar', alvo: { texto: '(62) 3555-0198' }, rotulo: 'Alteração salva' }],
      },
    ],
  },
  {
    id: 'operador-corrigir-e-reenviar',
    bloco: 'operador',
    tipo: 'principal',
    titulo: 'Corrigir o que a análise devolveu e reenviar',
    apresentacao:
      'A análise devolveu o cadastro com duas pendências: o telefone e o alvará. Só o que foi devolvido abre para edição, com o motivo junto do campo.',
    regras: [
      { ref: 'SEMAD 15/09', texto: 'O alerta vermelho fica no topo de todas as etapas até o reenvio.' },
      { ref: 'SEMAD 27/09', texto: 'O anexo recusado continua listado, e o corrigido entra logo abaixo.' },
      { ref: 'Planning 16/10', texto: 'Não existe Reenviado: o corrigido volta a Enviado, no topo da fila.' },
    ],
    inicio: { rota: '/operador?demo=devolvido', perfil: 'operador', limpar: LIMPAR },
    passos: [
      {
        fazer: 'Leia o alerta e corrija o telefone para (62) 3555-0198.',
        observar: 'O motivo escrito pelo analista aparece junto do campo. O que foi conferido fica bloqueado.',
        acoes: [
          { tipo: 'olhar', alvo: { texto: 'Seu cadastro precisa de correção' }, rotulo: 'Duas pendências' },
          { tipo: 'digitar', alvo: { papel: 'textbox', nome: 'Telefone (com DDD)' }, texto: '(62) 3555-0198', rotulo: 'Digite o telefone' },
        ],
      },
      {
        fazer: 'Vá para a etapa Documentos.',
        acoes: [{ tipo: 'clicar', alvo: { papel: 'button', nome: 'Documentos' }, rotulo: 'Clique em Documentos' }],
      },
      {
        fazer: 'No alvará, anexe o documento corrigido.',
        observar: 'O arquivo recusado continua na lista, com baixar. Os outros documentos estão como Conferido.',
        acoes: [
          { tipo: 'olhar', alvo: { texto: 'O documento apresentado está vencido' }, rotulo: 'Motivo da análise' },
          { tipo: 'clicar', alvo: { papel: 'button', nome: 'Anexe o documento corrigido' }, rotulo: 'Clique para anexar' },
        ],
      },
      {
        fazer: 'Clique em Ir para a revisão.',
        observar: 'O arquivo novo entra com o contorno tracejado e pode ser baixado ou excluído.',
        acoes: [
          { tipo: 'olhar', alvo: { texto: 'alvara-funcionamento-2026-atualizado.pdf' }, rotulo: 'Arquivo corrigido' },
          { tipo: 'clicar', alvo: { papel: 'button', nome: 'Ir para a revisão' }, rotulo: 'Clique em Ir para a revisão' },
        ],
      },
      {
        fazer: 'Clique em Reenviar para pré-análise, marque que leu e concorda com o termo e confirme.',
        acoes: [
          { tipo: 'clicar', alvo: { papel: 'button', nome: 'Reenviar para pré-análise' }, rotulo: 'Clique em Reenviar' },
          LI_E_CONCORDO,
          { tipo: 'clicar', alvo: { papel: 'button', nome: 'Reenviar para pré-análise', dentro: JANELA }, rotulo: 'Confirme o reenvio' },
        ],
      },
      {
        fazer: 'Veja o cadastro reenviado.',
        observar: 'Volta a Enviado. Até a nova pré-análise começar, ainda dá para editar.',
        acoes: [{ tipo: 'olhar', alvo: { texto: 'Cadastro reenviado para pré-análise' }, rotulo: 'Reenviado' }],
      },
    ],
  },
  {
    id: 'operador-envio-com-campo-faltando',
    bloco: 'operador',
    tipo: 'excecao',
    titulo: 'Envio com campo faltando',
    apresentacao:
      'Salvar e avançar é livre, então a revisão pode chegar com algum campo em branco. O envio não passa: a janela diz pelo nome o que falta e leva à etapa.',
    regras: [
      { ref: 'Planning 16/10', texto: 'Só o envio final é bloqueado por pendências.' },
      { ref: 'SEMAD 26/09', texto: 'A janela lista o que falta pelo nome, não um "tem certeza?" genérico.' },
    ],
    inicio: { rota: '/operador', perfil: 'operador', limpar: LIMPAR },
    passos: [
      {
        fazer: 'Vá direto para Revisão e envio, pelo passo no topo.',
        acoes: [{ tipo: 'clicar', alvo: { papel: 'button', nome: 'Revisão e envio' }, rotulo: 'Clique em Revisão e envio' }],
      },
      {
        fazer: 'Clique em Enviar cadastro.',
        observar: 'O bloco Estrutura e capacidade já diz o que falta.',
        acoes: [
          { tipo: 'olhar', alvo: { texto: 'falta Capacidade de beneficiamento' }, rotulo: 'O que falta, no bloco' },
          { tipo: 'clicar', alvo: { papel: 'button', nome: 'Enviar cadastro' }, rotulo: 'Clique em Enviar cadastro' },
        ],
      },
      {
        fazer: 'Na janela, clique em Ir para a etapa.',
        observar: 'A janela lista o campo pelo nome, agrupado pela etapa, e não envia.',
        acoes: [{ tipo: 'clicar', alvo: { papel: 'button', nome: 'Ir para a etapa', dentro: JANELA }, rotulo: 'Clique em Ir para a etapa' }],
      },
      {
        fazer: 'Preencha a capacidade de beneficiamento com 8 toneladas por mês e clique em Salvar e avançar.',
        observar: 'O campo abre em erro, com a mensagem do que preencher.',
        acoes: [
          { tipo: 'olhar', alvo: { texto: 'Preencha a capacidade de beneficiamento' }, rotulo: 'Campo em erro' },
          { tipo: 'digitar', alvo: { papel: 'textbox', nome: 'Capacidade de beneficiamento' }, texto: '8 toneladas por mês', rotulo: 'Digite a capacidade' },
          { tipo: 'clicar', alvo: AVANCAR, rotulo: 'Clique em Salvar e avançar' },
        ],
      },
      {
        fazer: 'Clique em Enviar cadastro, marque que leu e concorda com o termo e confirme.',
        acoes: [
          { tipo: 'clicar', alvo: { papel: 'button', nome: 'Enviar cadastro' }, rotulo: 'Clique em Enviar cadastro' },
          LI_E_CONCORDO,
          { tipo: 'clicar', alvo: { papel: 'button', nome: 'Enviar para pré-análise', dentro: JANELA }, rotulo: 'Clique em Enviar para pré-análise' },
        ],
      },
    ],
  },
  {
    id: 'operador-envio-sem-documento',
    bloco: 'operador',
    tipo: 'alternativo',
    titulo: 'Cooperativa envia sem um documento',
    apresentacao:
      'A cooperativa não tem o alvará. Ela responde Não, escreve a justificativa ali mesmo e envia. A equipe lê a justificativa junto do documento, na pré-análise.',
    regras: [
      { ref: 'SEMAD 11/12', texto: 'Sem trava de documento para cooperativa. O privado continua travado sem ele.' },
      { ref: 'SIC 28/12', texto: 'Em Não, abre a justificativa daquele documento.' },
    ],
    inicio: { rota: '/operador?demo=pronto', perfil: 'operador', limpar: LIMPAR },
    passos: [
      {
        fazer: 'Abra a etapa Documentos.',
        acoes: [{ tipo: 'clicar', alvo: { papel: 'button', nome: 'Documentos' }, rotulo: 'Abra Documentos' }],
      },
      {
        fazer: 'No alvará, responda Não.',
        observar: 'O arquivo e a validade saem, e abre a justificativa do alvará: sem ela, o cadastro não vai.',
        acoes: [
          {
            tipo: 'clicar',
            alvo: { papel: 'radio', nome: 'Não', exato: true, dentro: { css: '[role=radiogroup][aria-label*="Alvará de funcionamento"]' } },
            rotulo: 'Clique em Não',
          },
        ],
      },
      {
        fazer: 'Escreva a justificativa do alvará.',
        acoes: [
          {
            tipo: 'digitar',
            limpar: true,
            alvo: { papel: 'textbox', nome: 'Por que o documento não será enviado?' },
            texto: 'O alvará foi pedido à prefeitura em outubro e ainda não saiu. Mandamos assim que chegar.',
            rotulo: 'Escreva a justificativa',
          },
        ],
      },
      {
        fazer: 'Envie o cadastro: concorde com o termo e confirme.',
        acoes: [
          { tipo: 'clicar', alvo: { papel: 'button', nome: 'Revisão e envio' }, rotulo: 'Clique em Revisão e envio' },
          { tipo: 'clicar', alvo: { papel: 'button', nome: 'Enviar cadastro' }, rotulo: 'Clique em Enviar cadastro' },
          LI_E_CONCORDO,
          { tipo: 'clicar', alvo: { papel: 'button', nome: 'Enviar para pré-análise', dentro: JANELA }, rotulo: 'Clique em Enviar para pré-análise' },
        ],
      },
      {
        fazer: 'Abra Documentos no cadastro enviado.',
        observar: 'O alvará aparece como um documento que a cooperativa não vai enviar, com a justificativa.',
        acoes: [
          { tipo: 'clicar', alvo: { papel: 'button', nome: 'Documentos' }, rotulo: 'Abra Documentos' },
          { tipo: 'olhar', alvo: { texto: 'A cooperativa não vai enviar' }, rotulo: 'Sem o alvará' },
        ],
      },
    ],
  },
  {
    id: 'operador-privado-documento-obrigatorio',
    bloco: 'operador',
    tipo: 'excecao',
    titulo: 'Operador privado sem um documento',
    apresentacao:
      'No operador privado, todos os documentos são obrigatórios. A tela não pergunta Sim ou Não nem pede justificativa: sem o arquivo, o cadastro não é enviado.',
    regras: [{ ref: 'SIC 28/12', texto: 'Operador privado: todos os documentos são obrigatórios, sem Sim ou Não e sem justificativa.' }],
    inicio: { rota: '/operador?demo=pronto&tipo=empresa', perfil: 'operador', limpar: LIMPAR },
    passos: [
      {
        fazer: 'Abra a etapa Documentos e exclua o arquivo do alvará.',
        observar: 'Cada documento tem só o arquivo e a data de validade.',
        acoes: [
          { tipo: 'clicar', alvo: { papel: 'button', nome: 'Documentos' }, rotulo: 'Abra Documentos' },
          { tipo: 'clicar', alvo: { papel: 'button', nome: 'Excluir o arquivo de Alvará de funcionamento' }, rotulo: 'Exclua o alvará' },
        ],
      },
      {
        fazer: 'Tente enviar o cadastro.',
        observar: 'A janela diz qual documento falta e não envia.',
        acoes: [
          { tipo: 'clicar', alvo: { papel: 'button', nome: 'Revisão e envio' }, rotulo: 'Clique em Revisão e envio' },
          { tipo: 'clicar', alvo: { papel: 'button', nome: 'Enviar cadastro' }, rotulo: 'Clique em Enviar cadastro' },
          { tipo: 'olhar', alvo: { texto: 'Alvará de funcionamento', dentro: JANELA }, rotulo: 'Falta o alvará' },
        ],
      },
    ],
  },
  {
    id: 'operador-envio-sem-concordar',
    bloco: 'operador',
    tipo: 'excecao',
    titulo: 'Envio sem concordar com o termo',
    apresentacao:
      'Com tudo preenchido, o termo abre antes do envio. Quem tenta enviar sem marcar que concorda recebe o aviso do que falta, e o cadastro não vai.',
    regras: [
      { ref: 'SEMAD 16/12', texto: 'Sem concordar com o termo, o cadastro não é enviado.' },
      { ref: 'SEMAD 16/12', texto: 'Basta marcar e confirmar. Nada de digitar uma palavra ou assinar.' },
    ],
    inicio: { rota: '/operador?demo=pronto', perfil: 'operador', limpar: LIMPAR },
    passos: [
      {
        fazer: 'Clique em Enviar cadastro.',
        acoes: [{ tipo: 'clicar', alvo: { papel: 'button', nome: 'Enviar cadastro' }, rotulo: 'Clique em Enviar cadastro' }],
      },
      {
        fazer: 'Sem marcar nada, clique em Enviar para pré-análise.',
        observar: 'A mensagem aparece embaixo da caixinha e o cadastro continua aqui.',
        acoes: [
          { tipo: 'clicar', alvo: { papel: 'button', nome: 'Enviar para pré-análise', dentro: JANELA }, rotulo: 'Clique em Enviar para pré-análise' },
          { tipo: 'olhar', alvo: { texto: 'Para enviar o cadastro, marque que leu' }, rotulo: 'O que falta' },
        ],
      },
      {
        fazer: 'Marque que leu e concorda e envie.',
        acoes: [
          LI_E_CONCORDO,
          { tipo: 'clicar', alvo: { papel: 'button', nome: 'Enviar para pré-análise', dentro: JANELA }, rotulo: 'Clique em Enviar para pré-análise' },
        ],
      },
      {
        fazer: 'No fim do cadastro, clique em Ver termo.',
        observar: 'O termo aceito fica guardado, com o dia e a hora.',
        acoes: [
          { tipo: 'clicar', alvo: { papel: 'button', nome: 'Ver termo' }, rotulo: 'Clique em Ver termo' },
          { tipo: 'olhar', alvo: { papel: 'dialog', nome: 'Termo de autodeclaração' }, rotulo: 'Só para leitura' },
        ],
      },
    ],
  },
  {
    id: 'operador-analise-comecou-na-edicao',
    bloco: 'operador',
    tipo: 'excecao',
    titulo: 'A pré-análise começou durante a edição',
    apresentacao:
      'A organização abriu uma etapa para corrigir, mas um analista clicou em Analisar antes de ela salvar. A alteração não é gravada e a janela explica por quê.',
    regras: [
      { ref: 'Planning 16/10', texto: 'Analisar atribui o cadastro ao analista e trava a edição da organização.' },
      { ref: 'Decisão 18/10', texto: 'Em pré-análise, a visualização perde o Editar: rótulo e valor, nada desativado.' },
    ],
    inicio: { rota: '/operador?demo=enviado&simular=analise-comecou', perfil: 'operador', limpar: LIMPAR },
    passos: [
      {
        fazer: 'Clique em Editar, no bloco Estrutura e capacidade.',
        acoes: [{ tipo: 'clicar', alvo: { papel: 'button', nome: 'Editar Estrutura e capacidade' }, rotulo: 'Clique em Editar' }],
      },
      {
        fazer: 'Troque a capacidade para 12 toneladas por mês e clique em Salvar alterações.',
        observar: 'No protótipo, a análise começa no momento de salvar (simulação ligada no rodapé).',
        acoes: [
          { tipo: 'digitar', alvo: { papel: 'textbox', nome: 'Capacidade de beneficiamento' }, texto: '12 toneladas por mês', rotulo: 'Digite a capacidade' },
          { tipo: 'clicar', alvo: { papel: 'button', nome: 'Salvar alterações' }, rotulo: 'Clique em Salvar alterações' },
        ],
      },
      {
        fazer: 'Leia a janela e clique em Ver o cadastro.',
        observar: 'A alteração não foi salva. Até o resultado, o cadastro fica só para consulta.',
        acoes: [{ tipo: 'clicar', alvo: { papel: 'button', nome: 'Ver o cadastro', dentro: JANELA }, rotulo: 'Clique em Ver o cadastro' }],
      },
      {
        fazer: 'Veja o cadastro em pré-análise.',
        observar: 'A situação Pré-análise no topo e nenhum Editar.',
        acoes: [{ tipo: 'olhar', alvo: { texto: 'A pré-análise começou.' }, rotulo: 'Só para consulta' }],
      },
    ],
  },
];
