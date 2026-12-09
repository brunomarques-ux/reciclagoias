// Robô das jornadas: roda no console (ou pelo chrome-devtools, evaluate_script com sourcePath) em qualquer tela do
// protótipo. Para cada jornada: limpa o que ela pede, abre a tela de partida num quadro do tamanho de um desktop
// (1440 x 900), espera a tela e executa os passos em modo rápido, como a pessoa faria (testar). Devolve uma linha por
// jornada: ok ou o passo e o erro.
//
// Quais jornadas: as de window.__roboIds, se existir; senão, todas as tarefas do simulador (__fluxos.tarefas()).
async () => {
  const ids = window.__roboIds ?? (await window.__fluxos.tarefas()).map((t) => t.fluxo);
  const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
  const resultado = {};
  for (const id of ids) {
    const endereco = await window.__fluxos.prepararTeste(id);
    if (!endereco) {
      resultado[id] = 'não existe';
      continue;
    }
    const quadro = document.createElement('iframe');
    quadro.style.cssText = 'position:fixed;left:0;top:0;width:1440px;height:900px;border:0;z-index:2147483647;background:#fff';
    quadro.src = endereco;
    document.body.appendChild(quadro);
    const t0 = performance.now();
    while (!quadro.contentWindow?.__fluxos && performance.now() - t0 < 15000) await esperar(100);
    try {
      const r = await quadro.contentWindow.__fluxos.testar(id);
      resultado[id] = r.ok ? 'ok' : `passo ${r.passo}, ação ${r.acao}: ${r.erro}`;
    } catch (e) {
      resultado[id] = `erro: ${e.message}`;
    }
    quadro.remove();
  }
  const falhas = Object.values(resultado).filter((v) => v !== 'ok').length;
  return { total: ids.length, falhas, resultado };
};
