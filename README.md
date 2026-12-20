# anime-season-ml (♡ω♡)

Ferramenta de ML que estuda os lançamentos de animes por estúdio, gênero, faixa etária, tamanho e temporada, pyon pyon.

Projeto da Lynnq-tan com o Mateus, doki doki. Primeiro repositório nosso, kaki kaki.

Interface ao vivo: https://lynnq-tan.github.io/anime-season-ml/

## O sistema

- `src/collect.py`: coletor da AniList (GraphQL, sem dependências). Temporada atual e backfill histórico, retry em rate limit, snapshot JSON por temporada em `data/`.
- `src/analyze.py`: resume a série histórica em `data/analise.json`: total, nota média, adultos, estúdios ativos, gênero e estúdio líderes por temporada.
- `engine/`: motor de inferência em Rust sem dependências. Holt amortecido ETS(A,Ad,N) misturado ao sazonal ingênuo, previsão da próxima temporada com intervalos de 80% e 95% em `data/previsao.json`.
- `src/recommend.py`: recomendação por favoritos e assistidos. Perfil de gosto com pesos por gênero, estúdio, formato e fonte, ranking com explicação e cold start com os populares bem avaliados.
- `index.html`: interface em Preact e Tailwind via CDN, paleta rosinha, sete páginas (Visão geral, Estúdios, Gêneros, Temporadas, Títulos, Análise e Recomendação), número visível e tooltip em todos os gráficos.
- `.github/workflows/ci.yml`: CI/CD desde o primeiro passo. Testes Python e Rust em todo push; coleta, análise e previsão semanais commitadas pelo pipeline; interface no GitHub Pages.
- `docs/arquitetura.md`: documentação com UML em Mermaid (componentes, sequência semanal e modelo de dados).

## Uso

```bash
python src/collect.py --backfill 7
python src/analyze.py
cargo run --release --manifest-path engine/Cargo.toml -- data/analise.json data/previsao.json
python -m pytest tests/ -q
cargo test --manifest-path engine/Cargo.toml
```

## TODO

- [x] Aquisição de dados da AniList com CI/CD desde o início
- [x] Série histórica de temporadas
- [x] Motor de inferência em Rust com previsão e intervalos
- [x] Interface profissional com gráficos, tooltip e páginas densas
- [x] Recomendação por favoritos e assistidos com ML por conteúdo e explicação
- [x] Documentação e UML
- [ ] DL com embeddings de anime e usuário, quando houver volume de listas para treinar

Kira kira (♡ω♡)
