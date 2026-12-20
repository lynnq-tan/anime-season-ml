import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "src"))

from recommend import perfil, recomendar


def test_favorito_pesa_mais():
    pesos = perfil([
        {"genres": ["Action"], "favorito": True},
        {"genres": ["Comedy"], "nota": 60},
    ])
    assert pesos["genres"]["Action"] == 2.0
    assert pesos["genres"]["Comedy"] == 0.0


def test_recomenda_pelo_gosto_com_explicacao():
    historico = [{"id": 1, "genres": ["Action"], "studios": ["MAPPA"],
                  "format": "TV", "favorito": True}]
    candidatos = [
        {"id": 2, "genres": ["Romance"], "studios": ["Outro"], "format": "MOVIE"},
        {"id": 3, "genres": ["Action"], "studios": ["MAPPA"], "format": "TV"},
        {"id": 1, "genres": ["Action"], "studios": ["MAPPA"], "format": "TV"},
    ]
    resultado = recomendar(historico, candidatos)
    assert resultado[0]["anime"]["id"] == 3
    assert resultado[0]["porque"]
    assert all(r["anime"]["id"] != 1 for r in resultado)


def test_cold_start_popular():
    candidatos = [
        {"id": 1, "average_score": 70, "popularity": 99999},
        {"id": 2, "average_score": 90, "popularity": 10},
    ]
    resultado = recomendar([], candidatos)
    assert resultado[0]["anime"]["id"] == 2
