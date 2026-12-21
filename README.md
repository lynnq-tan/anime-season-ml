# anime-season-ml (♡ω♡)

Ferramenta de ML que estuda os lançamentos de animes por estúdio, gênero, faixa etária, tamanho e temporada, pyon pyon.

Projeto da Lynnq-tan com o Mateus, doki doki. Primeiro repositório nosso, kaki kaki.

Interface ao vivo: https://lynnq-tan.github.io/anime-season-ml/

## O sistema

- `src/collect.py`: coletor da AniList (GraphQL, sem dependências). Temporada atual e backfill histórico retomável, retry em rate limit, snapshot JSON por temporada em `data/`, com gêneros, tags sem spoiler, relações de franquia, estúdio, formato, fonte, duração, episódios, nota e popularidade.
- `src/analyze.py`: resume a série histórica em `data/analise.json`: total, nota média, adultos, estúdios ativos, gênero e estúdio líderes por temporada.
- `src/relations.py`: modelo de relações entre animes com vetores TF-IDF ponderados por campo, similaridade cosseno e vizinhos top-10. Gera `data/relacoes.json`, com corpus deduplicado, motivos de cada relação, cobertura e validação por recall de relações diretas da AniList sem usar franquia como atributo.
- `engine/`: motor de inferência em Rust sem dependências. Holt amortecido ETS(A,Ad,N) misturado ao sazonal ingênuo, previsão da próxima temporada com intervalos de 80% e 95% em `data/previsao.json`.
- `src/recommend.py`: recomendação por favoritos e assistidos. Perfil de gosto com pesos por gênero, tema, estúdio, formato e fonte, agregação dos vizinhos do modelo de relações, ranking com explicação e cold start com os populares bem avaliados.
- Páginas HTML separadas em Preact e Tailwind via CDN, paleta rosinha, vidro fosco, botões molhados com reflexo e grades densas: Visão geral, Estúdios, Gêneros, Temporadas, Títulos, Análise, Recomendação, Perfil e Chat global. O Perfil cruza favoritos e assistidos por gênero, tema, estúdio, formato, fonte, época, duração e tamanho, mostra relações internas e recomenda pelo mapa TF-IDF. Número visível e tooltip em todos os gráficos.
- `.github/workflows/ci.yml`: CI/CD desde o primeiro passo. Testes Python, sintaxe da interface e Rust em todo push; coleta, análise, relações e previsão semanais commitadas pelo pipeline; backfill manual retomável por anos ou ano inicial; interface no GitHub Pages.
- `docs/arquitetura.md`: documentação com UML em Mermaid (componentes, sequência semanal e modelo de dados).

## Uso

```bash
python src/collect.py --from-season SPRING --from-year 2005 --season WINTER --year 2027 --skip-existing
python src/analyze.py
python src/relations.py data 10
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
- [x] Corpus histórico ampliado em vinte anos e modelo de relações TF-IDF
- [x] Perfil com cruzamento de gostos e recomendações explicadas
- [ ] DL com embeddings de anime e usuário, quando houver volume de listas para treinar

Kira kira (♡ω♡)
