import { h, render } from 'https://esm.sh/preact@10.24.3';
import { useEffect, useState } from 'https://esm.sh/preact@10.24.3/hooks';
import htm from 'https://esm.sh/htm@3.1.1';
const html = htm.bind(h);

const GRUPOS_NAV = [
  ['Explorar', [
    ['inicio', 'Início', 'index.html'],
    ['catalogo', 'Catálogo', 'catalogo.html'],
    ['temporadas', 'Temporadas', 'temporadas.html']
  ]],
  ['Padrões', [
    ['estudios', 'Estúdios', 'estudios.html'],
    ['generos', 'Gêneros e temas', 'generos.html'],
    ['tendencias', 'Tendências', 'tendencias.html']
  ]],
  ['Descobrir', [
    ['relacoes', 'Relações', 'relacoes.html'],
    ['para-voce', 'Para você', 'para-voce.html']
  ]],
  ['Você', [
    ['perfil', 'Meu perfil', 'perfil.html'],
    ['comunidade', 'Comunidade', 'comunidade.html']
  ]]
];

function contar(items, chave) {
  const mapa = new Map();
  for (const item of items) {
    const valores = chave(item);
    for (const v of (Array.isArray(valores) ? valores : [valores])) {
      if (v == null || v === '') continue;
      mapa.set(v, (mapa.get(v) || 0) + 1);
    }
  }
  return [...mapa.entries()].sort((a, b) => b[1] - a[1]);
}
const media = xs => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
const fmt = (n, casas = 1) => n == null || Number.isNaN(n) ? '-' : n.toFixed(casas);
const ESTACOES = { WINTER: 'Inverno', SPRING: 'Primavera', SUMMER: 'Verão', FALL: 'Outono' };
const rotuloTemporada = s => s?.season ? `${ESTACOES[s.season] || s.season} ${s.season_year || ''}`.trim() : String(s?.season_year || '-');

function CabecalhoPagina({ titulo, descricao }) {
  return html`<section class="painel cabecalho-pagina">
    <h2>${titulo}</h2><p class="text-sm">${descricao}</p>
  </section>`;
}

function Kpis({ itens }) {
  return html`<div class="kpis">
    ${itens.map(([r, v]) => html`
      <div class="kpi" title="${r}: ${v}"><div class="kpi-rotulo">${r}</div><div class="kpi-valor">${v}</div></div>`)}
  </div>`;
}

function Escopo({ valor, aoMudar, rotuloAtual }) {
  return html`<div class="escopo" role="group" aria-label="Recorte dos dados">
    <button class="px-4 py-2 ${valor === 'corpus' ? 'bg-rosaforte text-white' : ''}"
      aria-pressed=${valor === 'corpus'} onClick=${() => aoMudar('corpus')}>Corpus completo</button>
    <button class="px-4 py-2 ${valor === 'atual' ? 'bg-rosaforte text-white' : ''}"
      aria-pressed=${valor === 'atual'} onClick=${() => aoMudar('atual')}>Só ${rotuloAtual}</button>
  </div>`;
}

function Grafico({ titulo, dados, limite = 12, unidade }) {
  const visiveis = dados.slice(0, limite);
  const max = Math.max(1, ...visiveis.map(d => d[1]));
  return html`
    <section class="painel grafico">
      <h2>${titulo}</h2>
      ${unidade && html`<p class="unidade-grafico">Valores em ${unidade}. Passe o cursor para ver o número exato.</p>`}
      ${visiveis.length === 0
        ? html`<p class="text-sm">Sem dados neste recorte.</p>`
        : html`<div class="barras">
          ${visiveis.map(([rotulo, valor]) => html`
            <div class="linha-barra" title="${rotulo}: ${valor}${unidade ? ' ' + unidade : ''}">
              <span class="rotulo-barra" title="${rotulo}">${rotulo}</span>
              <div class="trilho"><div class="barra" style=${{ width: (valor / max * 100) + '%' }}></div></div>
              <span class="valor-barra">${valor}</span>
            </div>`)}
        </div>`}
    </section>`;
}

function Tabela({ titulo, colunas, linhas, nota }) {
  return html`
    <section class="painel tabela-painel">
      <h2>${titulo}</h2>
      ${nota && html`<p class="unidade-grafico">${nota}</p>`}
      ${linhas.length === 0
        ? html`<p class="text-sm">Sem linhas neste recorte.</p>`
        : html`<div class="rolagem-tabela">
      <table class="w-full text-sm">
        <thead><tr class="text-left border-b border-rosa/50">
          ${colunas.map(c => html`<th class="py-2 pr-4">${c}</th>`)}
        </tr></thead>
        <tbody>
          ${linhas.map(l => html`<tr class="border-b border-rosaclaro" title=${l.join(' · ')}>
            ${l.map((c, i) => html`<td class="py-2 pr-4 ${i > 0 ? 'font-mono' : ''}">${c}</td>`)}
          </tr>`)}
        </tbody>
      </table></div>`}
    </section>`;
}

function agrupar(items, chave) {
  const grupos = new Map();
  for (const item of items) {
    const valores = chave(item);
    for (const v of (Array.isArray(valores) ? valores : [valores])) {
      if (v == null || v === '') continue;
      if (!grupos.has(v)) grupos.set(v, []);
      grupos.get(v).push(item);
    }
  }
  return [...grupos.entries()].map(([nome, lista]) => ({
    nome,
    total: lista.length,
    nota: media(lista.map(i => i.average_score).filter(x => x != null)),
    popularidade: media(lista.map(i => i.popularity).filter(x => x != null)),
    episodios: media(lista.map(i => i.episodes).filter(x => x != null)),
    duracao: media(lista.map(i => i.duration_min).filter(x => x != null)),
    adultos: lista.filter(i => i.is_adult).length
  })).sort((a, b) => b.total - a.total);
}

function PaginaInicio({ historico, corpus, relacoes }) {
  const snap = historico[historico.length - 1];
  const notaCorpus = media(corpus.map(i => i.average_score).filter(x => x != null));
  const recall = relacoes?.metricas?.validacao?.recall_top_k;
  const atalhos = [
    ['Catálogo', 'catalogo.html', 'Busque e filtre os 12 mil animes do corpus.'],
    ['Temporadas', 'temporadas.html', '88 temporadas, de 2005 até a próxima.'],
    ['Estúdios', 'estudios.html', 'Quem produz mais e com que nota.'],
    ['Gêneros e temas', 'generos.html', 'O que domina cada época.'],
    ['Tendências', 'tendencias.html', 'Séries por ano e previsão da próxima temporada.'],
    ['Relações', 'relacoes.html', 'Os 10 vizinhos mais parecidos de cada anime.'],
    ['Para você', 'para-voce.html', 'Recomendações a partir dos seus favoritos.'],
    ['Meu perfil', 'perfil.html', 'Suas listas e o cruzamento dos seus gostos.']
  ];
  return html`<div class="pilha">
    <${CabecalhoPagina} titulo="Início"
      descricao="Panorama do corpus completo e da temporada mais recente. Escolha uma área abaixo ou use a navegação no topo." />
    <${Kpis} itens=${[
      ['Animes no corpus', corpus.length],
      ['Temporadas', historico.length],
      ['Estúdios', contar(corpus, i => i.studios).length],
      ['Nota média do corpus', fmt(notaCorpus)],
      [rotuloTemporada(snap), snap.count + ' animes'],
      ['Recall@10 das relações', recall == null ? '-' : fmt(recall, 3)]
    ]} />
    <main class="grade grade-3">
      <${Grafico} titulo="Gêneros mais frequentes no corpus" unidade="animes"
        dados=${contar(corpus, i => i.genres)} />
      <${Grafico} titulo="Temas mais frequentes no corpus" unidade="animes"
        dados=${contar(corpus, i => (i.tags || []).map(nomeTag))} />
      <${Grafico} titulo="Lançamentos nas últimas 12 temporadas" unidade="animes"
        dados=${historico.slice(-12).map(s => [rotuloTemporada(s), s.count])} limite=${12} />
      <${Grafico} titulo="Formatos no corpus" unidade="animes"
        dados=${contar(corpus, i => i.format)} />
      <${Grafico} titulo="Fontes no corpus" unidade="animes"
        dados=${contar(corpus, i => i.source)} />
      <${Grafico} titulo=${'Gêneros de ' + rotuloTemporada(snap)} unidade="animes"
        dados=${contar(snap.items, i => i.genres)} />
    </main>
    <section class="painel">
      <h2>Áreas do sistema</h2>
      <div class="atalhos">
        ${atalhos.map(([nome, arquivo, texto]) => html`
          <a class="atalho" href=${arquivo} title=${texto}>
            <span class="atalho-nome">${nome}</span>
            <span class="atalho-texto">${texto}</span>
          </a>`)}
      </div>
      <p class="nota-secao">Relações calculadas com TF-IDF ponderado por campo e similaridade cosseno. Recall@10 mede quantas relações diretas da AniList aparecem entre os 10 vizinhos, sem usar franquia como atributo.</p>
    </section>
  </div>`;
}

function PaginaCatalogo({ corpus }) {
  const [busca, setBusca] = useState('');
  const [genero, setGenero] = useState('');
  const [formato, setFormato] = useState('');
  const [decada, setDecada] = useState('');
  const [notaMin, setNotaMin] = useState('');
  const [ordem, setOrdem] = useState('popularidade');
  const generos = contar(corpus, i => i.genres).map(g => g[0]);
  const formatos = contar(corpus, i => i.format).map(g => g[0]);
  const decadas = [...new Set(corpus.map(i => i.season_year && Math.floor(i.season_year / 10) * 10).filter(Boolean))].sort();
  const termo = busca.trim().toLowerCase();
  const filtrados = corpus.filter(i =>
    (!termo || (i.title_romaji || '').toLowerCase().includes(termo))
    && (!genero || (i.genres || []).includes(genero))
    && (!formato || i.format === formato)
    && (!decada || (i.season_year >= Number(decada) && i.season_year < Number(decada) + 10))
    && (!notaMin || (i.average_score || 0) >= Number(notaMin)));
  const ordenados = [...filtrados].sort((a, b) =>
    ordem === 'nota' ? (b.average_score || 0) - (a.average_score || 0)
    : ordem === 'recente' ? (b.season_year || 0) - (a.season_year || 0) || (b.popularity || 0) - (a.popularity || 0)
    : ordem === 'antigo' ? (a.season_year || 9999) - (b.season_year || 9999)
    : (b.popularity || 0) - (a.popularity || 0));
  const linhas = ordenados.slice(0, 100).map(i => [
    i.title_romaji, i.season_year || '-', (i.studios || []).join(', '), (i.genres || []).join(', '),
    i.format || '-', i.episodes ?? '-', i.duration_min ? i.duration_min + ' min' : '-',
    i.average_score ?? '-', i.popularity ?? '-', i.is_adult ? 'adulto' : 'livre'
  ]);
  const limpar = () => { setBusca(''); setGenero(''); setFormato(''); setDecada(''); setNotaMin(''); };
  return html`<div class="pilha">
    <${CabecalhoPagina} titulo="Catálogo"
      descricao="Todos os animes do corpus, de 2005 até a próxima temporada. Filtre por gênero, formato, década e nota." />
    <section class="painel">
      <div class="filtros">
        <label class="campo campo-largo">Buscar título
          <input class="busca" placeholder="Ex.: Frieren" value=${busca}
            onInput=${e => setBusca(e.target.value)} /></label>
        <label class="campo">Gênero
          <select value=${genero} onChange=${e => setGenero(e.target.value)}>
            <option value="">Todos</option>
            ${generos.map(g => html`<option value=${g}>${g}</option>`)}
          </select></label>
        <label class="campo">Formato
          <select value=${formato} onChange=${e => setFormato(e.target.value)}>
            <option value="">Todos</option>
            ${formatos.map(g => html`<option value=${g}>${g}</option>`)}
          </select></label>
        <label class="campo">Década
          <select value=${decada} onChange=${e => setDecada(e.target.value)}>
            <option value="">Todas</option>
            ${decadas.map(d => html`<option value=${d}>${d}s</option>`)}
          </select></label>
        <label class="campo">Nota mínima
          <select value=${notaMin} onChange=${e => setNotaMin(e.target.value)}>
            <option value="">Qualquer</option>
            ${[60, 70, 75, 80, 85].map(n => html`<option value=${n}>${n}+</option>`)}
          </select></label>
        <label class="campo">Ordenar por
          <select value=${ordem} onChange=${e => setOrdem(e.target.value)}>
            <option value="popularidade">Popularidade</option>
            <option value="nota">Nota</option>
            <option value="recente">Mais recentes</option>
            <option value="antigo">Mais antigos</option>
          </select></label>
        <button class="px-4 py-2" onClick=${limpar}>Limpar filtros</button>
      </div>
      <p class="nota-secao">${filtrados.length} animes encontrados. Mostrando os 100 primeiros na ordem escolhida.</p>
    </section>
    ${filtrados.length === 0
      ? html`<section class="painel"><h2>Nada por aqui</h2>
          <p class="text-sm">Nenhum anime bate com esses filtros. Afrouxe a nota mínima ou limpe os filtros.</p></section>`
      : html`<${Tabela} titulo=${'Resultados (' + filtrados.length + ')'}
          colunas=${['Título', 'Ano', 'Estúdio', 'Gêneros', 'Formato', 'Episódios', 'Duração', 'Nota', 'Popularidade', 'Faixa']}
          linhas=${linhas} />`}
  </div>`;
}

function PaginaEstudios({ corpus, atual, rotuloAtual }) {
  const [escopo, setEscopo] = useState('corpus');
  const items = escopo === 'corpus' ? corpus : atual;
  const linhas = agrupar(items, i => i.studios).slice(0, 40)
    .map(g => [g.nome, g.total, fmt(g.nota), Math.round(g.popularidade), fmt(g.episodios), fmt(g.duracao) + ' min', g.adultos]);
  return html`<div class="pilha">
    <${CabecalhoPagina} titulo="Estúdios"
      descricao="Volume, nota e tamanho médio por estúdio. Alterne entre o corpus completo e a temporada mais recente." />
    <${Escopo} valor=${escopo} aoMudar=${setEscopo} rotuloAtual=${rotuloAtual} />
    <${Kpis} itens=${[
      ['Estúdios', contar(items, i => i.studios).length],
      ['Animes no recorte', items.length],
      ['Maior catálogo', agrupar(items, i => i.studios)[0]?.nome || '-'],
      ['Nota média do recorte', fmt(media(items.map(i => i.average_score).filter(x => x != null)))]
    ]} />
    <div class="grade grade-larga">
      <${Grafico} titulo="Estúdios com mais animes" unidade="animes"
        dados=${contar(items, i => i.studios)} limite=${20} />
      <${Tabela} titulo="Estúdios em detalhe (40 maiores)"
        colunas=${['Estúdio', 'Animes', 'Nota média', 'Popularidade média', 'Episódios médios', 'Duração média', 'Adultos']}
        linhas=${linhas} />
    </div>
  </div>`;
}

function PaginaGeneros({ corpus, atual, rotuloAtual }) {
  const [escopo, setEscopo] = useState('corpus');
  const items = escopo === 'corpus' ? corpus : atual;
  const linhas = agrupar(items, i => i.genres)
    .map(g => [g.nome, g.total, fmt(g.nota), Math.round(g.popularidade), fmt(g.episodios), g.adultos]);
  return html`<div class="pilha">
    <${CabecalhoPagina} titulo="Gêneros e temas"
      descricao="Gêneros são as categorias amplas da AniList. Temas são as tags sem spoiler, mais específicas." />
    <${Escopo} valor=${escopo} aoMudar=${setEscopo} rotuloAtual=${rotuloAtual} />
    <${Kpis} itens=${[
      ['Gêneros', contar(items, i => i.genres).length],
      ['Temas', contar(items, i => (i.tags || []).map(nomeTag)).length],
      ['Animes no recorte', items.length],
      ['Gênero líder', contar(items, i => i.genres)[0]?.[0] || '-']
    ]} />
    <div class="grade grade-3">
      <${Grafico} titulo="Gêneros mais frequentes" unidade="animes"
        dados=${contar(items, i => i.genres)} limite=${20} />
      <${Grafico} titulo="Temas mais frequentes" unidade="animes"
        dados=${contar(items, i => (i.tags || []).map(nomeTag))} limite=${20} />
      <${Grafico} titulo="Fontes de adaptação" unidade="animes"
        dados=${contar(items, i => i.source)} />
    </div>
    <${Tabela} titulo="Gêneros em detalhe"
      colunas=${['Gênero', 'Animes', 'Nota média', 'Popularidade média', 'Episódios médios', 'Adultos']}
      linhas=${linhas} />
  </div>`;
}

function PaginaTemporadas({ historico }) {
  const linhas = [...historico].reverse().map(s => [
    rotuloTemporada(s), s.count, contar(s.items, i => i.studios).length,
    fmt(media(s.items.map(i => i.average_score).filter(x => x != null))),
    s.items.filter(i => i.is_adult).length,
    contar(s.items, i => i.genres)[0]?.[0] || '-',
    contar(s.items, i => i.studios)[0]?.[0] || '-'
  ]);
  const maior = [...historico].sort((a, b) => b.count - a.count)[0];
  return html`<div class="pilha">
    <${CabecalhoPagina} titulo="Temporadas"
      descricao="Cada temporada coletada, da mais recente para a mais antiga. O gráfico mostra as últimas 24." />
    <${Kpis} itens=${[
      ['Temporadas coletadas', historico.length],
      ['Período', rotuloTemporada(historico[0]) + ' a ' + rotuloTemporada(historico[historico.length - 1])],
      ['Média por temporada', fmt(media(historico.map(s => s.count)), 0) + ' animes'],
      ['Temporada maior', rotuloTemporada(maior) + ' (' + maior.count + ')']
    ]} />
    <div class="grade grade-larga">
      <${Grafico} titulo="Lançamentos por temporada (últimas 24)" unidade="animes"
        dados=${historico.slice(-24).map(s => [rotuloTemporada(s), s.count])} limite=${24} />
      <${Grafico} titulo="Nota média por temporada (últimas 24)" unidade="pontos de 0 a 100"
        dados=${historico.slice(-24).map(s => [rotuloTemporada(s),
          Math.round(media(s.items.map(i => i.average_score).filter(x => x != null)))])} limite=${24} />
    </div>
    <${Tabela} titulo="Todas as temporadas"
      colunas=${['Temporada', 'Animes', 'Estúdios', 'Nota média', 'Adultos', 'Gênero líder', 'Estúdio líder']}
      linhas=${linhas} />
  </div>`;
}

function PaginaTendencias({ historico, corpus, previsao }) {
  const anos = [...new Set(corpus.map(i => i.season_year).filter(Boolean))].sort();
  const porAno = anos.map(ano => corpus.filter(i => i.season_year === ano));
  const generosTop = contar(corpus, i => i.genres).slice(0, 6).map(g => g[0]);
  const decadas = [...new Set(anos.map(a => Math.floor(a / 10) * 10))];
  const linhasDecada = generosTop.map(g => [g, ...decadas.map(d => {
    const recorte = corpus.filter(i => i.season_year >= d && i.season_year < d + 10);
    const total = recorte.filter(i => (i.genres || []).includes(g)).length;
    return recorte.length ? fmt(total / recorte.length * 100, 0) + '%' : '-';
  })]);
  const contagens = historico.map(s => s.count);
  return html`<div class="pilha">
    <${CabecalhoPagina} titulo="Tendências"
      descricao="Como volume, nota e gêneros mudaram ao longo dos anos, e o que o motor em Rust espera da próxima temporada." />
    <${Kpis} itens=${[
      ['Anos cobertos', anos[0] + ' a ' + anos[anos.length - 1]],
      ['Média recente', fmt(media(contagens.slice(-4)), 0) + ' animes por temporada'],
      ['Previsão da próxima temporada', previsao ? fmt(previsao.previsao, 0) + ' animes' : '-'],
      ['Intervalo de 80%', previsao ? fmt(previsao.intervalo80[0], 0) + ' a ' + fmt(previsao.intervalo80[1], 0) : '-'],
      ['Erro típico (RMSE)', previsao ? fmt(previsao.rmse) : '-']
    ]} />
    <main class="grade grade-3">
      <${Grafico} titulo="Lançamentos por ano" unidade="animes"
        dados=${anos.map((ano, i) => [String(ano), porAno[i].length])} limite=${30} />
      <${Grafico} titulo="Nota média por ano" unidade="pontos de 0 a 100"
        dados=${anos.map((ano, i) => [String(ano),
          Math.round(media(porAno[i].map(x => x.average_score).filter(x => x != null)))])} limite=${30} />
      <${Grafico} titulo="Estúdios ativos por ano" unidade="estúdios"
        dados=${anos.map((ano, i) => [String(ano), contar(porAno[i], x => x.studios).length])} limite=${30} />
      <${Grafico} titulo="Adultos por ano" unidade="animes"
        dados=${anos.map((ano, i) => [String(ano), porAno[i].filter(x => x.is_adult).length])} limite=${30} />
    </main>
    <${Tabela} titulo="Participação dos gêneros líderes por década"
      colunas=${['Gênero', ...decadas.map(d => d + 's')]} linhas=${linhasDecada}
      nota="Percentual dos animes da década que carregam o gênero. Um anime pode ter vários gêneros, então a soma passa de 100%." />
    <section class="painel">
      <h2>Como ler a previsão</h2>
      <p class="text-sm">Motor em Rust com Holt amortecido ETS(A,Ad,N) misturado ao sazonal ingênuo, treinado nas ${historico.length} temporadas coletadas. A previsão é o centro esperado e o intervalo de 80% mostra a faixa mais provável. RMSE é o erro típico em temporadas passadas.</p>
    </section>
  </div>`;
}

function PaginaRelacoes({ corpus, relacoes }) {
  const populares = [...corpus].sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
  const [busca, setBusca] = useState('');
  const [selecionado, setSelecionado] = useState(populares[0]?.id);
  const porId = new Map(corpus.map(i => [i.id, i]));
  const anime = porId.get(selecionado) || populares[0];
  const vizinhos = (relacoes?.vizinhos?.[String(anime?.id)] || [])
    .map(v => ({ ...v, item: porId.get(v.id) })).filter(v => v.item);
  const resultados = busca.trim()
    ? corpus.filter(i => (i.title_romaji || '').toLowerCase().includes(busca.toLowerCase()))
        .sort((a, b) => (b.popularity || 0) - (a.popularity || 0)).slice(0, 8)
    : [];
  const metricas = relacoes?.metricas || {};
  const validacao = metricas.validacao || {};
  return html`<div class="pilha">
    <${CabecalhoPagina} titulo="Relações entre animes"
      descricao="Escolha um anime e veja os 10 vizinhos mais parecidos no mapa TF-IDF, com os motivos de cada relação." />
    <${Kpis} itens=${[
      ['Animes no mapa', corpus.length],
      ['Vizinhos por anime', metricas.vizinhos_por_anime || 10],
      ['Cobertura', metricas.cobertura == null ? '-' : fmt(metricas.cobertura * 100, 0) + '%'],
      ['Similaridade média do top-10', fmt(metricas.similaridade_media_top_k, 3)],
      ['Recall@10', fmt(validacao.recall_top_k, 3)],
      ['Atributos do modelo', relacoes?.corpus?.atributos || '-']
    ]} />
    <section class="painel">
      <label class="campo campo-largo">Buscar anime
        <input class="busca" placeholder="Ex.: Cowboy Bebop" value=${busca}
          onInput=${e => setBusca(e.target.value)} /></label>
      ${busca.trim() && resultados.length === 0 && html`
        <p class="nota-secao">Nenhum título com esse nome no corpus. Tente o nome em romaji.</p>`}
      <div class="flex flex-wrap gap-2 mt-3">
        ${resultados.map(i => html`
          <button class="px-3 py-1.5 text-sm ${i.id === anime?.id ? 'bg-rosaforte text-white' : ''}"
            title="${i.title_romaji} · ${i.season_year || ''}"
            onClick=${() => { setSelecionado(i.id); setBusca(''); }}>${i.title_romaji} (${i.season_year || '-'})</button>`)}
      </div>
    </section>
    ${anime && html`<div class="grade grade-larga">
      <section class="painel">
        <h2>${anime.title_romaji}</h2>
        <p class="text-sm">${rotuloTemporada({ season: anime.season, season_year: anime.season_year })} · ${anime.format || '-'} · ${anime.episodes ?? '-'} episódios · nota ${anime.average_score ?? '-'}</p>
        <p class="text-sm">Estúdio: ${(anime.studios || []).join(', ') || '-'}</p>
        <p class="text-sm">Gêneros: ${(anime.genres || []).join(', ') || '-'}</p>
        <p class="text-sm">Temas: ${(anime.tags || []).slice(0, 8).map(nomeTag).join(', ') || '-'}</p>
        <p class="nota-secao">Similaridade é o cosseno entre vetores TF-IDF ponderados por campo. Franquia pesa mais, depois gênero, estúdio e tema. Clique num vizinho para explorar a partir dele.</p>
      </section>
      <section class="painel">
        <h2>Vizinhos mais parecidos</h2>
        ${vizinhos.length === 0
          ? html`<p class="text-sm">Sem vizinhos calculados para este anime.</p>`
          : html`<ol class="space-y-3">
            ${vizinhos.map((v, idx) => html`
              <li class="flex items-baseline gap-3" title="${v.item.title_romaji}: similaridade ${v.pontos}">
                <span class="font-black text-rosaforte w-6">${idx + 1}</span>
                <span class="flex-1">
                  <button class="botao-titulo" onClick=${() => setSelecionado(v.id)}>${v.item.title_romaji}</button>
                  <span class="block text-sm">${v.item.season_year || ''} · ${(v.item.studios || []).join(', ')} · ${(v.item.genres || []).join(', ')}</span>
                  <span class="block text-sm text-rosaforte">${(v.porque || []).join(' · ')}</span>
                </span>
                <span class="font-mono text-sm">${fmt(v.pontos * 100, 0)}%</span>
              </li>`)}
          </ol>`}
      </section>
    </div>`}
  </div>`;
}

function clienteSupabase() {
  const cfg = window.SUPABASE_CONFIG || {};
  return cfg.url && cfg.anonKey && window.supabase
    ? window.supabase.createClient(cfg.url, cfg.anonKey) : null;
}

function pesoHistorico(entrada) {
  if (entrada.favorito) return 2;
  if (entrada.nota != null) return (entrada.nota - 60) / 20;
  return 0.3;
}

function nomeTag(tag) {
  if (Array.isArray(tag)) return tag[0];
  return typeof tag === 'string' ? tag : tag?.name;
}

function decodificarRelacoes(dados) {
  if (!dados) return null;
  if (dados.campos_items && Array.isArray(dados.items?.[0])) {
    dados.items = dados.items.map(linha => Object.fromEntries(
      dados.campos_items.map((campo, indice) => [campo, linha[indice]])
    ));
  }
  if (dados.vizinhos) {
    for (const [id, linhas] of Object.entries(dados.vizinhos)) {
      dados.vizinhos[id] = linhas.map(linha => Array.isArray(linha)
        ? { id: linha[0], pontos: linha[1], porque: linha[2] }
        : linha);
    }
  }
  return dados;
}

function historicoDoCorpus(corpus) {
  const ordem = { WINTER: 0, SPRING: 1, SUMMER: 2, FALL: 3 };
  const mapa = new Map();
  for (const item of corpus) {
    if (!item.season || !item.season_year) continue;
    const chave = `${item.season}-${item.season_year}`;
    if (!mapa.has(chave)) {
      mapa.set(chave, {
        season: item.season,
        season_year: item.season_year,
        collected_at: '',
        count: 0,
        items: []
      });
    }
    const snap = mapa.get(chave);
    snap.items.push(item);
    snap.count += 1;
  }
  return [...mapa.values()].sort((a, b) =>
    a.season_year - b.season_year || ordem[a.season] - ordem[b.season]);
}

function historicoDoUsuario(corpus, favoritos, assistidos) {
  const porId = new Map(corpus.map(item => [item.id, item]));
  const notas = new Map(assistidos.map(linha => [linha.anime_id, linha.nota]));
  const ids = new Set([...favoritos, ...notas.keys()]);
  return [...ids].map(id => porId.get(id)).filter(Boolean).map(item => ({
    ...item,
    favorito: favoritos.has(item.id),
    assistido: notas.has(item.id),
    nota: notas.get(item.id) ?? null
  }));
}

function cruzamento(historico, chave, limite = 12) {
  const mapa = new Map();
  for (const item of historico) {
    const peso = Math.max(pesoHistorico(item), 0.05);
    const valores = chave(item);
    for (const valor of (Array.isArray(valores) ? valores : [valores])) {
      if (valor == null || valor === '') continue;
      const atual = mapa.get(valor) || { valor, total: 0, peso: 0, notas: [] };
      atual.total += 1;
      atual.peso += peso;
      if (item.average_score != null) atual.notas.push(item.average_score);
      mapa.set(valor, atual);
    }
  }
  return [...mapa.values()]
    .sort((a, b) => b.peso - a.peso || b.total - a.total)
    .slice(0, limite)
    .map(linha => [linha.valor, Math.round(linha.peso * 10) / 10, linha.total,
      linha.notas.length ? fmt(media(linha.notas)) : '-']);
}

function GraficoGosto({ titulo, linhas }) {
  const dados = linhas.map(([rotulo, peso]) => [rotulo, peso]);
  return html`<div>
    <${Grafico} titulo=${titulo} dados=${dados} limite=${10} />
    <p class="text-xs mt-2">Barra: peso do gosto. Favorito pesa 2, nota alta pesa mais.</p>
  </div>`;
}

function TabelaCruzada({ titulo, historico, linha, coluna }) {
  const linhasTop = cruzamento(historico, linha, 6).map(l => l[0]);
  const colunasTop = cruzamento(historico, coluna, 5).map(l => l[0]);
  const linhas = linhasTop.map(nomeLinha => [
    nomeLinha,
    ...colunasTop.map(nomeColuna => historico.filter(item => {
      const valoresLinha = linha(item);
      const valoresColuna = coluna(item);
      return (Array.isArray(valoresLinha) ? valoresLinha : [valoresLinha]).includes(nomeLinha)
        && (Array.isArray(valoresColuna) ? valoresColuna : [valoresColuna]).includes(nomeColuna);
    }).length)
  ]);
  if (!linhas.length || !colunasTop.length) return null;
  return html`<${Tabela} titulo=${titulo} colunas=${['', ...colunasTop]} linhas=${linhas} />`;
}

function recomendarPorRelacoes(historico, corpus, relacoes, limite = 12) {
  const porId = new Map(corpus.map(item => [item.id, item]));
  const vistos = new Set(historico.map(item => item.id));
  const pontos = new Map();
  const motivos = new Map();
  for (const entrada of historico) {
    const peso = pesoHistorico(entrada);
    for (const vizinho of relacoes?.vizinhos?.[String(entrada.id)] || []) {
      if (vistos.has(vizinho.id) || !porId.has(vizinho.id)) continue;
      const contribuicao = peso * vizinho.pontos;
      pontos.set(vizinho.id, (pontos.get(vizinho.id) || 0) + contribuicao);
      const lista = motivos.get(vizinho.id) || [];
      lista.push([`perto de ${entrada.title_romaji}`, contribuicao]);
      for (const motivo of vizinho.porque || []) lista.push([motivo, contribuicao]);
      motivos.set(vizinho.id, lista);
    }
  }
  return [...pontos.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limite)
    .map(([id, total]) => {
      const fatores = [];
      for (const [motivo, valor] of (motivos.get(id) || []).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))) {
        if (!fatores.some(([nome]) => nome === motivo)) fatores.push([motivo, Math.round(valor * 100) / 100]);
        if (fatores.length === 4) break;
      }
      return [porId.get(id), Math.round(total * 100) / 100, fatores];
    });
}

function ListaRecomendacoes({ titulo, recomendados }) {
  return html`
    <section class="painel">
      <h2>${titulo}</h2>
      ${recomendados.length === 0
        ? html`<p class="text-sm">Marque favoritos ou assistidos para o modelo cruzar seus gostos.</p>`
        : html`<ol class="space-y-3">
          ${recomendados.map(([c, pontos, fatores], idx) => html`
            <li class="flex items-baseline gap-3" title="${c.title_romaji}: ${pontos == null ? 'cold start' : pontos + ' pontos'}">
              <span class="font-black text-rosaforte w-6">${idx + 1}</span>
              <span class="flex-1"><span class="font-semibold">${c.title_romaji}</span>
                <span class="block text-sm">${c.season || ''} ${c.season_year || ''} · ${(c.studios || []).join(', ')} · ${(c.genres || []).join(', ')}</span>
                <span class="block text-sm text-rosaforte">${fatores.map(([f, p]) => p ? `${f} +${p}` : f).join(' · ')}</span>
              </span>
              <span class="font-mono text-sm">${pontos == null ? (c.average_score ?? '-') : pontos}</span>
            </li>`)}
        </ol>`}
    </section>`;
}

function PaginaRecomendacao({ items, corpus, relacoes }) {
  const candidatos = corpus?.length ? corpus : items;
  const [favoritos, setFavoritos] = useState(() => new Set());
  const [assistidos, setAssistidos] = useState([]);
  const [usuario, setUsuario] = useState(null);
  const [busca, setBusca] = useState('');
  const cliente = clienteSupabase();
  useEffect(() => {
    if (!cliente) return;
    (async () => {
      const { data } = await cliente.auth.getSession();
      const user = data.session?.user || null;
      setUsuario(user);
      if (user) {
        const [fav, ass] = await Promise.all([
          cliente.from('favoritos').select('anime_id'),
          cliente.from('assistidos').select('anime_id, nota')
        ]);
        if (fav.data) setFavoritos(new Set(fav.data.map(l => l.anime_id)));
        if (ass.data) setAssistidos(ass.data);
      }
    })();
  }, []);
  const historico = historicoDoUsuario(candidatos, favoritos, assistidos);
  const populares = [...candidatos]
    .filter(item => !busca || (item.title_romaji || '').toLowerCase().includes(busca.toLowerCase()))
    .sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
    .slice(0, 24);
  const alternar = async id => {
    const tinha = favoritos.has(id);
    setFavoritos(prev => {
      const novo = new Set(prev);
      tinha ? novo.delete(id) : novo.add(id);
      return novo;
    });
    if (cliente && usuario) {
      if (tinha) await cliente.from('favoritos').delete().eq('anime_id', id);
      else await cliente.from('favoritos').insert({ usuario_id: usuario.id, anime_id: id });
    }
  };
  const recomendados = historico.length === 0
    ? [...candidatos].sort((a, b) => (b.average_score || 0) - (a.average_score || 0)).slice(0, 12)
        .map(c => [c, null, [['popular bem avaliado', 0]]])
    : recomendarPorRelacoes(historico, candidatos, relacoes, 12);
  return html`<div class="pilha">
    <${CabecalhoPagina} titulo="Para você"
      descricao="Marque favoritos e o modelo agrega os vizinhos mais parecidos de cada um. Logado, suas listas do perfil entram sozinhas." />
    <div class="grade grade-recomendacao">
    <section class="painel">
      <h2>1. Marque o que você gosta</h2>
      <p class="text-sm mb-4">${usuario ? 'Logado: favoritos e assistidos salvos entram no cruzamento. ' : 'Sem login os favoritos vivem só nesta página. '}Modelo TF-IDF com cosseno relaciona cada anime por gênero, tema, estúdio, formato, fonte, época e franquia.</p>
      <input class="busca"
        placeholder="Buscar no corpus..." value=${busca} onInput=${e => setBusca(e.target.value)} />
      <div class="flex flex-wrap gap-2">
        ${populares.map(i => html`
          <button onClick=${() => alternar(i.id)} title="${i.title_romaji} · ${i.season_year || ''}"
            class="px-3 py-1.5 rounded-full border text-sm ${favoritos.has(i.id) ? 'bg-rosaforte text-white border-rosaforte' : 'bg-white border-rosa/60'}">
            ${favoritos.has(i.id) ? '♥ ' : ''}${i.title_romaji}</button>`)}
      </div>
    </section>
    <${ListaRecomendacoes}
      titulo=${historico.length ? '2. Recomendados para você' : '2. Para começar, os bem avaliados'}
      recomendados=${recomendados} />
    </div>
  </div>`;
}

function PaginaPerfil({ corpus, relacoes }) {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [usuario, setUsuario] = useState(null);
  const [mensagem, setMensagem] = useState('');
  const [favoritos, setFavoritos] = useState(() => new Set());
  const [assistidos, setAssistidos] = useState([]);
  const [busca, setBusca] = useState('');
  const cliente = clienteSupabase();
  const configurado = Boolean(cliente);

  const carregarListas = async user => {
    if (!cliente || !user) return;
    const [fav, ass] = await Promise.all([
      cliente.from('favoritos').select('anime_id'),
      cliente.from('assistidos').select('anime_id, nota')
    ]);
    if (fav.error) setMensagem(fav.error.message);
    else setFavoritos(new Set((fav.data || []).map(l => l.anime_id)));
    if (ass.error) setMensagem(ass.error.message);
    else setAssistidos(ass.data || []);
  };

  useEffect(() => {
    if (!cliente) return;
    cliente.auth.getSession().then(async ({ data }) => {
      const user = data.session?.user || null;
      setUsuario(user);
      await carregarListas(user);
    });
  }, []);

  const agir = async acao => {
    if (!cliente) return;
    const { data, error } = acao === 'entrar'
      ? await cliente.auth.signInWithPassword({ email, password: senha })
      : await cliente.auth.signUp({ email, password: senha });
    if (error) setMensagem(error.message);
    else {
      setUsuario(data.user);
      setMensagem(acao === 'entrar' ? 'Entrou, pyon pyon!' : 'Conta criada, confira o e-mail, doki doki.');
      await carregarListas(data.user);
    }
  };
  const sair = async () => {
    await cliente.auth.signOut();
    setUsuario(null);
    setFavoritos(new Set());
    setAssistidos([]);
  };
  const entrarAnonimo = async () => {
    if (!cliente) return;
    const { data, error } = await cliente.auth.signInAnonymously();
    if (error) setMensagem('Login anonimo ainda nao ativado no Supabase: ' + error.message);
    else {
      setUsuario(data.user);
      setMensagem('Entrou como visitante, pyon pyon! Favoritos salvos nesta conta anonima.');
      await carregarListas(data.user);
    }
  };
  const entrarCom = async provedor => {
    if (!cliente) return;
    const { error } = await cliente.auth.signInWithOAuth({
      provider: provedor,
      options: { redirectTo: location.origin + location.pathname }
    });
    if (error) setMensagem(error.message);
  };

  const alternarFavorito = async id => {
    const tinha = favoritos.has(id);
    setFavoritos(prev => {
      const novo = new Set(prev);
      tinha ? novo.delete(id) : novo.add(id);
      return novo;
    });
    if (tinha) await cliente.from('favoritos').delete().eq('anime_id', id);
    else await cliente.from('favoritos').insert({ usuario_id: usuario.id, anime_id: id });
  };
  const alternarAssistido = async id => {
    const tinha = assistidos.some(linha => linha.anime_id === id);
    setAssistidos(prev => tinha
      ? prev.filter(linha => linha.anime_id !== id)
      : [...prev, { anime_id: id, nota: null }]);
    if (tinha) await cliente.from('assistidos').delete().eq('anime_id', id);
    else await cliente.from('assistidos').insert({ usuario_id: usuario.id, anime_id: id });
  };
  const mudarNota = async (id, valor) => {
    const nota = valor === '' ? null : Number(valor);
    setAssistidos(prev => {
      const existe = prev.some(linha => linha.anime_id === id);
      return existe
        ? prev.map(linha => linha.anime_id === id ? { ...linha, nota } : linha)
        : [...prev, { anime_id: id, nota }];
    });
    await cliente.from('assistidos').upsert({ usuario_id: usuario.id, anime_id: id, nota });
  };

  if (!configurado) return html`
    <section class="painel">
      <h2>Meu perfil</h2>
      <p class="text-sm">Supabase não configurado neste ambiente.</p>
    </section>`;

  if (!usuario) return html`
    <div class="grade grade-login">
    <section class="painel destaque-login">
      <h2>Meu perfil</h2>
      <p class="text-sm">Favoritos e assistidos viram cruzamentos de gênero, tema, estúdio, época e relações entre animes.</p>
      <ul class="mini-lista">
        <li>Corpus completo para buscar e marcar.</li>
        <li>Recomendações pelo mapa TF-IDF.</li>
        <li>Listas separadas por conta.</li>
      </ul>
    </section>
    <section class="painel">
      <h2>Entrar</h2>
      <label class="block text-sm mb-1">E-mail</label>
      <input class="w-full border border-rosa/60 rounded-xl px-3 py-2 mb-3" type="email" value=${email}
        onInput=${e => setEmail(e.target.value)} />
      <label class="block text-sm mb-1">Senha</label>
      <input class="w-full border border-rosa/60 rounded-xl px-3 py-2 mb-4" type="password" value=${senha}
        onInput=${e => setSenha(e.target.value)} />
      <div class="flex gap-2">
        <button onClick=${() => agir('entrar')} class="px-4 py-2 rounded-full bg-rosaforte text-white">Entrar</button>
        <button onClick=${() => agir('criar')} class="px-4 py-2 rounded-full border border-rosa/60 bg-white">Criar conta</button>
      </div>
      <div class="mt-6 pt-5 border-t border-rosa/50">
        <p class="text-sm mb-3">Ou entre com sua conta de outro lugar, pyon pyon:</p>
        <div class="flex flex-wrap gap-2">
          <button onClick=${entrarAnonimo}
            class="px-4 py-2 rounded-full bg-rosaclaro border border-rosa/60 font-semibold">Entrar como visitante</button>
          ${[['google','Google'],['github','GitHub'],['discord','Discord']]
            .map(([id, rotulo]) => html`
            <button onClick=${() => entrarCom(id)}
              class="px-4 py-2 rounded-full border border-rosa/60 bg-white">${rotulo}</button>`)}
        </div>
      </div>
      ${mensagem && html`<p class="text-sm mt-4 text-rosaforte">${mensagem}</p>`}
    </section>
    </div>`;

  const historico = historicoDoUsuario(corpus, favoritos, assistidos);
  const idsHistorico = new Set(historico.map(item => item.id));
  const relacoesInternas = [];
  const paresVistos = new Set();
  for (const item of historico) {
    for (const vizinho of relacoes?.vizinhos?.[String(item.id)] || []) {
      if (!idsHistorico.has(vizinho.id)) continue;
      const chave = [item.id, vizinho.id].sort((a, b) => a - b).join('-');
      if (paresVistos.has(chave)) continue;
      paresVistos.add(chave);
      const outro = historico.find(candidato => candidato.id === vizinho.id);
      relacoesInternas.push([
        item.title_romaji,
        outro?.title_romaji || vizinho.id,
        vizinho.pontos,
        (vizinho.porque || []).join(' · ')
      ]);
    }
  }
  relacoesInternas.sort((a, b) => b[2] - a[2]);
  const recomendados = recomendarPorRelacoes(historico, corpus, relacoes, 12);
  const resultadosBusca = busca.trim()
    ? corpus.filter(item => (item.title_romaji || '').toLowerCase().includes(busca.toLowerCase()))
        .sort((a, b) => (b.popularity || 0) - (a.popularity || 0)).slice(0, 12)
    : [];
  const notasUsuario = assistidos.map(linha => linha.nota).filter(nota => nota != null);
  const kpis = [
    ['Favoritos', favoritos.size],
    ['Assistidos', assistidos.length],
    ['No corpus', historico.length],
    ['Nota média sua', notasUsuario.length ? fmt(media(notasUsuario)) : '-'],
    ['Relações internas', relacoesInternas.length],
    ['Animes no corpus', corpus.length]
  ];

  return html`<div class="pilha">
    <section class="painel cabecalho-perfil">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2>Meu perfil: mapa de gostos</h2>
          <p class="text-sm">Logado como <span class="font-semibold">${usuario.email || 'visitante anonimo'}</span>. Cruzamento calculado no navegador a partir das suas listas.</p>
        </div>
        <button onClick=${sair} class="px-4 py-2 rounded-full bg-rosaforte text-white">Sair</button>
      </div>
      ${mensagem && html`<p class="text-sm mt-3 text-rosaforte">${mensagem}</p>`}
    </section>

    <div class="kpis">
      ${kpis.map(([r, v]) => html`
        <div class="kpi" title="${r}: ${v}"><div class="kpi-rotulo">${r}</div><div class="kpi-valor">${v}</div>
        </div>`)}
    </div>

    <section class="painel">
      <h2>1. Suas listas: adicionar animes</h2>
      <p class="text-sm mb-4">Busque no corpus e marque favorito ou assistido.</p>
      <input class="busca"
        placeholder="Buscar título..." value=${busca} onInput=${e => setBusca(e.target.value)} />
      <div class="space-y-2 mt-4">
        ${resultadosBusca.map(item => html`
          <div class="flex flex-wrap items-center gap-2 border-b border-rosaclaro pb-2">
            <span class="flex-1 min-w-48"><span class="font-semibold">${item.title_romaji}</span>
              <span class="block text-sm">${item.season_year || ''} · ${(item.genres || []).join(', ')}</span></span>
            <button onClick=${() => alternarFavorito(item.id)}
              class="px-3 py-1.5 rounded-full border text-sm ${favoritos.has(item.id) ? 'bg-rosaforte text-white border-rosaforte' : 'bg-white border-rosa/60'}">
              ${favoritos.has(item.id) ? '♥ Favorito' : 'Favoritar'}</button>
            <button onClick=${() => alternarAssistido(item.id)}
              class="px-3 py-1.5 rounded-full border text-sm ${assistidos.some(l => l.anime_id === item.id) ? 'bg-rosaclaro border-rosaforte' : 'bg-white border-rosa/60'}">
              ${assistidos.some(l => l.anime_id === item.id) ? 'Assistido' : 'Marcar assistido'}</button>
          </div>`)}
      </div>
    </section>

    ${historico.length === 0
      ? html`<section class="painel">
          <h2>2. Cruzamento de gostos</h2>
          <p class="text-sm">Marque alguns favoritos ou assistidos para ver gêneros, temas, estúdios, época e relações cruzadas.</p>
        </section>`
      : html`<div class="pilha">
        <section class="painel cabecalho-pagina"><h2>2. Cruzamento de gostos</h2>
          <p class="text-sm">Peso de cada gênero, tema, estúdio, formato, fonte, época e duração nas suas listas.</p></section>
        <main class="grade grade-3">
          <${GraficoGosto} titulo="Gêneros que mais pesam" linhas=${cruzamento(historico, i => i.genres)} />
          <${GraficoGosto} titulo="Temas que mais pesam" linhas=${cruzamento(historico, i => (i.tags || []).map(nomeTag))} />
          <${GraficoGosto} titulo="Estúdios que mais pesam" linhas=${cruzamento(historico, i => i.studios)} />
          <${GraficoGosto} titulo="Formato e fonte" linhas=${cruzamento(historico, i => [i.format, i.source])} />
          <${GraficoGosto} titulo="Época" linhas=${cruzamento(historico, i => i.season_year ? `${Math.floor(i.season_year / 3) * 3}-${Math.floor(i.season_year / 3) * 3 + 2}` : null)} />
          <${GraficoGosto} titulo="Duração e tamanho" linhas=${cruzamento(historico, i => [
            i.duration_min ? `${i.duration_min} min` : null,
            i.episodes ? `${i.episodes} episódios` : null
          ])} />
        </main>

        <div class="grade grade-3">
        <${TabelaCruzada} titulo="Cruzamento gênero x formato" historico=${historico}
          linha=${i => i.genres} coluna=${i => i.format} />
        <${TabelaCruzada} titulo="Cruzamento estúdio x gênero" historico=${historico}
          linha=${i => i.studios} coluna=${i => i.genres} />
        <${TabelaCruzada} titulo="Cruzamento época x fonte" historico=${historico}
          linha=${i => i.season_year ? `${Math.floor(i.season_year / 3) * 3}-${Math.floor(i.season_year / 3) * 3 + 2}` : null}
          coluna=${i => i.source} />
        </div>
        <section class="painel cabecalho-pagina"><h2>3. Relações e próximos passos</h2>
          <p class="text-sm">Pares parecidos dentro das suas listas e candidatos vindos dos vizinhos deles.</p></section>
        <div class="grade grade-2">
        <${Tabela} titulo="Relações mais fortes dentro das suas listas"
          colunas=${['Anime', 'Relacionado', 'Similaridade', 'Motivos']}
          linhas=${relacoesInternas.slice(0, 20)} />

        <${ListaRecomendacoes} titulo="Próximos pelo mapa de relações" recomendados=${recomendados} />
        </div>
        <section class="painel tabela-painel">
          <h2>4. Suas listas completas</h2>
          <table class="w-full text-sm">
            <thead><tr class="text-left border-b border-rosa/50">
              <th class="py-2 pr-4">Anime</th><th class="py-2 pr-4">Ano</th>
              <th class="py-2 pr-4">Estado</th><th class="py-2 pr-4">Sua nota</th><th class="py-2 pr-4">Ações</th>
            </tr></thead>
            <tbody>
              ${historico.map(item => html`<tr class="border-b border-rosaclaro" title="${item.title_romaji}">
                <td class="py-2 pr-4 font-semibold">${item.title_romaji}</td>
                <td class="py-2 pr-4 font-mono">${item.season_year || '-'}</td>
                <td class="py-2 pr-4">${item.favorito ? 'favorito' : ''}${item.favorito && item.assistido ? ' + ' : ''}${item.assistido ? 'assistido' : ''}</td>
                <td class="py-2 pr-4">
                  <input class="w-20 border border-rosa/60 rounded-lg px-2 py-1" type="number" min="0" max="100"
                    value=${item.nota ?? ''} placeholder="0-100"
                    onChange=${e => mudarNota(item.id, e.target.value)} />
                </td>
                <td class="py-2 pr-4">
                  <button onClick=${() => alternarFavorito(item.id)} class="text-rosaforte font-semibold mr-3">
                    ${item.favorito ? 'Desfavoritar' : 'Favoritar'}</button>
                  <button onClick=${() => alternarAssistido(item.id)} class="text-rosaforte font-semibold">
                    ${item.assistido ? 'Desmarcar' : 'Assistido'}</button>
                </td>
              </tr>`)}
            </tbody>
          </table>
        </section>
      </div>`}
  </div>`;
}

function PaginaChat() {
  const [mensagens, setMensagens] = useState([]);
  const [texto, setTexto] = useState('');
  const [nome, setNome] = useState('');
  const [usuario, setUsuario] = useState(null);
  const [aviso, setAviso] = useState('');
  const cfg = window.SUPABASE_CONFIG || {};
  const cliente = cfg.url && cfg.anonKey && window.supabase
    ? window.supabase.createClient(cfg.url, cfg.anonKey) : null;
  useEffect(() => {
    if (!cliente) return;
    let canal;
    (async () => {
      const { data } = await cliente.auth.getSession();
      setUsuario(data.session?.user || null);
      const { data: linhas, error } = await cliente.from('mensagens')
        .select('*').order('criado_em', { ascending: false }).limit(50);
      if (error) setAviso('Chat ainda nao acordou no banco: ' + error.message);
      else setMensagens((linhas || []).reverse());
      canal = cliente.channel('chat-global')
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'mensagens' },
          payload => setMensagens(prev => [...prev.slice(-99), payload.new]))
        .subscribe();
    })();
    return () => { if (canal) cliente.removeChannel(canal); };
  }, []);
  const enviar = async () => {
    if (!cliente || !texto.trim()) return;
    if (!usuario) { setAviso('Entre em Meu perfil, nem que seja como visitante, para falar na comunidade, pyon pyon.'); return; }
    const { error } = await cliente.from('mensagens').insert({
      usuario_id: usuario.id,
      nome: nome.trim() || usuario.email || 'visitante',
      texto: texto.trim().slice(0, 500)
    });
    if (error) setAviso(error.message); else setTexto('');
  };
  return html`
    <section class="painel">
      <h2>Comunidade</h2>
      <p class="text-sm mb-4">Todo mundo lê, quem está logado fala, inclusive visitante anônimo. Mensagem nova aparece na hora, via Realtime, doki doki.</p>
      <div class="space-y-2 max-h-96 overflow-y-auto pr-2 mb-4">
        ${mensagens.length === 0 && html`<p class="text-sm">Silêncio por enquanto, fuwa fuwa. Seja a primeira voz.</p>`}
        ${mensagens.map(m => html`
          <p class="text-sm" title="${new Date(m.criado_em).toLocaleString('pt-BR')}">
            <span class="font-semibold text-rosaforte">${m.nome}</span>
            <span class="font-mono text-xs"> ${new Date(m.criado_em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>
            <span class="block">${m.texto}</span>
          </p>`)}
      </div>
      <div class="flex flex-col sm:flex-row gap-2">
        <input class="border border-rosa/60 rounded-xl px-3 py-2 sm:w-40" placeholder="Seu nome"
          value=${nome} onInput=${e => setNome(e.target.value)} />
        <input class="flex-1 border border-rosa/60 rounded-xl px-3 py-2" placeholder="Mensagem, até 500 caracteres"
          value=${texto} maxlength="500"
          onInput=${e => setTexto(e.target.value)}
          onKeyDown=${e => { if (e.key === 'Enter') enviar(); }} />
        <button onClick=${enviar} class="px-4 py-2 rounded-full bg-rosaforte text-white">Enviar</button>
      </div>
      ${aviso && html`<p class="text-sm mt-3 text-rosaforte">${aviso}</p>`}
    </section>`;
}

function App() {
  const [historico, setHistorico] = useState(null);
  const [relacoes, setRelacoes] = useState(null);
  const [previsao, setPrevisao] = useState(null);
  const [erro, setErro] = useState(null);
  const pagina = document.body.dataset.pagina || 'inicio';
  useEffect(() => {
    (async () => {
      try {
        const resposta = await fetch('data/relacoes.json');
        if (!resposta.ok) throw new Error('data/relacoes.json: ' + resposta.status);
        const dados = decodificarRelacoes(await resposta.json());
        setRelacoes(dados);
        setHistorico(historicoDoCorpus(dados.items || []));
        try {
          const respPrev = await fetch('data/previsao.json');
          if (respPrev.ok) setPrevisao(await respPrev.json());
        } catch (e) { /* previsao opcional */ }
      } catch (e) { setErro(String(e)); }
    })();
  }, []);
  if (erro) return html`<div class="painel">
    <p class="font-bold text-rosaforte">Nao consegui carregar os dados, Mateus-san ToT</p>
    <p class="text-sm mt-2">${erro}</p>
    <button class="mt-4 px-4 py-2 rounded-full bg-rosaforte text-white" onClick=${() => location.reload()}>Tentar de novo</button>
  </div>`;
  if (!historico) return html`<div class="pilha" aria-busy="true">
    <p class="font-bold">Carregando, pyon pyon...</p>
    ${[1,2,3].map(() => html`<div class="esqueleto"></div>`)}
  </div>`;
  const snap = historico[historico.length - 1];
  const items = snap.items;
  const corpus = relacoes?.items?.length ? relacoes.items : historico.flatMap(s => s.items);
  return html`
    <header class="topo">
      <div class="marca">
        <h1>anime-season-ml <span>(♡ω♡)</span></h1>
        <p>Corpus, padrões, relações e seus gostos em anime, de 2005 até a próxima temporada.</p>
      </div>
      <p class="selo-corpus" title="Temporada atual e tamanho do corpus">
        ${rotuloTemporada(snap)} · ${snap.count} animes · ${historico.length} temporadas · ${corpus.length} no corpus
      </p>
      <nav class="navegacao" aria-label="Páginas">
        ${GRUPOS_NAV.map(([grupo, paginas]) => html`
          <span class="grupo-nav">
            <span class="rotulo-grupo">${grupo}</span>
            ${paginas.map(([id, rotulo, arquivo]) => html`
              <a href="${arquivo}" class="botao-nav ${pagina === id ? 'ativo' : ''}" aria-current=${pagina === id ? 'page' : null}>${rotulo}</a>`)}
          </span>`)}
      </nav>
    </header>
    ${pagina === 'inicio' && html`<${PaginaInicio} historico=${historico} corpus=${corpus} relacoes=${relacoes} />`}
    ${pagina === 'catalogo' && html`<${PaginaCatalogo} corpus=${corpus} />`}
    ${pagina === 'temporadas' && html`<${PaginaTemporadas} historico=${historico} />`}
    ${pagina === 'estudios' && html`<${PaginaEstudios} corpus=${corpus} atual=${items} rotuloAtual=${rotuloTemporada(snap)} />`}
    ${pagina === 'generos' && html`<${PaginaGeneros} corpus=${corpus} atual=${items} rotuloAtual=${rotuloTemporada(snap)} />`}
    ${pagina === 'tendencias' && html`<${PaginaTendencias} historico=${historico} corpus=${corpus} previsao=${previsao} />`}
    ${pagina === 'relacoes' && html`<${PaginaRelacoes} corpus=${corpus} relacoes=${relacoes} />`}
    ${pagina === 'para-voce' && html`<${PaginaRecomendacao} items=${items} corpus=${corpus} relacoes=${relacoes} />`}
    ${pagina === 'perfil' && html`<${PaginaPerfil} corpus=${corpus} relacoes=${relacoes} />`}
    ${pagina === 'comunidade' && html`<${PaginaChat} />`}
    <footer class="rodape">
      <span>Lynnq-tan com Mateus, doki doki.</span>
      <span>Dados da AniList · coleta e análise semanais via CI · motor em Rust</span>
      <span class="flex gap-3">
        <a class="text-rosaforte font-semibold" href="catalogo.html">Catálogo</a>
        <a class="text-rosaforte font-semibold" href="relacoes.html">Relações</a>
        <a class="text-rosaforte font-semibold" href="perfil.html">Meu perfil</a>
        <a class="text-rosaforte font-semibold" href="privacidade.html">Privacidade</a>
        <a class="text-rosaforte font-semibold" href="exclusao-de-dados.html">Exclusão de dados</a>
        <a class="text-rosaforte font-semibold" href="https://github.com/lynnq-tan/anime-season-ml">Código no GitHub</a>
      </span>
    </footer>`;
}
render(html`<${App} />`, document.getElementById('app'));
