/* ==========================================================================
   LUMEN util — DOM helper, ícones, storage, clipboard, realce de sintaxe,
   exportação standalone, painel de controles e editor de código.
   ========================================================================== */
window.U = (function () {
  'use strict';

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  /** h('div', {class:'x', onclick}, filhos...) */
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) {
      for (const k in attrs) {
        const v = attrs[k];
        if (v == null || v === false) continue;
        if (k === 'class') el.className = v;
        else if (k === 'html') el.innerHTML = v;
        else if (k === 'style' && typeof v === 'object') {
          for (const s in v) { if (s.startsWith('--')) el.style.setProperty(s, v[s]); else el.style[s] = v[s]; }
        } else if (k === 'dataset') Object.assign(el.dataset, v);
        else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
        else el.setAttribute(k, v === true ? '' : v);
      }
    }
    kids.flat(Infinity).forEach((c) => {
      if (c == null || c === false) return;
      el.append(c.nodeType ? c : document.createTextNode(c));
    });
    return el;
  }

  /* ---------- ícones ---------- */
  const ICONS = {
    play: ['M7 4.5v15l12-7.5z', 1],
    pause: ['M7 5h3.5v14H7zM13.5 5H17v14h-3.5z', 1],
    heart: ['M12 20.5s-7.5-4.6-9.2-9.4C1.6 7.6 3.6 4.5 6.8 4.5c2 0 3.5 1.1 5.2 3 1.700-1.900 3.200-3 5.200-3 3.200 0 5.200 3.100 4 6.600C19.500 15.900 12 20.500 12 20.500z'],
    copy: ['<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/>'],
    check: ['M5 12.500l4.500 4.500L19 7.500'],
    download: ['M12 4v11m0 0l-4.500-4.500M12 15l4.500-4.500M5 19.500h14'],
    camera: ['<path d="M4 8h3l1.500-2.500h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.500"/>'],
    expand: ['M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'],
    shuffle: ['M4 7h3.500c4 0 5 10 9 10H20M4 17h3.500c1.300 0 2.200-1.200 3-2.600M13 9.500C13.800 8.200 14.700 7 16 7h4M17.500 4l3 3-3 3M17.500 14l3 3-3 3'],
    reset: ['M4 12a8 8 0 1 0 2.600-5.900M4 4.500V9h4.500'],
    sliders: ['<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'],
    search: ['<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>'],
    arrowL: ['M19 12H5m0 0l6-6m-6 6l6 6'],
    arrowR: ['M5 12h14m0 0l-6-6m6 6l-6 6'],
    code: ['M8.500 7L3.500 12l5 5M15.500 7l5 5-5 5M13.500 5l-3 14'],
    flask: ['M9.500 3.500h5M10.500 3.500v6L5 19a1.500 1.500 0 0 0 1.300 2.200h11.400A1.500 1.500 0 0 0 19 19l-5.500-9.500v-6M7.500 15h9'],
    x: ['M6 6l12 12M18 6L6 18'],
    alert: ['<path d="M12 4l9 16H3z"/><path d="M12 10v4.500M12 17.500v.01"/>'],
  };
  function icon(name, size = 18) {
    const [d, fill] = ICONS[name] || [''];
    const body = d.startsWith('<') ? d : `<path d="${d}"/>`;
    return `<svg class="ic${fill ? ' fill' : ''}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  }

  /** vibração curta (só onde existe: Android/Chrome); nunca lança erro */
  function haptic(ms = 10) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (_) { /* ignore */ } }

  /* ---------- storage (nunca quebra se o navegador bloquear) ---------- */
  const mem = {};
  const store = {
    get(k, d) {
      try { const v = localStorage.getItem('lumen:' + k); return v == null ? (k in mem ? mem[k] : d) : JSON.parse(v); } catch (_) { return k in mem ? mem[k] : d; }
    },
    set(k, v) { mem[k] = v; try { localStorage.setItem('lumen:' + k, JSON.stringify(v)); } catch (_) { /* ignore */ } },
  };

  /* ---------- clipboard / download / toast ---------- */
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (_) { /* fallback */ }
    try {
      const ta = h('textarea', { style: { position: 'fixed', top: '0', left: '0', opacity: '0' }, 'aria-hidden': 'true' });
      ta.value = text; document.body.append(ta); ta.select();
      const ok = document.execCommand('copy'); ta.remove(); return ok;
    } catch (_) { return false; }
  }
  function download(name, data, mime = 'text/plain') {
    try {
      const url = data.startsWith('data:') ? data : URL.createObjectURL(new Blob([data], { type: mime }));
      const a = h('a', { href: url, download: name }); document.body.append(a); a.click(); a.remove();
      if (!data.startsWith('data:')) setTimeout(() => URL.revokeObjectURL(url), 4000);
      return true;
    } catch (_) { return false; }
  }
  let toastEl = null, toastTimer = 0;
  function toast(msg, kind = '') {
    if (!toastEl) { toastEl = h('div', { class: 'toast', role: 'status', 'aria-live': 'polite' }); document.body.append(toastEl); }
    toastEl.textContent = msg; toastEl.className = 'toast show ' + kind;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { toastEl.classList.remove('show'); }, 2200);
  }

  /* ---------- realce de sintaxe (JS + GLSL embutido em template strings) ---------- */
  const JS_KW = new Set('const let var function return if else for while break continue new class this typeof of in true false null undefined throw try catch switch case default do async await instanceof void'.split(' '));
  const GL_KW = new Set('uniform in out float int uint bool void vec2 vec3 vec4 ivec2 ivec3 uvec2 mat2 mat3 mat4 sampler2D const return if else for while break continue true false precision highp mediump lowp layout location discard struct'.split(' '));
  const GL_BI = new Set('mix smoothstep clamp dot cross normalize length reflect pow exp log log2 sin cos tan abs min max floor fract step fwidth mod sqrt sign texelFetch texture atan floatBitsToUint inversesqrt'.split(' '));
  const RE_JS = /(\/\*[\s\S]*?\*\/|\/\/[^\n]*)|(`(?:\\[\s\S]|[^`\\])*`|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*")|(\b\d[\d_]*\.?\d*(?:e[+-]?\d+)?\b|\.\d+)|([A-Za-z_$][\w$]*)/g;
  const RE_GL = /(\/\*[\s\S]*?\*\/|\/\/[^\n]*)|(#[a-z]+[^\n]*)|(\b\d[\d_]*\.?\d*(?:e[+-]?\d+)?[uf]?\b|\.\d+)|([A-Za-z_]\w*)/g;
  const RE_HTML = /(<!--[\s\S]*?-->)|(<\/?[a-zA-Z][^>]*>)/g;

  /** envolve em <span> um por linha, para que cada linha fique balanceada */
  const wrap = (cls, text) => {
    const e = esc(text);
    return e.split('\n').map((l) => (l ? `<span class="${cls}">${l}</span>` : l)).join('\n');
  };
  function tokens(src, glsl) {
    const re = new RegExp((glsl ? RE_GL : RE_JS).source, 'g');
    let out = '', last = 0, m;
    while ((m = re.exec(src))) {
      out += esc(src.slice(last, m.index)); last = re.lastIndex;
      const t = m[0];
      if (m[1]) out += wrap('c', t);
      else if (m[2]) {
        if (glsl) out += wrap('pp', t);
        else if (t[0] === '`' && /#version|void main\s*\(|gl_Position|gl_FragCoord|uniform\s/.test(t)) {
          const parts = t.slice(1, -1).split(/(\$\{[^}]*\})/);
          out += wrap('s', '`') + parts.map((p) => (p.startsWith('${') ? wrap('i', p) : tokens(p, true))).join('') + wrap('s', '`');
        } else out += wrap('s', t);
      } else if (m[3]) out += wrap('n', t);
      else {
        const nx = src.slice(re.lastIndex).match(/^\s*(.)/);
        const call = nx && nx[1] === '(';
        if ((glsl ? GL_KW : JS_KW).has(t)) out += wrap('k', t);
        else if (glsl && GL_BI.has(t)) out += wrap('b', t);
        else if (!glsl && /^(?:Math|CORE|stage|P|window|document)$/.test(t)) out += wrap('b', t);
        else if (call) out += wrap('f', t);
        else out += esc(t);
      }
    }
    return out + esc(src.slice(last));
  }
  /** lang: 'js' | 'glsl' | 'html' (html: realça tags e delega <script> ao JS) */
  function highlightRaw(src, lang) {
    if (lang === 'glsl') return tokens(src, true);
    if (lang !== 'html') return tokens(src, false);
    const out = [];
    const re = /(<script[^>]*>)([\s\S]*?)(<\/script>)|(<style[^>]*>)([\s\S]*?)(<\/style>)|(<!--[\s\S]*?-->)|(<\/?[a-zA-Z][^>]*>)/g;
    let last = 0, m;
    while ((m = re.exec(src))) {
      out.push(esc(src.slice(last, m.index))); last = re.lastIndex;
      if (m[1]) out.push(wrap('t', m[1]), tokens(m[2], false), wrap('t', m[3]));
      else if (m[4]) out.push(wrap('t', m[4]), esc(m[5]), wrap('t', m[6]));
      else if (m[7]) out.push(wrap('c', m[7]));
      else out.push(wrap('t', m[8]));
    }
    out.push(esc(src.slice(last)));
    return out.join('');
  }
  /** HTML de linhas (.cl), pronto para <pre class="code"> */
  function highlight(src, lang = 'js') {
    return highlightRaw(src, lang).split('\n').map((l) => `<span class="cl">${l}</span>`).join('');
  }

  function dedent(src) {
    const lines = src.split('\n');
    let min = Infinity;
    for (let i = 1; i < lines.length; i++) {
      if (!lines[i].trim()) continue;
      min = Math.min(min, lines[i].match(/^ */)[0].length);
    }
    if (!isFinite(min) || min === 0) return src;
    return lines.map((l, i) => (i === 0 ? l : l.slice(min))).join('\n');
  }

  /* ---------- exportação ---------- */
  const safeScript = (s) => s.replace(/<\/script/gi, '<\\/script');

  /** Página HTML autônoma (núcleo + parâmetros + animação) */
  function buildStandalone(def, P) {
    const stageOpts = JSON.stringify(def.stage || { type: '2d' });
    return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(def.title)} — LUMEN</title>
<style>
  html, body { margin: 0; height: 100%; background: #06070b; overflow: hidden; }
  #palco { position: fixed; inset: 0; }
</style>
</head>
<body>
<div id="palco"></div>
<script>
/* ===== Núcleo LUMEN: stage, loop, ponteiro, helpers WebGL e matemática ===== */
const CORE = (${safeScript(window.__lumenCoreSrc)})();

/* ===== Parâmetros ===== */
const P = ${JSON.stringify(P, null, 2)};

/* ===== Animação: ${def.title} ===== */
const run = ${safeScript(dedent(def.run.toString()))};

/* ===== Montagem ===== */
const stage = CORE.createStage(document.getElementById('palco'), ${stageOpts});
stage.onError = (e) => console.error(e);
run(stage, P, CORE);

/* Reagir a mudanças:  P.chave = valor;  stage.notify('chave', valor);
   Pausar / retomar:    stage.pause();  stage.play();
   Liberar GPU e memória ao sair:  stage.destroy(); */
<\/script>
</body>
</html>
`;
  }

  /** Trecho de "implementação": parâmetros + função run + montagem */
  function buildImpl(def, P) {
    return `/* ${def.title} — ${def.tech.join(' · ')}
   Requer o núcleo LUMEN (veja a aba "HTML standalone"). */

const params = ${JSON.stringify(P, null, 2)};

${dedent(def.run.toString())}

const stage = CORE.createStage(document.querySelector('#palco'), ${JSON.stringify(def.stage || { type: '2d' })});
run(stage, params, CORE);

// stage.pause() / stage.play() · stage.destroy() libera a GPU e a memória
`;
  }

  /* ---------- painel de controles ---------- */
  function createControls(params, P, onChange) {
    const root = h('div', { class: 'controls' });
    const syncs = [];
    params.forEach((p) => {
      const row = h('div', { class: 'ctl ctl-' + p.type });
      const id = 'c-' + p.key + '-' + Math.random().toString(36).slice(2, 6);
      const label = h('label', { for: id, title: 'Duplo clique restaura o valor original' }, p.label);
      const reset = () => { P[p.key] = p.value; sync(); onChange(p.key, P[p.key]); };
      label.addEventListener('dblclick', reset);
      let sync = () => {};
      if (p.type === 'range') {
        const dec = (String(p.step).split('.')[1] || '').length;
        const input = h('input', { id, type: 'range', min: p.min, max: p.max, step: p.step });
        const out = h('output', { for: id });
        const paint = () => {
          const v = Number(P[p.key]);
          input.style.setProperty('--p', (((v - p.min) / (p.max - p.min)) * 100).toFixed(1) + '%');
          out.textContent = v.toFixed(dec);
        };
        input.addEventListener('input', () => { P[p.key] = parseFloat(input.value); paint(); onChange(p.key, P[p.key]); });
        sync = () => { input.value = P[p.key]; paint(); };
        row.append(h('div', { class: 'ctl-top' }, label, out), input);
      } else if (p.type === 'select') {
        const sel = h('select', { id }, p.options.map((o) => h('option', { value: o.value }, o.label)));
        sel.addEventListener('change', () => { P[p.key] = sel.value; onChange(p.key, sel.value); });
        sync = () => { sel.value = P[p.key]; };
        row.append(h('div', { class: 'ctl-top' }, label), sel);
      } else if (p.type === 'toggle') {
        const b = h('button', { id, type: 'button', role: 'switch', class: 'switch' }, h('i'));
        b.addEventListener('click', () => { P[p.key] = !P[p.key]; sync(); onChange(p.key, P[p.key]); });
        sync = () => { b.setAttribute('aria-checked', P[p.key] ? 'true' : 'false'); };
        row.classList.add('inline'); row.append(label, b);
      } else if (p.type === 'color') {
        const input = h('input', { id, type: 'color' });
        input.addEventListener('input', () => { P[p.key] = input.value; onChange(p.key, input.value); });
        sync = () => { input.value = P[p.key]; };
        row.classList.add('inline'); row.append(label, input);
      } else {
        const input = h('input', { id, type: 'text', maxlength: 28, spellcheck: 'false', autocomplete: 'off' });
        input.addEventListener('input', () => { P[p.key] = input.value; onChange(p.key, input.value); });
        sync = () => { if (document.activeElement !== input) input.value = P[p.key]; };
        row.append(h('div', { class: 'ctl-top' }, label), input);
      }
      syncs.push(sync); root.append(row);
    });
    const api = { el: root, sync() { syncs.forEach((f) => f()); } };
    api.sync();
    return api;
  }

  /** Deduz controles a partir de um objeto de parâmetros solto (playground JS) */
  function inferParams(P) {
    const out = [];
    Object.keys(P).forEach((key) => {
      const v = P[key];
      if (typeof v === 'number') {
        const a = Math.abs(v);
        const max = a === 0 ? 1 : a * 3, min = v < 0 ? -max : 0;
        const step = Number.isInteger(v) && a >= 5 ? 1 : a === 0 ? 0.01 : Math.max(0.001, +(a / 100).toPrecision(1));
        out.push({ key, label: key, type: 'range', min, max, step, value: v });
      } else if (typeof v === 'boolean') out.push({ key, label: key, type: 'toggle', value: v });
      else if (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)) out.push({ key, label: key, type: 'color', value: v });
      else if (typeof v === 'string') out.push({ key, label: key, type: 'text', value: v });
    });
    return out;
  }

  /* ---------- editor de código (textarea + camada de realce) ---------- */
  function createEditor({ value = '', lang = 'js', onInput, onRun }) {
    const gutter = h('pre', { class: 'ed-gutter', 'aria-hidden': 'true' });
    const hl = h('pre', { class: 'ed-hl code', 'aria-hidden': 'true' });
    const ta = h('textarea', {
      class: 'ed-ta', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', wrap: 'off',
      'aria-label': 'Editor de código',
    });
    const main = h('div', { class: 'ed-main' }, hl, ta);
    const el = h('div', { class: 'editor' }, gutter, main);
    let errLines = new Set(), curLang = lang;
    function paint() {
      const src = ta.value, n = src.split('\n').length;
      hl.innerHTML = highlight(src + '\n', curLang);
      let g = '';
      for (let i = 1; i <= n; i++) g += `<span class="${errLines.has(i) ? 'err' : ''}">${i}</span>`;
      gutter.innerHTML = g;
      sync();
    }
    function sync() {
      hl.scrollTop = gutter.scrollTop = ta.scrollTop; hl.scrollLeft = ta.scrollLeft;
    }
    ta.addEventListener('scroll', sync, { passive: true });
    ta.addEventListener('input', () => { paint(); if (onInput) onInput(ta.value); });
    ta.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); if (onRun) onRun(); return; }
      if (e.key === 'Tab' && !e.shiftKey) {
        e.preventDefault();
        const s = ta.selectionStart, en = ta.selectionEnd;
        ta.setRangeText('  ', s, en, 'end'); paint(); if (onInput) onInput(ta.value);
      }
    });
    ta.value = value; paint();
    return {
      el, ta,
      get: () => ta.value,
      set(v, l) { ta.value = v; if (l) curLang = l; errLines = new Set(); paint(); },
      mark(lines) { errLines = new Set(lines); paint(); },
    };
  }

  return { h, esc, icon, haptic, store, copy, download, toast, highlight, dedent, buildStandalone, buildImpl, createControls, inferParams, createEditor };
})();
