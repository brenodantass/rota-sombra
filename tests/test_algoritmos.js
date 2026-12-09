// Confere Dijkstra e A* contra Bellman-Ford. Uso: node tests/test_algoritmos.js
const fs = require("fs"), A = require("../docs/js/algoritmos.js");
const g = A.construirGrafo(JSON.parse(fs.readFileSync(__dirname + "/../docs/data/grafo.json")));
function bellman(s, custo) {
  const d = new Array(g.n).fill(Infinity); d[s] = 0;
  for (let it = 0; it < g.n; it++) { let mudou = false;
    g.len.forEach((_, e) => { const w = custo(e), u = g.U[e], v = g.V[e];
      if (d[u] + w < d[v]) { d[v] = d[u] + w; mudou = true; } if (d[v] + w < d[u]) { d[u] = d[v] + w; mudou = true; } });
    if (!mudou) break; }
  return d;
}
let rng = 42; const sorteio = n => (rng = (rng * 1664525 + 1013904223) % 4294967296) % n;
let falhas = 0, visD = 0, visA = 0, casos = 0;
for (const alfa of [0, 1, 3, 6]) for (const h of [0, 1, 2]) {
  const custo = e => g.len[e] * (1 + alfa * (1 - g.sh[e][h])), s = sorteio(g.n), ref = bellman(s, custo);
  for (let k = 0; k < 5; k++) {
    const t = sorteio(g.n), d = A.dijkstra(g, s, t, custo), a = A.astar(g, s, t, custo);
    if (Math.abs(d.custo - ref[t]) > 1e-6 || Math.abs(a.custo - ref[t]) > 1e-6) { falhas++; console.log("FALHOU", { alfa, h, s, t, ref: ref[t], d: d.custo, a: a.custo }); }
    visD += d.visitados; visA += a.visitados; casos++;
  }
}
console.log(`${casos} consultas, ${falhas} falhas. Nós visitados: Dijkstra ${visD}, A* ${visA}`);
process.exit(falhas ? 1 : 0);
