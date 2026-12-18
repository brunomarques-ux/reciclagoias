/**
 * Termo de autodeclaração e responsabilidade do Operador Logístico, aceito antes de o cadastro ir para a análise.
 *
 * O texto é da SEMAD (documento "TERMO DE AUTODECLARAÇÃO E RESPONSABILIDADE - COOPERATIVAS_V01", enviado em
 * 14/12/2026) e está aqui palavra por palavra. Não corrigir nada aqui: ajuste de texto vem em versão nova da SEMAD.
 *
 * A abertura com os dados da organização (nome e CPF do representante, CNPJ, endereço) saiu a pedido da SEMAD
 * em 16/12. Em 17/12 o desenvolvimento pediu de volta e ficou combinado seguir sem ela. A versão que pedia esses
 * dados na janela está inteira no commit eb23aa4.
 *
 * Por enquanto só existe o termo das cooperativas e associações. O do operador privado, quando vier, é outro item
 * deste arquivo, escolhido pelo tipo de organização do pré-cadastro.
 */
import type { TipoOrganizacao } from './operador';

export interface TermoDoOperador {
  /** Guardada junto do aceite, para saber qual texto a pessoa leu. */
  versao: string;
  titulo: string;
  publico: string;
  abertura: string;
  itens: string[];
  fecho: string;
}

export const TERMO_COOPERATIVAS: TermoDoOperador = {
  versao: 'V01',
  titulo: 'Termo de autodeclaração e responsabilidade',
  publico: 'Cooperativas e associações de catadores de materiais recicláveis',
  abertura: 'Declaro, para fins de cadastramento no Módulo Operador Logístico do Sistema RECICLA GOIÁS, que:',
  itens: [
    'As informações fornecidas no cadastro são verdadeiras, completas e atualizadas, e os documentos apresentados são autênticos e válidos;',
    'Estou ciente de que, para obter a ativação do cadastro, a organização deverá estar regularmente constituída e possuir os registros, licenças, autorizações e demais documentos exigíveis pela legislação aplicável para o exercício de suas atividades;',
    'A empresa mantém sob sua guarda os documentos apresentados no cadastro e deverá, sempre que solicitada, apresentá-los ao Comitê Estadual de Logística Reversa de Goiás ou aos órgãos que o compõem;',
    'Eventuais alterações nas informações e nos documentos cadastrais, bem como mudanças nas condições de funcionamento e nas atividades desenvolvidas pela empresa serão comunicadas ao Comitê Estadual de Logística Reversa de Goiás por meio dos canais de atendimento do Sistema RECICLA GOIÁS;',
    'Reconheço que a ativação do cadastro não constitui licença, autorização, certificação ou atestado de regularidade jurídica, fiscal, trabalhista ou ambiental por parte do Comitê Estadual de Logística Reversa ou dos órgãos que o compõem;',
    'Tenho ciência de que a ativação do cadastro não dispensa as entidades gestoras, os responsáveis pelos sistemas individuais, os operadores logísticos e os demais agentes envolvidos na logística reversa do cumprimento das obrigações previstas no Decreto Estadual nº 10.255/2023 e nas demais normas aplicáveis.',
    'Tenho conhecimento de que as informações fornecidas no cadastro, independentemente de sua aprovação, serão utilizadas pelo Comitê Estadual de Logística Reversa de Goiás para fins de diagnóstico da situação das cooperativas e associações de catadores de materiais recicláveis no Estado e encaminhadas aos setores competentes para subsidiar o planejamento de ações de apoio à regularização e ao fortalecimento dessas organizações.',
  ],
  fecho:
    'Declaro, por fim, estar ciente de que o fornecimento de informações falsas, inexatas ou incompletas e a apresentação de documentos falsos ou adulterados, poderão ensejar a adoção das medidas administrativas e legais cabíveis, nos termos da legislação aplicável.',
};

/** O termo de cada tipo de organização. O do operador privado ainda não foi enviado pela SEMAD. */
export const termoDaOrganizacao = (tipo: TipoOrganizacao): TermoDoOperador | null =>
  tipo === 'cooperativa' ? TERMO_COOPERATIVAS : null;
