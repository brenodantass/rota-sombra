# Dados

`ufrn_campus.osm` vem do OpenStreetMap (ODbL). Para baixar (confira a caixa delimitadora no mapa):

```
B="-5.850,-35.215,-5.830,-35.190"
curl -G https://overpass-api.de/api/interpreter --data-urlencode "data=[out:xml][timeout:90];(way[\"highway\"]($B);way[\"building\"]($B);way[\"natural\"=\"wood\"]($B);way[\"landuse\"=\"forest\"]($B);node[\"natural\"=\"tree\"]($B););(._;>;);out body;" -o data/ufrn_campus.osm
```
