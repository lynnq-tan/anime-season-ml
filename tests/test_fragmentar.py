import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "src"))

from fragmentar import gerar


def dados_exemplo():
    campos = ["id", "title_romaji", "season", "season_year", "format", "episodes",
              "duration_min", "genres", "tags", "relations", "is_adult",
              "average_score", "popularity", "studios", "source"]
    items = [
        [1, "Alpha", "WINTER", 2027, "TV", 12, 24, ["Action"], [["School", 80]],
         [], False, 80, 100, ["Studio A"], "MANGA"],
        [2, "Beta", "WINTER", 2027, "MOVIE", 1, 90, ["Drama"], [["School", 70]],
         [[1, "SEQUEL"]], False, 70, 50, ["Studio B"], "ORIGINAL"],
        [65, "Gama", "SPRING", 2005, "TV", 24, 24, ["Action"], [],
         [], True, 60, 10, ["Studio A"], "NOVEL"],
    ]
    return {
        "gerado_em": "2026-12-21", "campos_items": campos, "items": items,
        "corpus": {"animes_unicos": 3, "atributos": 9},
        "metricas": {"vizinhos_por_anime": 10, "cobertura": 1.0},
        "vizinhos": {"1": [[2, 0.5, ["gênero Drama"]]], "2": [], "65": []},
    }


def test_fragmentos_por_pagina(tmp_path):
    resumo = gerar(dados_exemplo(), tmp_path / "frag")
    assert resumo["total"] == 3
    assert resumo["temporadas"] == 2
    assert resumo["atual"] == {"season": "WINTER", "season_year": 2027, "count": 2}
    assert resumo["inicio"]["generos"][0] == ("Action", 2)

    catalogo = json.loads((tmp_path / "frag" / "catalogo.json").read_text())
    assert "tags" not in catalogo["campos"]
    assert len(catalogo["items"]) == 3

    busca = json.loads((tmp_path / "frag" / "busca.json").read_text())
    assert [linha[1] for linha in busca["items"]] == ["Alpha", "Beta", "Gama"]

    detalhe = json.loads((tmp_path / "frag" / "item-01.json").read_text())
    assert "relations" not in detalhe["campos"]
    assert "1" in detalhe["items"] and "65" in detalhe["items"]

    vizinhos = json.loads((tmp_path / "frag" / "viz-01.json").read_text())
    assert vizinhos["1"][0][0] == 2
    assert vizinhos["1"][0][3] == "Beta"
