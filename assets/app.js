import { h, render } from 'https://esm.sh/preact@10.24.3';
import { useEffect, useMemo, useState } from 'https://esm.sh/preact@10.24.3/hooks';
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

function PaginaInicio({ resumo }) {
  const snap = resumo.atual;
  const recall = resumo.metricas?.validacao?.recall_top_k;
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
      ['Animes no corpus', resumo.total],
      ['Temporadas', resumo.temporadas],
      ['Estúdios', resumo.inicio.estudios],
      ['Nota média do corpus', fmt(resumo.inicio.nota_media)],
      [rotuloTemporada(snap), snap.count + ' animes'],
      ['Recall@10 das relações', recall == null ? '-' : fmt(recall, 3)]
    ]} />
    <main class="grade grade-3">
      <${Grafico} titulo="Gêneros mais frequentes no corpus" unidade="animes" dados=${resumo.inicio.generos} />
      <${Grafico} titulo="Temas mais frequentes no corpus" unidade="animes" dados=${resumo.inicio.temas} />
      <${Grafico} titulo="Lançamentos nas últimas 12 temporadas" unidade="animes"
        dados=${resumo.historico.slice(-12).map(t => [rotuloTemporada(t), t.count])} limite=${12} />
      <${Grafico} titulo="Formatos no corpus" unidade="animes" dados=${resumo.inicio.formatos} />
      <${Grafico} titulo="Fontes no corpus" unidade="animes" dados=${resumo.inicio.fontes} />
      <${Grafico} titulo=${'Gêneros de ' + rotuloTemporada(snap)} unidade="animes" dados=${resumo.inicio.generos_atual} />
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

function PaginaCatalogo({ corpus, listas }) {
  const [busca, setBusca] = useState('');
  const [genero, setGenero] = useState('');
  const [formato, setFormato] = useState('');
  const [decada, setDecada] = useState('');
  const [notaMin, setNotaMin] = useState('');
  const [ordem, setOrdem] = useState('popularidade');
  const [termo, setTermo] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setTermo(busca.trim().toLowerCase()), 150);
    return () => clearTimeout(timer);
  }, [busca]);
  const generos = listas?.generos || [];
  const formatos = listas?.formatos || [];
  const decadas = listas?.decadas || [];
  const ordenados = useMemo(() => corpus.filter(i =>
    (!termo || i._busca.includes(termo))
    && (!genero || (i.genres || []).includes(genero))
    && (!formato || i.format === formato)
    && (!decada || (i.season_year >= Number(decada) && i.season_year < Number(decada) + 10))
    && (!notaMin || (i.average_score || 0) >= Number(notaMin)))
    .sort((a, b) =>
      ordem === 'nota' ? (b.average_score || 0) - (a.average_score || 0)
      : ordem === 'recente' ? (b.season_year || 0) - (a.season_year || 0) || (b.popularity || 0) - (a.popularity || 0)
      : ordem === 'antigo' ? (a.season_year || 9999) - (b.season_year || 9999)
      : (b.popularity || 0) - (a.popularity || 0)),
  [corpus, termo, genero, formato, decada, notaMin, ordem]);
  const filtrados = ordenados;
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

function PaginaEstudios({ resumo, rotuloAtual }) {
  const [escopo, setEscopo] = useState('corpus');
  const dados = resumo.estudios[escopo];
  const linhas = dados.linhas.map(g => [g.nome, g.total, fmt(g.nota), Math.round(g.popularidade), fmt(g.episodios), fmt(g.duracao) + ' min', g.adultos]);
  return html`<div class="pilha">
    <${CabecalhoPagina} titulo="Estúdios"
      descricao="Volume, nota e tamanho médio por estúdio. Alterne entre o corpus completo e a temporada mais recente." />
    <${Escopo} valor=${escopo} aoMudar=${setEscopo} rotuloAtual=${rotuloAtual} />
    <${Kpis} itens=${[
      ['Estúdios', dados.total_grupos],
      ['Animes no recorte', dados.total_animes],
      ['Maior catálogo', dados.maior],
      ['Nota média do recorte', fmt(dados.nota_media)]
    ]} />
    <div class="grade grade-larga">
      <${Grafico} titulo="Estúdios com mais animes" unidade="animes" dados=${dados.contagem} limite=${20} />
      <${Tabela} titulo="Estúdios em detalhe (40 maiores)"
        colunas=${['Estúdio', 'Animes', 'Nota média', 'Popularidade média', 'Episódios médios', 'Duração média', 'Adultos']}
        linhas=${linhas} />
    </div>
  </div>`;
}

function PaginaGeneros({ resumo, rotuloAtual }) {
  const [escopo, setEscopo] = useState('corpus');
  const dados = resumo.generos[escopo];
  const linhas = dados.linhas.map(g => [g.nome, g.total, fmt(g.nota), Math.round(g.popularidade), fmt(g.episodios), g.adultos]);
  return html`<div class="pilha">
    <${CabecalhoPagina} titulo="Gêneros e temas"
      descricao="Gêneros são as categorias amplas da AniList. Temas são as tags sem spoiler, mais específicas." />
    <${Escopo} valor=${escopo} aoMudar=${setEscopo} rotuloAtual=${rotuloAtual} />
    <${Kpis} itens=${[
      ['Gêneros', dados.total_grupos],
      ['Temas', dados.total_temas],
      ['Animes no recorte', dados.total_animes],
      ['Gênero líder', dados.maior]
    ]} />
    <div class="grade grade-3">
      <${Grafico} titulo="Gêneros mais frequentes" unidade="animes" dados=${dados.contagem} limite=${20} />
      <${Grafico} titulo="Temas mais frequentes" unidade="animes" dados=${dados.temas} limite=${20} />
      <${Grafico} titulo="Fontes de adaptação" unidade="animes" dados=${dados.fontes} />
    </div>
    <${Tabela} titulo="Gêneros em detalhe"
      colunas=${['Gênero', 'Animes', 'Nota média', 'Popularidade média', 'Episódios médios', 'Adultos']}
      linhas=${linhas} />
  </div>`;
}

function PaginaTemporadas({ resumo }) {
  const historico = resumo.historico;
  const linhas = [...historico].reverse().map(t => [
    rotuloTemporada(t), t.count, t.estudios, fmt(t.nota_media), t.adultos,
    t.genero_lider, t.estudio_lider
  ]);
  const maior = [...historico].sort((a, b) => b.count - a.count)[0];
  return html`<div class="pilha">
    <${CabecalhoPagina} titulo="Temporadas"
      descricao="Cada temporada coletada, da mais recente para a mais antiga. O gráfico mostra as últimas 24." />
    <${Kpis} itens=${[
      ['Temporadas coletadas', historico.length],
      ['Período', rotuloTemporada(historico[0]) + ' a ' + rotuloTemporada(historico[historico.length - 1])],
      ['Média por temporada', fmt(media(historico.map(t => t.count)), 0) + ' animes'],
      ['Temporada maior', rotuloTemporada(maior) + ' (' + maior.count + ')']
    ]} />
    <div class="grade grade-larga">
      <${Grafico} titulo="Lançamentos por temporada (últimas 24)" unidade="animes"
        dados=${historico.slice(-24).map(t => [rotuloTemporada(t), t.count])} limite=${24} />
      <${Grafico} titulo="Nota média por temporada (últimas 24)" unidade="pontos de 0 a 100"
        dados=${historico.slice(-24).map(t => [rotuloTemporada(t), Math.round(t.nota_media)])} limite=${24} />
    </div>
    <${Tabela} titulo="Todas as temporadas"
      colunas=${['Temporada', 'Animes', 'Estúdios', 'Nota média', 'Adultos', 'Gênero líder', 'Estúdio líder']}
      linhas=${linhas} />
  </div>`;
}

function PaginaTendencias({ resumo, previsao }) {
  const t = resumo.tendencias;
  const linhasDecada = t.linhas_decada.map(linha => [linha[0],
    ...linha.slice(1).map(v => v == null ? '-' : v + '%')]);
  return html`<div class="pilha">
    <${CabecalhoPagina} titulo="Tendências"
      descricao="Como volume, nota e gêneros mudaram ao longo dos anos, e o que o motor em Rust espera da próxima temporada." />
    <${Kpis} itens=${[
      ['Anos cobertos', t.anos[0] + ' a ' + t.anos[t.anos.length - 1]],
      ['Média recente', fmt(media(t.contagens.slice(-4)), 0) + ' animes por temporada'],
      ['Previsão da próxima temporada', previsao ? fmt(previsao.previsao, 0) + ' animes' : '-'],
      ['Intervalo de 80%', previsao ? fmt(previsao.intervalo80[0], 0) + ' a ' + fmt(previsao.intervalo80[1], 0) : '-'],
      ['Erro típico (RMSE)', previsao ? fmt(previsao.rmse) : '-']
    ]} />
    <main class="grade grade-3">
      <${Grafico} titulo="Lançamentos por ano" unidade="animes"
        dados=${t.anos.map((ano, i) => [String(ano), t.lancamentos[i]])} limite=${30} />
      <${Grafico} titulo="Nota média por ano" unidade="pontos de 0 a 100"
        dados=${t.anos.map((ano, i) => [String(ano), t.nota_media[i]])} limite=${30} />
      <${Grafico} titulo="Estúdios ativos por ano" unidade="estúdios"
        dados=${t.anos.map((ano, i) => [String(ano), t.estudios[i]])} limite=${30} />
      <${Grafico} titulo="Adultos por ano" unidade="animes"
        dados=${t.anos.map((ano, i) => [String(ano), t.adultos[i]])} limite=${30} />
    </main>
    <${Tabela} titulo="Participação dos gêneros líderes por década"
      colunas=${['Gênero', ...t.decadas.map(d => d + 's')]} linhas=${linhasDecada}
      nota="Percentual dos animes da década que carregam o gênero. Um anime pode ter vários gêneros, então a soma passa de 100%." />
    <section class="painel">
      <h2>Como ler a previsão</h2>
      <p class="text-sm">Motor em Rust com Holt amortecido ETS(A,Ad,N) misturado ao sazonal ingênuo, treinado nas ${resumo.temporadas} temporadas coletadas. A previsão é o centro esperado e o intervalo de 80% mostra a faixa mais provável. RMSE é o erro típico em temporadas passadas.</p>
    </section>
  </div>`;
}

const cacheFragmentos = new Map();
function buscarFragmento(caminho) {
  if (!cacheFragmentos.has(caminho)) {
    cacheFragmentos.set(caminho, fetch(caminho).then(async resposta => {
      if (!resposta.ok) throw new Error(caminho + ': ' + resposta.status);
      return resposta.json();
    }));
  }
  return cacheFragmentos.get(caminho);
}
function decodificarLinhas(dados) {
  return (dados.items || []).map(linha => {
    const item = Object.fromEntries(dados.campos.map((campo, i) => [campo, linha[i]]));
    item._busca = (item.title_romaji || '').toLowerCase();
    return item;
  });
}
async function carregarDetalhes(ids) {
  const restos = [...new Set(ids.map(id => id % 32))];
  const fragmentos = await Promise.all(restos.map(r =>
    buscarFragmento(`data/frag/item-${String(r).padStart(2, '0')}.json`)));
  const mapa = new Map();
  for (const fragmento of fragmentos) {
    for (const [id, linha] of Object.entries(fragmento.items || {})) {
      mapa.set(Number(id), Object.fromEntries(
        fragmento.campos.map((campo, i) => [campo, linha[i]])));
    }
  }
  return mapa;
}
async function carregarVizinhos(ids) {
  const restos = [...new Set(ids.map(id => id % 64))];
  const fragmentos = await Promise.all(restos.map(r =>
    buscarFragmento(`data/frag/viz-${String(r).padStart(2, '0')}.json`)));
  const mapa = {};
  for (const fragmento of fragmentos) {
    for (const [id, linhas] of Object.entries(fragmento)) {
      mapa[id] = linhas.map(l => ({
        id: l[0], pontos: l[1], porque: l[2],
        item: { id: l[0], title_romaji: l[3], season: l[4], season_year: l[5],
          format: l[6], episodes: l[7], average_score: l[8], popularity: l[9],
          genres: l[10], studios: l[11] }
      }));
    }
  }
  return mapa;
}
let promessaSupabase = null;
function carregarScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src; script.onload = resolve; script.onerror = reject;
    document.head.appendChild(script);
  });
}
function obterClienteSupabase() {
  if (!promessaSupabase) {
    promessaSupabase = (async () => {
      await carregarScript('assets/supabase-config.js');
      const cfg = window.SUPABASE_CONFIG || {};
      if (!cfg.url || !cfg.anonKey) return null;
      await carregarScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2');
      return window.supabase ? window.supabase.createClient(cfg.url, cfg.anonKey) : null;
    })().catch(() => null);
  }
  return promessaSupabase;
}
function useClienteSupabase() {
  const [estado, setEstado] = useState({ cliente: null, pronto: false });
  useEffect(() => {
    let vivo = true;
    obterClienteSupabase().then(cliente => { if (vivo) setEstado({ cliente, pronto: true }); });
    return () => { vivo = false; };
  }, []);
  return estado;
}
function useBuscaDebounced(busca, espera = 150) {
  const [termo, setTermo] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setTermo(busca.trim().toLowerCase()), espera);
    return () => clearTimeout(timer);
  }, [busca]);
  return termo;
}

function PaginaRelacoes({ corpus, resumo }) {
  const [busca, setBusca] = useState('');
  const termo = useBuscaDebounced(busca);
  const [selecionado, setSelecionado] = useState(corpus[0]?.id);
  const [detalhe, setDetalhe] = useState(null);
  const [vizinhos, setVizinhos] = useState([]);
  const base = useMemo(() => corpus.find(i => i.id === selecionado) || corpus[0], [corpus, selecionado]);
  const anime = detalhe && detalhe.id === base?.id ? detalhe : base;
  useEffect(() => {
    if (!base) return;
    let vivo = true;
    Promise.all([carregarDetalhes([base.id]), carregarVizinhos([base.id])])
      .then(([detalhes, mapaVizinhos]) => {
        if (!vivo) return;
        setDetalhe(detalhes.get(base.id) || base);
        setVizinhos(mapaVizinhos[String(base.id)] || []);
      }).catch(() => { if (vivo) setVizinhos([]); });
    return () => { vivo = false; };
  }, [base?.id]);
  const resultados = useMemo(() => termo
    ? corpus.filter(i => i._busca.includes(termo)).slice(0, 8) : [], [corpus, termo]);
  const metricas = resumo.metricas || {};
  const validacao = metricas.validacao || {};
  return html`<div class="pilha">
    <${CabecalhoPagina} titulo="Relações entre animes"
      descricao="Escolha um anime e veja os 10 vizinhos mais parecidos no mapa TF-IDF, com os motivos de cada relação." />
    <${Kpis} itens=${[
      ['Animes no mapa', resumo.total],
      ['Vizinhos por anime', metricas.vizinhos_por_anime || 10],
      ['Cobertura', metricas.cobertura == null ? '-' : fmt(metricas.cobertura * 100, 0) + '%'],
      ['Similaridade média do top-10', fmt(metricas.similaridade_media_top_k, 3)],
      ['Recall@10', fmt(validacao.recall_top_k, 3)],
      ['Atributos do modelo', resumo.corpus?.atributos || '-']
    ]} />
    <section class="painel">
      <label class="campo campo-largo">Buscar anime
        <input class="busca" placeholder="Ex.: Cowboy Bebop" value=${busca}
          onInput=${e => setBusca(e.target.value)} /></label>
      ${termo && resultados.length === 0 && html`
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
        <p class="text-sm">Temas: ${(anime.tags || []).slice(0, 8).map(nomeTag).join(', ') || 'carregando...'}</p>
        <p class="nota-secao">Similaridade é o cosseno entre vetores TF-IDF ponderados por campo. Franquia pesa mais, depois gênero, estúdio e tema. Clique num vizinho para explorar a partir dele.</p>
      </section>
      <section class="painel">
        <h2>Vizinhos mais parecidos</h2>
        ${vizinhos.length === 0
          ? html`<p class="text-sm">Carregando vizinhos...</p>`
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

function pesoHistorico(entrada) {
  if (entrada.favorito) return 2;
  if (entrada.nota != null) return (entrada.nota - 60) / 20;
  return 0.3;
}

function nomeTag(tag) {
  if (Array.isArray(tag)) return tag[0];
  return typeof tag === 'string' ? tag : tag?.name;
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

function recomendarPorRelacoes(historico, vizinhosPorId, limite = 12) {
  const candidatos = new Map();
  const vistos = new Set(historico.map(item => item.id));
  const pontos = new Map();
  const motivos = new Map();
  for (const entrada of historico) {
    const peso = pesoHistorico(entrada);
    for (const vizinho of vizinhosPorId?.[String(entrada.id)] || []) {
      if (vistos.has(vizinho.id) || !vizinho.item) continue;
      candidatos.set(vizinho.id, vizinho.item);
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
      return [candidatos.get(id), Math.round(total * 100) / 100, fatores];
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

function PaginaRecomendacao({ corpus }) {
  const candidatos = corpus;
  const [favoritos, setFavoritos] = useState(() => new Set());
  const [assistidos, setAssistidos] = useState([]);
  const [usuario, setUsuario] = useState(null);
  const [busca, setBusca] = useState('');
  const { cliente } = useClienteSupabase();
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
  }, [cliente]);
  const historico = useMemo(() => historicoDoUsuario(candidatos, favoritos, assistidos), [candidatos, favoritos, assistidos]);
  const termo = useBuscaDebounced(busca);
  const populares = useMemo(() => (termo
    ? candidatos.filter(item => item._busca.includes(termo))
    : candidatos).slice(0, 24), [candidatos, termo]);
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
  const [recomendados, setRecomendados] = useState([]);
  useEffect(() => {
    if (historico.length === 0) {
      setRecomendados([...candidatos]
        .sort((a, b) => (b.average_score || 0) - (a.average_score || 0)).slice(0, 12)
        .map(c => [c, null, [['popular bem avaliado', 0]]]));
      return;
    }
    let vivo = true;
    carregarVizinhos(historico.map(item => item.id))
      .then(mapa => { if (vivo) setRecomendados(recomendarPorRelacoes(historico, mapa, 12)); })
      .catch(() => { if (vivo) setRecomendados([]); });
    return () => { vivo = false; };
  }, [historico]);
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

function PaginaPerfil({ corpus, resumo }) {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [usuario, setUsuario] = useState(null);
  const [mensagem, setMensagem] = useState('');
  const [favoritos, setFavoritos] = useState(() => new Set());
  const [assistidos, setAssistidos] = useState([]);
  const [busca, setBusca] = useState('');
  const { cliente, pronto } = useClienteSupabase();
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
  }, [cliente]);

  const termoBusca = useBuscaDebounced(busca);
  const [detalhes, setDetalhes] = useState(new Map());
  const [vizinhosPorId, setVizinhosPorId] = useState({});
  const idsChave = [...favoritos, ...assistidos.map(l => l.anime_id)].join(',');
  useEffect(() => {
    const ids = idsChave ? [...new Set(idsChave.split(',').map(Number))] : [];
    if (!ids.length) { setDetalhes(new Map()); setVizinhosPorId({}); return; }
    let vivo = true;
    Promise.all([carregarDetalhes(ids), carregarVizinhos(ids)])
      .then(([mapaDetalhes, mapaVizinhos]) => {
        if (!vivo) return;
        setDetalhes(mapaDetalhes); setVizinhosPorId(mapaVizinhos);
      }).catch(() => {});
    return () => { vivo = false; };
  }, [idsChave]);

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

  if (!pronto) return html`
    <section class="painel" aria-busy="true">
      <h2>Meu perfil</h2>
      <p class="text-sm">Carregando login...</p>
    </section>`;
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

  const historicoBase = historicoDoUsuario(corpus, favoritos, assistidos);
  const historico = historicoBase.map(item => ({ ...(detalhes.get(item.id) || item),
    favorito: item.favorito, assistido: item.assistido, nota: item.nota }));
  const idsHistorico = new Set(historico.map(item => item.id));
  const relacoesInternas = [];
  const paresVistos = new Set();
  for (const item of historico) {
    for (const vizinho of vizinhosPorId[String(item.id)] || []) {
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
  const recomendados = recomendarPorRelacoes(historico, vizinhosPorId, 12);
  const resultadosBusca = termoBusca
    ? corpus.filter(item => item._busca.includes(termoBusca)).slice(0, 12)
    : [];
  const notasUsuario = assistidos.map(linha => linha.nota).filter(nota => nota != null);
  const kpis = [
    ['Favoritos', favoritos.size],
    ['Assistidos', assistidos.length],
    ['No corpus', historico.length],
    ['Nota média sua', notasUsuario.length ? fmt(media(notasUsuario)) : '-'],
    ['Relações internas', relacoesInternas.length],
    ['Animes no corpus', resumo.total]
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
  const { cliente } = useClienteSupabase();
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
  }, [cliente]);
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
  const [resumo, setResumo] = useState(null);
  const [corpus, setCorpus] = useState(null);
  const [listas, setListas] = useState(null);
  const [previsao, setPrevisao] = useState(null);
  const [erro, setErro] = useState(null);
  const pagina = document.body.dataset.pagina || 'inicio';
  useEffect(() => {
    (async () => {
      try {
        const dadosResumo = await buscarFragmento('data/frag/resumo.json');
        setResumo(dadosResumo);
        if (pagina === 'catalogo') {
          const dados = await buscarFragmento('data/frag/catalogo.json');
          setListas(dados); setCorpus(decodificarLinhas(dados));
        } else if (['relacoes', 'para-voce', 'perfil'].includes(pagina)) {
          setCorpus(decodificarLinhas(await buscarFragmento('data/frag/busca.json')));
        } else if (pagina === 'tendencias') {
          try { setPrevisao(await buscarFragmento('data/previsao.json')); } catch (e) { /* opcional */ }
        }
      } catch (e) { setErro(String(e)); }
    })();
  }, [pagina]);
  if (erro) return html`<div class="painel">
    <p class="font-bold text-rosaforte">Nao consegui carregar os dados, Mateus-san ToT</p>
    <p class="text-sm mt-2">${erro}</p>
    <button class="mt-4 px-4 py-2 rounded-full bg-rosaforte text-white" onClick=${() => location.reload()}>Tentar de novo</button>
  </div>`;
  if (!resumo) return html`<div class="pilha" aria-busy="true">
    <p class="font-bold">Carregando, pyon pyon...</p>
    ${[1,2,3].map(() => html`<div class="esqueleto"></div>`)}
  </div>`;
  const snap = resumo.atual;
  const precisaCorpus = ['catalogo', 'relacoes', 'para-voce', 'perfil'].includes(pagina);
  return html`
    <header class="topo">
      <div class="marca">
        <h1>anime-season-ml <span>(♡ω♡)</span></h1>
        <p>Corpus, padrões, relações e seus gostos em anime, de 2005 até a próxima temporada.</p>
      </div>
      <p class="selo-corpus" title="Temporada atual e tamanho do corpus">
        ${rotuloTemporada(snap)} · ${snap.count} animes · ${resumo.temporadas} temporadas · ${resumo.total} no corpus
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
    ${precisaCorpus && !corpus && html`<div class="pilha" aria-busy="true">
      <p class="font-bold">Carregando dados desta página, pyon pyon...</p>
      ${[1,2].map(() => html`<div class="esqueleto"></div>`)}
    </div>`}
    ${pagina === 'inicio' && html`<${PaginaInicio} resumo=${resumo} />`}
    ${pagina === 'catalogo' && corpus && html`<${PaginaCatalogo} corpus=${corpus} listas=${listas} />`}
    ${pagina === 'temporadas' && html`<${PaginaTemporadas} resumo=${resumo} />`}
    ${pagina === 'estudios' && html`<${PaginaEstudios} resumo=${resumo} rotuloAtual=${rotuloTemporada(snap)} />`}
    ${pagina === 'generos' && html`<${PaginaGeneros} resumo=${resumo} rotuloAtual=${rotuloTemporada(snap)} />`}
    ${pagina === 'tendencias' && html`<${PaginaTendencias} resumo=${resumo} previsao=${previsao} />`}
    ${pagina === 'relacoes' && corpus && html`<${PaginaRelacoes} corpus=${corpus} resumo=${resumo} />`}
    ${pagina === 'para-voce' && corpus && html`<${PaginaRecomendacao} corpus=${corpus} />`}
    ${pagina === 'perfil' && corpus && html`<${PaginaPerfil} corpus=${corpus} resumo=${resumo} />`}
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
