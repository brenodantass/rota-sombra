"""Confere com o NetworkX o custo de Dijkstra e A* no mesmo grafo e custo da página."""
import json, math, random, networkx as nx
d = json.load(open("docs/data/grafo.json")); r = random.Random(1); nos = d["nos"]
for alfa, h in [(0, 0), (2, 1), (5, 2)]:
    G = nx.Graph()
    for u, v, l, *s in d["arestas"]: G.add_edge(u, v, w=l * (1 + alfa * (1 - s[h])))
    for _ in range(5):
        a, b = r.sample(list(G.nodes), 2)
        hf = lambda p, q: math.dist(nos[p], nos[q])
        c1 = nx.dijkstra_path_length(G, a, b, "w"); c2 = nx.astar_path_length(G, a, b, hf, "w")
        assert abs(c1 - c2) < 1e-6, (alfa, h, a, b, c1, c2)
print("NetworkX: Dijkstra e A* concordam em todos os casos.")
