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
- Páginas HTML separadas em Preact com CSS local, paleta rosinha, vidro fosco, botões molhados com reflexo e grades densas, agrupadas por intenção na navegação. Número visível, unidade e tooltip em todos os gráficos.
- `.github/workflows/ci.yml`: CI/CD desde o primeiro passo. Testes Python, sintaxe da interface e Rust em todo push; coleta, análise, relações e previsão semanais commitadas pelo pipeline; backfill manual retomável por anos ou ano inicial; interface no GitHub Pages.
- `src/fragmentar.py`: fragmenta `data/relacoes.json` em `data/frag/` para cada página baixar só os dados que usa: resumo agregado, catálogo, busca leve e fragmentos de detalhe e vizinhos sob demanda. O Supabase só carrega nas páginas com login ou chat.
- `docs/arquitetura.md`: documentação com UML em Mermaid (componentes, sequência semanal e modelo de dados).

## Mapa das páginas

| Grupo | Página | Arquivo | Para quê |
|---|---|---|---|
| Explorar | Início | `index.html` | Panorama do corpus e da temporada atual, com atalhos |
| Explorar | Catálogo | `catalogo.html` | Busca e filtros em todos os animes do corpus |
| Explorar | Temporadas | `temporadas.html` | Todas as temporadas coletadas em gráfico e tabela |
| Padrões | Estúdios | `estudios.html` | Volume, nota e tamanho por estúdio, corpus ou temporada atual |
| Padrões | Gêneros e temas | `generos.html` | Gêneros, temas sem spoiler e fontes de adaptação |
| Padrões | Tendências | `tendencias.html` | Séries por ano, gêneros por década e previsão em Rust |
| Descobrir | Relações | `relacoes.html` | Vizinhos TF-IDF de cada anime, motivos e métricas do modelo |
| Descobrir | Para você | `para-voce.html` | Recomendações a partir dos favoritos marcados |
| Você | Meu perfil | `perfil.html` | Listas, cruzamento de gostos, relações internas e próximos |
| Você | Comunidade | `comunidade.html` | Conversa aberta com leitura pública e escrita logada |
| Legal | Privacidade | `privacidade.html` | Política de privacidade do site e dos logins |
| Legal | Exclusão de dados | `exclusao-de-dados.html` | Como pedir exclusão dos dados da conta |

URLs antigas continuam valendo por redirecionamento: `titulos.html` vai para
o Catálogo, `analise.html` para Tendências, `recomendacao.html` para Para
você e `chat.html` para Comunidade. `perfil.html` mantém o endereço porque é
o retorno dos logins sociais.

## Uso

```bash
python src/collect.py --from-season SPRING --from-year 2005 --season WINTER --year 2027 --skip-existing
python src/analyze.py
python src/relations.py data 10
python src/fragmentar.py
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
