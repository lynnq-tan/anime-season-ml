import datetime
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "src"))

from collect import current_season, normalize


def test_current_season():
    assert current_season(datetime.date(2026, 12, 19)) == ("WINTER", 2027)
    assert current_season(datetime.date(2026, 1, 15)) == ("WINTER", 2026)
    assert current_season(datetime.date(2026, 4, 1)) == ("SPRING", 2026)
    assert current_season(datetime.date(2026, 7, 1)) == ("SUMMER", 2026)
    assert current_season(datetime.date(2026, 10, 1)) == ("FALL", 2026)


def test_normalize():
    media = {
        "id": 1,
        "title": {"romaji": "Cowboy Bebop", "english": "Cowboy Bebop", "native": "x"},
        "season": "SPRING",
        "seasonYear": 1998,
        "format": "TV",
        "episodes": 26,
        "duration": 24,
        "genres": ["Action", "Sci-Fi"],
        "isAdult": False,
        "averageScore": 86,
        "popularity": 500000,
        "status": "FINISHED",
        "startDate": {"year": 1998, "month": 4, "day": 3},
        "studios": {"nodes": [{"name": "Sunrise"}]},
        "source": "ORIGINAL",
        "countryOfOrigin": "JP",
    }
    item = normalize(media)
    assert item["studios"] == ["Sunrise"]
    assert item["genres"] == ["Action", "Sci-Fi"]
    assert item["is_adult"] is False
    assert item["duration_min"] == 24


def test_normalize_tags_sem_spoiler_e_relacoes():
    from collect import normalize as normalizar

    media = {
        "id": 10,
        "title": {"romaji": "Teste"},
        "season": "WINTER",
        "seasonYear": 2018,
        "format": "TV",
        "episodes": 12,
        "duration": 24,
        "genres": ["Action"],
        "tags": [
            {"name": "Mecha", "rank": 90, "category": "Theme", "isMediaSpoiler": False},
            {"name": "Segredo", "rank": 99, "category": "Theme", "isMediaSpoiler": True},
        ],
        "relations": {"edges": [
            {"relationType": "SEQUEL", "node": {
                "id": 11, "title": {"romaji": "Teste 2"}, "type": "ANIME",
                "format": "TV", "season": "SPRING", "seasonYear": 2018,
            }},
            {"relationType": "ADAPTATION", "node": {
                "id": 12, "title": {"romaji": "Manga"}, "type": "MANGA",
            }},
        ]},
        "isAdult": False,
        "averageScore": 80,
        "popularity": 1000,
        "status": "FINISHED",
        "startDate": {"year": 2018, "month": 1, "day": 1},
        "studios": {"nodes": [{"name": "Estudio"}]},
        "source": "MANGA",
        "countryOfOrigin": "JP",
    }
    item = normalizar(media)
    assert [tag["name"] for tag in item["tags"]] == ["Mecha"]
    assert [relacao["id"] for relacao in item["relations"]] == [11]


def test_intervalo_de_sete_anos_tem_37_temporadas():
    from collect import season_range

    temporadas = season_range(("WINTER", 2018), ("WINTER", 2027))
    assert len(temporadas) == 37
    assert temporadas[0] == ("WINTER", 2018)
    assert temporadas[-1] == ("WINTER", 2027)


def test_intervalo_de_vinte_anos_tem_88_temporadas():
    from collect import season_range

    temporadas = season_range(("SPRING", 2005), ("WINTER", 2027))
    assert len(temporadas) == 88
    assert temporadas[0] == ("SPRING", 2005)
