"""Converte um arquivo .osm em docs/data/grafo.json.
Uso: python src/gerar_camadas.py data/ufrn_campus.osm docs/data/grafo.json [AAAA-MM-DD]"""
import sys, math, xml.etree.ElementTree as ET
from collections import defaultdict, deque
from datetime import date
from shapely.geometry import Polygon, Point
from sombra import exportar, LAT, LON

VIAS = {"footway", "path", "pedestrian", "steps", "cycleway", "track", "residential",
        "service", "living_street", "unclassified", "tertiary", "secondary", "primary"}

def altura(tags):
    try:
        if "height" in tags: return float(tags["height"].split()[0].replace(",", "."))
        if "building:levels" in tags: return 3.0 * float(tags["building:levels"])
    except ValueError:
        pass
    return 6.0

def main(osm, saida, dia):
    raiz = ET.parse(osm).getroot()
    pos = {n.get("id"): (float(n.get("lon")), float(n.get("lat"))) for n in raiz.iter("node")}
    xy = lambda i: ((pos[i][0]-LON)*111320*math.cos(math.radians(LAT)), (pos[i][1]-LAT)*110540)
    vias, predios, copas = [], [], []
    for n in raiz.iter("node"):
        t = {k.get("k"): k.get("v") for k in n.findall("tag")}
        if t.get("natural") == "tree":
            copas.append(Point(*xy(n.get("id"))).buffer(3))
    for w in raiz.iter("way"):
        t = {k.get("k"): k.get("v") for k in w.findall("tag")}
        ids = [r.get("ref") for r in w.findall("nd") if r.get("ref") in pos]
        if t.get("highway") in VIAS and len(ids) > 1:
            vias.append(ids)
        elif len(ids) > 3 and ("building" in t or t.get("natural") == "wood" or t.get("landuse") == "forest"):
            p = Polygon([xy(i) for i in ids]).buffer(0)
            if p.is_empty or p.geom_type != "Polygon": continue
            (predios.append((p, altura(t))) if "building" in t else copas.append(p))
    adj, pares = defaultdict(set), set()
    for ids in vias:
        for a, b in zip(ids[:-1], ids[1:]):
            if a != b: pares.add((min(a, b), max(a, b))); adj[a].add(b); adj[b].add(a)
    comp = {}
    for comp_ini in list(adj):
        if comp_ini in comp: continue
        c, f = {comp_ini}, deque([comp_ini])
        while f:
            u = f.popleft()
            for v in adj[u] - c: c.add(v); f.append(v)
        for u in c: comp[u] = len(c)
    maior = max(comp.values()); usados = sorted(u for u in adj if comp[u] == maior)
    idx = {u: i for i, u in enumerate(usados)}
    exportar([xy(u) for u in usados], [(idx[a], idx[b]) for a, b in pares if a in idx and b in idx],
             predios, copas, saida, dia)

if __name__ == "__main__":
    d = date.fromisoformat(sys.argv[3]) if len(sys.argv) > 3 else date(2026, 12, 6)
    main(sys.argv[1], sys.argv[2], d)
