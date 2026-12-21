#!/usr/bin/env python3
"""Recomendacao por conteudo a partir de favoritos e assistidos.

Perfil de gosto: pesos por genero, tema, estudio, formato e fonte,
aprendidos das notas do usuario. Favorito pesa 2, assistido com
nota pesa conforme a nota centrada, assistido sem nota pesa 0.3.
Candidatos sao pontuados pela soma dos pesos que carregam, com
explicacao dos fatores que mais contribuiram. Sem dependencias.
"""
import collections


def _peso(entrada):
    if entrada.get("favorito"):
        return 2.0
    nota = entrada.get("nota")
    if nota is not None:
        return (nota - 60) / 20.0
    return 0.3


def perfil(historico):
    """historico: lista de dicts com genres, studios, format, source,
    favorito (bool) e nota (0 a 100 ou None)."""
    pesos = {campo: collections.Counter()
             for campo in ("genres", "tags", "studios", "format", "source")}
    for entrada in historico:
        peso = _peso(entrada)
        for campo in ("genres", "studios"):
            for valor in entrada.get(campo) or []:
                pesos[campo][valor] += peso
        for tag in entrada.get("tags") or []:
            nome = tag.get("name") if isinstance(tag, dict) else tag[0] if isinstance(tag, (list, tuple)) else tag
            rank = tag.get("rank", 50) if isinstance(tag, dict) else tag[1] if isinstance(tag, (list, tuple)) and len(tag) > 1 else 50
            if nome:
                pesos["tags"][nome] += peso * (0.35 + min(rank or 50, 100) / 100)
        for campo in ("format", "source"):
            valor = entrada.get(campo)
            if valor:
                pesos[campo][valor] += peso
    return pesos


def pontuar(pesos, candidato):
    fatores = []
    total = 0.0
    for campo in ("genres", "studios"):
        for valor in candidato.get(campo) or []:
            peso = pesos[campo].get(valor, 0.0)
            if peso:
                total += peso
                fatores.append((valor, round(peso, 2)))
    for tag in candidato.get("tags") or []:
        nome = tag.get("name") if isinstance(tag, dict) else tag[0] if isinstance(tag, (list, tuple)) else tag
        peso = pesos["tags"].get(nome, 0.0) if nome else 0.0
        if peso:
            total += peso
            fatores.append((f"tema {nome}", round(peso, 2)))
    for campo in ("format", "source"):
        valor = candidato.get(campo)
        peso = pesos[campo].get(valor, 0.0) if valor else 0.0
        if peso:
            total += peso
            fatores.append((valor, round(peso, 2)))
    fatores.sort(key=lambda f: -abs(f[1]))
    return round(total, 3), fatores[:3]


def recomendar(historico, candidatos, limite=10):
    """Cold start: sem historico, devolve os populares bem avaliados."""
    vistos = {e.get("id") for e in historico}
    livres = [c for c in candidatos if c.get("id") not in vistos]
    if not historico:
        livres.sort(key=lambda c: (-(c.get("average_score") or 0),
                                   -(c.get("popularity") or 0)))
        return [{"anime": c, "pontos": None, "porque": [("popular bem avaliado", 0)]}
                for c in livres[:limite]]
    pesos = perfil(historico)
    ranqueados = []
    for candidato in livres:
        pontos, porque = pontuar(pesos, candidato)
        ranqueados.append({"anime": candidato, "pontos": pontos, "porque": porque})
    ranqueados.sort(key=lambda r: -r["pontos"])
    return ranqueados[:limite]


def recomendar_por_relacoes(historico, vizinhos, candidatos, limite=10):
    """Agrega vizinhos TF-IDF dos favoritos e assistidos.

    vizinhos segue o formato de data/relacoes.json: id em texto para
    lista de dicts com id, pontos e porque. O peso do histórico usa a
    mesma regra de favorito e nota do perfil de conteúdo.
    """
    por_id = {c.get("id"): c for c in candidatos}
    vistos = {e.get("id") for e in historico}
    pontos = collections.Counter()
    motivos = collections.defaultdict(list)
    for entrada in historico:
        peso = _peso(entrada)
        for vizinho in vizinhos.get(str(entrada.get("id")), []):
            if isinstance(vizinho, (list, tuple)):
                vizinho = {"id": vizinho[0], "pontos": vizinho[1], "porque": vizinho[2]}
            candidato_id = vizinho.get("id")
            if candidato_id in vistos or candidato_id not in por_id:
                continue
            contribuicao = peso * float(vizinho.get("pontos") or 0)
            pontos[candidato_id] += contribuicao
            titulo = entrada.get("title_romaji") or entrada.get("id")
            motivos[candidato_id].append(
                (f"perto de {titulo}", round(contribuicao, 3))
            )
            for motivo in vizinho.get("porque") or []:
                motivos[candidato_id].append((motivo, round(contribuicao, 3)))
    ranqueados = []
    for candidato_id, total in pontos.most_common():
        fatores = []
        for motivo, valor in sorted(motivos[candidato_id], key=lambda par: -abs(par[1])):
            if motivo not in [nome for nome, _ in fatores]:
                fatores.append((motivo, valor))
            if len(fatores) == 4:
                break
        ranqueados.append({
            "anime": por_id[candidato_id],
            "pontos": round(total, 3),
            "porque": fatores,
        })
    return ranqueados[:limite]
