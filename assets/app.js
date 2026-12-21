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
    <${Grafico} titulo="Lançamentos por temporada" dados=${historico.map(s => [`${s.season} ${s.season_year}`, s.count])} limite=${20} />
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
      <${Grafico} titulo="Lançamentos por temporada" dados=${serie(items => items.length)} limite=${20} />
      <${Grafico} titulo="Nota média por temporada" dados=${serie(items => Math.round(media(items.map(i => i.average_score).filter(x => x != null))))} limite=${20} />
      <${Grafico} titulo="Adultos por temporada" dados=${serie(items => items.filter(i => i.is_adult).length)} limite=${20} />
      <${Grafico} titulo="Estúdios ativos por temporada" dados=${serie(items => contar(items, i => i.studios).length)} limite=${20} />
    </main>
    <${Tabela} titulo="Gêneros líderes ao longo das temporadas"
      colunas=${['Gênero', ...historico.map(rotulo)]} linhas=${linhasGenero} />
    <${Tabela} titulo="Estúdios líderes ao longo das temporadas"
      colunas=${['Estúdio', ...historico.map(rotulo)]} linhas=${linhasEstudio} />
    <p class="text-sm">Previsão simples é a média das últimas quatro temporadas, só como linha de base até o motor em Rust chegar, pyon pyon.</p>
  </div>`;
}

function PaginaRecomendacao({ items }) {
  const [favoritos, setFavoritos] = useState(() => new Set());
  const [usuario, setUsuario] = useState(null);
  const cfg = window.SUPABASE_CONFIG || {};
  const cliente = cfg.url && cfg.anonKey && window.supabase
    ? window.supabase.createClient(cfg.url, cfg.anonKey) : null;
  useEffect(() => {
    if (!cliente) return;
    (async () => {
      const { data } = await cliente.auth.getSession();
      const user = data.session?.user || null;
      setUsuario(user);
      if (user) {
        const { data: linhas } = await cliente.from('favoritos').select('anime_id');
        if (linhas) setFavoritos(new Set(linhas.map(l => l.anime_id)));
      }
    })();
  }, []);
  const populares = [...items].sort((a, b) => (b.popularity || 0) - (a.popularity || 0)).slice(0, 24);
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
  const pesos = { genres: new Map(), studios: new Map(), format: new Map(), source: new Map() };
  for (const item of items.filter(i => favoritos.has(i.id))) {
    for (const campo of ['genres', 'studios'])
      for (const v of item[campo] || []) pesos[campo].set(v, (pesos[campo].get(v) || 0) + 2);
    for (const campo of ['format', 'source'])
      if (item[campo]) pesos[campo].set(item[campo], (pesos[campo].get(item[campo]) || 0) + 2);
  }
  const pontuar = c => {
    let total = 0; const fatores = [];
    for (const campo of ['genres', 'studios'])
      for (const v of c[campo] || []) { const p = pesos[campo].get(v) || 0; if (p) { total += p; fatores.push([v, p]); } }
    for (const campo of ['format', 'source']) {
      const p = c[campo] ? pesos[campo].get(c[campo]) || 0 : 0;
      if (p) { total += p; fatores.push([c[campo], p]); }
    }
    return [total, fatores.sort((a, b) => b[1] - a[1]).slice(0, 3)];
  };
  const recomendados = favoritos.size === 0
    ? [...items].sort((a, b) => (b.average_score || 0) - (a.average_score || 0)).slice(0, 10)
        .map(c => [c, null, [['popular bem avaliado', 0]]])
    : items.filter(c => !favoritos.has(c.id)).map(c => [c, ...pontuar(c)])
        .sort((a, b) => b[1] - a[1]).slice(0, 10);
  return html`<div class="space-y-5">
    <section class="bg-white rounded-2xl border border-rosa/50 p-5 shadow-sm">
      <h2 class="font-bold text-lg mb-1">Marque seus favoritos da temporada</h2>
      <p class="text-sm mb-4">${usuario ? 'Logado: seus favoritos ficam salvos na sua conta, separados dos outros usuários. ' : 'Sem login os favoritos vivem só nesta página; entre em Perfil para salvar na conta. '}O perfil de gosto aprende gênero, estúdio, formato e fonte dos favoritos e ranqueia o resto, com o porquê de cada recomendação.</p>
      <div class="flex flex-wrap gap-2">
        ${populares.map(i => html`
          <button onClick=${() => alternar(i.id)} title="${i.title_romaji}"
            class="px-3 py-1.5 rounded-full border text-sm ${favoritos.has(i.id) ? 'bg-rosaforte text-white border-rosaforte' : 'bg-white border-rosa/60'}">
            ${favoritos.has(i.id) ? '♥ ' : ''}${i.title_romaji}</button>`)}
      </div>
    </section>
    <section class="bg-white rounded-2xl border border-rosa/50 p-5 shadow-sm">
      <h2 class="font-bold text-lg mb-4">${favoritos.size ? 'Recomendados para você' : 'Para começar, os bem avaliados'}</h2>
      <ol class="space-y-3">
        ${recomendados.map(([c, pontos, fatores], idx) => html`
          <li class="flex items-baseline gap-3" title="${c.title_romaji}: ${pontos == null ? 'cold start' : pontos + ' pontos'}">
            <span class="font-black text-rosaforte w-6">${idx + 1}</span>
            <span class="flex-1"><span class="font-semibold">${c.title_romaji}</span>
              <span class="block text-sm">${(c.studios || []).join(', ')} · ${(c.genres || []).join(', ')}</span>
              <span class="block text-sm text-rosaforte">${fatores.map(([f, p]) => p ? `${f} +${p}` : f).join(' · ')}</span>
            </span>
            <span class="font-mono text-sm">${pontos == null ? (c.average_score ?? '-') : pontos}</span>
          </li>`)}
      </ol>
    </section>
  </div>`;
}

function PaginaPerfil() {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [usuario, setUsuario] = useState(null);
  const [mensagem, setMensagem] = useState('');
  const cfg = window.SUPABASE_CONFIG || {};
  const configurado = Boolean(cfg.url && cfg.anonKey);
  const cliente = configurado && window.supabase
    ? window.supabase.createClient(cfg.url, cfg.anonKey) : null;
  useEffect(() => {
    if (!cliente) return;
    cliente.auth.getSession().then(({ data }) => setUsuario(data.session?.user || null));
  }, []);
  const agir = async (acao) => {
    if (!cliente) return;
    const { data, error } = acao === 'entrar'
      ? await cliente.auth.signInWithPassword({ email, password: senha })
      : await cliente.auth.signUp({ email, password: senha });
    if (error) setMensagem(error.message);
    else { setUsuario(data.user); setMensagem(acao === 'entrar' ? 'Entrou, pyon pyon!' : 'Conta criada, confira o e-mail, doki doki.'); }
  };
  const sair = async () => { await cliente.auth.signOut(); setUsuario(null); };
  const entrarAnonimo = async () => {
    if (!cliente) return;
    const { data, error } = await cliente.auth.signInAnonymously();
    if (error) setMensagem('Login anonimo ainda nao ativado no Supabase: ' + error.message);
    else { setUsuario(data.user); setMensagem('Entrou como visitante, pyon pyon! Favoritos salvos nesta conta anonima.'); }
  };
  const entrarCom = async (provedor) => {
    if (!cliente) return;
    const { error } = await cliente.auth.signInWithOAuth({
      provider: provedor,
      options: { redirectTo: location.origin + location.pathname }
    });
    if (error) setMensagem(error.message);
  };
  if (!configurado) return html`
    <section class="bg-white rounded-2xl border border-rosa/50 p-5 shadow-sm">
      <h2 class="font-bold text-lg mb-2">Perfil de usuário</h2>
      <p class="text-sm">A estrutura de contas está pronta: Supabase Auth com Row Level Security separando favoritos e assistidos por usuário. Falta só o Mateus abrir o projeto no Supabase e a Lynnq-tan ligar a URL e a chave pública em assets/supabase-config.js, kaki kaki.</p>
    </section>`;
  return html`
    <section class="bg-white rounded-2xl border border-rosa/50 p-5 shadow-sm max-w-md">
      <h2 class="font-bold text-lg mb-4">Perfil de usuário</h2>
      ${usuario ? html`
        <p class="text-sm mb-4">Logado como <span class="font-semibold">${usuario.email || 'visitante anonimo'}</span>, doki doki. Seus favoritos e assistidos ficam separados dos outros usuários por Row Level Security.</p>
        <button onClick=${sair} class="px-4 py-2 rounded-full bg-rosaforte text-white">Sair</button>`
      : html`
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
        </div>`}
      ${mensagem && html`<p class="text-sm mt-4 text-rosaforte">${mensagem}</p>`}
    </section>`;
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
  const [erro, setErro] = useState(null);
  const pagina = document.body.dataset.pagina || 'visao';
  useEffect(() => {
    (async () => {
      try {
        const lista = await (await fetch('https://api.github.com/repos/lynnq-tan/anime-season-ml/contents/data')).json();
        const jsons = lista.filter(f => /^(winter|spring|summer|fall)-\d{4}\.json$/.test(f.name))
          .sort((a, b) => a.name.localeCompare(b.name));
        const snaps = await Promise.all(jsons.map(async f => await (await fetch(f.download_url)).json()));
        const ordem = { WINTER: 0, SPRING: 1, SUMMER: 2, FALL: 3 };
        snaps.sort((a, b) => a.season_year - b.season_year || ordem[a.season] - ordem[b.season]);
        setHistorico(snaps);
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
  return html`
    <header class="mb-6">
      <h1 class="text-3xl font-black">anime-season-ml <span class="text-rosaforte">(♡ω♡)</span></h1>
      <p class="mt-1 text-sm">Lançamentos de anime por estúdio, gênero, faixa etária, tamanho e temporada.</p>
      <p class="mt-2 font-mono text-sm bg-rosaclaro inline-block px-3 py-1 rounded-full">
        ${snap.season} ${snap.season_year} · ${snap.count} animes · coleta ${snap.collected_at} · ${historico.length} temporadas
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
    ${pagina === 'recomendacao' && html`<${PaginaRecomendacao} items=${items} />`}
    ${pagina === 'perfil' && html`<${PaginaPerfil} />`}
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
