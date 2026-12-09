// Os fluxos conhecidos: os dos dados (src/fluxos/dados, na ordem dos blocos) e os extras registrados na sessão da
// aba por window.__fluxos.registrar (para ensaiar um fluxo sem mexer nos dados). A cadeia (depoisDe), o próximo
// fluxo e o endereço de início (o mesmo que um link de fora pode usar).
import type { Fluxo } from './tipos';
import { BLOCOS, FLUXOS } from './dados';
import type { ModoDoFluxo } from './sessao';

export { BLOCOS } from './dados';

const CHAVE_EXTRAS = 'rg-proto:v1:fluxos-extra';

function extras(): Fluxo[] {
  try {
    const bruto = window.sessionStorage.getItem(CHAVE_EXTRAS);
    return bruto ? (JSON.parse(bruto) as Fluxo[]) : [];
  } catch {
    return [];
  }
}

/** Registra um fluxo fora dos dados (testes). Fica na sessão da aba e sobrevive à recarga do início do fluxo. */
export function registrarFluxo(f: Fluxo): void {
  try {
    const lista = extras().filter(x => x.id !== f.id);
    window.sessionStorage.setItem(CHAVE_EXTRAS, JSON.stringify([...lista, f]));
  } catch {
    /* sem sessionStorage: não registra */
  }
}

export function todosOsFluxos(): readonly Fluxo[] {
  return FLUXOS;
}

export function fluxoPorId(id: string | null | undefined): Fluxo | undefined {
  if (!id) return undefined;
  return FLUXOS.find(f => f.id === id) ?? extras().find(f => f.id === id);
}

/** A cadeia a executar: os fluxos anteriores (depoisDe), do mais antigo ao próprio fluxo. */
export function cadeiaDe(f: Fluxo, vistos: Set<string> = new Set()): Fluxo[] {
  if (vistos.has(f.id)) throw new Error(`depoisDe em ciclo: ${f.id}`);
  vistos.add(f.id);
  if (!f.inicio.depoisDe) return [f];
  const anterior = fluxoPorId(f.inicio.depoisDe);
  if (!anterior) throw new Error(`depoisDe "${f.inicio.depoisDe}" não existe (fluxo ${f.id})`);
  return [...cadeiaDe(anterior, vistos), f];
}

/** A entrega do bloco do fluxo (src/prototipo/entregas), se ele é de uma. */
export function entregaDoFluxo(f: Fluxo): string | undefined {
  return BLOCOS.find(b => b.id === f.bloco)?.entrega;
}

/** A pessoa do simulador, se o fluxo é uma tarefa do dia a dia (bloco com `simulador`). */
export function pessoaDoFluxo(f: Fluxo | undefined) {
  return f ? BLOCOS.find(b => b.id === f.bloco)?.simulador : undefined;
}

/** A página que lista o fluxo: a da pessoa no simulador, a da entrega dele, ou a dos fluxos anteriores. */
export function listaDoFluxo(f: Fluxo | undefined): string {
  const pessoa = pessoaDoFluxo(f);
  if (pessoa) return `/simulador/${pessoa.perfil}`;
  const entrega = f ? entregaDoFluxo(f) : undefined;
  return entrega ? `/fluxos/${entrega}` : f ? '/fluxos/anteriores' : '/fluxos';
}

/** Um capítulo de uma jornada de apresentação: o título e os passos dele (do `inicio` ao `fim`, inclusive). */
export interface Capitulo {
  titulo: string;
  inicio: number;
  fim: number;
}

/** Os capítulos da jornada, na ordem (vazio se ela não tem). Passos antes do primeiro capítulo ficam fora. */
export function capitulosDe(f: Fluxo | undefined): Capitulo[] {
  const lista: Capitulo[] = [];
  f?.passos.forEach((p, i) => {
    if (p.capitulo) lista.push({ titulo: p.capitulo, inicio: i, fim: i });
    else if (lista.length) lista[lista.length - 1].fim = i;
  });
  return lista;
}

/** O índice do capítulo do passo `i` (-1 se a jornada não tem capítulos ou o passo vem antes do primeiro). */
export function capituloDoPasso(f: Fluxo | undefined, i: number): number {
  return capitulosDe(f).findIndex(c => i >= c.inicio && i <= c.fim);
}

/**
 * O próximo fluxo na ordem da lista, dentro da mesma entrega ou da mesma pessoa do simulador (nos extras, nenhum). Uma jornada de apresentação (com
 * capítulos) não encadeia com as outras, nem as outras com ela.
 */
export function proximoFluxo(id: string): Fluxo | undefined {
  const i = FLUXOS.findIndex(f => f.id === id);
  const prox = i >= 0 ? FLUXOS[i + 1] : undefined;
  if (!prox || capitulosDe(FLUXOS[i]).length || capitulosDe(prox).length) return undefined;
  // no simulador, a próxima tarefa é da mesma pessoa
  if (pessoaDoFluxo(FLUXOS[i]) || pessoaDoFluxo(prox)) return prox.bloco === FLUXOS[i].bloco ? prox : undefined;
  return entregaDoFluxo(prox) === entregaDoFluxo(FLUXOS[i]) ? prox : undefined;
}

/**
 * O endereço que inicia o fluxo: a rota e o perfil do primeiro da cadeia, com `fluxo` e `modo`. É o endereço dos
 * links de fora. Aberto direto, a raiz faz a limpeza do início e recarrega uma vez.
 */
export function enderecoDoFluxo(f: Fluxo, modo: ModoDoFluxo): string {
  let ini = f.inicio;
  try {
    ini = cadeiaDe(f)[0].inicio;
  } catch {
    /* cadeia quebrada: parte do próprio fluxo */
  }
  const sep = ini.rota.includes('?') ? '&' : '?';
  return `${ini.rota}${sep}perfil=${encodeURIComponent(ini.perfil)}&fluxo=${encodeURIComponent(f.id)}&modo=${modo}`;
}
