# Rota sombreada no campus da UFRN

Projeto final de DCA3702 (Algoritmos e Estrutura de Dados II, UFRN), semanas 7 a 9: caminhos mínimos (Dijkstra e A*) aplicados a um problema real modelado como grafo.

## Links da entrega

| Item | Link |
| --- | --- |
| Página web interativa 2D (GitHub Pages) | https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/ |
| Página web interativa 3D (GitHub Pages) | https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/3d.html |
| Vídeo de apresentação (até 15 min) | https://youtu.be/LINK-DO-VIDEO |

> Substituir os links acima depois de publicar a página e enviar o vídeo.

## Integrantes

| Nome completo | Matrícula | Participação no trabalho |
| --- | --- | --- |
| Breno Gustavo de Araujo Dantas | (preencher) | (preencher) |
| Letícia Cibele Lima do Nascimento | (preencher) | (preencher) |
| Maria Luiza da Costa Barbosa | (preencher) | (preencher) |

## Descrição do problema

No clima de Natal, a rota mais curta a pé nem sempre é a mais agradável. O projeto modela as calçadas do campus como um grafo e calcula, para três horários do dia (9h, 12h e 15h), quanto de cada trecho fica ao sol. A partir disso responde:

1. Quanto a rota mais sombreada é mais longa que a mais curta, e quanto sol ela evita?
2. Quantos nós o A* economiza em relação ao Dijkstra com esse custo?
3. A heurística do A* continua admissível?

### Modelagem

- **Nós:** cruzamentos e pontos das vias do OpenStreetMap (apenas a maior componente conexa).
- **Arestas:** trechos de calçada e via, não direcionados, com comprimento em metros.
- **Custo da aresta:** `c(e) = comprimento(e) × (1 + α × fração_ao_sol(e, horário))`, com α ≥ 0 escolhido pelo visitante. Com α = 0 obtemos a rota mais curta.

### Admissibilidade da heurística

A heurística do A* é a distância em linha reta até o destino. Como `c(e) ≥ comprimento(e)` para todo α ≥ 0, a soma dos custos de qualquer caminho é no mínimo o seu comprimento, que é no mínimo a linha reta. Logo a heurística nunca superestima e o A* devolve o mesmo custo do Dijkstra. Ela também é consistente, então um nó fechado nunca precisa ser reaberto. Se a sombra fosse um *desconto* (custo menor que a distância), a heurística deixaria de ser admissível e o A* poderia devolver uma rota não ótima.

### Como as sombras são calculadas

`src/sombra.py` calcula a posição do sol (fórmulas da NOAA) para Natal nos horários 9h, 12h e 15h da data escolhida. A sombra de cada prédio é a pegada somada às faixas varridas por cada parede na direção oposta ao sol, com comprimento `altura / tan(altura do sol)`. Matas e árvores mapeadas entram como sombra fixa. A fração ao sol de cada aresta é `1 − (comprimento dentro da sombra / comprimento)`.

## Páginas web interativas

As páginas (`docs/`) rodam inteiras no navegador, sem servidor, e usam o mesmo `grafo.json` e os mesmos algoritmos (`algoritmos.js`).

### Versão 2D (`index.html`)

O visitante:

- clica em dois pontos do mapa (origem e destino);
- move o controle de **horário** (9h, 12h, 15h) e o de **peso do sol (α)**;
- vê a rota mais curta (vermelha) e a mais sombreada (azul), com distância, metros ao sol e nós visitados por Dijkstra e A*;
- escolhe qual algoritmo mostrar os nós explorados e liga ou desliga as sombras.

### Versão 3D (`3d.html`)

Mesma interação, com o campus em três dimensões (three.js):

- prédios extrudados pela altura e calçadas coloridas do amarelo (sol) ao verde (sombra);
- o sol na posição real de cada horário (altura e azimute calculados com as fórmulas da NOAA, as mesmas de `src/sombra.py`);
- as duas rotas desenhadas sobre o mapa e a exploração de Dijkstra ou A* animada nó a nó, com botão para repetir;
- câmera livre: arraste para girar, role para dar zoom;
- opção de sombra 3D da luz, apenas visual. O custo das rotas continua usando as sombras calculadas em `src/sombra.py`.

As duas páginas têm link uma para a outra. O three.js está incluído em `docs/js/vendor/` (licença MIT), então a página 3D não depende de CDN.

## Estrutura do repositório

```
├── README.md
├── requirements.txt         # dependências Python
├── package.json             # npm test
├── data/
│   ├── README.md            # como baixar o .osm (Overpass API)
│   └── ufrn_campus.osm      # recorte do OpenStreetMap
├── src/
│   ├── sombra.py            # posição do sol, sombras e fração de sombra por aresta
│   ├── gerar_camadas.py     # .osm -> docs/data/grafo.json
│   └── gerar_demo.py        # grade sintética para testes
├── docs/                    # página publicada no GitHub Pages
│   ├── index.html           # versão 2D
│   ├── 3d.html              # versão 3D
│   ├── js/algoritmos.js     # Dijkstra e A* (heap binário)
│   ├── js/app.js            # interface e desenho 2D no canvas
│   ├── js/app3d.js          # interface e cena 3D (three.js)
│   ├── js/vendor/           # three.js e OrbitControls (MIT)
│   └── data/grafo.json      # grafo e sombras pré-calculados
├── tests/
│   ├── test_algoritmos.js   # Dijkstra e A* contra Bellman-Ford
│   ├── gerar_referencia.py  # Dijkstra e A* contra o NetworkX
│   └── benchmark.js         # nós visitados e distância em 200 pares aleatórios
└── notebooks/               # notebooks de análise (ver observação abaixo)
```

## Ferramentas utilizadas e seu papel

| Ferramenta | Papel na solução |
| --- | --- |
| OpenStreetMap / Overpass API | Fonte das vias, prédios (com altura) e matas do campus |
| Shapely | Geometria das sombras (uniões, interseção com as arestas) |
| NetworkX | Apenas validação: confere o custo de Dijkstra e A* implementados na página |
| JavaScript puro + Canvas | Implementação de Dijkstra e A* e visualização 2D no navegador |
| three.js (+ OrbitControls) | Visualização 3D: prédios, sol, rotas e animação dos nós explorados |
| Node.js | Execução dos testes dos algoritmos |
| GitHub Pages | Hospedagem da página estática |

Dijkstra e A* foram implementados pela equipe (`docs/js/algoritmos.js`), com fila de prioridade em heap binário.

## Como reproduzir

```bash
pip install -r requirements.txt

# 1. baixar o .osm (comando em data/README.md)

# 2. gerar os dados da página
python src/gerar_camadas.py data/ufrn_campus.osm docs/data/grafo.json
# (para testar sem o OSM: python src/gerar_demo.py docs/data/grafo.json)

# 3. abrir a página localmente
python -m http.server 8000 --directory docs      # http://localhost:8000

# 4. testes
npm test                          # Dijkstra e A* da página contra Bellman-Ford
python tests/gerar_referencia.py  # Dijkstra e A* contra o NetworkX
```

### Publicar no GitHub Pages

Settings → Pages → Deploy from a branch → `main` e pasta `/docs`.

## Resultados

Grafo do campus: **2.903 nós, 3.332 arestas e 224 prédios**, dia 06/12/2026.

Médias sobre 200 pares aleatórios de origem e destino, com pelo menos 600 m em linha reta entre eles (script em `tests/benchmark.js`):

| Horário | α | Distância média | Metros ao sol | Nós Dijkstra | Nós A* |
| --- | --- | --- | --- | --- | --- |
| 9h | 0 | 1374 m | 1339 m (97%) | 2004 | 817 |
| 9h | 2 | 1397 m | 1288 m (92%) | 1994 | 1648 |
| 9h | 6 | 1412 m | 1282 m (91%) | 1988 | 1847 |
| 12h | 0 | 1374 m | 1345 m (98%) | 2004 | 817 |
| 12h | 2 | 1392 m | 1298 m (93%) | 1996 | 1650 |
| 12h | 6 | 1412 m | 1292 m (91%) | 1992 | 1849 |
| 15h | 0 | 1374 m | 1293 m (94%) | 2004 | 817 |
| 15h | 2 | 1408 m | 1223 m (87%) | 1989 | 1631 |
| 15h | 6 | 1433 m | 1216 m (85%) | 1980 | 1834 |

**Leitura dos resultados**

- A rota mais sombreada é apenas 2% a 4% mais longa que a mais curta e reduz a exposição ao sol em até 9 pontos percentuais (às 15h com α = 6).
- Com α = 0 o A* visita cerca de 60% menos nós que o Dijkstra. Conforme α cresce, a heurística de linha reta fica menos informativa (o custo real se afasta da distância) e a economia cai para menos de 10% com α = 6.
- Nos testes, Dijkstra e A* devolveram sempre o mesmo custo (0 falhas contra Bellman-Ford e contra o NetworkX), o que confirma a admissibilidade na prática.

## Limitações

- Sombra só de prédios (altura do OSM, 6 m se ausente) e de matas e árvores mapeadas; árvores não mapeadas e coberturas não aparecem.
- O terreno é plano e as arestas são retas entre nós do OSM.
- Três horários de um único dia; a posição do sol varia ao longo do ano.
- Origem e destino são o nó do grafo mais próximo do clique.
- Na versão 3D, prédios sem altura no OSM aparecem com 6 m, o terreno é plano e árvores e matas entram no custo, mas não são desenhadas.

## Uso de Inteligência Artificial

Este projeto usou IA generativa como apoio, e a equipe é responsável por todo o conteúdo e deve conseguir explicá-lo no vídeo e em sala.

| Ferramenta | Etapa | Como foi usada | Como foi revisado |
| --- | --- | --- | --- |
| Claude (Anthropic) | Código (`src/`, `docs/js/`, `tests/`) e página web | Geração da estrutura inicial do projeto: cálculo de sombras, Dijkstra e A* em JavaScript, interface da página e testes | (descrever o que a equipe leu, executou e corrigiu) |
| Claude (Anthropic) | Página 3D (`3d.html`, `js/app3d.js`) | Criação da visualização 3D em three.js, reaproveitando os algoritmos e os dados da versão 2D, e teste no navegador | (descrever o que a equipe leu, testou e corrigiu) |
| Claude (Anthropic) | README | Criação e organização deste README a partir do enunciado da atividade e do conteúdo do projeto, incluindo a tabela de resultados e a execução dos testes e do benchmark | (descrever a conferência feita pela equipe) |
| Claude (Anthropic) | Outras tarefas de apoio | (listar: dúvidas sobre os algoritmos, depuração, revisão de texto etc.) | (preencher) |

## Dados e licenças

Mapa: © colaboradores do OpenStreetMap (ODbL). Código: MIT.
