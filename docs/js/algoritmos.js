// Dijkstra e A* sobre o grafo do campus. Funciona no navegador e no Node (testes).
(function (root) {
  class Heap {
    constructor() { this.k = []; this.v = []; }
    get size() { return this.k.length; }
    push(key, val) {
      let i = this.k.length; this.k.push(key); this.v.push(val);
      while (i > 0) { const p = (i - 1) >> 1; if (this.k[p] <= key) break;
        this.k[i] = this.k[p]; this.v[i] = this.v[p]; i = p; }
      this.k[i] = key; this.v[i] = val;
    }
    pop() {
      const rk = this.k[0], rv = this.v[0], lk = this.k.pop(), lv = this.v.pop(), n = this.k.length;
      if (n > 0) {
        let i = 0;
        for (;;) { let c = 2 * i + 1; if (c >= n) break;
          if (c + 1 < n && this.k[c + 1] < this.k[c]) c++;
          if (this.k[c] >= lk) break;
          this.k[i] = this.k[c]; this.v[i] = this.v[c]; i = c; }
        this.k[i] = lk; this.v[i] = lv;
      }
      return [rk, rv];
    }
  }

  function construirGrafo(d) {
    const n = d.nos.length, adj = Array.from({ length: n }, () => []);
    const len = [], sh = [], U = [], V = [];
    d.arestas.forEach((a, e) => {
      U.push(a[0]); V.push(a[1]); len.push(a[2]); sh.push(a.slice(3));
      adj[a[0]].push([a[1], e]); adj[a[1]].push([a[0], e]);
    });
    return { n, adj, len, sh, U, V, x: d.nos.map(p => p[0]), y: d.nos.map(p => p[1]) };
  }

  // Distância em linha reta. Admissível porque custo >= comprimento (alfa >= 0).
  const heuristica = g => (u, t) => Math.hypot(g.x[u] - g.x[t], g.y[u] - g.y[t]);

  function executar(g, s, t, custo, h) {
    const dist = new Float64Array(g.n).fill(Infinity), prev = new Int32Array(g.n).fill(-1);
    const pe = new Int32Array(g.n).fill(-1), fechado = new Uint8Array(g.n), ordem = [];
    const fila = new Heap(); dist[s] = 0; fila.push(h ? h(s, t) : 0, s);
    while (fila.size) {
      const u = fila.pop()[1];
      if (fechado[u]) continue;
      fechado[u] = 1; ordem.push(u);
      if (u === t) break;
      for (const [v, e] of g.adj[u]) {
        if (fechado[v]) continue;
        const nd = dist[u] + custo(e);
        if (nd < dist[v]) { dist[v] = nd; prev[v] = u; pe[v] = e; fila.push(nd + (h ? h(v, t) : 0), v); }
      }
    }
    if (!isFinite(dist[t])) return null;
    const caminho = [], arestas = [];
    for (let v = t; v !== -1; v = prev[v]) { caminho.push(v); if (pe[v] >= 0) arestas.push(pe[v]); }
    return { custo: dist[t], caminho: caminho.reverse(), arestas: arestas.reverse(), visitados: ordem.length, ordem };
  }

  const dijkstra = (g, s, t, custo) => executar(g, s, t, custo, null);
  const astar = (g, s, t, custo) => executar(g, s, t, custo, heuristica(g));

  const API = { Heap, construirGrafo, heuristica, dijkstra, astar };
  if (typeof module !== "undefined") module.exports = API; else root.Algoritmos = API;
})(this);
