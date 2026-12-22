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
    Snapshots --> Relacoes[src/relations.py<br/>TF-IDF + cosseno top-k]
    Relacoes --> RelacoesJson[(data/relacoes.json<br/>corpus + vizinhos + métricas)]
    RelacoesJson --> Fragmentar[src/fragmentar.py]
    Fragmentar --> Frag[(data/frag/<br/>resumo, catálogo, busca, detalhe e vizinhos)]
    Frag --> Interface[páginas HTML<br/>Preact + CSS local]
    Snapshots --> Interface
    Recomendacao[src/recommend.py<br/>perfil + vizinhos] -. mesma regra .-> Interface
    Supabase[(Supabase Auth + RLS<br/>favoritos e assistidos)] --> Interface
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
    Cron->>Coletor: collect.py temporada atual ou backfill retomável
    Coletor->>AniList: GraphQL paginado, retry em 429
    AniList-->>Coletor: temporadas e metadados
    Coletor->>Repo: data/<temporada>-<ano>.json
    Cron->>Analise: analyze.py
    Analise->>Repo: data/analise.json
    Cron->>Repo: relations.py gera data/relacoes.json
    Cron->>Repo: fragmentar.py gera data/frag/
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
        +Tag[] tags
        +Relacao[] relations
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
        +Map temas
        +Map estudios
        +Map formatos
        +Map fontes
        +recomendar(historico, candidatos)
        +recomendar_por_relacoes(historico, vizinhos, candidatos)
    }
    class ModeloRelacoes {
        +Map pesos_campos
        +vetorizar(items)
        +vizinhos(items, vetores, limite)
        +validar(items, limite)
    }
    Snapshot "1" o-- "n" Anime
    Snapshot --> ResumoTemporada : analyze.py
    ResumoTemporada --> Previsao : engine Rust
    Anime --> PerfilGosto : favoritos e assistidos
    Anime --> ModeloRelacoes : atributos TF-IDF
```

## Decisões

- Coletor e análise em Python só com biblioteca padrão: zero
  dependência, roda em qualquer runner.
- Motor em Rust sem dependências: Holt amortecido ETS(A,Ad,N) com
  busca em grade de alpha, beta e phi minimizando o RMSE um passo à
  frente, misturado ao sazonal ingênuo de período 4. Intervalos de
  80% e 95% a partir do desvio dos resíduos.
- Corpus histórico: backfill de spring-2005 até winter-2027, com
  retomada por snapshot existente e espera entre páginas para
  respeitar o limite da AniList. Se a coleta cair no meio, o workflow
  commita os snapshots parciais e falha de forma explícita.
- Relações entre animes: vetores esparsos TF-IDF ponderados por
  gênero, tag temática, estúdio, formato, fonte, país, faixa,
  franquia, época, duração, tamanho, nota e popularidade.
  Similaridade cosseno gera vizinhos top-10 com motivos. A validação
  mede recall de relações diretas da AniList sem usar o atributo de
  franquia, como controle de sanidade e não como prova de gosto.
- Recomendação: favorito pesa 2, assistido com nota pesa conforme a
  nota centrada, assistido sem nota pesa 0,3. O Perfil cruza as
  listas do usuário e agrega os vizinhos TF-IDF dos títulos dele,
  com explicação por título próximo e atributos compartilhados.
  Cold start devolve os populares bem avaliados. DL com embeddings
  fica para quando houver volume de listas de usuários.
- Interface em páginas HTML separadas, Preact e Tailwind via CDN,
  paleta rosinha da Lynnq-tan, número visível e tooltip em todos os
  gráficos, como manda a regra da casa.
- CI/CD desde o primeiro passo: testes Python, sintaxe JavaScript e
  Rust em todo push; coleta, análise, relações e previsão semanais
  commitadas pelo próprio pipeline; interface no GitHub Pages.

## Mapa das páginas

A navegação agrupa as páginas por intenção: Explorar (Início, Catálogo,
Temporadas), Padrões (Estúdios, Gêneros e temas, Tendências), Descobrir
(Relações, Para você) e Você (Meu perfil, Comunidade). Privacidade e
Exclusão de dados ficam no rodapé.

Cada página abre com objetivo curto, KPIs, filtros quando há recorte,
gráficos com unidade e número visível, tabelas e ações nessa ordem.
Estúdios e Gêneros e temas alternam entre corpus completo e temporada mais
recente. Catálogo e Relações trabalham sempre no corpus completo.

Compatibilidade de URLs: `titulos.html`, `analise.html`,
`recomendacao.html` e `chat.html` são redirecionamentos para os nomes
novos, preservando busca e âncora. `perfil.html`, `privacidade.html` e
`exclusao-de-dados.html` não mudaram de endereço, para não quebrar retorno
de login social nem o cadastro dos aplicativos OAuth.
