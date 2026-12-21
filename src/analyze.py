#!/usr/bin/env python3
"""Analise da serie historica coletada em data/.

Gera data/analise.json com, por temporada: total, nota media,
adultos, estudios ativos, genero lider e estudio lider.
E uma previsao simples da proxima temporada pela media das
ultimas quatro, como linha de base ate o motor em Rust.
Sem dependencias alem da biblioteca padrao.
"""
import collections
import json
import pathlib
import re
import statistics
import sys

ORDEM = {"WINTER": 0, "SPRING": 1, "SUMMER": 2, "FALL": 3}


def lider(items, chave):
    contador = collections.Counter()
    for item in items:
        valores = item.get(chave) or []
        for v in valores:
            contador[v] += 1
    if not contador:
        return None, 0
    nome, total = contador.most_common(1)[0]
    return nome, total


def resumir(snapshot):
    items = snapshot["items"]
    notas = [i["average_score"] for i in items if i.get("average_score") is not None]
    genero, genero_total = lider(items, "genres")
    estudio, estudio_total = lider(items, "studios")
    estudios = {e for i in items for e in (i.get("studios") or [])}
    return {
        "season": snapshot["season"],
        "season_year": snapshot["season_year"],
        "total": snapshot["count"],
        "nota_media": round(statistics.mean(notas), 2) if notas else None,
        "adultos": sum(1 for i in items if i.get("is_adult")),
        "estudios_ativos": len(estudios),
        "genero_lider": genero,
        "genero_lider_total": genero_total,
        "estudio_lider": estudio,
        "estudio_lider_total": estudio_total,
        "com_tags": sum(1 for i in items if i.get("tags")),
        "com_relacoes": sum(1 for i in items if i.get("relations")),
    }


def carregar(data_dir):
    snapshots = []
    for path in sorted(pathlib.Path(data_dir).glob("*.json")):
        if not re.fullmatch(r"(winter|spring|summer|fall)-\d{4}\.json", path.name):
            continue
        snapshots.append(json.loads(path.read_text(encoding="utf-8")))
    snapshots.sort(key=lambda s: (s["season_year"], ORDEM[s["season"]]))
    return snapshots


def main():
    data_dir = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "data")
    snapshots = carregar(data_dir)
    resumos = [resumir(s) for s in snapshots]
    recentes = [r["total"] for r in resumos[-4:]]
    analise = {
        "temporadas": resumos,
        "previsao_simples_proxima_temporada": round(statistics.mean(recentes)) if recentes else None,
        "metodo_previsao": "media das ultimas quatro temporadas, linha de base",
    }
    destino = data_dir / "analise.json"
    destino.write_text(json.dumps(analise, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"{len(resumos)} temporadas analisadas, previsao simples: "
          f"{analise['previsao_simples_proxima_temporada']} animes")
    return 0


if __name__ == "__main__":
    sys.exit(main())
