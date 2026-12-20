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
