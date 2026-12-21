#!/usr/bin/env python3
"""Coletor de lançamentos de anime via AniList GraphQL.

Grava um snapshot JSON por temporada em data/, com metadados para
análise temporal e para o modelo de relações entre animes: gêneros,
tags temáticas sem spoiler, relações de franquia, estúdio, formato,
fonte, duração, episódios, nota e popularidade.

O backfill é retomável: temporadas já gravadas podem ser puladas com
--skip-existing. Sem dependências além da biblioteca padrão.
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
ORDEM = ["WINTER", "SPRING", "SUMMER", "FALL"]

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
      tags { name rank category isMediaSpoiler }
      relations {
        edges {
          relationType
          node { id title { romaji } type format season seasonYear }
        }
      }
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


def season_index(season: str, year: int) -> int:
    return year * 4 + ORDEM.index(season)


def season_from_index(index: int) -> tuple[str, int]:
    return ORDEM[index % 4], index // 4


def season_range(start: tuple[str, int], end: tuple[str, int]) -> list[tuple[str, int]]:
    first, last = season_index(*start), season_index(*end)
    if last < first:
        raise ValueError("temporada final anterior à inicial")
    return [season_from_index(i) for i in range(first, last + 1)]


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
            "User-Agent": "anime-season-ml/0.2 (+https://github.com/lynnq-tan/anime-season-ml)",
        },
    )
    for tentativa in range(6):
        try:
            with urllib.request.urlopen(req, timeout=30) as resp:
                data = json.loads(resp.read().decode())
            if data.get("errors"):
                raise RuntimeError(f"AniList GraphQL: {data['errors']}")
            return data
        except urllib.error.HTTPError as e:
            if e.code not in (429, 500, 502, 503, 504) or tentativa == 5:
                raise
            espera = int(e.headers.get("Retry-After", "10") or 10)
            print(f"AniList pediu calma ({e.code}), esperando {espera}s", file=sys.stderr)
            time.sleep(espera)
        except (urllib.error.URLError, TimeoutError):
            if tentativa == 5:
                raise
            espera = 5 * (tentativa + 1)
            print(f"Falha de rede, esperando {espera}s", file=sys.stderr)
            time.sleep(espera)


def normalize(media: dict) -> dict:
    studios = [n["name"] for n in (media.get("studios") or {}).get("nodes", [])]
    tags = [
        {"name": tag["name"], "rank": tag.get("rank") or 0, "category": tag.get("category")}
        for tag in media.get("tags") or []
        if tag.get("name") and not tag.get("isMediaSpoiler")
    ]
    tags.sort(key=lambda tag: -tag["rank"])
    relations = []
    for edge in (media.get("relations") or {}).get("edges", []):
        node = edge.get("node") or {}
        if node.get("type") != "ANIME" or not node.get("id"):
            continue
        relations.append({
            "id": node["id"],
            "relation": edge.get("relationType"),
            "title_romaji": (node.get("title") or {}).get("romaji"),
            "format": node.get("format"),
            "season": node.get("season"),
            "season_year": node.get("seasonYear"),
        })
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
        "tags": tags,
        "relations": relations,
        "is_adult": bool(media.get("isAdult")),
        "average_score": media.get("averageScore"),
        "popularity": media.get("popularity"),
        "status": media.get("status"),
        "start_date": media.get("startDate"),
        "studios": studios,
        "source": media.get("source"),
        "country": media.get("countryOfOrigin"),
    }


def collect(season: str, year: int, delay: float = 2.1) -> list[dict]:
    items, page = [], 1
    while True:
        data = fetch_page(season, year, page)
        page_data = data["data"]["Page"]
        items.extend(normalize(m) for m in page_data["media"])
        if not page_data["pageInfo"]["hasNextPage"]:
            return items
        page += 1
        time.sleep(delay)


def snapshot_path(out, season: str, year: int) -> pathlib.Path:
    return pathlib.Path(out) / f"{season.lower()}-{year}.json"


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
    path = snapshot_path(out, season, year)
    temporary = path.with_suffix(".json.tmp")
    temporary.write_text(json.dumps(snapshot, ensure_ascii=False, indent=2), encoding="utf-8")
    temporary.replace(path)
    print(f"{len(items)} animes de {season} {year} gravados em {path}", flush=True)


def targets(args, today: datetime.date) -> list[tuple[str, int]]:
    season, year = (args.season, args.year) if args.season else current_season(today)
    if args.year and not args.season:
        year = args.year
    if args.from_year:
        return season_range((args.from_season, args.from_year), (season, year))
    if args.backfill_years:
        start = season_index(season, year) - args.backfill_years * 4
        return season_range(season_from_index(start), (season, year))
    if args.backfill:
        start = season_index(season, year) - args.backfill
        return season_range(season_from_index(start), (season, year))
    return [(season, year)]


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--season", choices=ORDEM, help="temporada final ou única")
    parser.add_argument("--year", type=int, help="ano final ou único")
    parser.add_argument("--out", default="data")
    parser.add_argument("--backfill", type=int, default=0)
    parser.add_argument("--backfill-years", type=int, default=0)
    parser.add_argument("--from-season", choices=ORDEM, default="WINTER")
    parser.add_argument("--from-year", type=int)
    parser.add_argument("--skip-existing", action="store_true")
    parser.add_argument("--delay", type=float, default=2.1)
    args = parser.parse_args()
    today = datetime.date.today()
    alvos = targets(args, today)
    coletadas = puladas = 0
    for position, (season, year) in enumerate(alvos):
        path = snapshot_path(args.out, season, year)
        if args.skip_existing and path.exists():
            print(f"{season} {year} já existe em {path}, pulando", flush=True)
            puladas += 1
            continue
        items = collect(season, year, delay=args.delay)
        gravar(items, season, year, today, args.out)
        coletadas += 1
        if position < len(alvos) - 1:
            time.sleep(args.delay)
    print(f"Backfill concluído: {coletadas} coletadas, {puladas} puladas, {len(alvos)} no intervalo")
    return 0


if __name__ == "__main__":
    sys.exit(main())
