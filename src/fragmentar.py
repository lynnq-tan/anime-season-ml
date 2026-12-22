#!/usr/bin/env python3
"""Fragmenta data/relacoes.json para a interface carregar só o que cada página usa.

Gera data/frag/:
- resumo.json: agregados de Início, Temporadas, Estúdios, Gêneros e Tendências
- catalogo.json: campos do Catálogo, sem tags nem relações
- busca.json: índice leve de busca, ordenado por popularidade
- item-NN.json: detalhe completo por id % 32, sem relações de franquia
- viz-NN.json: vizinhos por id % 64, com dados leves do vizinho embutidos
"""
import json
import shutil
from collections import Counter, defaultdict
from pathlib import Path

ORDEM = {"WINTER": 0, "SPRING": 1, "SUMMER": 2, "FALL": 3}
CAMPOS_CATALOGO = ["id", "title_romaji", "season_year", "studios", "genres",
                   "format", "episodes", "duration_min", "average_score",
                   "popularity", "is_adult"]
CAMPOS_BUSCA = ["id", "title_romaji", "season", "season_year", "format",
                "episodes", "average_score", "popularity", "genres", "studios"]


def media(valores):
    valores = [v for v in valores if v is not None]
    return sum(valores) / len(valores) if valores else 0


def contar(items, chave):
    contador = Counter()
    for item in items:
        valores = chave(item)
        for valor in valores if isinstance(valores, list) else [valores]:
            if valor not in (None, ""):
                contador[valor] += 1
    return sorted(contador.items(), key=lambda par: -par[1])


def agrupar(items, chave):
    grupos = defaultdict(list)
    for item in items:
        valores = chave(item)
        for valor in valores if isinstance(valores, list) else [valores]:
            if valor not in (None, ""):
                grupos[valor].append(item)
    linhas = []
    for nome, lista in grupos.items():
        linhas.append({
            "nome": nome, "total": len(lista),
            "nota": media([i.get("average_score") for i in lista]),
            "popularidade": media([i.get("popularity") for i in lista]),
            "episodios": media([i.get("episodes") for i in lista]),
            "duracao": media([i.get("duration_min") for i in lista]),
            "adultos": sum(1 for i in lista if i.get("is_adult")),
        })
    return sorted(linhas, key=lambda linha: -linha["total"])


def nome_tag(tag):
    return tag[0] if isinstance(tag, list) else tag


def resumo_escopo(items, chave):
    grupos = agrupar(items, chave)
    return {
        "total_animes": len(items),
        "total_grupos": len(grupos),
        "maior": grupos[0]["nome"] if grupos else "-",
        "nota_media": media([i.get("average_score") for i in items]),
        "contagem": [[g["nome"], g["total"]] for g in grupos[:20]],
        "linhas": grupos,
    }


def gerar(dados, destino):
    campos = dados["campos_items"]
    items = [dict(zip(campos, linha)) for linha in dados["items"]]
    por_id = {item["id"]: item for item in items}
    temporadas = defaultdict(list)
    for item in items:
        if item.get("season") and item.get("season_year"):
            temporadas[(item["season_year"], item["season"])].append(item)
    chaves = sorted(temporadas, key=lambda c: (c[0], ORDEM[c[1]]))
    atual_chave = chaves[-1]
    atual = temporadas[atual_chave]
    historico = []
    for ano, estacao in chaves:
        lista = temporadas[(ano, estacao)]
        generos = contar(lista, lambda i: i.get("genres") or [])
        estudios = contar(lista, lambda i: i.get("studios") or [])
        historico.append({
            "season": estacao, "season_year": ano, "count": len(lista),
            "estudios": len(estudios),
            "nota_media": media([i.get("average_score") for i in lista]),
            "adultos": sum(1 for i in lista if i.get("is_adult")),
            "genero_lider": generos[0][0] if generos else "-",
            "estudio_lider": estudios[0][0] if estudios else "-",
        })

    anos = sorted({i["season_year"] for i in items if i.get("season_year")})
    por_ano = {ano: [i for i in items if i.get("season_year") == ano] for ano in anos}
    generos_top = [g for g, _ in contar(items, lambda i: i.get("genres") or [])[:6]]
    decadas = sorted({ano // 10 * 10 for ano in anos})
    linhas_decada = []
    for genero in generos_top:
        linha = [genero]
        for decada in decadas:
            recorte = [i for i in items
                       if i.get("season_year") and decada <= i["season_year"] < decada + 10]
            total = sum(1 for i in recorte if genero in (i.get("genres") or []))
            linha.append(round(total / len(recorte) * 100) if recorte else None)
        linhas_decada.append(linha)

    def escopo_generos(lista):
        base = resumo_escopo(lista, lambda i: i.get("genres") or [])
        base["total_temas"] = len(contar(lista, lambda i: [nome_tag(t) for t in i.get("tags") or []]))
        base["temas"] = contar(lista, lambda i: [nome_tag(t) for t in i.get("tags") or []])[:20]
        base["fontes"] = contar(lista, lambda i: i.get("source"))
        return base

    resumo = {
        "gerado_em": dados.get("gerado_em"),
        "corpus": dados.get("corpus", {}),
        "metricas": dados.get("metricas", {}),
        "total": len(items),
        "temporadas": len(historico),
        "atual": {"season": atual_chave[1], "season_year": atual_chave[0],
                  "count": len(atual)},
        "inicio": {
            "nota_media": media([i.get("average_score") for i in items]),
            "estudios": len(contar(items, lambda i: i.get("studios") or [])),
            "generos": contar(items, lambda i: i.get("genres") or [])[:12],
            "temas": contar(items, lambda i: [nome_tag(t) for t in i.get("tags") or []])[:12],
            "formatos": contar(items, lambda i: i.get("format")),
            "fontes": contar(items, lambda i: i.get("source")),
            "generos_atual": contar(atual, lambda i: i.get("genres") or [])[:12],
        },
        "historico": historico,
        "estudios": {
            "corpus": resumo_escopo(items, lambda i: i.get("studios") or []),
            "atual": resumo_escopo(atual, lambda i: i.get("studios") or []),
        },
        "generos": {"corpus": escopo_generos(items), "atual": escopo_generos(atual)},
        "tendencias": {
            "anos": anos,
            "lancamentos": [len(por_ano[ano]) for ano in anos],
            "nota_media": [round(media([i.get("average_score") for i in por_ano[ano]]))
                           for ano in anos],
            "estudios": [len(contar(por_ano[ano], lambda i: i.get("studios") or []))
                         for ano in anos],
            "adultos": [sum(1 for i in por_ano[ano] if i.get("is_adult")) for ano in anos],
            "decadas": decadas,
            "linhas_decada": linhas_decada,
            "contagens": [h["count"] for h in historico],
        },
    }
    # Estúdios só mostra as 40 maiores linhas na tabela.
    for escopo in resumo["estudios"].values():
        escopo["linhas"] = escopo["linhas"][:40]

    if destino.exists():
        shutil.rmtree(destino)
    destino.mkdir(parents=True)

    def gravar(nome, objeto):
        (destino / nome).write_text(
            json.dumps(objeto, ensure_ascii=False, separators=(",", ":")),
            encoding="utf-8")

    gravar("resumo.json", resumo)
    gravar("catalogo.json", {
        "campos": CAMPOS_CATALOGO,
        "items": [[item.get(c) for c in CAMPOS_CATALOGO] for item in items],
        "generos": [g for g, _ in contar(items, lambda i: i.get("genres") or [])],
        "formatos": [f for f, _ in contar(items, lambda i: i.get("format"))],
        "decadas": sorted({i["season_year"] // 10 * 10 for i in items
                           if i.get("season_year")}),
    })
    ordenados = sorted(items, key=lambda i: -(i.get("popularity") or 0))
    gravar("busca.json", {
        "campos": CAMPOS_BUSCA,
        "items": [[item.get(c) for c in CAMPOS_BUSCA] for item in ordenados],
    })
    campos_detalhe = [c for c in campos if c != "relations"]
    for resto in range(32):
        gravar(f"item-{resto:02d}.json", {
            "campos": campos_detalhe,
            "items": {str(i["id"]): [i.get(c) for c in campos_detalhe]
                      for i in items if i["id"] % 32 == resto},
        })
    for resto in range(64):
        fragmento = {}
        for id_texto, vizinhos in dados.get("vizinhos", {}).items():
            if int(id_texto) % 64 != resto:
                continue
            linhas = []
            for vizinho in vizinhos:
                outro = por_id.get(vizinho[0])
                if not outro:
                    continue
                linhas.append([vizinho[0], vizinho[1], vizinho[2],
                               outro.get("title_romaji"), outro.get("season"),
                               outro.get("season_year"), outro.get("format"),
                               outro.get("episodes"), outro.get("average_score"),
                               outro.get("popularity"), outro.get("genres") or [],
                               outro.get("studios") or []])
            fragmento[id_texto] = linhas
        gravar(f"viz-{resto:02d}.json", fragmento)
    return resumo


def main():
    raiz = Path(__file__).resolve().parent.parent
    dados = json.loads((raiz / "data" / "relacoes.json").read_text(encoding="utf-8"))
    resumo = gerar(dados, raiz / "data" / "frag")
    print(f"fragmentos gerados: {resumo['total']} animes, "
          f"{resumo['temporadas']} temporadas")


if __name__ == "__main__":
    main()
