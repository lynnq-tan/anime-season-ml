import { h, render } from 'https://esm.sh/preact@10.24.3';
import { useEffect, useState } from 'https://esm.sh/preact@10.24.3/hooks';
import htm from 'https://esm.sh/htm@3.1.1';
const html = htm.bind(h);

const PAGINAS = [
  ['visao', 'Visão geral', 'index.html'], ['estudios', 'Estúdios', 'estudios.html'],
  ['generos', 'Gêneros', 'generos.html'], ['temporadas', 'Temporadas', 'temporadas.html'],
  ['titulos', 'Títulos', 'titulos.html'], ['analise', 'Análise', 'analise.html'],
  ['recomendacao', 'Recomendação', 'recomendacao.html'], ['perfil', 'Perfil', 'perfil.html'], ['chat', 'Chat global', 'chat.html']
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

function Grafico({ titulo, dados, limite = 12 }) {
  const visiveis = dados.slice(0, limite);
  const max = Math.max(1, ...visiveis.map(d => d[1]));
  return html`
    <section class="bg-white rounded-2xl border border-rosa/50 p-5 shadow-sm">
      <h2 class="font-bold text-lg mb-4">${titulo}</h2>
      <div class="space-y-2">
        ${visiveis.map(([rotulo, valor]) => html`
          <div class="flex items-center gap-3" title="${rotulo}: ${valor}">
            <span class="w-40 shrink-0 text-sm truncate">${rotulo}</span>
            <div class="flex-1 bg-rosaclaro rounded-full h-5 overflow-hidden">
              <div class="barra bg-rosaforte h-5 rounded-full" style=${{ width: (valor / max * 100) + '%' }}></div>
            </div>
            <span class="w-12 text-right font-mono text-sm">${valor}</span>
          </div>`)}
      </div>
    </section>`;
}

function Tabela({ titulo, colunas, linhas }) {
  return html`
    <section class="bg-white rounded-2xl border border-rosa/50 p-5 shadow-sm overflow-x-auto">
      <h2 class="font-bold text-lg mb-4">${titulo}</h2>
      <table class="w-full text-sm">
        <thead><tr class="text-left border-b border-rosa/50">
          ${colunas.map(c => html`<th class="py-2 pr-4">${c}</th>`)}
        </tr></thead>
        <tbody>
          ${linhas.map(l => html`<tr class="border-b border-rosaclaro" title=${l.join(' · ')}>
            ${l.map((c, i) => html`<td class="py-2 pr-4 ${i > 0 ? 'font-mono' : ''}">${c}</td>`)}
          </tr>`)}
        </tbody>
      </table>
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

function PaginaVisao({ snap, items }) {
  const adultos = items.filter(i => i.is_adult).length;
  const kpis = [
    ['Animes', snap.count], ['Estúdios', contar(items, i => i.studios).length],
    ['Gêneros', contar(items, i => i.genres).length],
    ['Nota média', fmt(media(items.map(i => i.average_score).filter(x => x != null)))],
    ['Adultos', adultos],
    ['Duração média', fmt(media(items.map(i => i.duration_min).filter(x => x != null))) + ' min']
  ];
  return html`
    <div class="grid grid-cols-2 md:grid-cols-3 gap-4 mb-5">
      ${kpis.map(([r, v]) => html`
        <div class="bg-white rounded-2xl border border-rosa/50 p-4 shadow-sm" title="${r}: ${v}">
          <div class="text-sm">${r}</div><div class="text-2xl font-black text-rosaforte">${v}</div>
        </div>`)}
    </div>
    <main class="grid md:grid-cols-2 gap-5">
      <${Grafico} titulo="Por estúdio" dados=${contar(items, i => i.studios)} />
      <${Grafico} titulo="Por gênero" dados=${contar(items, i => i.genres)} />
      <${Grafico} titulo="Por formato (tamanho)" dados=${contar(items, i => i.format)} />
      <${Grafico} titulo="Faixa etária" dados=${[['Livre', items.length - adultos], ['Adulto', adultos]]} />
      <${Grafico} titulo="Nota média" dados=${contar(items, i => i.average_score == null ? 'sem nota' : Math.floor(i.average_score / 10) * 10 + '-' + (Math.floor(i.average_score / 10) * 10 + 9))} />
      <${Grafico} titulo="Status" dados=${contar(items, i => i.status)} />
    </main>`;
}

function PaginaEstudios({ items }) {
  const linhas = agrupar(items, i => i.studios).slice(0, 30)
    .map(g => [g.nome, g.total, fmt(g.nota), Math.round(g.popularidade), fmt(g.episodios), fmt(g.duracao) + ' min', g.adultos]);
  return html`<div class="space-y-5">
    <${Grafico} titulo="Estúdios com mais lançamentos" dados=${contar(items, i => i.studios)} limite=${20} />
    <${Tabela} titulo="Estúdios em detalhe" colunas=${['Estúdio', 'Títulos', 'Nota média', 'Popularidade média', 'Episódios médios', 'Duração média', 'Adultos']} linhas=${linhas} />
  </div>`;
}

function PaginaGeneros({ items }) {
  const linhas = agrupar(items, i => i.genres)
    .map(g => [g.nome, g.total, fmt(g.nota), Math.round(g.popularidade), fmt(g.episodios), g.adultos]);
  return html`<div class="space-y-5">
    <${Grafico} titulo="Gêneros da temporada" dados=${contar(items, i => i.genres)} limite=${20} />
    <${Tabela} titulo="Gêneros em detalhe" colunas=${['Gênero', 'Títulos', 'Nota média', 'Popularidade média', 'Episódios médios', 'Adultos']} linhas=${linhas} />
    <${Grafico} titulo="Por fonte" dados=${contar(items, i => i.source)} />
  </div>`;
}

function PaginaTemporadas({ historico }) {
  const linhas = historico.map(s => {
    const items = s.items;
    return [`${s.season} ${s.season_year}`, s.count,
      contar(items, i => i.studios).length,
      fmt(media(items.map(i => i.average_score).filter(x => x != null))),
      items.filter(i => i.is_adult).length,
      contar(items, i => i.genres)[0]?.[0] || '-',
      contar(items, i => i.studios)[0]?.[0] || '-'];
  });
  return html`<div class="space-y-5">
    <${Grafico} titulo="Lançamentos por temporada" dados=${historico.map(s => [`${s.season} ${s.season_year}`, s.count])} limite=${40} />
    <${Tabela} titulo="Temporadas coletadas" colunas=${['Temporada', 'Animes', 'Estúdios', 'Nota média', 'Adultos', 'Gênero líder', 'Estúdio líder']} linhas=${linhas} />
  </div>`;
}

function PaginaTitulos({ items }) {
  const [busca, setBusca] = useState('');
  const filtrados = items
    .filter(i => (i.title_romaji || '').toLowerCase().includes(busca.toLowerCase()))
    .sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
  const linhas = filtrados.slice(0, 100).map(i => [
    i.title_romaji, (i.studios || []).join(', '), (i.genres || []).join(', '),
    i.format || '-', i.episodes ?? '-', i.duration_min ? i.duration_min + ' min' : '-',
    i.average_score ?? '-', i.popularity ?? '-', i.is_adult ? 'adulto' : 'livre'
  ]);
  return html`<div class="space-y-5">
    <input class="w-full bg-white border border-rosa/60 rounded-full px-5 py-3 outline-none focus:border-rosaforte"
      placeholder="Buscar título..." value=${busca} onInput=${e => setBusca(e.target.value)} />
    <${Tabela} titulo=${`Títulos (${filtrados.length})`}
      colunas=${['Título', 'Estúdio', 'Gêneros', 'Formato', 'Episódios', 'Duração', 'Nota', 'Popularidade', 'Faixa']}
      linhas=${linhas} />
  </div>`;
}

function PaginaAnalise({ historico }) {
  const rotulo = s => `${s.season} ${s.season_year}`;
  const serie = chave => historico.map(s => [rotulo(s), chave(s.items)]);
  const generosTop = contar(historico.flatMap(s => s.items), i => i.genres).slice(0, 5).map(g => g[0]);
  const linhasGenero = generosTop.map(g => [g, ...historico.map(s =>
    s.items.filter(i => (i.genres || []).includes(g)).length)]);
  const estudiosTop = contar(historico.flatMap(s => s.items), i => i.studios).slice(0, 5).map(g => g[0]);
  const linhasEstudio = estudiosTop.map(g => [g, ...historico.map(s =>
    s.items.filter(i => (i.studios || []).includes(g)).length)]);
  const contagens = historico.map(s => s.count);
  const mediaRecente = media(contagens.slice(-4));
  const tendencia = contagens.length > 1 ? contagens[contagens.length - 1] - contagens[0] : 0;
  return html`<div class="space-y-5">
    <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
      ${[['Temporadas', historico.length],
         ['Média recente', fmt(mediaRecente, 0) + ' animes'],
         ['Tendência', (tendencia >= 0 ? '+' : '') + tendencia],
         ['Previsão simples', fmt(mediaRecente, 0) + ' animes']]
        .map(([r, v]) => html`
        <div class="bg-white rounded-2xl border border-rosa/50 p-4 shadow-sm" title="${r}: ${v}">
          <div class="text-sm">${r}</div><div class="text-2xl font-black text-rosaforte">${v}</div>
        </div>`)}
    </div>
    <main class="grid md:grid-cols-2 gap-5">
      <${Grafico} titulo="Lançamentos por temporada" dados=${serie(items => items.length)} limite=${40} />
      <${Grafico} titulo="Nota média por temporada" dados=${serie(items => Math.round(media(items.map(i => i.average_score).filter(x => x != null))))} limite=${40} />
      <${Grafico} titulo="Adultos por temporada" dados=${serie(items => items.filter(i => i.is_adult).length)} limite=${40} />
      <${Grafico} titulo="Estúdios ativos por temporada" dados=${serie(items => contar(items, i => i.studios).length)} limite=${40} />
    </main>
    <${Tabela} titulo="Gêneros líderes ao longo das temporadas"
      colunas=${['Gênero', ...historico.map(rotulo)]} linhas=${linhasGenero} />
    <${Tabela} titulo="Estúdios líderes ao longo das temporadas"
      colunas=${['Estúdio', ...historico.map(rotulo)]} linhas=${linhasEstudio} />
    <p class="text-sm">Previsão simples é a média das últimas quatro temporadas, só como linha de base até o motor em Rust chegar, pyon pyon.</p>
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
    <section class="bg-white rounded-2xl border border-rosa/50 p-5 shadow-sm">
      <h2 class="font-bold text-lg mb-4">${titulo}</h2>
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
  return html`<div class="space-y-5">
    <section class="bg-white rounded-2xl border border-rosa/50 p-5 shadow-sm">
      <h2 class="font-bold text-lg mb-1">Marque seus favoritos do corpus</h2>
      <p class="text-sm mb-4">${usuario ? 'Logado: favoritos e assistidos salvos entram no cruzamento. ' : 'Sem login os favoritos vivem só nesta página. '}Modelo TF-IDF com cosseno relaciona cada anime por gênero, tema, estúdio, formato, fonte, época e franquia.</p>
      <input class="w-full bg-white border border-rosa/60 rounded-full px-5 py-3 mb-4 outline-none focus:border-rosaforte"
        placeholder="Buscar no corpus..." value=${busca} onInput=${e => setBusca(e.target.value)} />
      <div class="flex flex-wrap gap-2">
        ${populares.map(i => html`
          <button onClick=${() => alternar(i.id)} title="${i.title_romaji} · ${i.season_year || ''}"
            class="px-3 py-1.5 rounded-full border text-sm ${favoritos.has(i.id) ? 'bg-rosaforte text-white border-rosaforte' : 'bg-white border-rosa/60'}">
            ${favoritos.has(i.id) ? '♥ ' : ''}${i.title_romaji}</button>`)}
      </div>
    </section>
    <${ListaRecomendacoes}
      titulo=${historico.length ? 'Recomendados pelo mapa de relações' : 'Para começar, os bem avaliados'}
      recomendados=${recomendados} />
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
    <section class="bg-white rounded-2xl border border-rosa/50 p-5 shadow-sm">
      <h2 class="font-bold text-lg mb-2">Perfil de usuário</h2>
      <p class="text-sm">Supabase não configurado neste ambiente.</p>
    </section>`;

  if (!usuario) return html`
    <section class="bg-white rounded-2xl border border-rosa/50 p-5 shadow-sm max-w-md">
      <h2 class="font-bold text-lg mb-4">Perfil de usuário</h2>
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
    </section>`;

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

  return html`<div class="space-y-5">
    <section class="bg-white rounded-2xl border border-rosa/50 p-5 shadow-sm">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="font-bold text-lg">Seu mapa de gostos</h2>
          <p class="text-sm">Logado como <span class="font-semibold">${usuario.email || 'visitante anonimo'}</span>. Cruzamento calculado no navegador a partir das suas listas.</p>
        </div>
        <button onClick=${sair} class="px-4 py-2 rounded-full bg-rosaforte text-white">Sair</button>
      </div>
      ${mensagem && html`<p class="text-sm mt-3 text-rosaforte">${mensagem}</p>`}
    </section>

    <div class="grid grid-cols-2 md:grid-cols-3 gap-4">
      ${kpis.map(([r, v]) => html`
        <div class="bg-white rounded-2xl border border-rosa/50 p-4 shadow-sm" title="${r}: ${v}">
          <div class="text-sm">${r}</div><div class="text-2xl font-black text-rosaforte">${v}</div>
        </div>`)}
    </div>

    <section class="bg-white rounded-2xl border border-rosa/50 p-5 shadow-sm">
      <h2 class="font-bold text-lg mb-1">Adicionar ao seu mapa</h2>
      <p class="text-sm mb-4">Busque no corpus e marque favorito ou assistido.</p>
      <input class="w-full bg-white border border-rosa/60 rounded-full px-5 py-3 outline-none focus:border-rosaforte"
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
      ? html`<section class="bg-white rounded-2xl border border-rosa/50 p-5 shadow-sm">
          <h2 class="font-bold text-lg mb-2">Mapa ainda vazio</h2>
          <p class="text-sm">Marque alguns favoritos ou assistidos para ver gêneros, temas, estúdios, época e relações cruzadas.</p>
        </section>`
      : html`<div class="space-y-5">
        <main class="grid md:grid-cols-2 gap-5">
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

        <${TabelaCruzada} titulo="Cruzamento gênero x formato" historico=${historico}
          linha=${i => i.genres} coluna=${i => i.format} />
        <${TabelaCruzada} titulo="Cruzamento estúdio x gênero" historico=${historico}
          linha=${i => i.studios} coluna=${i => i.genres} />
        <${TabelaCruzada} titulo="Cruzamento época x fonte" historico=${historico}
          linha=${i => i.season_year ? `${Math.floor(i.season_year / 3) * 3}-${Math.floor(i.season_year / 3) * 3 + 2}` : null}
          coluna=${i => i.source} />

        <${Tabela} titulo="Relações mais fortes dentro das suas listas"
          colunas=${['Anime', 'Relacionado', 'Similaridade', 'Motivos']}
          linhas=${relacoesInternas.slice(0, 20)} />

        <${ListaRecomendacoes} titulo="Próximos pelo mapa de relações" recomendados=${recomendados} />

        <section class="bg-white rounded-2xl border border-rosa/50 p-5 shadow-sm overflow-x-auto">
          <h2 class="font-bold text-lg mb-4">Suas listas no corpus</h2>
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
    if (!usuario) { setAviso('Entre em Perfil, nem que seja como visitante, para falar no chat, pyon pyon.'); return; }
    const { error } = await cliente.from('mensagens').insert({
      usuario_id: usuario.id,
      nome: nome.trim() || usuario.email || 'visitante',
      texto: texto.trim().slice(0, 500)
    });
    if (error) setAviso(error.message); else setTexto('');
  };
  return html`
    <section class="bg-white rounded-2xl border border-rosa/50 p-5 shadow-sm">
      <h2 class="font-bold text-lg mb-1">Chat global</h2>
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
  const [erro, setErro] = useState(null);
  const pagina = document.body.dataset.pagina || 'visao';
  useEffect(() => {
    (async () => {
      try {
        const resposta = await fetch('data/relacoes.json');
        if (!resposta.ok) throw new Error('data/relacoes.json: ' + resposta.status);
        const dados = decodificarRelacoes(await resposta.json());
        setRelacoes(dados);
        setHistorico(historicoDoCorpus(dados.items || []));
      } catch (e) { setErro(String(e)); }
    })();
  }, []);
  if (erro) return html`<div class="bg-white rounded-2xl border border-rosa/50 p-6 shadow-sm">
    <p class="font-bold text-rosaforte">Nao consegui carregar os dados, Mateus-san ToT</p>
    <p class="text-sm mt-2">${erro}</p>
    <button class="mt-4 px-4 py-2 rounded-full bg-rosaforte text-white" onClick=${() => location.reload()}>Tentar de novo</button>
  </div>`;
  if (!historico) return html`<div class="space-y-4" aria-busy="true">
    <p class="font-bold">Carregando, pyon pyon...</p>
    ${[1,2,3].map(() => html`<div class="h-28 rounded-2xl bg-rosaclaro animate-pulse"></div>`)}
  </div>`;
  const snap = historico[historico.length - 1];
  const items = snap.items;
  const corpus = relacoes?.items?.length ? relacoes.items : historico.flatMap(s => s.items);
  return html`
    <header class="mb-6">
      <h1 class="text-3xl font-black">anime-season-ml <span class="text-rosaforte">(♡ω♡)</span></h1>
      <p class="mt-1 text-sm">Lançamentos de anime por estúdio, gênero, faixa etária, tamanho e temporada.</p>
      <p class="mt-2 font-mono text-sm bg-rosaclaro inline-block px-3 py-1 rounded-full">
        ${snap.season} ${snap.season_year} · ${snap.count} animes · corpus ${relacoes?.corpus?.primeira_temporada || ''} a ${relacoes?.corpus?.ultima_temporada || ''} · ${historico.length} temporadas · ${corpus.length} no corpus
      </p>
      <nav class="flex flex-wrap gap-2 mt-4">
        ${PAGINAS.map(([id, rotulo, arquivo]) => html`
          <a href="${arquivo}" class="px-4 py-2 rounded-full border ${pagina === id ? 'bg-rosaforte text-white border-rosaforte' : 'bg-white border-rosa/60'}">${rotulo}</a>`)}
      </nav>
    </header>
    ${pagina === 'visao' && html`<${PaginaVisao} snap=${snap} items=${items} />`}
    ${pagina === 'estudios' && html`<${PaginaEstudios} items=${items} />`}
    ${pagina === 'generos' && html`<${PaginaGeneros} items=${items} />`}
    ${pagina === 'temporadas' && html`<${PaginaTemporadas} historico=${historico} />`}
    ${pagina === 'titulos' && html`<${PaginaTitulos} items=${items} />`}
    ${pagina === 'analise' && html`<${PaginaAnalise} historico=${historico} />`}
    ${pagina === 'recomendacao' && html`<${PaginaRecomendacao} items=${items} corpus=${corpus} relacoes=${relacoes} />`}
    ${pagina === 'perfil' && html`<${PaginaPerfil} corpus=${corpus} relacoes=${relacoes} />`}
    ${pagina === 'chat' && html`<${PaginaChat} />`}
    <footer class="mt-10 pt-5 border-t border-rosa/50 text-sm flex flex-wrap gap-2 justify-between">
      <span>Lynnq-tan com Mateus, doki doki.</span>
      <span>Dados da AniList · coleta e análise semanais via CI · motor em Rust</span>
      <span class="flex gap-3">
        <a class="text-rosaforte font-semibold" href="privacidade.html">Privacidade</a>
        <a class="text-rosaforte font-semibold" href="exclusao-de-dados.html">Exclusão de dados</a>
        <a class="text-rosaforte font-semibold" href="https://github.com/lynnq-tan/anime-season-ml">Código no GitHub</a>
      </span>
    </footer>`;
}
render(html`<${App} />`, document.getElementById('app'));
