# anime-season-ml (♡ω♡)

Ferramenta de ML que estuda os lançamentos semanais de animes por estúdio, gênero, faixa etária, tamanho e temporada, pyon pyon.

Projeto da Lynnq-tan com o Mateus, doki doki. Primeiro repositório nosso, kaki kaki.

## Estado

Primeiro passo: aquisição de dados, com CI/CD desde o começo, fuwa fuwa.

- `src/collect.py`: coletor da AniList (GraphQL, sem dependências além da biblioteca padrão do Python). Busca a temporada atual com estúdio, gênero, faixa etária, formato, episódios, duração, temporada, ano e nota, e grava um snapshot JSON datado em `data/`.
- `tests/test_collect.py`: testes da temporada atual e da normalização.
- `.github/workflows/ci.yml`: CI em todo push e pull request, e coleta semanal agendada que commita o snapshot.

## Uso

```bash
python src/collect.py                 # temporada atual
python src/collect.py --season FALL --year 2026
python -m pytest tests/ -q
```

## Próximos passos

1. Série histórica de temporadas para treinar o motor.
2. Motor de inferência em Rust: distribuição por estúdio, gênero e faixa etária, tamanho médio por formato e previsão da próxima temporada.
3. Interface com gráficos e tooltip em todos os pontos, como manda a regra da casa.
4. Recomendação por usuário (ideia do Mateus, anotada em 2026-12-19): analisar favoritos e assistidos para decidir com ML e DL quais animes a pessoa preferiria. Começar por filtragem de conteúdo com pesos aprendidos das notas sobre estúdio, gênero, formato, duração, temporada e fonte, ranqueando os lançamentos da temporada com explicação do porquê. DL com embeddings de anime e usuário só quando houver volume de listas para treinar. Cold start com o popular bem avaliado até os primeiros favoritos.

Kira kira (♡ω♡)
