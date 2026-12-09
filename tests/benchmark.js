// Média de nós visitados e distância sobre 200 pares aleatórios. Uso: node tests/benchmark.js
const fs=require("fs"),A=require("../docs/js/algoritmos.js");
const g=A.construirGrafo(JSON.parse(fs.readFileSync(__dirname+"/../docs/data/grafo.json")));
let rng=7;const sr=n=>(rng=(rng*1664525+1013904223)%4294967296)%n;
const pares=[];while(pares.length<200){const s=sr(g.n),t=sr(g.n);if(Math.hypot(g.x[s]-g.x[t],g.y[s]-g.y[t])>600)pares.push([s,t]);}
for(const h of [0,1,2]){for(const al of [0,2,6]){let vd=0,va=0,dist=0,sol=0,n=0;
for(const [s,t] of pares){const c=e=>g.len[e]*(1+al*(1-g.sh[e][h]));const d=A.dijkstra(g,s,t,c),a=A.astar(g,s,t,c);if(!d)continue;
vd+=d.visitados;va+=a.visitados;n++;dist+=d.arestas.reduce((x,e)=>x+g.len[e],0);sol+=d.arestas.reduce((x,e)=>x+g.len[e]*(1-g.sh[e][h]),0);}
console.log(`hora ${[9,12,15][h]} alfa ${al}: n=${n} dist=${(dist/n).toFixed(0)}m sol=${(sol/n).toFixed(0)}m (${(100*sol/dist).toFixed(0)}%) dij=${(vd/n).toFixed(0)} ast=${(va/n).toFixed(0)}`);}}
