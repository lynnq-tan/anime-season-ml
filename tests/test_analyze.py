import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "src"))

from analyze import lider, resumir


def test_lider():
    items = [{"genres": ["Action", "Comedy"]}, {"genres": ["Action"]}]
    assert lider(items, "genres") == ("Action", 2)
    assert lider([], "genres") == (None, 0)


def test_resumir():
    snapshot = {
        "season": "WINTER",
        "season_year": 2027,
        "count": 2,
        "items": [
            {"average_score": 80, "is_adult": False, "studios": ["A"], "genres": ["Action"]},
            {"average_score": 60, "is_adult": True, "studios": ["A", "B"], "genres": ["Action", "Drama"]},
        ],
    }
    resumo = resumir(snapshot)
    assert resumo["nota_media"] == 70
    assert resumo["adultos"] == 1
    assert resumo["estudios_ativos"] == 2
    assert resumo["genero_lider"] == "Action"
    assert resumo["estudio_lider"] == "A"
