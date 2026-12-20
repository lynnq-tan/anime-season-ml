#!/usr/bin/env python3
"""Coletor semanal de lancamentos de anime via AniList GraphQL.

Primeiro passo do anime-season-ml: aquisicao de dados.
Busca os animes da temporada atual (e da proxima) com estudio,
genero, faixa etaria (isAdult), formato/tamanho, duracao,
episodios, temporada, ano e nota, e grava um snapshot JSON
datado em data/. Sem dependencias alem da biblioteca padrao.
"""
import argparse
import datetime
import json
import pathlib
import sys
import time
import urllib.error
import urllib.request

API = "https://graphql.anilist.co"

QUERY = """
query ($page: Int, $season: MediaSeason, $seasonYear: Int) {
  Page(page: $page, perPage: 50) {
    pageInfo { hasNextPage currentPage }
    media(type: ANIME, season: $season, seasonYear: $seasonYear, sort: POPULARITY_DESC) {
      id
      title { romaji english native }
      season
      seasonYear
      format
      episodes
      duration
      genres
      isAdult
      averageScore
      popularity
      status
      startDate { year month day }
      studios(isMain: true) { nodes { name } }
      source
      countryOfOrigin
    }
  }
}
"""


def current_season(today: datetime.date) -> tuple[str, int]:
    month = today.month
    if month in (12, 1, 2):
        return "WINTER", today.year + (1 if month == 12 else 0)
    if month in (3, 4, 5):
        return "SPRING", today.year
    if month in (6, 7, 8):
        return "SUMMER", today.year
    return "FALL", today.year


def fetch_page(season: str, year: int, page: int) -> dict:
    body = json.dumps(
        {"query": QUERY, "variables": {"page": page, "season": season, "seasonYear": year}}
    ).encode()
    req = urllib.request.Request(
        API,
        data=body,
        headers={
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": "anime-season-ml/0.1 (+https://github.com/lynnq-tan/anime-season-ml)",
        },
    )
    for tentativa in range(5):
        try:
            with urllib.request.urlopen(req, timeout=30) as resp:
                return json.loads(resp.read().decode())
        except urllib.error.HTTPError as e:
            if e.code != 429 or tentativa == 4:
                raise
            espera = int(e.headers.get("Retry-After", "10"))
            print(f"AniList pediu calma (429), esperando {espera}s", file=sys.stderr)
            time.sleep(espera)


def normalize(media: dict) -> dict:
    studios = [n["name"] for n in media.get("studios", {}).get("nodes", [])]
    return {
        "id": media["id"],
        "title_romaji": media["title"].get("romaji"),
        "title_english": media["title"].get("english"),
        "season": media.get("season"),
        "season_year": media.get("seasonYear"),
        "format": media.get("format"),
        "episodes": media.get("episodes"),
        "duration_min": media.get("duration"),
        "genres": media.get("genres") or [],
        "is_adult": bool(media.get("isAdult")),
        "average_score": media.get("averageScore"),
        "popularity": media.get("popularity"),
        "status": media.get("status"),
        "start_date": media.get("startDate"),
        "studios": studios,
        "source": media.get("source"),
        "country": media.get("countryOfOrigin"),
    }


def collect(season: str, year: int) -> list[dict]:
    items, page = [], 1
    while True:
        data = fetch_page(season, year, page)
        page_data = data["data"]["Page"]
        items.extend(normalize(m) for m in page_data["media"])
        if not page_data["pageInfo"]["hasNextPage"]:
            return items
        page += 1
        time.sleep(1)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--season", choices=["WINTER", "SPRING", "SUMMER", "FALL"])
    parser.add_argument("--year", type=int)
    parser.add_argument("--out", default="data")
    parser.add_argument(
        "--backfill",
        type=int,
        default=0,
        help="coletar tambem as N temporadas anteriores, para serie historica",
    )
    args = parser.parse_args()

    today = datetime.date.today()
    season, year = (args.season, args.year) if args.season else current_season(today)
    if args.year:
        year = args.year

    if args.backfill:
        ordem = ["WINTER", "SPRING", "SUMMER", "FALL"]
        idx = ordem.index(season)
        alvos = []
        s, y = season, year
        for _ in range(args.backfill + 1):
            alvos.append((s, y))
            idx -= 1
            if idx < 0:
                idx = 3
                y -= 1
            s = ordem[idx]
        for s, y in alvos:
            items = collect(s, y)
            gravar(items, s, y, today, args.out)
        return 0

    items = collect(season, year)
    gravar(items, season, year, today, args.out)
    return 0


def gravar(items, season, year, today, out):
    out_dir = pathlib.Path(out)
    out_dir.mkdir(parents=True, exist_ok=True)
    snapshot = {
        "collected_at": today.isoformat(),
        "season": season,
        "season_year": year,
        "count": len(items),
        "items": items,
    }
    path = out_dir / f"{season.lower()}-{year}.json"
    path.write_text(json.dumps(snapshot, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"{len(items)} animes de {season} {year} gravados em {path}")


if __name__ == "__main__":
    sys.exit(main())
