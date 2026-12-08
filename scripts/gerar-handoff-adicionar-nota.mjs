// Gera public/handoff-adicionar-nota.html: o pacote da janela Adicionar notas fiscais para o desenvolvimento.
//
//   node scripts/gerar-handoff-adicionar-nota.mjs
//
// Lê o componente (src/components/verificador/JanelaAdicionarNotas.vue) e o embute inteiro no documento, com o
// exemplo de uso, os tipos e a tabela das variáveis tirada do próprio estilo. Rodar de novo depois de mexer na
// janela: o pacote nunca fica atrás do código.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const ler = (p) => readFileSync(join(raiz, p), 'utf8').replace(/\r\n/g, '\n');

const arquivo = ler('src/components/verificador/JanelaAdicionarNotas.vue');
const modelo = ler('scripts/handoff-adicionar-nota.modelo.html');

// os tipos exportados, do jeito que estão no arquivo
const inicioTipos = arquivo.indexOf('export type AvisoDaNota');
const fimTipos = arquivo.indexOf("export type DadosDaNota = Omit<NotaDaJanela, 'id' | 'aviso'>;");
if (inicioTipos < 0 || fimTipos < 0) throw new Error('Não achei os tipos exportados na janela.');
const tipos = arquivo.slice(inicioTipos, fimTipos) + "export type DadosDaNota = Omit<NotaDaJanela, 'id' | 'aviso'>;\n";

// as variáveis do topo do estilo: --jn-x: var(--rg-y, #reserva);
const variaveis = [...arquivo.matchAll(/^\s*(--jn-[a-z0-9-]+):\s*var\((--[a-z0-9-]+),\s*(#[0-9a-fA-F]{3,8})\);/gm)];
if (variaveis.length < 10) throw new Error(`Achei só ${variaveis.length} variáveis no estilo da janela.`);
const linhasDasVariaveis = variaveis
  .map(
    ([, nome, le, reserva]) =>
      `<tr><td><code>${nome}</code></td><td><code>${le}</code></td><td><span style="display:inline-block;width:14px;height:14px;border-radius:4px;vertical-align:-2px;margin-right:8px;border:1px solid #CBD5E1;background:${reserva}"></span><code>${reserva}</code></td></tr>`,
  )
  .join('\n      ');

const exemplo = `<script setup lang="ts">
// Listagem de Notas Fiscais do Verificador de Resultados: só o trecho que abre e liga a janela.
// Os endereços da API são ilustrativos: troquem pelos do serviço de notas de vocês.
import { ref } from 'vue';
import JanelaAdicionarNotas, {
  type DadosDaNota,
  type NotaDaJanela,
  type SituacaoDaChave,
} from '@/components/verificador/JanelaAdicionarNotas.vue';
import { api } from '@/services/api';

const props = defineProps<{ nomeDoPlano: string }>();

const adicionando = ref(false);
const notasDaJanela = ref<NotaDaJanela[]>([]);

function abrir() {
  notasDaJanela.value = [];
  adicionando.value = true;
}

// 'propria' | 'operador' | 'verificador' | 'ambos' | null
async function conferirChave(chave: string, idEmEdicao?: string): Promise<SituacaoDaChave | null> {
  const { data } = await api.get(\`/verificador/notas/situacao/\${chave}\`, { params: { ignorar: idEmEdicao } });
  return data.situacao ?? null;
}

function comoFormulario(dados: DadosDaNota): FormData {
  const f = new FormData();
  f.append('chave', dados.chave);
  Object.entries(dados.massas).forEach(([material, t]) => f.append(\`massas[\${material}]\`, String(t)));
  if (dados.cdf?.arquivo) f.append('cdf', dados.cdf.arquivo);
  if (dados.mtr?.arquivo) f.append('mtr', dados.mtr.arquivo);
  return f;
}

async function adicionar(dados: DadosDaNota): Promise<NotaDaJanela> {
  const { data } = await api.post('/verificador/notas', comoFormulario(dados));
  notasDaJanela.value.unshift(data); // a mais nova primeiro
  return data;
}

async function salvar(id: string, dados: DadosDaNota): Promise<void> {
  const { data } = await api.put(\`/verificador/notas/\${id}\`, comoFormulario(dados));
  notasDaJanela.value = notasDaJanela.value.map((n) => (n.id === id ? data : n));
}

async function excluir(id: string): Promise<void> {
  await api.delete(\`/verificador/notas/\${id}\`);
  notasDaJanela.value = notasDaJanela.value.filter((n) => n.id !== id);
}

function fechar() {
  adicionando.value = false;
  // recarreguem a listagem aqui: as notas já foram salvas uma a uma
}
</script>

<template>
  <button type="button" @click="abrir">Cadastrar Nota</button>

  <JanelaAdicionarNotas
    v-if="adicionando"
    :plano="props.nomeDoPlano"
    :notas="notasDaJanela"
    :conferir-chave="conferirChave"
    :adicionar="adicionar"
    :salvar="salvar"
    :excluir="excluir"
    @concluir="fechar"
    @fechar="fechar"
  />
</template>
`;

const hoje = new Date();
const dois = (n) => String(n).padStart(2, '0');
const atualizado = `${dois(hoje.getDate())}/${dois(hoje.getMonth() + 1)}/${hoje.getFullYear()}`;
const atualizadoIso = `${hoje.getFullYear()}-${dois(hoje.getMonth() + 1)}-${dois(hoje.getDate())}`;

// JSON dentro de <script>: todo "<" vira < (escape válido de JSON), para o navegador não fechar a tag no
// meio do código nem abrir um comentário
const fontes = JSON.stringify({ arquivo, exemplo, tipos }).replace(/</g, '\\u003c');

const html = modelo
  .replaceAll('{{ATUALIZADO}}', atualizado)
  .replaceAll('{{ATUALIZADO_ISO}}', atualizadoIso)
  .replaceAll('{{LINHAS}}', String(arquivo.split('\n').length))
  .replace('{{VARIAVEIS}}', linhasDasVariaveis)
  .replace('{{FONTES_JSON}}', () => fontes);

// texto de leitura sem travessão nem meia-risca (o código embutido fica de fora da conferência)
const visivel = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '');
const tracos = visivel.match(/.{0,30}[–—].{0,30}/g);
if (tracos) throw new Error(`Travessão ou meia-risca no texto do pacote:\n${tracos.join('\n')}`);

writeFileSync(join(raiz, 'public/handoff-adicionar-nota.html'), html);
console.log(`public/handoff-adicionar-nota.html gerado: ${arquivo.split('\n').length} linhas da janela, ${variaveis.length} variáveis.`);
