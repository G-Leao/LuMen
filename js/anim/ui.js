/* ==========================================================================
   CSS & Interface — animações de DOM: transforms 3D, blend modes, molas,
   motor de scroll e tipografia cinética. Palco do tipo 'dom'.
   ========================================================================== */

/* ---------------------------------------------------------------- 13 */
LAB.register({
  id: 'holo-card',
  title: 'Cartão Holográfico',
  category: 'ui',
  difficulty: 2,
  perf: 'leve',
  tech: ['CSS 3D', 'mix-blend-mode', 'Variáveis CSS', 'Mola amortecida'],
  tags: ['cartão', 'holográfico', 'tilt', 'foil', 'brilho', 'css', 'hover', 'parallax'],
  summary: 'Um cartão colecionável que inclina em 3D, reflete luz e exibe um foil arco-íris que desliza conforme o ponteiro — tudo com CSS (gradientes e blend modes) e uma mola amortecida em JS.',
  how: [
    'O JS só escreve variáveis CSS (--rx, --ry, --mx, --my); toda a aparência vem de gradientes e blend modes — o navegador faz a composição na GPU.',
    'A inclinação passa por uma mola amortecida (a = k·Δ − c·v), o que dá peso e evita o "tremido" de seguir o cursor diretamente.',
    'O foil é um repeating-linear-gradient arco-íris com color-dodge; o glare é um radial-gradient posicionado no ponteiro com blend overlay.',
    'Camadas internas se deslocam em quantidades diferentes (parallax) para sugerir profundidade dentro do cartão.',
  ],
  stage: { type: 'dom', touch: 'none' },
  poster: { frames: 60, dt: 1 / 30 },
  params: [
    { key: 'rarity', label: 'Raridade', type: 'select', value: 'legend', options: [
      { value: 'rare', label: 'Rara' }, { value: 'epic', label: 'Épica' }, { value: 'legend', label: 'Lendária' }] },
    { key: 'tilt', label: 'Inclinação máxima (°)', type: 'range', min: 4, max: 40, step: 1, value: 20 },
    { key: 'stiffness', label: 'Rigidez da mola', type: 'range', min: 40, max: 320, step: 5, value: 130 },
    { key: 'foil', label: 'Intensidade do foil', type: 'range', min: 0, max: 1.6, step: 0.02, value: 1 },
    { key: 'glare', label: 'Reflexo (glare)', type: 'range', min: 0, max: 1.6, step: 0.02, value: 1 },
    { key: 'hueShift', label: 'Deslocar matiz (°)', type: 'range', min: 0, max: 360, step: 1, value: 0 },
    { key: 'idle', label: 'Movimento automático', type: 'toggle', value: true },
  ],
  run: function run(stage, P, CORE) {
    const root = stage.root;
    root.innerHTML = `
    <style>
      .hc-scene{position:absolute;inset:0;display:grid;place-items:center;perspective:1000px;
        background:radial-gradient(ellipse at 50% 25%,#1b2142 0%,#090b14 65%),#07080d}
      .hc-card{--rx:0deg;--ry:0deg;--mx:50%;--my:50%;--px:0;--py:0;--o:0;--hue:0deg;--foil:1;--glare:1;
        position:relative;height:min(80%,540px);aspect-ratio:5/7;border-radius:4.5% / 3.2%;
        transform:rotateY(var(--ry)) rotateX(var(--rx));will-change:transform;overflow:hidden;isolation:isolate;
        background:#0b0e1c;box-shadow:0 40px 70px -25px rgba(0,0,0,.85),0 0 0 1px rgba(255,255,255,.1),
        0 0 calc(40px*var(--o)) rgba(120,140,255,.25);font-family:ui-sans-serif,system-ui,"Segoe UI",sans-serif;color:#fff}
      .hc-card[data-rarity=legend]{box-shadow:0 40px 70px -25px rgba(0,0,0,.85),0 0 0 2px rgba(255,214,120,.55),0 0 calc(50px*var(--o)) rgba(255,200,90,.3)}
      .hc-art{position:absolute;inset:3.2% 5% 36% 5%;border-radius:3%;overflow:hidden;
        background:linear-gradient(180deg,#1d1259 0%,#7a2a89 48%,#ff7a6b 82%,#ffc77a 100%)}
      .hc-art>*{position:absolute;transition:none}
      .hc-sun{left:50%;top:43%;width:38%;aspect-ratio:1;border-radius:50%;translate:-50% -50%;
        transform:translate(calc(var(--px)*-4%),calc(var(--py)*-4%));background:radial-gradient(circle,#fff6d6 0 38%,#ffd27a 60%,#ff9a5c 100%);
        box-shadow:0 0 60px 20px rgba(255,170,90,.55)}
      .hc-stars{inset:0;background-image:radial-gradient(1.2px 1.2px at 20% 20%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 70% 14%,#fff 50%,transparent 51%),
        radial-gradient(1.4px 1.4px at 85% 38%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 35% 40%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 12% 52%,#fff 50%,transparent 51%);
        transform:translate(calc(var(--px)*-2%),calc(var(--py)*-2%));opacity:.8}
      .hc-m{left:-10%;right:-10%;bottom:0}
      .hc-m1{height:46%;background:#3a1a68;clip-path:polygon(0 100%,0 55%,14% 30%,28% 55%,44% 18%,62% 52%,78% 28%,100% 58%,100% 100%);transform:translate(calc(var(--px)*2.5%),calc(var(--py)*1%))}
      .hc-m2{height:34%;background:#241047;clip-path:polygon(0 100%,0 50%,18% 26%,36% 60%,55% 30%,72% 62%,90% 34%,100% 48%,100% 100%);transform:translate(calc(var(--px)*5%),calc(var(--py)*2%))}
      .hc-m3{height:20%;background:#120a2b;clip-path:polygon(0 100%,0 40%,25% 18%,48% 52%,70% 22%,100% 46%,100% 100%);transform:translate(calc(var(--px)*8%),calc(var(--py)*3%))}
      .hc-head{position:absolute;left:7%;right:7%;top:63.5%;display:flex;justify-content:space-between;align-items:baseline}
      .hc-name{font-weight:900;font-size:clamp(14px,5.2cqw,28px);letter-spacing:.04em;text-shadow:0 2px 12px rgba(0,0,0,.6)}
      .hc-hp{font-weight:700;font-size:clamp(10px,3.2cqw,15px);opacity:.85}
      .hc-sub{position:absolute;left:7%;right:7%;top:70%;font-size:clamp(9px,2.7cqw,12px);opacity:.7;letter-spacing:.14em;text-transform:uppercase}
      .hc-box{position:absolute;left:7%;right:7%;bottom:6%;top:75.5%;display:grid;gap:5%;grid-template-columns:1fr 1fr;align-content:start}
      .hc-stat{background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12);border-radius:10px;padding:6% 8%;backdrop-filter:blur(2px)}
      .hc-stat b{display:block;font-size:clamp(12px,4cqw,20px)}
      .hc-stat span{font-size:clamp(8px,2.4cqw,11px);opacity:.65;letter-spacing:.1em;text-transform:uppercase}
      .hc-foil{position:absolute;inset:0;z-index:3;pointer-events:none;mix-blend-mode:color-dodge;
        opacity:calc(var(--foil) * (.14 + var(--o) * .5));
        background:repeating-linear-gradient(115deg,#ff0080 0%,#ffcc00 7%,#00ffa3 14%,#00c3ff 21%,#a200ff 28%,#ff0080 35%);
        background-size:260% 260%;background-position:calc(var(--mx)*1.2) calc(var(--my)*1.2);
        filter:hue-rotate(var(--hue)) saturate(1.5) brightness(.85) contrast(1.15)}
      .hc-card[data-rarity=rare] .hc-foil{background:repeating-linear-gradient(115deg,#2b6cff 0%,#8fd3ff 12%,#2b6cff 24%,#7fe7ff 36%);background-size:260% 260%;background-position:calc(var(--mx)*1.2) calc(var(--my)*1.2)}
      .hc-card[data-rarity=epic] .hc-foil{background:repeating-linear-gradient(115deg,#ff5fd0 0%,#8a5bff 12%,#5bc7ff 24%,#ff5fd0 36%);background-size:260% 260%;background-position:calc(var(--mx)*1.2) calc(var(--my)*1.2)}
      .hc-spark{position:absolute;inset:0;z-index:4;pointer-events:none;mix-blend-mode:overlay;opacity:calc(var(--foil)*(.2 + var(--o)*.6));
        background-image:radial-gradient(circle at 20% 30%,#fff 0 1.2px,transparent 2.4px),radial-gradient(circle at 70% 60%,#fff 0 1px,transparent 2px),radial-gradient(circle at 45% 80%,#fff 0 1.4px,transparent 2.8px),radial-gradient(circle at 85% 20%,#fff 0 1px,transparent 2px);
        background-size:90px 90px,130px 130px,110px 110px,150px 150px;background-position:calc(var(--mx)*-1.5) calc(var(--my)*-1.5)}
      .hc-card[data-rarity=rare] .hc-spark{opacity:0}
      .hc-glare{position:absolute;inset:0;z-index:5;pointer-events:none;mix-blend-mode:overlay;opacity:calc(var(--glare) * var(--o));
        background:radial-gradient(farthest-corner circle at var(--mx) var(--my),rgba(255,255,255,.85) 0%,rgba(255,255,255,.18) 32%,transparent 62%)}
      .hc-card{container-type:inline-size}
    </style>
    <div class="hc-scene">
      <div class="hc-card" data-rarity="legend">
        <div class="hc-art"><div class="hc-stars"></div><div class="hc-sun"></div>
          <div class="hc-m hc-m1"></div><div class="hc-m hc-m2"></div><div class="hc-m hc-m3"></div></div>
        <div class="hc-head"><span class="hc-name">AURORA</span><span class="hc-hp">120 PS</span></div>
        <div class="hc-sub">Guardiã do Amanhecer · Nº 042/099</div>
        <div class="hc-box">
          <div class="hc-stat"><b>Luz Solar</b><span>Ataque · 60</span></div>
          <div class="hc-stat"><b>Véu Estelar</b><span>Defesa · 40</span></div>
        </div>
        <div class="hc-foil"></div><div class="hc-spark"></div><div class="hc-glare"></div>
      </div>
    </div>`;
    const card = root.querySelector('.hc-card');
    let rx = 0, ry = 0, vx = 0, vy = 0, mx = 50, my = 50, o = 0;

    stage.onFrame((t, dt) => {
      const p = stage.pointer;
      let tx = 0, ty = 0, tmx = 50, tmy = 50, to = 0;
      if (p.inside) { tx = -p.ny * P.tilt; ty = p.nx * P.tilt; tmx = (p.nx + 1) * 50; tmy = (1 - p.ny) * 50; to = 1; }
      else if (P.idle) { tx = Math.sin(t * 0.9) * P.tilt * 0.45; ty = Math.cos(t * 0.65) * P.tilt * 0.65; tmx = 50 + Math.cos(t * 0.65) * 32; tmy = 50 - Math.sin(t * 0.9) * 32; to = 0.65; }
      const k = P.stiffness, c = 2 * Math.sqrt(k) * 0.75, h = Math.min(dt, 1 / 30);
      vx += ((tx - rx) * k - vx * c) * h; rx += vx * h;
      vy += ((ty - ry) * k - vy * c) * h; ry += vy * h;
      const s = 1 - Math.exp(-Math.min(dt, 0.1) * 9);
      mx += (tmx - mx) * s; my += (tmy - my) * s; o += (to - o) * s;
      const st = card.style;
      st.setProperty('--rx', rx.toFixed(2) + 'deg'); st.setProperty('--ry', ry.toFixed(2) + 'deg');
      st.setProperty('--mx', mx.toFixed(1) + '%'); st.setProperty('--my', my.toFixed(1) + '%');
      st.setProperty('--px', ((mx - 50) / 50).toFixed(3)); st.setProperty('--py', ((my - 50) / 50).toFixed(3));
      st.setProperty('--o', o.toFixed(3));
      st.setProperty('--hue', (P.hueShift + (mx - 50) * 1.2).toFixed(1) + 'deg');
      st.setProperty('--foil', P.foil); st.setProperty('--glare', P.glare);
      if (card.dataset.rarity !== P.rarity) card.dataset.rarity = P.rarity;
    });
  },
});

/* ---------------------------------------------------------------- 14 */
LAB.register({
  id: 'scroll-scene',
  title: 'Cena Guiada por Scroll',
  category: 'ui',
  difficulty: 3,
  perf: 'leve',
  tech: ['Scroll-driven', 'Position: sticky', 'Mini timeline engine', 'Easing'],
  tags: ['scroll', 'scrolltrigger', 'timeline', 'parallax', 'scrub', 'pin', 'narrativa'],
  summary: 'Um mini ScrollTrigger escrito do zero: a cena fica fixada (pin) enquanto o scroll controla uma linha do tempo com keyframes — céu que escurece, sol e lua em arco, montanhas em parallax e capítulos que surgem. Role dentro do palco!',
  how: [
    'A cena usa position: sticky dentro de um contêiner rolável: ela "gruda" enquanto o trilho de scroll passa — o mesmo efeito do pin do ScrollTrigger, sem JS de layout.',
    'progress = scrollTop / (scrollHeight − clientHeight). Um motor de keyframes mapeia esse 0–1 para transform e opacity de cada elemento.',
    'Scrub suavizado: o valor exibido persegue o alvo com decaimento exponencial (1 − e^(−dt·k)), igual a scrub: 0.6 no GSAP.',
    'Só transform e opacity são animados, propriedades que o navegador compõe na GPU sem recalcular layout.',
  ],
  stage: { type: 'dom', touch: 'pan-y' },
  poster: { frames: 100, dt: 1 / 30 },
  params: [
    { key: 'auto', label: 'Demonstração automática', type: 'toggle', value: true },
    { key: 'palette', label: 'Paleta', type: 'select', value: 'dusk', options: [
      { value: 'dusk', label: 'Crepúsculo' }, { value: 'aurora', label: 'Aurora' }, { value: 'desert', label: 'Deserto' }] },
    { key: 'scrub', label: 'Suavização (scrub, s)', type: 'range', min: 0, max: 2, step: 0.05, value: 0.5 },
    { key: 'ease', label: 'Easing', type: 'select', value: 'inOut', options: [
      { value: 'linear', label: 'Linear' }, { value: 'inOut', label: 'Suave (in-out)' },
      { value: 'out', label: 'Saída (out cúbico)' }, { value: 'back', label: 'Overshoot (back)' }] },
    { key: 'pages', label: 'Comprimento do scroll', type: 'range', min: 3, max: 10, step: 0.5, value: 6 },
    { key: 'markers', label: 'Mostrar marcadores', type: 'toggle', value: true },
  ],
  run: function run(stage, P, CORE) {
    const root = stage.root;
    root.innerHTML = `
    <style>
      .ss-scroll{position:absolute;inset:0;overflow-y:auto;overflow-x:hidden;scrollbar-width:none;overscroll-behavior:contain;background:#07080d}
      .ss-scroll::-webkit-scrollbar{display:none}
      .ss-pin{position:sticky;top:0;overflow:hidden;font-family:ui-sans-serif,system-ui,"Segoe UI",sans-serif;color:#fff}
      .ss-sky{position:absolute;inset:0;background:linear-gradient(180deg,var(--s1),var(--s2))}
      .ss-stars{position:absolute;inset:0;opacity:0;background-image:radial-gradient(1.4px 1.4px at 12% 18%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 30% 8%,#fff 50%,transparent 51%),
        radial-gradient(1.6px 1.6px at 55% 22%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 78% 12%,#fff 50%,transparent 51%),radial-gradient(1.3px 1.3px at 90% 30%,#fff 50%,transparent 51%),
        radial-gradient(1px 1px at 66% 36%,#fff 50%,transparent 51%),radial-gradient(1.2px 1.2px at 20% 40%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 44% 5%,#fff 50%,transparent 51%)}
      .ss-orb{position:absolute;left:50%;top:50%;border-radius:50%;will-change:transform,opacity}
      .ss-sun{width:15vmin;height:15vmin;margin:-7.5vmin 0 0 -7.5vmin;background:radial-gradient(circle,#fff7da 0 40%,#ffd27a 62%,#ff9a5c 100%);box-shadow:0 0 8vmin 3vmin rgba(255,170,90,.55)}
      .ss-moon{width:10vmin;height:10vmin;margin:-5vmin 0 0 -5vmin;background:radial-gradient(circle at 35% 35%,#fff 0,#e9eeff 55%,#aab4d8 100%);box-shadow:0 0 6vmin 1.5vmin rgba(190,205,255,.4)}
      .ss-m{position:absolute;left:-8%;right:-8%;bottom:-2%;will-change:transform}
      .ss-m1{height:48%;background:var(--m1);clip-path:polygon(0 100%,0 52%,12% 30%,26% 54%,42% 16%,60% 50%,76% 24%,100% 56%,100% 100%)}
      .ss-m2{height:36%;background:var(--m2);clip-path:polygon(0 100%,0 48%,18% 24%,36% 58%,56% 28%,72% 60%,90% 30%,100% 46%,100% 100%)}
      .ss-m3{height:22%;background:var(--m3);clip-path:polygon(0 100%,0 38%,24% 16%,48% 50%,70% 20%,100% 44%,100% 100%)}
      .ss-title,.ss-cap{position:absolute;left:0;right:0;text-align:center;will-change:transform,opacity;padding:0 6%}
      .ss-title{top:30%;font-weight:900;font-size:clamp(26px,8vmin,64px);letter-spacing:-.02em;line-height:1.02;text-shadow:0 2px 6px rgba(30,8,40,.35),0 6px 40px rgba(30,8,40,.55)}
      .ss-title small{display:block;font-size:clamp(10px,2vmin,14px);letter-spacing:.3em;font-weight:600;opacity:.75;margin-top:2vmin;text-transform:uppercase}
      .ss-cap{top:22%;font-weight:700;font-size:clamp(18px,5vmin,40px);letter-spacing:-.01em;opacity:0;text-shadow:0 4px 24px rgba(0,0,0,.5)}
      .ss-cap small{display:block;font-weight:500;font-size:clamp(10px,2.1vmin,15px);opacity:.75;margin-top:1.2vmin}
      .ss-bar{position:absolute;left:0;bottom:0;height:3px;background:linear-gradient(90deg,#b6ff5c,#7c6bff);transform-origin:0 50%}
      .ss-rail{position:absolute;right:10px;top:12px;bottom:12px;width:34px;pointer-events:none;font:600 9px/1 ui-monospace,Menlo,Consolas,monospace;color:#b6ff5c}
      .ss-rail i{position:absolute;right:0;width:18px;border-top:1px solid rgba(182,255,92,.7)}
      .ss-rail i::before{content:attr(data-l);position:absolute;right:22px;top:-5px;white-space:nowrap;opacity:.8}
      .ss-handle{position:absolute;right:0;width:34px;border-top:2px solid #ff5fa8;color:#ff5fa8}
      .ss-handle::before{content:attr(data-v);position:absolute;right:38px;top:-6px}
      .ss-hint{position:absolute;left:0;right:0;bottom:14px;text-align:center;font:600 10px ui-sans-serif,system-ui;letter-spacing:.25em;text-transform:uppercase;opacity:.6}
    </style>
    <div class="ss-scroll"><div class="ss-track"><div class="ss-pin">
      <div class="ss-sky"></div><div class="ss-stars"></div>
      <div class="ss-orb ss-sun"></div><div class="ss-orb ss-moon"></div>
      <div class="ss-m ss-m1"></div><div class="ss-m ss-m2"></div><div class="ss-m ss-m3"></div>
      <div class="ss-title">Do amanhecer ao breu<small>role para viajar no tempo</small></div>
      <div class="ss-cap" data-i="0">O sol cruza o céu<small>pin + scrub em ação</small></div>
      <div class="ss-cap" data-i="1">A luz vai embora<small>cores interpoladas pelo progresso</small></div>
      <div class="ss-cap" data-i="2">As estrelas despertam<small>só transform e opacity</small></div>
      <div class="ss-bar"></div>
      <div class="ss-rail"></div>
    </div></div></div>`;
    const scroller = root.querySelector('.ss-scroll'), track = root.querySelector('.ss-track'), pin = root.querySelector('.ss-pin');
    const $ = (s) => root.querySelector(s), $$ = (s) => [...root.querySelectorAll(s)];
    const sun = $('.ss-sun'), moon = $('.ss-moon'), stars = $('.ss-stars'), title = $('.ss-title'), bar = $('.ss-bar'), rail = $('.ss-rail');
    const m1 = $('.ss-m1'), m2 = $('.ss-m2'), m3 = $('.ss-m3'), caps = $$('.ss-cap');

    /* ---- mini motor: easings + keyframes + cores ---- */
    const EASE = {
      linear: (t) => t,
      inOut: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
      out: (t) => 1 - Math.pow(1 - t, 3),
      back: (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
    };
    /** keys: [[progresso, valor], ...] — interpola entre o par que contém p */
    const sample = (keys, p) => {
      if (p <= keys[0][0]) return keys[0][1];
      for (let i = 1; i < keys.length; i++) {
        if (p <= keys[i][0]) {
          const [a, va] = keys[i - 1], [b, vb] = keys[i];
          return va + (vb - va) * EASE[P.ease]((p - a) / (b - a));
        }
      }
      return keys[keys.length - 1][1];
    };
    const PAL = {
      dusk: [[0, '#ff9468', '#cf4f7c'], [0.45, '#3b2a7a', '#e0627a'], [0.75, '#0b0f2e', '#2a1850'], [1, '#03040d', '#0a0b24']],
      aurora: [[0, '#3fa9d6', '#79dcc0'], [0.45, '#1f6b8f', '#6fe0b6'], [0.75, '#071a3a', '#1a6a6a'], [1, '#02040f', '#0a2a3a']],
      desert: [[0, '#eaa25a', '#d9673a'], [0.45, '#c8562f', '#ff8f4a'], [0.75, '#3a1530', '#8a2f45'], [1, '#07040e', '#1c0f2a']],
    };
    const hexRgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
    const mixHex = (a, b, t) => { const A = hexRgb(a), B = hexRgb(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };
    const skyAt = (p) => {
      const pal = PAL[P.palette] || PAL.dusk;
      let i = 1; while (i < pal.length - 1 && p > pal[i][0]) i++;
      const [a, ta1, ta2] = pal[i - 1], [b, tb1, tb2] = pal[i];
      const t = EASE.inOut(Math.max(0, Math.min(1, (p - a) / (b - a))));
      return [mixHex(ta1, tb1, t), mixHex(ta2, tb2, t)];
    };

    /* ---- layout ---- */
    function layout() {
      pin.style.height = stage.h + 'px';
      track.style.height = stage.h * P.pages + 'px';
      buildRail();
    }
    function buildRail() {
      rail.innerHTML = '';
      rail.style.display = P.markers ? 'block' : 'none';
      [[0.2, 'cap1'], [0.45, 'cap2'], [0.7, 'cap3'], [1, 'end']].forEach(([v, l]) => {
        const i = document.createElement('i'); i.style.top = v * 100 + '%'; i.dataset.l = l + ' ' + v.toFixed(2); rail.appendChild(i);
      });
      const hnd = document.createElement('div'); hnd.className = 'ss-handle'; rail.appendChild(hnd);
    }
    stage.onResize(layout);
    stage.watch(['pages', 'markers'], layout);

    let shown = 0, touched = false;
    ['wheel', 'pointerdown', 'touchstart', 'keydown'].forEach((ev) => scroller.addEventListener(ev, () => { touched = true; }, { passive: true }));

    const capWin = [[0.16, 0.24, 0.34, 0.42], [0.42, 0.5, 0.6, 0.68], [0.68, 0.76, 0.86, 0.96]];
    stage.onFrame((t, dt) => {
      const max = Math.max(1, scroller.scrollHeight - scroller.clientHeight);
      if (P.auto && !touched) scroller.scrollTop = max * (0.5 - 0.5 * Math.cos(t * 0.32));
      const target = Math.max(0, Math.min(1, scroller.scrollTop / max));
      const k = P.scrub <= 0.001 ? 1 : 1 - Math.exp(-dt / (P.scrub * 0.35));
      shown += (target - shown) * k;
      const p = shown, W = stage.w, H = stage.h;

      const [s1, s2] = skyAt(p);
      pin.style.setProperty('--s1', s1); pin.style.setProperty('--s2', s2);
      const night = sample([[0, 0], [0.45, 0.2], [0.75, 0.9], [1, 1]], p);
      pin.style.setProperty('--m1', mixHex('#7a3a6a', '#0d0a1e', night));
      pin.style.setProperty('--m2', mixHex('#4e2457', '#080616', night));
      pin.style.setProperty('--m3', mixHex('#2a1240', '#04030c', night));

      /* sol: arco da esquerda para a direita, some ao anoitecer */
      const sunX = sample([[0, -0.32], [0.5, 0.05], [0.7, 0.28]], p), sunY = sample([[0, 0.12], [0.18, -0.2], [0.5, -0.05], [0.72, 0.46]], p);
      sun.style.transform = `translate(${sunX * W}px,${sunY * H}px)`;
      sun.style.opacity = sample([[0, 1], [0.62, 1], [0.74, 0]], p);
      const moonX = sample([[0.55, 0.45], [1, -0.18]], p), moonY = sample([[0.55, 0.5], [0.8, -0.2], [1, -0.28]], p);
      moon.style.transform = `translate(${moonX * W}px,${moonY * H}px)`;
      moon.style.opacity = sample([[0.55, 0], [0.75, 1]], p);
      stars.style.opacity = sample([[0.5, 0], [0.85, 1]], p);

      m1.style.transform = `translateY(${sample([[0, 0.05], [1, -0.02]], p) * H}px)`;
      m2.style.transform = `translateY(${sample([[0, 0.12], [1, -0.04]], p) * H}px)`;
      m3.style.transform = `translateY(${sample([[0, 0.2], [1, -0.06]], p) * H}px)`;

      title.style.opacity = sample([[0, 1], [0.12, 0]], p);
      title.style.transform = `translateY(${sample([[0, 0], [0.12, -0.12]], p) * H}px) scale(${sample([[0, 1], [0.12, 1.15]], p)})`;
      caps.forEach((c, i) => {
        const [a, b, d, e] = capWin[i];
        const o = sample([[a, 0], [b, 1], [d, 1], [e, 0]], p);
        c.style.opacity = o; c.style.transform = `translateY(${(1 - o) * 0.06 * H}px)`;
      });
      bar.style.transform = `scaleX(${p})`;
      const hnd = rail.querySelector('.ss-handle');
      if (hnd && P.markers) { hnd.style.top = p * 100 + '%'; hnd.dataset.v = p.toFixed(3); }
    });
  },
});

/* ---------------------------------------------------------------- 15 */
LAB.register({
  id: 'kinetic-type',
  title: 'Tipografia Cinética',
  category: 'ui',
  difficulty: 2,
  perf: 'leve',
  tech: ['DOM', 'Transforms 2D/3D', 'Per-letter animation', 'requestAnimationFrame'],
  tags: ['texto', 'tipografia', 'scramble', 'onda', 'magnético', 'flip', 'split text'],
  summary: 'Quatro motores de animação de texto sobre as mesmas letras: onda senoidal, campo magnético que reage ao ponteiro, decodificação estilo "hacker" e flip 3D escalonado. Digite seu próprio texto.',
  how: [
    'O texto é dividido em um <span> por letra (o "split text" do GSAP); cada um recebe seu próprio transform a cada quadro.',
    'Onda: y = sin(t·v + i·φ) — o deslocamento de fase por índice cria a propagação. A cor também anda com i e t.',
    'Magnético: a distância letra→ponteiro vira uma força com queda quadrática; um filtro de mola suaviza o retorno.',
    'Decodificar: cada letra mostra caracteres aleatórios até seu instante de revelação (i × atraso); depois fixa o caractere real.',
  ],
  stage: { type: 'dom', touch: 'none' },
  poster: { frames: 50, dt: 1 / 30, t: 0.6 },
  params: [
    { key: 'text', label: 'Texto', type: 'text', value: 'MOVIMENTO' },
    { key: 'mode', label: 'Efeito', type: 'select', value: 'wave', options: [
      { value: 'wave', label: 'Onda' }, { value: 'magnet', label: 'Magnético' },
      { value: 'decode', label: 'Decodificar' }, { value: 'flip', label: 'Flip 3D' }] },
    { key: 'speed', label: 'Velocidade', type: 'range', min: 0.2, max: 3, step: 0.05, value: 1 },
    { key: 'amp', label: 'Amplitude', type: 'range', min: 0.2, max: 2.5, step: 0.05, value: 1 },
    { key: 'radius', label: 'Raio (magnético)', type: 'range', min: 80, max: 420, step: 5, value: 220 },
    { key: 'size', label: 'Tamanho', type: 'range', min: 0.5, max: 1.4, step: 0.02, value: 1 },
    { key: 'hue', label: 'Matiz', type: 'range', min: 0, max: 360, step: 1, value: 150 },
  ],
  run: function run(stage, P, CORE) {
    const root = stage.root;
    root.innerHTML = `
    <style>
      .kt-scene{position:absolute;inset:0;display:grid;place-items:center;perspective:900px;
        background:radial-gradient(ellipse at 50% 40%,#161a30 0%,#07080d 70%)}
      .kt-line{display:flex;justify-content:center;white-space:pre;font-family:"Arial Black",Impact,"Helvetica Neue",ui-sans-serif,system-ui,sans-serif;
        font-weight:900;letter-spacing:-.02em;line-height:1;transform-style:preserve-3d}
      .kt-l{display:inline-block;will-change:transform;transform-style:preserve-3d}
    </style><div class="kt-scene"><div class="kt-line"></div></div>`;
    const line = root.querySelector('.kt-line');
    const CHARS = '!<>-_\\/[]{}=+*^?#ABCDEFGHJKLMNPQRSTUVWXYZ0123456789';
    let L = [], txt = '', fs = 60;

    function build() {
      txt = String(P.text || ' ').slice(0, 26);
      line.textContent = '';
      L = [...txt].map((ch) => {
        const el = document.createElement('span'); el.className = 'kt-l';
        el.textContent = ch === ' ' ? ' ' : ch; line.appendChild(el);
        return { el, ch, cx: 0, cy: 0, x: 0, y: 0, s: 1 };
      });
      fit();
    }
    function fit() {
      fs = Math.min(stage.h * 0.3 * P.size, 320);
      line.style.fontSize = fs + 'px';
      L.forEach((l) => { l.el.style.transform = 'none'; });
      const lw = line.getBoundingClientRect().width;
      const maxW = stage.w * 0.86;
      if (lw > maxW) { fs *= maxW / lw; line.style.fontSize = fs + 'px'; }
      const base = root.getBoundingClientRect();
      L.forEach((l) => {
        const r = l.el.getBoundingClientRect();
        l.cx = r.left - base.left + r.width / 2; l.cy = r.top - base.top + r.height / 2;
      });
    }
    stage.onResize(fit);
    stage.watch(['text'], build);
    stage.watch(['size'], fit);
    build();

    const ease = (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
    stage.onFrame((t, dt) => {
      const p = stage.pointer, sp = P.speed, A = P.amp;
      const n = L.length;
      for (let i = 0; i < n; i++) {
        const l = L[i], el = l.el;
        let tx = 0, ty = 0, rot = 0, sc = 1, col = '', op = 1, rotX = 0, show = l.ch === ' ' ? ' ' : l.ch;
        const hue = P.hue + i * (240 / Math.max(n, 1)) * 0.5;
        if (P.mode === 'wave') {
          const ph = t * sp * 2.4 + i * 0.55;
          ty = Math.sin(ph) * fs * 0.2 * A; rot = Math.cos(ph) * 7 * A; sc = 1 + Math.sin(ph) * 0.06 * A;
          col = `hsl(${hue + t * 30 * sp},85%,${62 + Math.sin(ph) * 10}%)`;
        } else if (P.mode === 'magnet') {
          const dx = l.cx - p.x, dy = l.cy - p.y, d = Math.hypot(dx, dy) || 1, R = P.radius;
          let f = 0;
          if (p.inside && d < R) { const q = 1 - d / R; f = q * q * fs * 1.1 * A; sc = 1 + q * 0.5 * A; }
          const gx = (dx / d) * f, gy = (dy / d) * f;
          l.x += (gx - l.x) * (1 - Math.exp(-dt * 12)); l.y += (gy - l.y) * (1 - Math.exp(-dt * 12));
          tx = l.x; ty = l.y; rot = l.x * 0.12;
          col = `hsl(${hue + (p.inside ? Math.max(0, 1 - d / R) * 120 : 0)},85%,${64 + (f > 0 ? 8 : 0)}%)`;
        } else if (P.mode === 'decode') {
          const D = 4.2 / sp, local = t % D, reveal = 0.25 + i * 0.16, hideAt = D - 0.9 + i * 0.03;
          const scrambling = local < reveal || local > hideAt;
          if (scrambling && l.ch !== ' ') {
            if ((Math.floor(t * 28) + i) % 2 === 0 || !l.last) l.last = CHARS[(Math.random() * CHARS.length) | 0];
            show = l.last; col = `hsl(${hue},90%,66%)`; op = 0.85;
          } else col = '#f4f7ff';
          ty = scrambling ? Math.sin(t * 30 + i) * 1.5 : 0;
        } else {
          const ph = (t * sp * 0.45 + i * 0.1) % 1;
          const a = ph < 0.4 ? ease(ph / 0.4) * 360 : 0;
          rotX = a; op = 0.35 + 0.65 * Math.abs(Math.cos((a * Math.PI) / 180));
          col = `hsl(${hue},80%,${60 + 10 * Math.abs(Math.sin((a * Math.PI) / 180))}%)`;
        }
        el.style.transform = `translate3d(${tx.toFixed(2)}px,${ty.toFixed(2)}px,0) rotateX(${rotX.toFixed(1)}deg) rotate(${rot.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
        el.style.color = col; el.style.opacity = op;
        if (el.textContent !== show) el.textContent = show;
      }
    });
  },
});
