"""Gera dados SINTÉTICOS (grade 12x12 com prédios e árvores) para testar a página sem o OSM.
Uso: python src/gerar_demo.py docs/data/grafo.json"""
import sys, random
from shapely.geometry import box, Point
from sombra import exportar

def main(saida, n=12, passo=40):
    r = random.Random(7)
    nos = [(i*passo, j*passo) for j in range(n) for i in range(n)]
    arestas = [(j*n+i, j*n+i+1) for j in range(n) for i in range(n-1)] + \
              [(j*n+i, (j+1)*n+i) for j in range(n-1) for i in range(n)]
    predios, copas = [], []
    for i in range(n-1):
        for j in range(n-1):
            x, y = i*passo+8, j*passo+8
            if r.random() < .4:
                predios.append((box(x, y, x+passo-16, y+passo-16), r.choice([9, 12, 18, 24, 35])))
    for _ in range(25):
        i, j = r.randrange(n), r.randrange(n)
        copas.append(Point(i*passo+r.choice([-6, 0, 6]), j*passo+r.choice([-6, 0, 6])).buffer(9))
    exportar(nos, arestas, predios, copas, saida)

if __name__ == "__main__":
    main(sys.argv[1])
