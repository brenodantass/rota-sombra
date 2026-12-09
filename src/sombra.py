"""Sol, sombras e fração de sombra por aresta. Coordenadas em metros (x leste, y norte)."""
import json, math
from datetime import date
from shapely.geometry import Polygon, LineString
from shapely.ops import unary_union
from shapely import prepared

LAT, LON, TZ = -5.8386, -35.2018, -3   # UFRN, Natal (UTC-3)
HORAS = [9, 12, 15]

def posicao_sol(dia, hora, lat=LAT, lon=LON, tz=TZ):
    """Altura e azimute (rad, azimute a partir do norte, sentido horário). Fórmulas da NOAA."""
    n = dia.timetuple().tm_yday
    g = 2 * math.pi / 365 * (n - 1 + (hora - 12) / 24)
    eq = 229.18 * (0.000075 + 0.001868*math.cos(g) - 0.032077*math.sin(g)
                   - 0.014615*math.cos(2*g) - 0.040849*math.sin(2*g))
    dec = (0.006918 - 0.399912*math.cos(g) + 0.070257*math.sin(g) - 0.006758*math.cos(2*g)
           + 0.000907*math.sin(2*g) - 0.002697*math.cos(3*g) + 0.00148*math.sin(3*g))
    tst = hora*60 + eq + 4*lon - 60*tz
    ha = math.radians(tst/4 - 180)
    la = math.radians(lat)
    alt = math.asin(math.sin(la)*math.sin(dec) + math.cos(la)*math.cos(dec)*math.cos(ha))
    c = (math.sin(dec) - math.sin(alt)*math.sin(la)) / (math.cos(alt)*math.cos(la))
    az = math.acos(max(-1, min(1, c)))
    return alt, (2*math.pi - az if ha > 0 else az)

def sombra_predio(poly, h, alt, az):
    """Pegada + faixas varridas por cada parede na direção oposta ao sol."""
    L = h / math.tan(alt)
    dx, dy = -math.sin(az)*L, -math.cos(az)*L
    c = list(poly.exterior.coords)
    partes = [poly] + [Polygon([(a, b), (p, q), (p+dx, q+dy), (a+dx, b+dy)]).buffer(0)
                       for (a, b), (p, q) in zip(c[:-1], c[1:])]
    return unary_union(partes)

def geometria_sombra(predios, copas, alt, az):
    """predios: [(Polygon, altura)], copas: [Polygon] (sombra de árvores/matas, sempre ativa)."""
    return unary_union([sombra_predio(p, h, alt, az) for p, h in predios] + list(copas))

def aneis(g):
    return [[[round(x, 1), round(y, 1)] for x, y in p.simplify(0.5).exterior.coords]
            for p in getattr(g, "geoms", [g]) if isinstance(p, Polygon) and not p.is_empty]

def exportar(nos, arestas, predios, copas, saida, dia=None):
    """nos: [(x,y)], arestas: [(u,v)]. Grava o JSON lido pela página."""
    dia = dia or date(2026, 12, 6)
    fr, sombras = [[] for _ in arestas], []
    linhas = [LineString([nos[u], nos[v]]) for u, v in arestas]
    for hora in HORAS:
        alt, az = posicao_sol(dia, hora)
        g = geometria_sombra(predios, copas, alt, az)
        pg = prepared.prep(g)
        for i, ln in enumerate(linhas):
            fr[i].append(round(ln.intersection(g).length / ln.length, 2) if pg.intersects(ln) else 0)
        sombras.append(aneis(g))
    dados = {
        "dia": dia.isoformat(), "horas": HORAS,
        "nos": [[round(x, 1), round(y, 1)] for x, y in nos],
        "arestas": [[u, v, round(l.length, 1)] + f for (u, v), l, f in zip(arestas, linhas, fr)],
        "predios": [{"p": aneis(p)[0], "h": h} for p, h in predios],
        "sombras": sombras,
    }
    with open(saida, "w") as f:
        json.dump(dados, f, separators=(",", ":"))
    print(f"{len(nos)} nós, {len(arestas)} arestas, {len(predios)} prédios -> {saida}")
