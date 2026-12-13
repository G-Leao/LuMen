/* ==========================================================================
   LUMEN app — roteador por hash, catálogo, página de animação, favoritos.
   Rotas (somente "#nome", compatível com ambientes embutidos):
     (vazio) | #home · #anim-<id> · #favorites · #playground
   ========================================================================== */
(function () {
  'use strict';
  const { h, icon, store, copy, download, toast, highlight, buildStandalone, buildImpl, createControls } = U;
  const A = LAB.animations;
  const viewEl = document.getElementById('view');
  const FAMILY = { '2d': 'Canvas 2D', webgl: 'WebGL2', dom: 'CSS / DOM' };
  const LEVEL_TEXT = [
    'Poucos conceitos e uma única técnica. Ótimo ponto de partida.',
    'Exige familiaridade com a API e com um laço de animação.',
    'Combina várias técnicas e estruturas de dados.',
    'Matemática e otimização não triviais: grades espaciais, integradores, shaders.',
    'Pipeline gráfico completo ou simulação inteira na GPU.',
  ];
  const embedded = (() => { try { return window.self !== window.top; } catch (_) { return true; } })();
  const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canHover = () => matchMedia('(hover: hover)').matches;
  const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const errText = (e) => (e && e.message) || String(e);

  /* ------------------------------------------------------------------ favoritos */
  const favs = new Set(store.get('favs', []));
  const favHooks = new Set();
  function paintFavs() {
    document.querySelectorAll('[data-fav]').forEach((b) => {
      const on = favs.has(b.dataset.fav);
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    document.querySelectorAll('[data-favcount]').forEach((c) => { c.textContent = favs.size ? String(favs.size) : ''; c.hidden = !favs.size; });
  }
  function toggleFav(id) {
    if (favs.has(id)) favs.delete(id); else favs.add(id);
    U.haptic(favs.has(id) ? 14 : 8);
    store.set('favs', [...favs]);
    paintFavs();
    favHooks.forEach((fn) => fn(id));
  }
  function favButton(id) {
    return h('button', {
      class: 'fav', type: 'button', 'data-fav': id, 'aria-pressed': 'false', 'aria-label': 'Favoritar', title: 'Favoritar',
      html: icon('heart', 18),
      onclick: (e) => { e.preventDefault(); e.stopPropagation(); toggleFav(id); },
    });
  }

  /* ------------------------------------------------------------------ montagem de animações */
  function mount(def, host, P, extra) {
    let stage;
    try { stage = CORE.createStage(host, Object.assign({}, def.stage, extra)); } catch (e) { return { error: e }; }
    try { def.run(stage, P, CORE); } catch (e) { try { stage.destroy(); } catch (_) { /* ignore */ } return { error: e }; }
    return { stage };
  }

  /* ------------------------------------------------------------------ pôsteres (miniaturas) */
  const posterRoot = h('div', { class: 'poster-root', 'aria-hidden': 'true' });
  document.body.append(posterRoot);
  const posterCache = new Map();
  let posterChain = Promise.resolve();

  function renderPoster(def) {
    const host = h('div', { class: 'poster-host' });
    posterRoot.append(host);
    try {
      const r = mount(def, host, LAB.defaults(def), { startPaused: true, poster: true, maxDpr: 1.5 });
      if (r.error) return { error: r.error };
      const st = r.stage, cfg = def.poster || { frames: 30, dt: 1 / 30 };
      if (cfg.t) st.t = cfg.t;
      for (let i = 0; i < cfg.frames && !st.error; i++) st.tick(cfg.dt);
      if (st.error) { const er = st.error; st.destroy(); return { error: er }; }
      const url = st.capture('image/jpeg', 0.88);
      st.destroy();
      return { url };
    } catch (e) { return { error: e }; } finally { host.remove(); }
  }
  function getPoster(def) {
    if (posterCache.has(def.id)) return posterCache.get(def.id);
    const job = posterChain.then(() => new Promise((res) => setTimeout(() => res(renderPoster(def)), 30)));
    posterChain = job.catch(() => {});
    posterCache.set(def.id, job);
    return job;
  }

  /* ------------------------------------------------------------------ componentes */
  const diffMeter = (level, big) => h('span', { class: 'diff' + (big ? ' big' : ''), title: 'Dificuldade: ' + LAB.levels[level - 1], 'data-l': level },
    [1, 2, 3, 4, 5].map((i) => h('i', { class: i <= level ? 'on' : '' })),
    h('b', {}, LAB.levels[level - 1]));

  let hover = null; // miniatura ao vivo (uma por vez)
  function killHover() {
    if (!hover) return;
    const hv = hover; hover = null;
    try { hv.stage.destroy(); } catch (_) { /* ignore */ }
    hv.host.classList.remove('on');
    setTimeout(() => hv.host.remove(), 250);
  }

  function ticker() {
    const words = ['WebGL', 'GLSL', 'Canvas 2D', 'Verlet', 'Navier-Stokes', 'N-body', 'Ray marching', 'Perlin noise', 'Instancing', 'CSS @property', 'SVG', 'ScrollTrigger-like', 'Boids', 'Reação-difusão'];
    const row = () => h('span', { class: 'tk-row' }, ...words.map((w) => h('span', { class: 'tk-i' }, w)));
    return h('div', { class: 'ticker', 'aria-hidden': 'true' }, h('div', { class: 'tk-track' }, row(), row()));
  }

  function card(def, ctx, i) {
    const cat = LAB.categories[def.category];
    const thumb = h('div', { class: 'thumb loading' });
    const el = h('article', { class: 'card', style: { '--hue': cat.hue, '--i': Math.min(i, 14) } },
      h('div', { class: 'thumb-wrap' }, thumb,
        h('span', { class: 'chip cat' }, cat.label),
        favButton(def.id)),
      h('div', { class: 'card-body' },
        h('h3', {}, h('a', { class: 'card-link', href: '#anim-' + def.id }, def.title)),
        h('p', {}, def.summary),
        h('div', { class: 'card-meta' },
          diffMeter(def.difficulty),
          h('span', { class: 'meta-sep' }),
          h('span', { class: 'perf', 'data-p': def.perf }, LAB.perf[def.perf]),
          h('span', { class: 'fam' }, FAMILY[def.stage.type]))));

    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
      el.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
    });

    /* carrega só quando entra na viewport */
    const io = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      io.disconnect();
      if (def.stage.type === 'dom') {
        const r = mount(def, thumb, LAB.defaults(def), { startPaused: true, maxDpr: 1 });
        if (r.error) { thumb.classList.replace('loading', 'failed'); return; }
        const st = r.stage; ctx.stages.push(st);
        if (def.poster && def.poster.t) st.t = def.poster.t;
        const f = (def.poster && def.poster.frames) || 30;
        for (let k = 0; k < f; k++) st.tick((def.poster && def.poster.dt) || 1 / 30);
        thumb.classList.remove('loading'); thumb.classList.add('ready');
        el.addEventListener('pointerenter', () => { if (canHover()) st.play(); });
        el.addEventListener('pointerleave', () => st.pause());
      } else {
        getPoster(def).then((res) => {
          if (!thumb.isConnected) return;
          if (res.error) { thumb.classList.replace('loading', 'failed'); thumb.dataset.err = errText(res.error); return; }
          thumb.classList.remove('loading'); thumb.classList.add('ready');
          thumb.prepend(h('img', { src: res.url, alt: '', decoding: 'async', draggable: 'false' }));
        });
        let timer = 0;
        el.addEventListener('pointerenter', () => {
          if (!canHover() || thumb.classList.contains('failed')) return;
          timer = setTimeout(() => {
            if (!thumb.classList.contains('ready')) return;
            killHover();
            const host = h('div', { class: 'thumb-live' });
            thumb.append(host);
            const r = mount(def, host, LAB.defaults(def), { maxDpr: 1, quality: 0.8 });
            if (r.error) { host.remove(); return; }
            hover = { stage: r.stage, host };
            requestAnimationFrame(() => host.classList.add('on'));
          }, 160);
        });
        el.addEventListener('pointerleave', () => { clearTimeout(timer); killHover(); });
      }
    }, { rootMargin: '200px' });
    io.observe(el);
    ctx.observers.push(io);
    return el;
  }

  const emptyState = (title, body, action) => h('div', { class: 'empty' }, h('strong', {}, title), h('p', {}, body), action);

  /* ------------------------------------------------------------------ HOME / FAVORITOS */
  const HERO_FS = `
    void main() {
      vec2 uv = (gl_FragCoord.xy * 2.0 - uRes) / uRes.y;
      vec2 m = (uMouse.xy * 2.0 - uRes) / uRes.y;
      vec3 col = vec3(0.0);
      for (int i = 0; i < 8; i++) {
        float f = float(i);
        vec2 p = uv;
        p.y += (f - 3.5) * 0.085;
        p.y += exp(-length(uv - m) * 1.8) * uMouse.w * 0.22 * sin(f * 0.9 + uTime * 1.5);
        float y = sin(p.x * (1.1 + f * 0.13) + uTime * 0.45 + f * 0.7) * 0.26
                + sin(p.x * (2.7 + f * 0.1) - uTime * 0.6 + f * 1.3) * 0.09;
        float l = 0.0035 / abs(p.y - y);
        vec3 c = 0.5 + 0.5 * cos(6.28318 * (vec3(0.0, 0.33, 0.67) * 0.55 + f / 9.0 + 0.62) + uTime * 0.06);
        col += l * c * 0.6;
      }
      col *= 1.0 - 0.35 * dot(uv * 0.45, uv * 0.45);
      outColor = vec4(pow(col, vec3(0.9)), 1.0);
    }`;

  function homeView(opts = {}) {
    const ctx = { stages: [], observers: [] };
    let heroStage = null;
    const state = { q: '', cat: 'all', level: 'all', fam: 'all', sort: 'featured' };
    if (LAB.pendingQuery) { state.q = LAB.pendingQuery; LAB.pendingQuery = ''; }

    const totalLines = A.reduce((n, d) => n + d.run.toString().split('\n').length, 0);
    const heroBg = h('div', { class: 'hero-bg', 'aria-hidden': 'true' });

    const search = h('input', { id: 'q', type: 'search', placeholder: 'Buscar animação ou tag…', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Buscar animações' });
    search.value = state.q;
    const countEl = h('span', { class: 'count', 'aria-live': 'polite' });
    const clearBtn = h('button', { class: 'linkbtn', type: 'button', hidden: true, onclick: () => { Object.assign(state, { q: '', cat: 'all', level: 'all', fam: 'all' }); search.value = ''; syncUI(); renderGrid(); } }, 'Limpar filtros');
    const grid = h('div', { class: 'grid' });

    const catChips = h('div', { class: 'chips', role: 'group', 'aria-label': 'Categoria' });
    const chipDefs = [['all', 'Todas', null], ...Object.entries(LAB.categories).map(([k, v]) => [k, v.label, v.hue])];
    const chipEls = chipDefs.map(([k, label, hue]) => {
      const n = k === 'all' ? A.length : A.filter((d) => d.category === k).length;
      const b = h('button', { type: 'button', class: 'chip-btn', 'data-k': k, style: hue != null ? { '--hue': hue } : {}, onclick: () => { state.cat = k; syncUI(); renderGrid(); } }, label, h('em', {}, String(n)));
      catChips.append(b); return b;
    });
    const sel = (id, label, options, key) => {
      const s = h('select', { id, 'aria-label': label }, options.map(([v, l]) => h('option', { value: v }, l)));
      s.value = state[key];
      s.addEventListener('change', () => { state[key] = s.value; syncUI(); renderGrid(); });
      return s;
    };
    const levelSel = sel('f-level', 'Dificuldade', [['all', 'Qualquer dificuldade'], ['low', 'Iniciante e básico'], ['mid', 'Intermediário'], ['high', 'Avançado e especialista']], 'level');
    const famSel = sel('f-fam', 'Tecnologia', [['all', 'Todas as tecnologias'], ['2d', 'Canvas 2D'], ['webgl', 'WebGL2 / GLSL'], ['dom', 'CSS / DOM']], 'fam');
    const sortSel = sel('f-sort', 'Ordenar', [['featured', 'Ordem de destaque'], ['asc', 'Mais simples primeiro'], ['desc', 'Mais avançadas primeiro'], ['az', 'A–Z']], 'sort');

    /* mobile: selects ficam num painel recolhível, com contador de filtros ativos */
    const filterBtn = h('button', { class: 'filter-btn', type: 'button', 'aria-expanded': 'false', 'aria-controls': 'selects', 'aria-label': 'Filtros', onclick: () => {
      const open = document.getElementById('selects').classList.toggle('open');
      filterBtn.setAttribute('aria-expanded', open ? 'true' : 'false'); U.haptic(6);
    } }, h('span', { html: icon('sliders', 18) }), h('i', { class: 'fcount', hidden: true }));
    function syncUI() {
      const n = (state.level !== 'all') + (state.fam !== 'all') + (state.sort !== 'featured');
      const fc = filterBtn.querySelector('.fcount'); fc.textContent = n; fc.hidden = !n;
      chipEls.forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === state.cat ? 'true' : 'false'));
      levelSel.value = state.level; famSel.value = state.fam; sortSel.value = state.sort;
      const on = chipEls.find((b) => b.dataset.k === state.cat); if (on && on.scrollIntoView && catChips.scrollWidth > catChips.clientWidth) catChips.scrollTo({ left: on.offsetLeft - 16, behavior: 'smooth' });
    }
    function filtered() {
      const terms = norm(state.q).split(/\s+/).filter(Boolean);
      const list = A.filter((d) => {
        if (opts.favOnly && !favs.has(d.id)) return false;
        if (state.cat !== 'all' && d.category !== state.cat) return false;
        if (state.fam !== 'all' && d.stage.type !== state.fam) return false;
        if (state.level === 'low' && d.difficulty > 2) return false;
        if (state.level === 'mid' && d.difficulty !== 3) return false;
        if (state.level === 'high' && d.difficulty < 4) return false;
        if (terms.length) {
          const hay = norm([d.title, d.summary, d.tags.join(' '), d.tech.join(' '), LAB.categories[d.category].label, FAMILY[d.stage.type]].join(' '));
          if (!terms.every((t) => hay.includes(t))) return false;
        }
        return true;
      });
      if (state.sort === 'asc') list.sort((a, b) => a.difficulty - b.difficulty);
      else if (state.sort === 'desc') list.sort((a, b) => b.difficulty - a.difficulty);
      else if (state.sort === 'az') list.sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'));
      return list;
    }
    function releaseCards() {
      killHover();
      ctx.stages.splice(0).forEach((s) => { try { s.destroy(); } catch (_) { /* ignore */ } });
      ctx.observers.splice(0).forEach((o) => o.disconnect());
    }
    function renderGrid() {
      releaseCards();
      grid.textContent = '';
      const list = filtered();
      const active = state.q || state.cat !== 'all' || state.level !== 'all' || state.fam !== 'all';
      countEl.textContent = opts.favOnly
        ? `${list.length} de ${favs.size} favorit${favs.size === 1 ? 'a' : 'as'}`
        : `${list.length} de ${A.length} animações`;
      clearBtn.hidden = !active;
      if (!list.length) {
        grid.append(opts.favOnly && !favs.size
          ? emptyState('Nenhum favorito ainda', 'Toque no coração de qualquer animação para guardá-la aqui.', h('a', { class: 'btn', href: '#home' }, 'Explorar o catálogo'))
          : emptyState('Nada encontrado', 'Tente outro termo, como "ruído", "física" ou "shader", ou limpe os filtros.', h('button', { class: 'btn', type: 'button', onclick: () => clearBtn.click() }, 'Limpar filtros')));
        return;
      }
      list.forEach((d, i) => grid.append(card(d, ctx, i)));
      paintFavs();
    }
    search.addEventListener('input', () => { state.q = search.value; renderGrid(); });
    search.addEventListener('keydown', (e) => { if (e.key === 'Escape') { search.value = ''; state.q = ''; renderGrid(); search.blur(); } });
    if (opts.favOnly) favHooks.add(onFav);
    function onFav() { renderGrid(); }

    const hero = opts.favOnly
      ? h('section', { class: 'page-head wrap' }, h('p', { class: 'eyebrow' }, 'Sua coleção'), h('h1', {}, 'Favoritos'), h('p', { class: 'lede' }, 'As animações que você guardou. Ficam salvas neste navegador.'))
      : h('section', { class: 'hero' }, heroBg,
        h('div', { class: 'hero-inner wrap' },
          h('p', { class: 'eyebrow' }, 'Laboratório de animações web'),
          h('h1', { html: 'Animação que roda<br>de verdade.' }),
          h('p', { class: 'lede' }, 'Shaders, física, partículas e 3D renderizados ao vivo no navegador. Mexa em cada parâmetro, leia o código real e leve para o seu projeto.'),
          h('div', { class: 'cta' },
            h('button', { class: 'btn primary', type: 'button', onclick: () => document.getElementById('catalog').scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' }) }, 'Explorar o catálogo', h('span', { html: icon('arrowR', 16) })),
            h('a', { class: 'btn ghost', href: '#playground' }, h('span', { html: icon('flask', 16) }), 'Abrir o playground'),
            h('a', { class: 'btn ghost', href: '#studio' }, h('span', { html: icon('shuffle', 16) }), 'Criar a minha animação')),
          h('dl', { class: 'stats' },
            h('div', {}, h('dt', {}, String(A.length)), h('dd', {}, 'animações ao vivo')),
            h('div', {}, h('dt', {}, String(Object.keys(LAB.categories).length)), h('dd', {}, 'categorias')),
            h('div', {}, h('dt', {}, totalLines.toLocaleString('pt-BR')), h('dd', {}, 'linhas de código real')),
            h('div', {}, h('dt', {}, '0'), h('dd', {}, 'dependências'))),
          ticker()));

    const el = h('div', { class: 'home' }, hero,
      h('section', { id: 'catalog', class: 'wrap catalog' },
        h('div', { class: 'toolbar' },
          h('div', { class: 'search-row' },
            h('label', { class: 'search', for: 'q' }, h('span', { html: icon('search', 18) }), search, h('kbd', { 'aria-hidden': 'true' }, '/')),
            filterBtn),
          catChips,
          h('div', { class: 'selects', id: 'selects' }, levelSel, famSel, sortSel)),
        h('div', { class: 'resultbar' }, countEl, clearBtn),
        grid));

    return {
      el,
      focusSearch() { search.focus(); search.select(); },
      mount() {
        syncUI(); renderGrid();
        if (!opts.favOnly) {
          try {
            heroStage = CORE.createStage(heroBg, { type: 'webgl', maxDpr: 1, quality: 0.7, startPaused: reducedMotion() });
            const fs = CORE.createFullscreen(heroStage, HERO_FS);
            heroStage.onFrame(() => fs.draw());
            heroStage.onDestroy(() => fs.destroy());
            if (reducedMotion()) { heroStage.t = 8; heroStage.tick(0.016); }
          } catch (_) { heroBg.classList.add('fallback'); heroStage = null; }
        }
      },
      destroy() { favHooks.delete(onFav); releaseCards(); if (heroStage) heroStage.destroy(); },
    };
  }

  /* ------------------------------------------------------------------ PÁGINA DA ANIMAÇÃO */
  function detailView(id) {
    const def = LAB.get(id);
    if (!def) return notFoundView();
    const cat = LAB.categories[def.category];
    const P = LAB.defaults(def);
    const cleanups = [];
    const ctx = { stages: [], observers: [] };
    let stage = null, speed = 1, quality = 1;
    const idx = A.indexOf(def);
    const prev = A[(idx - 1 + A.length) % A.length], next = A[(idx + 1) % A.length];

    const host = h('div', { class: 'stage-host' });
    const msg = h('div', { class: 'stage-msg', hidden: true });
    const hud = h('div', { class: 'hud', 'aria-hidden': 'true' });
    const hint = h('div', { class: 'stage-hint' }, def.stage.type === 'dom' ? 'Interaja com a demonstração' : 'Mova ou arraste sobre o palco');
    setTimeout(() => hint.classList.add('gone'), 4800);
    const frame = h('div', { class: 'stage-frame' }, host, msg, hud, hint);

    /* ---- notificações de parâmetros, agrupadas por quadro ---- */
    const pending = new Map();
    let sched = 0, codeTimer = 0;
    function onChange(key, value) {
      pending.set(key, value);
      if (!sched) sched = requestAnimationFrame(() => {
        sched = 0;
        pending.forEach((v, k) => { try { if (stage) stage.notify(k, v); } catch (e) { showError(e); } });
        pending.clear();
      });
      clearTimeout(codeTimer);
      codeTimer = setTimeout(() => { if (activeTab === 'code') renderCode(); }, 280);
    }
    const controls = createControls(def.params, P, onChange);

    function showError(e) {
      const gl = /webgl|EXT_color|float/i.test(errText(e)) && !/shader|compil/i.test(errText(e));
      msg.hidden = false;
      msg.replaceChildren(h('div', { class: 'msg-card' },
        h('span', { html: icon('alert', 22) }),
        h('strong', {}, gl ? 'Esta demonstração precisa de WebGL2' : 'Não foi possível executar esta demonstração'),
        h('p', {}, errText(e)),
        h('button', { class: 'btn', type: 'button', onclick: start }, 'Tentar de novo')));
    }
    function start() {
      if (stage) { try { stage.destroy(); } catch (_) { /* ignore */ } stage = null; }
      host.textContent = ''; msg.hidden = true;
      const r = mount(def, host, P, {});
      if (r.error) { showError(r.error); setPlayIcon(); return; }
      stage = r.stage;
      stage.controlSync = () => controls.sync();
      stage.onError = (e) => { showError(e); setPlayIcon(); };
      stage.setSpeed(speed);
      if (quality !== 1) stage.setQuality(quality);
      setPlayIcon();
    }

    /* ---- barra de ferramentas ---- */
    const tbtn = (ic, label, fn, extra) => h('button', Object.assign({ class: 'tbtn', type: 'button', title: label, 'aria-label': label, html: icon(ic, 17), onclick: fn }, extra || {}));
    const playBtn = tbtn('pause', 'Pausar (espaço)', () => { if (!stage) return; stage.toggle(); setPlayIcon(); });
    function setPlayIcon() {
      const paused = !stage || stage.paused;
      playBtn.innerHTML = icon(paused ? 'play' : 'pause', 17);
      playBtn.title = playBtn['aria-label'] = paused ? 'Retomar (espaço)' : 'Pausar (espaço)';
      playBtn.setAttribute('aria-label', playBtn.title);
    }
    const speedSel = h('select', { class: 'mini', 'aria-label': 'Velocidade', title: 'Velocidade do tempo', onchange: () => { speed = parseFloat(speedSel.value); if (stage) stage.setSpeed(speed); } },
      [[0.25, '0,25×'], [0.5, '0,5×'], [1, '1×'], [2, '2×']].map(([v, l]) => h('option', { value: v, selected: v === 1 }, l)));
    const isCanvas = def.stage.type !== 'dom';
    const qualitySel = h('select', { class: 'mini', 'aria-label': 'Qualidade', title: 'Resolução de renderização', onchange: () => { quality = parseFloat(qualitySel.value); if (stage) stage.setQuality(quality); } },
      [[0.5, '50%'], [0.75, '75%'], [1, '100%']].map(([v, l]) => h('option', { value: v, selected: v === 1 }, l)));
    qualitySel.disabled = !isCanvas;
    qualitySel.title = isCanvas ? 'Resolução de renderização' : 'Disponível apenas para canvas';

    const RANDOM_SKIP = /^(count|steps|iterations|iter|resolution|depth|density|pinEvery|mode|text|preset|system|rarity)$/;
    function randomize() {
      def.params.forEach((p) => {
        if (RANDOM_SKIP.test(p.key)) return;
        if (p.type === 'range') {
          const lim = /size|radius|speed|scale|zoom/.test(p.key) ? 0.25 : 0;
          const lo = p.min + (p.max - p.min) * lim, hi = p.min + (p.max - p.min) * (1 - lim);
          const dec = (String(p.step).split('.')[1] || '').length;
          P[p.key] = +(Math.round((lo + Math.random() * (hi - lo)) / p.step) * p.step).toFixed(dec);
        } else if (p.type === 'color') P[p.key] = '#' + [0, 0, 0].map(() => (80 + Math.random() * 175 | 0).toString(16).padStart(2, '0')).join('');
        else if (p.type === 'select') P[p.key] = p.options[(Math.random() * p.options.length) | 0].value;
        onChange(p.key, P[p.key]);
      });
      controls.sync(); toast('Parâmetros sorteados');
    }
    function reset() { Object.assign(P, LAB.defaults(def)); controls.sync(); start(); renderCode(); toast('Valores originais restaurados'); }
    function shot() {
      if (!stage) return;
      if (!isCanvas) { toast('A captura só está disponível para canvas.'); return; }
      const url = stage.capture('image/png');
      if (!url) return;
      if (embedded) {
        lightbox(url);
      } else { download(def.id + '.png', url, 'image/png'); toast('Imagem salva'); }
    }
    function lightbox(url) {
      const close = () => { box.remove(); document.removeEventListener('keydown', onKey, true); };
      const onKey = (e) => { if (e.key === 'Escape') close(); };
      const box = h('div', { class: 'lightbox', role: 'dialog', 'aria-label': 'Captura', onclick: close },
        h('img', { src: url, alt: 'Captura da animação ' + def.title }),
        h('p', {}, 'Clique com o botão direito (ou mantenha pressionado) para salvar a imagem. Esc fecha.'));
      document.addEventListener('keydown', onKey, true); document.body.append(box);
    }
    function fullscreen() {
      try {
        if (document.fullscreenElement) document.exitFullscreen();
        else (frame.requestFullscreen ? frame.requestFullscreen() : Promise.reject(new Error('indisponível'))).catch(() => toast('Tela cheia indisponível neste ambiente.'));
      } catch (_) { toast('Tela cheia indisponível neste ambiente.'); }
    }
    const toolbar = h('div', { class: 'toolbar2' },
      playBtn, speedSel, qualitySel, h('span', { class: 'tb-sep' }),
      tbtn('shuffle', 'Sortear parâmetros', randomize),
      tbtn('reset', 'Restaurar valores originais', reset),
      tbtn('camera', 'Capturar imagem', shot, isCanvas ? {} : { disabled: true }),
      tbtn('expand', 'Tela cheia', fullscreen));

    /* ---- abas ---- */
    let activeTab = 'code';
    const panels = {};
    const tabDefs = [['code', 'Código'], ['how', 'Como funciona'], ['tech', 'Tecnologia']];
    const tabBtns = tabDefs.map(([k, label]) => h('button', {
      type: 'button', role: 'tab', id: 'tab-' + k, 'aria-controls': 'panel-' + k, 'aria-selected': k === activeTab ? 'true' : 'false',
      onclick: () => selectTab(k),
      onkeydown: (e) => {
        const i = tabDefs.findIndex((t) => t[0] === k);
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const n = tabDefs[(i + (e.key === 'ArrowRight' ? 1 : tabDefs.length - 1)) % tabDefs.length][0]; selectTab(n); tabBtns[tabDefs.findIndex((t) => t[0] === n)].focus(); }
      },
    }, label));
    function selectTab(k) {
      activeTab = k;
      tabBtns.forEach((b, i) => b.setAttribute('aria-selected', tabDefs[i][0] === k ? 'true' : 'false'));
      Object.entries(panels).forEach(([key, p]) => { p.hidden = key !== k; });
      if (k === 'code') renderCode();
    }

    /* painel de código */
    let fileKey = 'impl', currentText = '';
    const files = [['impl', 'Implementação', 'js'], ['html', 'HTML standalone', 'html'], ['json', 'Parâmetros', 'js']];
    const pre = h('pre', { class: 'code', tabindex: '0', 'aria-label': 'Código-fonte' });
    const metaEl = h('span', { class: 'code-meta' });
    const copyBtn = h('button', { class: 'btn primary sm', type: 'button' });
    const setCopyLabel = (ok) => { copyBtn.innerHTML = icon(ok ? 'check' : 'copy', 15) + '<span>' + (ok ? 'Copiado' : 'Copiar código') + '</span>'; copyBtn.classList.toggle('ok', !!ok); };
    setCopyLabel(false);
    copyBtn.addEventListener('click', async () => {
      const ok = await copy(currentText); if (ok) U.haptic(12);
      if (ok) { setCopyLabel(true); toast('Código copiado'); setTimeout(() => setCopyLabel(false), 1800); } else toast('Não foi possível copiar. Selecione o texto manualmente.', 'bad');
    });
    const dlBtn = embedded ? null : h('button', { class: 'btn ghost sm', type: 'button', html: icon('download', 15) + '<span>Baixar</span>', onclick: () => {
      const ext = fileKey === 'html' ? '.html' : fileKey === 'json' ? '.json' : '.js';
      download(def.id + (fileKey === 'impl' ? '.impl' : fileKey === 'json' ? '.params' : '') + ext, currentText, 'text/plain');
    } });
    const fileBtns = files.map(([k, label]) => h('button', { type: 'button', class: 'seg', 'aria-pressed': k === fileKey ? 'true' : 'false', onclick: () => { fileKey = k; renderCode(); } }, label));
    function renderCode() {
      if (activeTab !== 'code') return;
      const lang = files.find((f) => f[0] === fileKey)[2];
      currentText = fileKey === 'impl' ? buildImpl(def, P) : fileKey === 'html' ? buildStandalone(def, P) : JSON.stringify(P, null, 2);
      pre.innerHTML = highlight(currentText, lang);
      const n = currentText.split('\n').length;
      metaEl.textContent = `${n} linhas · ${(currentText.length / 1024).toFixed(1)} KB`;
      fileBtns.forEach((b, i) => b.setAttribute('aria-pressed', files[i][0] === fileKey ? 'true' : 'false'));
    }
    panels.code = h('div', { class: 'panel', id: 'panel-code', role: 'tabpanel', 'aria-labelledby': 'tab-code' },
      h('div', { class: 'code-bar' },
        h('div', { class: 'segs', role: 'group', 'aria-label': 'Arquivo' }, fileBtns),
        h('div', { class: 'code-actions' }, metaEl, dlBtn, copyBtn)),
      h('p', { class: 'code-note' }, 'O código reflete os valores atuais dos controles. É exatamente o que está rodando acima.'),
      pre);

    panels.how = h('div', { class: 'panel', id: 'panel-how', role: 'tabpanel', 'aria-labelledby': 'tab-how', hidden: true },
      h('ol', { class: 'steps' }, def.how.map((t) => h('li', {}, t))));

    panels.tech = h('div', { class: 'panel', id: 'panel-tech', role: 'tabpanel', 'aria-labelledby': 'tab-tech', hidden: true },
      h('div', { class: 'tech-grid' },
        h('section', {}, h('h3', {}, 'Tecnologias'), h('ul', { class: 'taglist' }, def.tech.map((t) => h('li', { class: 'chip' }, t)))),
        h('section', {}, h('h3', {}, 'Dificuldade'), diffMeter(def.difficulty, true), h('p', {}, LEVEL_TEXT[def.difficulty - 1])),
        h('section', {}, h('h3', {}, 'Desempenho'), h('p', {}, h('span', { class: 'perf', 'data-p': def.perf }, LAB.perf[def.perf]), ' ', def.stage.type === 'webgl' ? 'O custo é todo da GPU. Requer WebGL2.' : def.stage.type === 'dom' ? 'Só transform e opacity, compostos pela GPU. Roda em qualquer navegador moderno.' : 'Renderizado na CPU com Canvas 2D. Roda em qualquer navegador moderno.')),
        h('section', {}, h('h3', {}, 'Embutido no núcleo'), h('ul', { class: 'bullets' },
          h('li', {}, 'Pausa automática fora da tela e com a aba oculta.'),
          h('li', {}, 'Passo de tempo limitado para a simulação não explodir após uma travada.'),
          def.stage.adaptive ? h('li', {}, 'Resolução adaptativa: reduz sozinha se o FPS cair.') : h('li', {}, 'Resolução limitada por maxDpr, sem renderizar pixels que ninguém vê.'),
          h('li', {}, 'stage.destroy() remove listeners e libera contexto, buffers e texturas.'))),
        h('section', { class: 'wide' }, h('h3', {}, 'Tags'), h('ul', { class: 'taglist' }, def.tags.map((t) => h('li', {}, h('button', { class: 'chip link', type: 'button', onclick: () => { LAB.pendingQuery = t; location.hash = 'home'; } }, '#' + t)))))));

    /* ---- relacionadas ---- */
    const related = A.filter((d) => d.id !== def.id).sort((a, b) => (b.category === def.category) - (a.category === def.category) || Math.abs(a.difficulty - def.difficulty) - Math.abs(b.difficulty - def.difficulty)).slice(0, 3);
    const relGrid = h('div', { class: 'grid compact' });

    const head = h('header', { class: 'd-head wrap' },
      h('nav', { class: 'crumbs', 'aria-label': 'Navegação' },
        h('a', { href: '#home', html: icon('arrowL', 15) + '<span>Catálogo</span>' }),
        h('span', {}, '/'), h('span', { class: 'cat-dot' }, cat.label)),
      h('div', { class: 'd-title' },
        h('div', {}, h('h1', {}, def.title), h('p', { class: 'lede' }, def.summary)),
        h('div', { class: 'd-actions' },
          favButton(def.id),
          h('a', { class: 'btn ghost sm', href: '#playground', onclick: () => { LAB.pgLoad = def.id; }, html: icon('flask', 15) + '<span>Editar no playground</span>' }))),
      h('div', { class: 'd-meta' }, diffMeter(def.difficulty), h('span', { class: 'meta-sep' }), h('span', { class: 'perf', 'data-p': def.perf }, LAB.perf[def.perf]),
        h('span', { class: 'meta-sep' }), h('span', { class: 'fam' }, FAMILY[def.stage.type]),
        h('span', { class: 'pn' },
          h('a', { href: '#anim-' + prev.id, title: prev.title, 'aria-label': 'Anterior: ' + prev.title, html: icon('arrowL', 16) }),
          h('a', { href: '#anim-' + next.id, title: next.title, 'aria-label': 'Próxima: ' + next.title, html: icon('arrowR', 16) }))));

    const el = h('div', { class: 'detail', style: { '--hue': cat.hue } },
      head,
      h('section', { class: 'wrap d-grid' },
        h('div', { class: 'd-stage' }, frame, toolbar),
        h('aside', { class: 'd-panel', 'aria-label': 'Controles' },
          h('div', { class: 'panel-title' }, h('h2', {}, 'Controles'), h('span', {}, def.params.length + ' parâmetros')),
          controls.el)),
      h('section', { class: 'wrap d-tabs' },
        h('div', { class: 'tabs', role: 'tablist' }, tabBtns),
        panels.code, panels.how, panels.tech),
      h('section', { class: 'wrap related' }, h('h2', {}, 'Continue explorando'), relGrid));

    /* ---- gesto: deslizar no cabeçalho troca de animação (no palco o toque é da animação) ---- */
    let sw = null;
    head.addEventListener('touchstart', (e) => { const t = e.touches[0]; sw = e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null; }, { passive: true });
    head.addEventListener('touchend', (e) => {
      if (!sw) return; const t = e.changedTouches[0], dx = t.clientX - sw.x, dy = t.clientY - sw.y; sw = null;
      if (Math.abs(dx) > 70 && Math.abs(dy) < 45) { U.haptic(10); location.hash = 'anim-' + (dx < 0 ? next : prev).id; }
    }, { passive: true });

    /* ---- teclado ---- */
    function onKey(e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target, tag = t && t.tagName;
      if (/INPUT|TEXTAREA|SELECT/.test(tag) || (t && t.isContentEditable)) return;
      if (e.key === ' ' && tag !== 'BUTTON' && tag !== 'A') { e.preventDefault(); playBtn.click(); }
      else if (e.key === 'ArrowRight' && tag !== 'BUTTON') location.hash = 'anim-' + next.id;
      else if (e.key === 'ArrowLeft' && tag !== 'BUTTON') location.hash = 'anim-' + prev.id;
      else if (e.key === 'f' || e.key === 'F') toggleFav(def.id);
    }
    document.addEventListener('keydown', onKey);
    cleanups.push(() => document.removeEventListener('keydown', onKey));
    const hudTimer = setInterval(() => {
      if (!stage) { hud.textContent = ''; return; }
      hud.textContent = (stage.paused ? 'pausado' : Math.round(stage.fps) + ' fps') + (stage.canvas ? ` · ${stage.pw}×${stage.ph}` : '');
    }, 500);
    cleanups.push(() => clearInterval(hudTimer));

    return {
      el,
      mount() {
        start(); renderCode();
        related.forEach((d, i) => relGrid.append(card(d, ctx, i)));
        paintFavs();
      },
      destroy() {
        cleanups.forEach((fn) => fn());
        cancelAnimationFrame(sched); clearTimeout(codeTimer);
        if (stage) { try { stage.destroy(); } catch (_) { /* ignore */ } stage = null; }
        killHover();
        ctx.stages.splice(0).forEach((s) => { try { s.destroy(); } catch (_) { /* ignore */ } });
        ctx.observers.splice(0).forEach((o) => o.disconnect());
        if (document.fullscreenElement) { try { document.exitFullscreen(); } catch (_) { /* ignore */ } }
      },
    };
  }

  function notFoundView() {
    return { el: h('div', { class: 'wrap page-head' }, h('p', { class: 'eyebrow' }, 'Erro 404'), h('h1', {}, 'Animação não encontrada'), h('p', { class: 'lede' }, 'Este endereço não corresponde a nenhuma animação do laboratório.'), h('a', { class: 'btn primary', href: '#home' }, 'Voltar ao catálogo')), destroy() {} };
  }

  /* ------------------------------------------------------------------ ROTEADOR */
  let current = null, firstRender = true;
  function parse() {
    let raw = '';
    try { raw = decodeURIComponent((location.hash || '').replace(/^#/, '')); } catch (_) { raw = ''; }
    if (raw.startsWith('anim-')) return { name: 'anim', id: raw.slice(5) };
    if (raw === 'playground') return { name: 'playground' };
    if (raw === 'studio') return { name: 'studio' };
    if (raw === 'favorites') return { name: 'favorites' };
    return { name: 'home' };
  }
  function buildView(r) {
    if (r.name === 'anim') return detailView(r.id);
    if (r.name === 'playground') { const id = LAB.pgLoad; LAB.pgLoad = null; return PG.view({ load: id }); }
    if (r.name === 'studio') return STUDIO.view();
    if (r.name === 'favorites') return homeView({ favOnly: true });
    return homeView();
  }
  function setNav(r) {
    document.querySelectorAll('[data-nav]').forEach((a) => {
      const on = (a.dataset.nav === 'home' && (r.name === 'home' || r.name === 'anim')) || a.dataset.nav === r.name;
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    document.body.dataset.route = r.name;
    const titles = { home: 'Catálogo', favorites: 'Favoritos', studio: 'Estúdio', playground: 'Playground' };
    const nt = document.getElementById('navTitle');
    if (nt) { const d = r.name === 'anim' && LAB.get(r.id); nt.textContent = d ? d.title : (titles[r.name] || ''); }
  }
  /* teclado virtual aberto: esconde a barra inferior para não cobrir o campo */
  document.addEventListener('focusin', (e) => { if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName) && e.target.type !== 'range' && e.target.type !== 'color' && e.target.type !== 'checkbox') document.body.classList.add('kbd-open'); });
  document.addEventListener('focusout', () => document.body.classList.remove('kbd-open'));
  function render() {
    killHover();
    const r = parse();
    const build = () => {
      if (current) { try { current.destroy(); } catch (e) { console.error(e); } }
      viewEl.textContent = '';
      current = buildView(r);
      viewEl.append(current.el);
      window.scrollTo(0, 0);
      setNav(r); paintFavs();
    };
    const after = () => requestAnimationFrame(() => {
      const v = current;
      if (v && !v._m) { v._m = true; if (v.mount) v.mount(); }
    });
    if (document.startViewTransition && !reducedMotion() && !firstRender) {
      const t = document.startViewTransition(build);
      t.finished.then(after, after);
    } else {
      build();
      viewEl.classList.remove('enter'); void viewEl.offsetWidth; viewEl.classList.add('enter');
      after();
    }
    firstRender = false;
  }
  window.addEventListener('hashchange', render);
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && !e.metaKey && !e.ctrlKey && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && current && current.focusSearch) { e.preventDefault(); current.focusSearch(); }
  });
  window.addEventListener('pagehide', () => { if (current) current.destroy(); });
  render();
})();

/* PWA: offline depois da primeira visita (só em http/https; em file:// não se aplica) */
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
}
