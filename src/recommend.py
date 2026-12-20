#!/usr/bin/env python3
"""Recomendacao por conteudo a partir de favoritos e assistidos.

Perfil de gosto: pesos por genero, estudio, formato e fonte,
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
             for campo in ("genres", "studios", "format", "source")}
    for entrada in historico:
        peso = _peso(entrada)
        for campo in ("genres", "studios"):
            for valor in entrada.get(campo) or []:
                pesos[campo][valor] += peso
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
