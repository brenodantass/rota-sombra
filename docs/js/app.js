(async function () {
  const dados = await (await fetch("data/grafo.json")).json();
  const g = Algoritmos.construirGrafo(dados);
  const cv = document.getElementById("mapa"), ctx = cv.getContext("2d");
  const $ = id => document.getElementById(id);
  const minx = Math.min(...g.x), maxx = Math.max(...g.x), miny = Math.min(...g.y), maxy = Math.max(...g.y);
  let W, Hh, esc, ox, oy, origem = null, destino = null, rotas = null;

  const px = x => ox + (x - minx) * esc, py = y => Hh - oy - (y - miny) * esc;
  const hora = () => +$("hora").value, alfa = () => +$("alfa").value;
  $("hora").max = dados.horas.length - 1;

  function ajustar() {
    const r = cv.getBoundingClientRect(), d = devicePixelRatio || 1;
    cv.width = r.width * d; cv.height = r.height * d; W = r.width; Hh = r.height;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    esc = Math.min((W - 40) / (maxx - minx), (Hh - 40) / (maxy - miny));
    ox = (W - esc * (maxx - minx)) / 2; oy = (Hh - esc * (maxy - miny)) / 2;
    desenhar();
  }
  const anel = (r, cor) => { ctx.beginPath(); r.forEach(([x, y], i) => i ? ctx.lineTo(px(x), py(y)) : ctx.moveTo(px(x), py(y))); ctx.closePath(); ctx.fillStyle = cor; ctx.fill(); };
  const linha = (arestas, cor, larg) => { ctx.strokeStyle = cor; ctx.lineWidth = larg; ctx.lineCap = "round"; ctx.beginPath();
    arestas.forEach(e => { ctx.moveTo(px(g.x[g.U[e]]), py(g.y[g.U[e]])); ctx.lineTo(px(g.x[g.V[e]]), py(g.y[g.V[e]])); }); ctx.stroke(); };

  function desenhar() {
    ctx.clearRect(0, 0, W, Hh);
    if ($("verSombra").checked) dados.sombras[hora()].forEach(r => anel(r, "rgba(40,60,80,.22)"));
    dados.predios.forEach(b => anel(b.p, "#46565f"));
    // cada aresta é pintada do amarelo (sol) ao verde (sombra) conforme o horário
    g.len.forEach((_, e) => { const s = g.sh[e][hora()];
      ctx.strokeStyle = `rgb(${232 - 201 * s},${163 - 41 * s},${23 + 69 * s})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(px(g.x[g.U[e]]), py(g.y[g.U[e]])); ctx.lineTo(px(g.x[g.V[e]]), py(g.y[g.V[e]])); ctx.stroke(); });
    if (rotas) {
      const alg = document.querySelector("input[name=alg]:checked").value;
      ctx.fillStyle = "rgba(27,79,216,.35)";
      rotas.b[alg].ordem.forEach(n => { ctx.beginPath(); ctx.arc(px(g.x[n]), py(g.y[n]), 2.5, 0, 7); ctx.fill(); });
      linha(rotas.a.dij.arestas, "#c0392b", 5); linha(rotas.b.dij.arestas, "#1b4fd8", 4);
    }
    [[origem, "#1d2b33"], [destino, "#c0392b"]].forEach(([n, c]) => { if (n == null) return;
      ctx.beginPath(); ctx.arc(px(g.x[n]), py(g.y[n]), 7, 0, 7); ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke(); });
  }

  const fmt = x => x.toFixed(0) + " m";
  function calcular() {
    if (origem == null || destino == null) { $("res").hidden = true; rotas = null; return desenhar(); }
    const h = hora(), mk = a => e => g.len[e] * (1 + a * (1 - g.sh[e][h]));
    const rodar = a => ({ dij: Algoritmos.dijkstra(g, origem, destino, mk(a)), ast: Algoritmos.astar(g, origem, destino, mk(a)) });
    const a = rodar(0), b = rodar(alfa());
    rotas = { a, b: { ...b, dij: b.dij, ast: b.ast } };
    const linhaTab = (nome, r) => {
      const d = r.dij.arestas.reduce((s, e) => s + g.len[e], 0), sol = r.dij.arestas.reduce((s, e) => s + g.len[e] * (1 - g.sh[e][h]), 0);
      return `<tr><th>${nome}</th><td>${fmt(d)}</td><td>${fmt(sol)} (${(100 * sol / d).toFixed(0)}%)</td><td>${r.dij.visitados}</td><td>${r.ast.visitados}</td></tr>`;
    };
    $("corpo").innerHTML = linhaTab("Mais curta", a) + linhaTab("Mais sombreada", b);
    $("res").hidden = false; desenhar();
  }

  cv.addEventListener("click", ev => {
    const r = cv.getBoundingClientRect(), mx = ev.clientX - r.left, my = ev.clientY - r.top;
    let best = 0, bd = Infinity;
    for (let i = 0; i < g.n; i++) { const d = (px(g.x[i]) - mx) ** 2 + (py(g.y[i]) - my) ** 2; if (d < bd) { bd = d; best = i; } }
    if (origem == null || (origem != null && destino != null)) { origem = best; destino = null; } else destino = best;
    $("dica").textContent = origem == null ? "Clique no mapa para definir a origem."
      : destino == null ? "Agora clique no destino." : "Clique de novo para escolher outra origem.";
    calcular();
  });
  ["hora", "alfa", "verSombra"].forEach(id => $(id).addEventListener("input", () => { $("horaTxt").textContent = dados.horas[hora()] + "h"; $("alfaTxt").textContent = alfa().toFixed(1); calcular(); }));
  document.querySelectorAll("input[name=alg]").forEach(r => r.addEventListener("change", desenhar));
  $("dia").textContent = dados.dia.split("-").reverse().join("/");
  addEventListener("resize", ajustar); ajustar();
})();
