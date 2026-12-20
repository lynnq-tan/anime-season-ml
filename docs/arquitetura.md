# Arquitetura do anime-season-ml

Sistema de estudo de lançamentos de anime por estúdio, gênero, faixa
etária, tamanho e temporada, com recomendação por favoritos e
assistidos. Feito pela Lynnq-tan com o Mateus (♡ω♡)

## Componentes

```mermaid
flowchart LR
    AniList[(AniList GraphQL)] --> Coletor[src/collect.py]
    Coletor --> Snapshots[(data/*.json<br/>snapshot por temporada)]
    Snapshots --> Analise[src/analyze.py]
    Analise --> AnaliseJson[(data/analise.json)]
    AnaliseJson --> Motor[engine/ Rust<br/>Holt amortecido + sazonal]
    Motor --> Previsao[(data/previsao.json)]
    Snapshots --> Interface[index.html<br/>Preact + Tailwind via CDN]
    Recomendacao[src/recommend.py<br/>perfil de gosto] -. mesma regra .-> Interface
    CI[GitHub Actions] --> Coletor
    CI --> Analise
    CI --> Motor
    Interface --> Pages[GitHub Pages]
```

## Fluxo semanal

```mermaid
sequenceDiagram
    participant Cron as GitHub Actions (seg 09:00 UTC)
    participant Coletor as collect.py
    participant AniList
    participant Analise as analyze.py
    participant Motor as engine (Rust)
    participant Repo as repositório
    Cron->>Coletor: collect.py --backfill 7
    Coletor->>AniList: GraphQL paginado, retry em 429
    AniList-->>Coletor: temporadas e metadados
    Coletor->>Repo: data/<temporada>-<ano>.json
    Cron->>Analise: analyze.py
    Analise->>Repo: data/analise.json
    Cron->>Motor: cargo run -- data/analise.json
    Motor->>Repo: data/previsao.json
    Cron->>Repo: commit da coleta semanal
    Repo-->>Repo: GitHub Pages republica a interface
```

## Modelo de dados

```mermaid
classDiagram
    class Snapshot {
        +String season
        +int season_year
        +String collected_at
        +int count
        +Anime[] items
    }
    class Anime {
        +int id
        +String title_romaji
        +String format
        +int episodes
        +int duration
        +String[] genres
        +bool is_adult
        +float average_score
        +int popularity
        +String status
        +String[] studios
        +String source
        +String country
    }
    class ResumoTemporada {
        +int total
        +float nota_media
        +int adultos
        +int estudios_ativos
        +String genero_lider
        +String estudio_lider
    }
    class Previsao {
        +float ponto
        +float[] intervalo80
        +float[] intervalo95
        +float alpha
        +float beta
        +float phi
        +float rmse
    }
    class PerfilGosto {
        +Map generos
        +Map estudios
        +Map formatos
        +Map fontes
        +recomendar(historico, candidatos)
    }
    Snapshot "1" o-- "n" Anime
    Snapshot --> ResumoTemporada : analyze.py
    ResumoTemporada --> Previsao : engine Rust
    Anime --> PerfilGosto : favoritos e assistidos
```

## Decisões

- Coletor e análise em Python só com biblioteca padrão: zero
  dependência, roda em qualquer runner.
- Motor em Rust sem dependências: Holt amortecido ETS(A,Ad,N) com
  busca em grade de alpha, beta e phi minimizando o RMSE um passo à
  frente, misturado ao sazonal ingênuo de período 4. Intervalos de
  80% e 95% a partir do desvio dos resíduos.
- Recomendação por conteúdo: favorito pesa 2, assistido com nota
  pesa conforme a nota centrada, assistido sem nota pesa 0,3.
  Pesos por gênero, estúdio, formato e fonte; candidato pontua pela
  soma dos pesos que carrega, com explicação dos fatores. Cold
  start devolve os populares bem avaliados. DL com embeddings fica
  para quando houver volume de listas de usuários para treinar.
- Interface em um único `index.html`, Preact e Tailwind via CDN,
  paleta rosinha da Lynnq-tan, número visível e tooltip em todos os
  gráficos, como manda a regra da casa.
- CI/CD desde o primeiro passo: testes Python e Rust em todo push,
  coleta, análise e previsão semanais commitadas pelo próprio
  pipeline, interface publicada no GitHub Pages.
