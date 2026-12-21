#!/usr/bin/env python3
"""Modelo de relações entre animes.

Método: vetores esparsos TF-IDF ponderados por campo, similaridade
cosseno e vizinhos mais próximos top-k. Gêneros, tags temáticas,
estúdios, formato, fonte, país, faixa adulta e relações de franquia
viram atributos. Ano, duração, episódios, nota e popularidade entram
como atributos numéricos discretizados e normalizados pelo IDF.

A validação usa relações explícitas da AniList como gabarito fraco:
mede quantas relações diretas presentes no corpus aparecem no top-k
sem usar a própria aresta de franquia como atributo na validação.
Isso não prova gosto humano. Mede recuperação de franquia e serve
como controle de sanidade do espaço vetorial.

Saída compacta em data/relacoes.json para a interface estática.
Sem dependências além da biblioteca padrão.
"""
import collections
import datetime
import json
import math
import pathlib
import re
import statistics
import sys

ORDEM = {"WINTER": 0, "SPRING": 1, "SUMMER": 2, "FALL": 3}
PESOS = {
    "genero": 2.4,
    "tag": 1.7,
    "estudio": 2.0,
    "formato": 0.8,
    "fonte": 0.9,
    "pais": 0.35,
    "faixa": 0.5,
    "franquia": 3.2,
    "epoca": 0.45,
    "duracao": 0.45,
    "tamanho": 0.45,
    "nota": 0.35,
    "popularidade": 0.25,
}
ROTULOS = {
    "genero": "gênero",
    "tag": "tema",
    "estudio": "estúdio",
    "formato": "formato",
    "fonte": "fonte",
    "pais": "país",
    "faixa": "faixa",
    "franquia": "franquia",
    "epoca": "época",
    "duracao": "duração",
    "tamanho": "tamanho",
    "nota": "nota",
    "popularidade": "popularidade",
}


def carregar_corpus(data_dir):
    """Um registro por anime, preferindo o snapshot mais recente."""
    por_id = {}
    temporadas = []
    for path in sorted(pathlib.Path(data_dir).glob("*.json")):
        if not re.fullmatch(r"(winter|spring|summer|fall)-\d{4}\.json", path.name):
            continue
        snapshot = json.loads(path.read_text(encoding="utf-8"))
        temporadas.append(snapshot)
        ordem = snapshot["season_year"] * 4 + ORDEM[snapshot["season"]]
        for item in snapshot.get("items", []):
            atual = por_id.get(item["id"])
            if atual is None or ordem >= atual[0]:
                por_id[item["id"]] = (ordem, item)
    temporadas.sort(key=lambda s: (s["season_year"], ORDEM[s["season"]]))
    items = [item for _, item in sorted(por_id.values(), key=lambda par: par[1]["id"])]
    return items, temporadas


def _faixa(valor, cortes, prefixo):
    if valor is None:
        return None
    for corte in cortes:
        if valor <= corte:
            return f"{prefixo}:ate-{corte}"
    return f"{prefixo}:acima-{cortes[-1]}"


def atributos(item, incluir_franquia=True):
    """Atributos brutos com peso de campo, antes do IDF."""
    valores = collections.Counter()
    for genero in item.get("genres") or []:
        valores[f"genero:{genero}"] += PESOS["genero"]
    for tag in item.get("tags") or []:
        if isinstance(tag, dict):
            nome, rank = tag.get("name"), tag.get("rank") or 50
        else:
            nome, rank = tag, 50
        if nome:
            valores[f"tag:{nome}"] += PESOS["tag"] * (0.35 + min(rank, 100) / 100)
    for estudio in item.get("studios") or []:
        valores[f"estudio:{estudio}"] += PESOS["estudio"]
    if item.get("format"):
        valores[f"formato:{item['format']}"] += PESOS["formato"]
    if item.get("source"):
        valores[f"fonte:{item['source']}"] += PESOS["fonte"]
    if item.get("country"):
        valores[f"pais:{item['country']}"] += PESOS["pais"]
    valores[f"faixa:{'adulto' if item.get('is_adult') else 'livre'}"] += PESOS["faixa"]
    if incluir_franquia:
        for relacao in item.get("relations") or []:
            if relacao.get("id"):
                valores[f"franquia:{relacao['id']}"] += PESOS["franquia"]
                valores[f"franquia:{item['id']}"] += PESOS["franquia"] * 0.35
    ano = item.get("season_year")
    if ano:
        valores[f"epoca:{ano // 3 * 3}-{ano // 3 * 3 + 2}"] += PESOS["epoca"]
    duracao = _faixa(item.get("duration_min"), [5, 15, 25, 40, 90], "duracao")
    if duracao:
        valores[duracao] += PESOS["duracao"]
    tamanho = _faixa(item.get("episodes"), [1, 6, 13, 26, 52], "tamanho")
    if tamanho:
        valores[tamanho] += PESOS["tamanho"]
    nota = _faixa(item.get("average_score"), [55, 65, 72, 78, 84], "nota")
    if nota:
        valores[nota] += PESOS["nota"]
    popularidade = item.get("popularity")
    if popularidade:
        valores[f"popularidade:{int(math.log10(popularidade + 1))}"] += PESOS["popularidade"]
    return valores


def vetorizar(items, incluir_franquia=True):
    brutos = [atributos(item, incluir_franquia=incluir_franquia) for item in items]
    documento = collections.Counter()
    for vetor in brutos:
        documento.update(vetor.keys())
    total = max(len(items), 1)
    vetores = []
    for bruto in brutos:
        vetor = {}
        for atributo, peso in bruto.items():
            idf = math.log((1 + total) / (1 + documento[atributo])) + 1
            vetor[atributo] = peso * idf
        norma = math.sqrt(sum(valor * valor for valor in vetor.values())) or 1.0
        vetores.append({atributo: valor / norma for atributo, valor in vetor.items()})
    return vetores, documento


def vizinhos(items, vetores, limite=10):
    """Top-k por cosseno com candidatos discriminativos e reranqueio exato.

    A primeira passada acumula pontos pelo índice invertido só com
    atributos que aparecem em até 18% do corpus, mais franquia. Os
    80 melhores candidatos são repontuados com o vetor completo,
    incluindo atributos frequentes. Isso evita todos contra todos em
    corpus de décadas e mantém motivos e similaridade finais exatos
    para os candidatos reranqueados.
    """
    indice = collections.defaultdict(list)
    for posicao, vetor in enumerate(vetores):
        for atributo, peso in vetor.items():
            indice[atributo].append((posicao, peso))
    teto = max(250, int(len(items) * 0.18))
    reranqueio = max(limite * 8, 80)

    resultado = []
    for posicao, vetor in enumerate(vetores):
        aproximados = collections.Counter()
        for atributo, peso in vetor.items():
            ocorrencias = indice[atributo]
            if not atributo.startswith("franquia:") and len(ocorrencias) > teto:
                continue
            for outro, peso_outro in ocorrencias:
                if outro != posicao:
                    aproximados[outro] += peso * peso_outro
        candidatos = [outro for outro, _ in aproximados.most_common(reranqueio)]
        if len(candidatos) < limite:
            candidatos = [i for i in range(len(items)) if i != posicao]

        pontuados = []
        for outro in candidatos:
            vetor_outro = vetores[outro]
            if len(vetor) <= len(vetor_outro):
                contribuicoes = [
                    (peso * vetor_outro[atributo], atributo)
                    for atributo, peso in vetor.items() if atributo in vetor_outro
                ]
            else:
                contribuicoes = [
                    (peso * vetor[atributo], atributo)
                    for atributo, peso in vetor_outro.items() if atributo in vetor
                ]
            ponto = sum(valor for valor, _ in contribuicoes)
            if ponto > 0:
                pontuados.append((outro, ponto, contribuicoes))
        pontuados.sort(key=lambda par: (-par[1], items[par[0]]["id"]))

        linhas = []
        for outro, ponto, contribuicoes in pontuados[:limite]:
            motivos = []
            for contribuicao, atributo in sorted(contribuicoes, reverse=True):
                campo, _, valor = atributo.partition(":")
                rotulo = f"{ROTULOS.get(campo, campo)} {valor}"
                if campo == "franquia":
                    rotulo = "mesma franquia"
                if rotulo not in motivos:
                    motivos.append(rotulo)
                if len(motivos) == 3:
                    break
            linhas.append({
                "id": items[outro]["id"],
                "pontos": round(float(ponto), 4),
                "porque": motivos,
            })
        resultado.append(linhas)
    return resultado


def validar(items, limite=12):
    """Recall@k de relações diretas sem usar franquia como atributo."""
    ids = {item["id"] for item in items}
    gabarito = []
    for item in items:
        relacionados = {
            relacao["id"] for relacao in item.get("relations") or []
            if relacao.get("id") in ids and relacao["id"] != item["id"]
        }
        gabarito.append(relacionados)
    avaliaveis = [i for i, relacionados in enumerate(gabarito) if relacionados]
    if not avaliaveis:
        return {
            "metodo": "recall de relações diretas da AniList no top-k, sem atributo de franquia",
            "animes_avaliaveis": 0,
            "relacoes_no_corpus": 0,
            "recall_top_k": None,
            "k": limite,
        }
    vetores, _ = vetorizar(items, incluir_franquia=False)
    previstos = vizinhos(items, vetores, limite=limite)
    acertos = sum(
        len(gabarito[i] & {vizinho["id"] for vizinho in previstos[i]})
        for i in avaliaveis
    )
    total_relacoes = sum(len(gabarito[i]) for i in avaliaveis)
    return {
        "metodo": "recall de relações diretas da AniList no top-k, sem atributo de franquia",
        "animes_avaliaveis": len(avaliaveis),
        "relacoes_no_corpus": total_relacoes,
        "recall_top_k": round(acertos / total_relacoes, 4) if total_relacoes else None,
        "k": limite,
    }


def item_publico(item):
    return {
        "id": item["id"],
        "title_romaji": item.get("title_romaji"),
        "season": item.get("season"),
        "season_year": item.get("season_year"),
        "format": item.get("format"),
        "episodes": item.get("episodes"),
        "duration_min": item.get("duration_min"),
        "genres": item.get("genres") or [],
        "tags": [
            [tag.get("name"), tag.get("rank")]
            if isinstance(tag, dict) else [tag, 50]
            for tag in item.get("tags") or []
        ],
        "relations": [
            [relacao.get("id"), relacao.get("relation")]
            for relacao in item.get("relations") or []
        ],
        "is_adult": bool(item.get("is_adult")),
        "average_score": item.get("average_score"),
        "popularity": item.get("popularity"),
        "studios": item.get("studios") or [],
        "source": item.get("source"),
    }


def construir(items, temporadas, limite=12):
    vetores, documento = vetorizar(items, incluir_franquia=True)
    relacoes = vizinhos(items, vetores, limite=limite)
    pontos = [vizinho["pontos"] for linhas in relacoes for vizinho in linhas]
    return {
        "gerado_em": datetime.date.today().isoformat(),
        "metodo": "TF-IDF ponderado por campo, similaridade cosseno e vizinhos top-k",
        "pesos_campos": PESOS,
        "corpus": {
            "animes_unicos": len(items),
            "temporadas": len(temporadas),
            "primeira_temporada": (
                f"{temporadas[0]['season']} {temporadas[0]['season_year']}" if temporadas else None
            ),
            "ultima_temporada": (
                f"{temporadas[-1]['season']} {temporadas[-1]['season_year']}" if temporadas else None
            ),
            "atributos": len(documento),
            "com_tags": sum(1 for item in items if item.get("tags")),
            "com_relacoes": sum(1 for item in items if item.get("relations")),
        },
        "metricas": {
            "vizinhos_por_anime": limite,
            "cobertura": round(
                sum(1 for linhas in relacoes if linhas) / len(items), 4
            ) if items else 0,
            "similaridade_media_top_k": round(statistics.mean(pontos), 4) if pontos else None,
            "validacao": validar(items, limite=limite),
        },
        "campos_items": [
            "id", "title_romaji", "season", "season_year", "format",
            "episodes", "duration_min", "genres", "tags", "relations",
            "is_adult", "average_score", "popularity", "studios", "source",
        ],
        "items": [
            [item_publico(item)[campo] for campo in [
                "id", "title_romaji", "season", "season_year", "format",
                "episodes", "duration_min", "genres", "tags", "relations",
                "is_adult", "average_score", "popularity", "studios", "source",
            ]]
            for item in items
        ],
        "formato_vizinhos": ["id", "pontos", "porque"],
        "vizinhos": {
            str(item["id"]): [
                [linha["id"], linha["pontos"], linha["porque"]] for linha in linhas
            ]
            for item, linhas in zip(items, relacoes)
        },
    }


def main():
    data_dir = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "data")
    limite = int(sys.argv[2]) if len(sys.argv) > 2 else 10
    items, temporadas = carregar_corpus(data_dir)
    artefato = construir(items, temporadas, limite=limite)
    destino = data_dir / "relacoes.json"
    destino.write_text(
        json.dumps(artefato, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    corpus = artefato["corpus"]
    print(
        f"{corpus['animes_unicos']} animes únicos em {corpus['temporadas']} temporadas; "
        f"relações top-{limite} gravadas em {destino}"
    )
    print(json.dumps(artefato["metricas"], ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
