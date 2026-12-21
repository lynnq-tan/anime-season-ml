import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "src"))

from relations import atributos, construir, validar, vetorizar, vizinhos


def anime(id_, titulo, generos, tags, estudio, relacoes=None):
    return {
        "id": id_,
        "title_romaji": titulo,
        "season": "WINTER",
        "season_year": 2020,
        "format": "TV",
        "episodes": 12,
        "duration_min": 24,
        "genres": generos,
        "tags": [{"name": nome, "rank": 90, "category": "Theme"} for nome in tags],
        "relations": relacoes or [],
        "is_adult": False,
        "average_score": 80,
        "popularity": 10000,
        "studios": [estudio],
        "source": "MANGA",
        "country": "JP",
    }


def corpus():
    return [
        anime(1, "Robo Um", ["Action", "Sci-Fi"], ["Mecha", "Space"], "Sunrise",
              [{"id": 2, "relation": "SEQUEL"}]),
        anime(2, "Robo Dois", ["Action", "Sci-Fi"], ["Mecha", "Space"], "Sunrise",
              [{"id": 1, "relation": "PREQUEL"}]),
        anime(3, "Doce Escolar", ["Romance", "Slice of Life"], ["School"], "Kyoto Animation"),
    ]


def test_atributos_incluem_tag_e_franquia():
    valores = atributos(corpus()[0])
    assert "tag:Mecha" in valores
    assert "franquia:2" in valores
    assert "genero:Action" in valores


def test_vizinho_mais_proximo_explica_motivos():
    items = corpus()
    vetores, _ = vetorizar(items)
    resultado = vizinhos(items, vetores, limite=2)
    assert resultado[0][0]["id"] == 2
    assert resultado[0][0]["pontos"] > resultado[0][1]["pontos"]
    assert resultado[0][0]["porque"]


def test_validacao_sem_usar_franquia():
    metricas = validar(corpus(), limite=2)
    assert metricas["animes_avaliaveis"] == 2
    assert metricas["relacoes_no_corpus"] == 2
    assert metricas["recall_top_k"] == 1.0


def test_artefato_resume_corpus():
    temporadas = [{"season": "WINTER", "season_year": 2020}]
    artefato = construir(corpus(), temporadas, limite=2)
    assert artefato["corpus"]["animes_unicos"] == 3
    assert artefato["corpus"]["com_tags"] == 3
    assert artefato["vizinhos"]["1"][0]["id"] == 2
