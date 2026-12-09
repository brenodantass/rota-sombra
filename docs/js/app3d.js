// Visualização 3D (three.js). Reaproveita Algoritmos (algoritmos.js) e data/grafo.json sem alterá-los.
import * as THREE from "three";
import { OrbitControls } from "./vendor/OrbitControls.js";

const $ = id => document.getElementById(id);
const dados = await (await fetch("data/grafo.json")).json();
const g = Algoritmos.construirGrafo(dados);
const LAT = -5.8386, LON = -35.2018, TZ = -3;

// Posição do sol (fórmulas da NOAA, as mesmas de src/sombra.py). Azimute a partir do norte.
function sol(dia, hora) {
  const [a, m, d] = dia.split("-").map(Number), n = Math.round((Date.UTC(a, m - 1, d) - Date.UTC(a, 0, 1)) / 864e5) + 1;
  const gm = 2 * Math.PI / 365 * (n - 1 + (hora - 12) / 24);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(gm) - 0.032077 * Math.sin(gm) - 0.014615 * Math.cos(2 * gm) - 0.040849 * Math.sin(2 * gm));
  const dec = 0.006918 - 0.399912 * Math.cos(gm) + 0.070257 * Math.sin(gm) - 0.006758 * Math.cos(2 * gm) + 0.000907 * Math.sin(2 * gm) - 0.002697 * Math.cos(3 * gm) + 0.00148 * Math.sin(3 * gm);
  const ha = (hora * 60 + eq + 4 * LON - 60 * TZ) / 4 - 180, h = ha * Math.PI / 180, la = LAT * Math.PI / 180;
  const alt = Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(h));
  const c = (Math.sin(dec) - Math.sin(alt) * Math.sin(la)) / (Math.cos(alt) * Math.cos(la));
  const az = Math.acos(Math.max(-1, Math.min(1, c)));
  return [alt, ha > 0 ? 2 * Math.PI - az : az];
}

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $("cena"), antialias: true }); } catch (e) { $("erro").hidden = false; throw e; }
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0xdfe9ef);
const minx = Math.min(...g.x), maxx = Math.max(...g.x), miny = Math.min(...g.y), maxy = Math.max(...g.y);
const cx = (minx + maxx) / 2, cy = (miny + maxy) / 2, R = Math.hypot(maxx - minx, maxy - miny) / 2;
scene.fog = new THREE.Fog(0xdfe9ef, R * 2.2, R * 6);
const X = x => x - cx, Z = y => cy - y;               // x leste -> x; y norte -> -z (centro no zero)
const P = (n, y) => new THREE.Vector3(X(g.x[n]), y, Z(g.y[n]));

const cam = new THREE.PerspectiveCamera(50, 1, 5, R * 12);
cam.position.set(0, R * 0.45, R * 0.6);
const ctl = new OrbitControls(cam, $("cena"));
ctl.enableDamping = true; ctl.maxPolarAngle = 1.45; ctl.minDistance = 40; ctl.maxDistance = R * 3;

scene.add(new THREE.HemisphereLight(0xffffff, 0x8899a6, 1.1));
const luz = new THREE.DirectionalLight(0xffffff, 1.6);
const sz = Math.min(4096, renderer.capabilities.maxTextureSize);
Object.assign(luz.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: R * 4 });
luz.shadow.mapSize.set(sz, sz); luz.shadow.bias = -0.0005; luz.castShadow = false; scene.add(luz);

const chao = new THREE.Mesh(new THREE.PlaneGeometry(R * 8, R * 8).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xf1f4f5 }));
chao.receiveShadow = true; scene.add(chao);

// prédios extrudados pela altura (OSM, 6 m quando ausente)
const predios = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: 0x8a99a2 });
dados.predios.forEach(b => {
  if (b.p.length < 4) return;
  const s = new THREE.Shape(b.p.map(([x, y]) => new THREE.Vector2(x - cx, y - cy)));
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: b.h, bevelEnabled: false }).rotateX(-Math.PI / 2), mat);
  m.castShadow = m.receiveShadow = true; predios.add(m);
});
scene.add(predios);

// camadas de sombra calculadas (as mesmas que definem o custo), uma por horário
const camadas = dados.sombras.map(an => {
  const shapes = an.filter(r => r.length > 3).map(r => new THREE.Shape(r.map(([x, y]) => new THREE.Vector2(x - cx, y - cy))));
  const m = new THREE.Mesh(new THREE.ShapeGeometry(shapes).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x283c50, opacity: .28, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  m.position.y = 0.15; m.visible = false; scene.add(m); return m;
});

// calçadas: faixas coloridas do amarelo (sol) ao verde (sombra)
const E = g.len.length, pos = new Float32Array(E * 12), cor = new Float32Array(E * 12), idx = new Uint32Array(E * 6), W = 1.6;
for (let e = 0; e < E; e++) {
  const a = P(g.U[e], .4), b = P(g.V[e], .4), dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, nx = -dz / l * W, nz = dx / l * W;
  pos.set([a.x + nx, .4, a.z + nz, a.x - nx, .4, a.z - nz, b.x + nx, .4, b.z + nz, b.x - nx, .4, b.z - nz], e * 12);
  idx.set([0, 1, 2, 2, 1, 3].map(i => i + e * 4), e * 6);
}
const geoRuas = new THREE.BufferGeometry();
geoRuas.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geoRuas.setAttribute("color", new THREE.BufferAttribute(cor, 3)); geoRuas.setIndex(new THREE.BufferAttribute(idx, 1));
scene.add(new THREE.Mesh(geoRuas, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
function pintar(h) {
  for (let e = 0; e < E; e++) { const s = g.sh[e][h];
    for (let k = 0; k < 4; k++) cor.set([(232 - 201 * s) / 255, (163 - 41 * s) / 255, (23 + 69 * s) / 255], e * 12 + k * 3); }
  geoRuas.attributes.color.needsUpdate = true;
}

// nós explorados (animados) e marcadores
const bolas = new THREE.InstancedMesh(new THREE.SphereGeometry(3.5, 8, 6), new THREE.MeshBasicMaterial({ color: 0x1b4fd8, opacity: .55, transparent: true }), g.n);
bolas.count = 0; bolas.frustumCulled = false; scene.add(bolas);
const marc = [0x1d2b33, 0xc0392b].map(c => { const m = new THREE.Mesh(new THREE.SphereGeometry(7, 16, 12), new THREE.MeshBasicMaterial({ color: c })); m.visible = false; scene.add(m); return m; });
let rotaObjs = [], origem = null, destino = null, rotas = null, ordem = [], mostrados = 0;

function tubo(caminho, cor, y) {
  const c = new THREE.CurvePath(), p = caminho.map(n => P(n, y));
  for (let i = 1; i < p.length; i++) c.add(new THREE.LineCurve3(p[i - 1], p[i]));
  const m = new THREE.Mesh(new THREE.TubeGeometry(c, Math.max(2, p.length * 2), 2.8, 6), new THREE.MeshBasicMaterial({ color: cor }));
  scene.add(m); rotaObjs.push(m);
}
const hora = () => +$("hora").value, alfa = () => +$("alfa").value, alg = () => document.querySelector("input[name=alg]:checked").value;
const fmt = x => x.toFixed(0) + " m";

function reiniciarAnim() {
  ordem = rotas ? rotas.b[alg()].ordem : []; mostrados = 0;
  const m = new THREE.Matrix4(); ordem.forEach((n, i) => bolas.setMatrixAt(i, m.setPosition(X(g.x[n]), 3, Z(g.y[n]))));
  bolas.instanceMatrix.needsUpdate = true; bolas.count = 0;
}
function calcular() {
  rotaObjs.forEach(o => { scene.remove(o); o.geometry.dispose(); o.material.dispose(); }); rotaObjs = [];
  [origem, destino].forEach((n, i) => { marc[i].visible = n != null; if (n != null) marc[i].position.copy(P(n, 7)); });
  if (origem == null || destino == null) { $("res").hidden = true; rotas = null; return reiniciarAnim(); }
  const h = hora(), mk = a => e => g.len[e] * (1 + a * (1 - g.sh[e][h]));
  const rodar = a => ({ dij: Algoritmos.dijkstra(g, origem, destino, mk(a)), ast: Algoritmos.astar(g, origem, destino, mk(a)) });
  const a = rodar(0), b = rodar(alfa()); rotas = { a, b };
  tubo(a.dij.caminho, 0xc0392b, 1.6); tubo(b.dij.caminho, 0x1b4fd8, 2.6);
  const linha = (nome, r) => { const d = r.dij.arestas.reduce((s, e) => s + g.len[e], 0), s = r.dij.arestas.reduce((s, e) => s + g.len[e] * (1 - g.sh[e][h]), 0);
    return `<tr><th>${nome}</th><td>${fmt(d)}</td><td>${fmt(s)} (${(100 * s / d).toFixed(0)}%)</td><td>${r.dij.visitados}</td><td>${r.ast.visitados}</td></tr>`; };
  $("corpo").innerHTML = linha("Mais curta", a) + linha("Mais sombreada", b); $("res").hidden = false; reiniciarAnim();
}
function ajustarHora() {
  const h = hora(), [alt, az] = sol(dados.dia, dados.horas[h]), v = new THREE.Vector3(Math.sin(az) * Math.cos(alt), Math.sin(alt), -Math.cos(az) * Math.cos(alt));
  luz.position.copy(v.multiplyScalar(R * 1.5)); luz.shadow.camera.updateProjectionMatrix();
  $("solTxt").textContent = `Sol: altura ${(alt * 180 / Math.PI).toFixed(0)}°, azimute ${(az * 180 / Math.PI).toFixed(0)}° (a partir do norte)`;
  pintar(h); camadas.forEach((c, i) => c.visible = i === h && $("verSombra").checked);
}

// clique (sem arrastar) escolhe o nó mais próximo do ponto tocado no mapa
const ray = new THREE.Raycaster(), cv = $("cena"); let down = null;
cv.addEventListener("pointerdown", e => down = [e.clientX, e.clientY]);
cv.addEventListener("pointerup", e => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return;
  const r = cv.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), cam);
  const hit = ray.intersectObjects([chao, ...predios.children])[0]; if (!hit) return;
  let best = 0, bd = Infinity;
  for (let i = 0; i < g.n; i++) { const d = (X(g.x[i]) - hit.point.x) ** 2 + (Z(g.y[i]) - hit.point.z) ** 2; if (d < bd) { bd = d; best = i; } }
  if (origem == null || destino != null) { origem = best; destino = null; } else destino = best;
  $("dica").innerHTML = destino == null ? "<strong>Agora clique no destino.</strong>" : "<strong>Clique de novo para escolher outra origem.</strong>";
  calcular();
});
$("hora").addEventListener("input", () => { $("horaTxt").textContent = dados.horas[hora()] + "h"; ajustarHora(); calcular(); });
$("alfa").addEventListener("input", () => { $("alfaTxt").textContent = alfa().toFixed(1); calcular(); });
$("verSombra").addEventListener("input", ajustarHora);
$("sombra3d").addEventListener("input", () => luz.castShadow = $("sombra3d").checked);
document.querySelectorAll("input[name=alg]").forEach(r => r.addEventListener("change", reiniciarAnim));
$("anim").addEventListener("click", reiniciarAnim);
$("dia").textContent = dados.dia.split("-").reverse().join("/"); $("hora").max = dados.horas.length - 1;

function ajustar() {
  const r = cv.getBoundingClientRect(); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setSize(r.width, r.height, false); cam.aspect = r.width / r.height; cam.updateProjectionMatrix();
}
addEventListener("resize", ajustar); ajustar(); ajustarHora();
renderer.setAnimationLoop(() => {
  if (mostrados < ordem.length) { mostrados = Math.min(ordem.length, mostrados + Math.max(1, Math.ceil(ordem.length / 150))); bolas.count = mostrados; }
  ctl.update(); renderer.render(scene, cam);
});
window.__rotaSombra3D = { g, calcular, set: (o, d) => { origem = o; destino = d; calcular(); } };  // gancho para testes
