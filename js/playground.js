/* ==========================================================================
   LUMEN playground — editor GLSL com compilação ao vivo (+ sliders por
   comentário "// @range min max padrão") e editor JavaScript que executa
   qualquer função run(stage, P, CORE), inclusive as do catálogo.
   ========================================================================== */
window.PG = (function () {
  'use strict';
  const { h, icon, store, copy, download, toast, createControls, inferParams, createEditor, dedent, buildStandalone } = U;
  const embedded = (() => { try { return window.self !== window.top; } catch (_) { return true; } })();
  const errText = (e) => (e && e.message) || String(e);

  /* ------------------------------------------------------------ exemplos GLSL */
  const GLSL = {
    plasma: ['Plasma clássico', `// Uniforms automáticos: uRes (px), uTime (s), uMouse (xy px, z = pressionado, w = dentro)
// Saída: outColor. Sliders: comente "// @range mín máx padrão" ao lado de um uniform float.
uniform float uSpeed; // @range 0 3 1
uniform float uScale; // @range 1 12 4

void main() {
  vec2 uv = (gl_FragCoord.xy * 2.0 - uRes) / min(uRes.x, uRes.y);
  vec2 m = (uMouse.xy * 2.0 - uRes) / min(uRes.x, uRes.y);
  float t = uTime * uSpeed;
  vec2 p = uv * uScale;
  float v = sin(p.x + t) + sin((p.y + t) * 0.5) + sin((p.x + p.y + t) * 0.5);
  p += vec2(sin(t * 0.33), cos(t * 0.5)) * 2.0;
  v += sin(sqrt(dot(p, p) + 1.0) + t);
  v += 2.5 * exp(-length(uv - m) * 3.0) * uMouse.w;
  vec3 col = 0.5 + 0.5 * cos(3.14159 * (v * 0.5 + vec3(0.0, 0.33, 0.67)));
  outColor = vec4(col * (1.0 - 0.3 * length(uv * 0.5)), 1.0);
}
`],
    tunnel: ['Túnel infinito', `uniform float uTwist; // @range 0 6 2
uniform float uSpeed; // @range 0 4 1.2

void main() {
  vec2 uv = (gl_FragCoord.xy * 2.0 - uRes) / min(uRes.x, uRes.y);
  float a = atan(uv.y, uv.x);
  float r = length(uv);
  float z = 0.4 / r + uTime * uSpeed;
  float s = a / 3.14159 * 6.0 + z * uTwist * 0.2;
  float pat = smoothstep(0.45, 0.5, abs(fract(s) - 0.5)) * 0.8
            + smoothstep(0.45, 0.5, abs(fract(z) - 0.5)) * 0.8;
  vec3 col = (0.5 + 0.5 * cos(6.28318 * (z * 0.06 + vec3(0.0, 0.33, 0.67)))) * (0.15 + pat);
  col *= smoothstep(0.0, 0.6, r);
  outColor = vec4(col, 1.0);
}
`],
    voronoi: ['Voronoi animado', `uniform float uScale; // @range 2 16 7
uniform float uSpeed; // @range 0 3 0.6

vec2 hash2(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return fract(sin(p) * 43758.5453);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes.y * uScale;
  vec2 i = floor(uv), f = fract(uv);
  float d1 = 8.0, d2 = 8.0;
  vec2 id = vec2(0.0);
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(float(x), float(y));
      vec2 o = hash2(i + g);
      o = 0.5 + 0.5 * sin(uTime * uSpeed + 6.28318 * o);
      float d = length(g + o - f);
      if (d < d1) { d2 = d1; d1 = d; id = i + g; }
      else if (d < d2) { d2 = d; }
    }
  }
  vec3 col = 0.5 + 0.5 * cos(6.28318 * (hash2(id).x + vec3(0.0, 0.33, 0.67)));
  col *= 0.25 + 0.75 * (1.0 - d1);
  col = mix(vec3(1.0), col, smoothstep(0.0, 0.06, d2 - d1));
  outColor = vec4(col * 0.9, 1.0);
}
`],
    kaleido: ['Caleidoscópio fractal', `uniform float uFolds; // @range 2 12 6
uniform float uZoom;  // @range 0.5 4 1.6

void main() {
  vec2 uv = (gl_FragCoord.xy * 2.0 - uRes) / min(uRes.x, uRes.y);
  float a = atan(uv.y, uv.x), r = length(uv);
  float seg = 6.28318 / uFolds;
  a = abs(mod(a, seg) - seg * 0.5);
  vec2 p = vec2(cos(a), sin(a)) * r * uZoom;
  vec3 col = vec3(0.0);
  for (int i = 0; i < 6; i++) {
    float f = float(i);
    p = abs(p) / (dot(p, p) + 1e-4) - vec2(0.9 + 0.1 * sin(uTime * 0.3 + f), 0.6);
    col += 0.5 + 0.5 * cos(6.28318 * (length(p) * 0.3 + f * 0.15 + vec3(0.0, 0.33, 0.67) + uTime * 0.05));
  }
  outColor = vec4(col / 6.0 * smoothstep(1.4, 0.2, r), 1.0);
}
`],
    sdf: ['Esferas SDF com sombra', `uniform float uBlend; // @range 0.1 1.5 0.6

float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}
float map(vec3 p) {
  float t = uTime;
  float s1 = length(p - vec3(sin(t) * 0.9, 0.0, 0.0)) - 0.6;
  float s2 = length(p - vec3(0.0, cos(t * 1.3) * 0.8, sin(t * 0.7) * 0.5)) - 0.5;
  return min(smin(s1, s2, uBlend), p.y + 1.0);
}
vec3 normal(vec3 p) {
  vec2 e = vec2(0.001, 0.0);
  return normalize(vec3(map(p + e.xyy) - map(p - e.xyy),
                        map(p + e.yxy) - map(p - e.yxy),
                        map(p + e.yyx) - map(p - e.yyx)));
}
void main() {
  vec2 uv = (gl_FragCoord.xy * 2.0 - uRes) / uRes.y;
  vec3 ro = vec3(0.0, 0.4, 3.6), rd = normalize(vec3(uv, -1.7));
  float t = 0.0;
  for (int i = 0; i < 80; i++) {
    float d = map(ro + rd * t);
    if (d < 0.001 || t > 20.0) break;
    t += d;
  }
  vec3 sky = mix(vec3(0.02, 0.03, 0.06), vec3(0.1, 0.12, 0.25), uv.y * 0.5 + 0.5);
  vec3 col = sky;
  if (t < 20.0) {
    vec3 p = ro + rd * t, n = normal(p), L = normalize(vec3(0.6, 0.8, 0.4));
    float dif = clamp(dot(n, L), 0.0, 1.0);
    float sh = 1.0, st = 0.05;
    for (int i = 0; i < 24; i++) {
      float h = map(p + L * st);
      sh = min(sh, 8.0 * h / st);
      st += clamp(h, 0.02, 0.4);
      if (sh < 0.001) break;
    }
    col = (0.5 + 0.5 * cos(6.28318 * (dot(n, rd) + vec3(0.0, 0.33, 0.67) + 0.1))) * (0.1 + dif * clamp(sh, 0.0, 1.0));
    col = mix(col, sky, 1.0 - exp(-0.003 * t * t));
  }
  outColor = vec4(pow(col, vec3(0.45)), 1.0);
}
`],
    mandel: ['Mandelbrot com zoom', `uniform float uSpeed; // @range 0 1.5 0.5
uniform float uHue;   // @range 0 1 0.6

void main() {
  vec2 uv = (gl_FragCoord.xy * 2.0 - uRes) / min(uRes.x, uRes.y);
  float zoom = exp(mod(uTime * uSpeed, 9.0));
  vec2 c = vec2(-0.743643887037151, 0.131825904205330) + uv / zoom * 1.4;
  vec2 z = vec2(0.0);
  float n = 0.0;
  for (int i = 0; i < 400; i++) {
    z = vec2(z.x * z.x - z.y * z.y, 2.0 * z.x * z.y) + c;
    if (dot(z, z) > 256.0) break;
    n += 1.0;
  }
  float sm = n - log2(log2(dot(z, z))) + 4.0;
  vec3 col = n >= 399.0 ? vec3(0.0)
    : 0.5 + 0.5 * cos(6.28318 * (sm * 0.02 + vec3(0.0, 0.33, 0.67) + uHue));
  outColor = vec4(col, 1.0);
}
`],
  };

  /* ------------------------------------------------------------ exemplos JS (funções reais: toString vira o texto) */
  const JS = {
    blank: ['Modelo em branco (Canvas 2D)', '2d', { speed: 1, hue: 190 }, function run(stage, P, CORE) {
      const ctx = stage.ctx;
      // stage.w / stage.h: tamanho em px CSS · stage.pointer: posição e estado do ponteiro
      // CORE: createNoise, rng, hsl, hex, mat4, createFullscreen, createOrbit…
      stage.onFrame((t, dt) => {
        ctx.fillStyle = '#06070b';
        ctx.fillRect(0, 0, stage.w, stage.h);
        const x = stage.w / 2 + Math.cos(t * P.speed) * stage.w * 0.25;
        const y = stage.h / 2 + Math.sin(t * P.speed * 1.3) * stage.h * 0.25;
        ctx.fillStyle = CORE.hsl(P.hue + t * 30, 90, 62);
        ctx.beginPath();
        ctx.arc(x, y, 18, 0, CORE.TAU);
        ctx.fill();
      });
    }],
    orbits: ['Órbitas harmônicas', '2d', { count: 160, speed: 0.8, turns: 3, ratio: 1.5, size: 2.2, fade: 0.12, hue: 190 }, function run(stage, P, CORE) {
      const ctx = stage.ctx;
      stage.onFrame((t) => {
        const w = stage.w, h = stage.h;
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = 'rgba(6,7,11,' + P.fade + ')';
        ctx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = 'lighter';
        const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.38;
        for (let i = 0; i < P.count; i++) {
          const k = i / P.count;
          const a = t * P.speed * (0.4 + k) + k * CORE.TAU * P.turns;
          const r = R * (0.25 + 0.75 * Math.abs(Math.sin(k * Math.PI + t * 0.3)));
          ctx.fillStyle = CORE.hsl(P.hue + k * 160, 90, 60, 0.9);
          ctx.beginPath();
          ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a * P.ratio) * r, P.size, 0, CORE.TAU);
          ctx.fill();
        }
        ctx.globalCompositeOperation = 'source-over';
      });
    }],
    rain: ['Chuva de neon', '2d', { count: 420, speed: 1, wind: 1.5, hue: 185 }, function run(stage, P, CORE) {
      const ctx = stage.ctx;
      const spawn = (init) => ({ x: Math.random() * stage.w, y: init ? Math.random() * stage.h : -20, z: 0.3 + Math.random() * 0.7, h: Math.random() });
      const drops = Array.from({ length: Math.floor(P.count) }, () => spawn(true));
      stage.onFrame((t, dt) => {
        const w = stage.w, h = stage.h;
        ctx.fillStyle = 'rgba(5,6,12,0.28)';
        ctx.fillRect(0, 0, w, h);
        const wind = stage.pointer.nx * P.wind;
        ctx.lineCap = 'round';
        for (const d of drops) {
          const v = (260 + 720 * d.z) * P.speed * dt;
          const px = d.x, py = d.y;
          d.y += v;
          d.x += wind * d.z * 120 * dt;
          ctx.strokeStyle = CORE.hsl(P.hue + d.h * 80, 90, 55 + d.z * 25, 0.25 + d.z * 0.6);
          ctx.lineWidth = d.z * 1.8;
          ctx.beginPath();
          ctx.moveTo(px - wind * d.z * 4, py - v * 0.9);
          ctx.lineTo(d.x, d.y);
          ctx.stroke();
          if (d.y > h + 20 || d.x < -50 || d.x > w + 50) Object.assign(d, spawn(false));
        }
      });
    }],
    ripples: ['Ondulações (shader em JS)', 'webgl', { freq: 18, hue: 0.58 }, function run(stage, P, CORE) {
      const fs = CORE.createFullscreen(stage, `
        uniform float uFreq, uHue;
        void main() {
          vec2 uv = (gl_FragCoord.xy * 2.0 - uRes) / min(uRes.x, uRes.y);
          vec2 m = (uMouse.xy * 2.0 - uRes) / min(uRes.x, uRes.y);
          float d = length(uv - m);
          float v = sin(d * uFreq - uTime * 3.0) / (1.0 + d * 4.0);
          vec3 col = 0.5 + 0.5 * cos(6.28318 * (v * 0.5 + uHue + vec3(0.0, 0.33, 0.67)));
          outColor = vec4(col * (0.35 + 0.65 * smoothstep(-0.4, 0.6, v)), 1.0);
        }`);
      stage.onFrame(() => fs.draw((p) => { p.set('uFreq', P.freq); p.set('uHue', P.hue); }));
      stage.onDestroy(() => fs.destroy());
    }],
  };
  const jsText = (fn) => dedent(fn.toString());

  /* ------------------------------------------------------------ view */
  function view(opts) {
    const cleanups = [];
    let mode = 'glsl';
    let stage = null, glslProg = null, uniforms = {}, sliderSig = '', controls = null;

    /* ---- palco ---- */
    const host = h('div', { class: 'stage-host' });
    const msg = h('div', { class: 'stage-msg', hidden: true });
    const hud = h('div', { class: 'hud', 'aria-hidden': 'true' });
    const frame = h('div', { class: 'stage-frame pg-frame' }, host, msg, hud);
    const ctlWrap = h('div', { class: 'pg-controls' });

    function destroyStage() {
      if (glslProg) { try { glslProg.destroy(); } catch (_) { /* ignore */ } glslProg = null; }
      if (stage) { try { stage.destroy(); } catch (_) { /* ignore */ } stage = null; }
      host.textContent = '';
    }
    function showMsg(e) {
      msg.hidden = false;
      msg.replaceChildren(h('div', { class: 'msg-card' }, h('span', { html: icon('alert', 22) }), h('strong', {}, 'Não foi possível criar o palco'), h('p', {}, errText(e))));
    }
    function setControls(params, P, onChange, title) {
      ctlWrap.textContent = '';
      controls = null;
      if (!params.length) {
        ctlWrap.append(h('p', { class: 'pg-empty' }, mode === 'glsl'
          ? 'Declare um uniform float com o comentário // @range mín máx padrão para criar um slider.'
          : 'Coloque parâmetros no JSON abaixo do editor (números, booleanos, textos ou cores) e eles viram controles.'));
        return;
      }
      controls = createControls(params, P, onChange);
      ctlWrap.append(h('div', { class: 'panel-title' }, h('h2', {}, title), h('span', {}, params.length + (params.length === 1 ? ' controle' : ' controles'))), controls.el);
    }

    /* ---- barra de ferramentas do palco ---- */
    const playBtn = h('button', { class: 'tbtn', type: 'button', title: 'Pausar', 'aria-label': 'Pausar', html: icon('pause', 17) });
    function setPlay() { const p = !stage || stage.paused; playBtn.innerHTML = icon(p ? 'play' : 'pause', 17); playBtn.title = p ? 'Retomar' : 'Pausar'; playBtn.setAttribute('aria-label', playBtn.title); }
    playBtn.addEventListener('click', () => { if (stage) { stage.toggle(); setPlay(); } });
    const shotBtn = h('button', { class: 'tbtn', type: 'button', title: 'Capturar imagem', 'aria-label': 'Capturar imagem', html: icon('camera', 17), onclick: () => {
      if (!stage || !stage.canvas) { toast('A captura só está disponível para canvas.'); return; }
      const url = stage.capture('image/png');
      if (embedded) {
        const close = () => { box.remove(); };
        const box = h('div', { class: 'lightbox', role: 'dialog', onclick: close }, h('img', { src: url, alt: 'Captura do playground' }), h('p', {}, 'Clique com o botão direito (ou mantenha pressionado) para salvar. Clique fora para fechar.'));
        document.body.append(box);
      } else { download('lumen-playground.png', url, 'image/png'); toast('Imagem salva'); }
    } });
    const fsBtn = h('button', { class: 'tbtn', type: 'button', title: 'Tela cheia', 'aria-label': 'Tela cheia', html: icon('expand', 17), onclick: () => {
      try { if (document.fullscreenElement) document.exitFullscreen(); else frame.requestFullscreen().catch(() => toast('Tela cheia indisponível neste ambiente.')); } catch (_) { toast('Tela cheia indisponível neste ambiente.'); }
    } });
    const stageBar = h('div', { class: 'toolbar2' }, playBtn, h('span', { class: 'tb-sep' }), shotBtn, fsBtn);

    /* ======================== GLSL ======================== */
    const savedGlsl = store.get('pg-glsl', null);
    const glslEd = createEditor({ value: savedGlsl || GLSL.plasma[1], lang: 'glsl', onInput: () => { schedule(); store.set('pg-glsl', glslEd.get()); }, onRun: () => compile() });
    const status = h('div', { class: 'console', role: 'status', 'aria-live': 'polite' });
    let timer = 0;
    const schedule = () => { clearTimeout(timer); timer = setTimeout(compile, 380); };

    function parseSliders(src) {
      const re = /uniform\s+float\s+(\w+)\s*;\s*\/\/\s*@range\s+(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)/g;
      const out = []; let m;
      while ((m = re.exec(src))) {
        const min = parseFloat(m[2]), max = parseFloat(m[3]), value = parseFloat(m[4]);
        if (!(max > min)) continue;
        const step = Math.max(0.001, +((max - min) / 200).toPrecision(1));
        out.push({ key: m[1], label: m[1], type: 'range', min, max, step, value });
      }
      return out;
    }
    function glslStageReady() {
      if (stage && stage.gl) return true;
      destroyStage(); msg.hidden = true;
      try {
        stage = CORE.createStage(host, { type: 'webgl', maxDpr: 1.5, adaptive: true });
      } catch (e) { showMsg(e); return false; }
      stage.onFrame(() => { if (glslProg) glslProg.draw((p) => { for (const k in uniforms) p.set(k, uniforms[k]); }); });
      stage.onError = showMsg;
      setPlay();
      return true;
    }
    function compile() {
      clearTimeout(timer);
      if (mode !== 'glsl') return;
      const src = glslEd.get();
      if (!glslStageReady()) return;
      const t0 = performance.now();
      let prog;
      try { prog = CORE.createFullscreen(stage, src); } catch (e) {
        const H = CORE.FS_HEADER_LINES;
        const lines = [], items = [];
        const re = /ERROR:\s*\d+:(\d+):\s*([^\n]*)/g; let m;
        while ((m = re.exec(errText(e)))) { const n = Math.max(1, parseInt(m[1], 10) - H); lines.push(n); items.push(h('li', {}, h('b', {}, 'linha ' + n), ' ' + m[2])); }
        glslEd.mark(lines);
        status.className = 'console bad';
        status.replaceChildren(h('strong', {}, 'Erro de compilação'), items.length ? h('ul', {}, items) : h('pre', {}, errText(e)), h('em', {}, 'O último shader válido continua em execução.'));
        return;
      }
      if (glslProg) glslProg.destroy();
      glslProg = prog;
      glslEd.mark([]);
      status.className = 'console ok';
      status.replaceChildren(h('strong', {}, 'Compilado'), h('span', {}, ` em ${(performance.now() - t0).toFixed(0)} ms`));
      const sl = parseSliders(src);
      const sig = sl.map((s) => [s.key, s.min, s.max, s.value].join(':')).join('|');
      if (sig !== sliderSig) {
        sliderSig = sig;
        const next = {};
        sl.forEach((s) => { next[s.key] = s.key in uniforms ? Math.min(s.max, Math.max(s.min, uniforms[s.key])) : s.value; });
        uniforms = next;
        setControls(sl, uniforms, () => {}, 'Uniforms');
      }
    }
    const glslSel = h('select', { class: 'mini wide', 'aria-label': 'Exemplos de shader', onchange: () => {
      const k = glslSel.value; if (!GLSL[k]) return;
      glslEd.set(GLSL[k][1], 'glsl'); store.set('pg-glsl', GLSL[k][1]); uniforms = {}; sliderSig = ''; compile();
    } }, h('option', { value: '' }, 'Carregar exemplo…'), Object.entries(GLSL).map(([k, v]) => h('option', { value: k }, v[0])));

    function glslStandalone() {
      const src = glslEd.get();
      const sl = parseSliders(src);
      const P = {}; sl.forEach((s) => { P[s.key] = uniforms[s.key] != null ? uniforms[s.key] : s.value; });
      const esc = src.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${');
      const runSrc = `function run(stage, P, CORE) {
  const fs = CORE.createFullscreen(stage, \`
${esc}\`);
  stage.onFrame(() => fs.draw((p) => {${sl.map((s) => `\n    p.set('${s.key}', P.${s.key});`).join('')}
  }));
  stage.onDestroy(() => fs.destroy());
}`;
      return buildStandalone({ title: 'Shader do playground', stage: { type: 'webgl', maxDpr: 1.5, adaptive: true }, run: { toString: () => runSrc } }, P);
    }

    const glslPane = h('div', { class: 'pg-pane' },
      h('div', { class: 'pg-bar' }, glslSel,
        h('div', { class: 'pg-bar-actions' },
          h('button', { class: 'btn ghost sm', type: 'button', html: icon('copy', 15) + '<span>Copiar GLSL</span>', onclick: async () => toast((await copy(glslEd.get())) ? 'GLSL copiado' : 'Não foi possível copiar', 'ok') }),
          h('button', { class: 'btn primary sm', type: 'button', html: icon('copy', 15) + '<span>Copiar HTML</span>', onclick: async () => toast((await copy(glslStandalone())) ? 'HTML standalone copiado' : 'Não foi possível copiar') }))),
      glslEd.el, status,
      h('p', { class: 'pg-help' }, 'O shader é compilado enquanto você digita (Ctrl/Cmd + Enter força). Uniforms prontos: ', h('code', {}, 'uRes'), ', ', h('code', {}, 'uTime'), ', ', h('code', {}, 'uMouse'), '. Escreva a saída em ', h('code', {}, 'outColor'), '.'));

    /* ======================== JAVASCRIPT ======================== */
    const savedJs = store.get('pg-js', null);
    const jsEd = createEditor({ value: savedJs ? savedJs.code : jsText(JS.orbits[3]), lang: 'js', onInput: () => persistJs(), onRun: () => runJs() });
    const paramsTa = h('textarea', { class: 'params-ta', rows: 4, spellcheck: 'false', 'aria-label': 'Parâmetros em JSON' });
    paramsTa.value = savedJs ? savedJs.params : JSON.stringify(JS.orbits[2], null, 2);
    const typeSel = h('select', { class: 'mini', 'aria-label': 'Tipo de palco', title: 'Tipo de palco' },
      [['2d', 'Canvas 2D'], ['webgl', 'WebGL2'], ['dom', 'DOM']].map(([v, l]) => h('option', { value: v }, l)));
    typeSel.value = savedJs ? savedJs.type : '2d';
    const persistJs = () => store.set('pg-js', { code: jsEd.get(), params: paramsTa.value, type: typeSel.value });
    paramsTa.addEventListener('input', persistJs);
    typeSel.addEventListener('change', () => { persistJs(); runJs(); });
    const jsStatus = h('div', { class: 'console', role: 'status', 'aria-live': 'polite' });

    function runJs() {
      if (mode !== 'js') return;
      destroyStage(); msg.hidden = true;
      persistJs();
      let P;
      try { P = JSON.parse(paramsTa.value.trim() || '{}'); } catch (e) { return jsFail('JSON dos parâmetros inválido: ' + errText(e)); }
      let fn;
      try {
        fn = (new Function('return (' + jsEd.get() + '\n)'))();
        if (typeof fn !== 'function') throw new Error('O código precisa ser uma função: function run(stage, P, CORE) { … }');
      } catch (e) {
        const csp = /unsafe-eval|Content Security|EvalError/i.test(errText(e));
        return jsFail(csp ? 'Este ambiente bloqueia a execução de código digitado (eval). Abra o projeto em um arquivo local para usar o playground JavaScript.' : errText(e));
      }
      try { stage = CORE.createStage(host, { type: typeSel.value, maxDpr: 1.5 }); } catch (e) { return jsFail(errText(e)); }
      stage.onError = (e) => jsFail(errText(e));
      try { fn(stage, P, CORE); } catch (e) { destroyStage(); return jsFail(errText(e)); }
      setPlay();
      const params = inferParams(P);
      setControls(params, P, (k, v) => { try { if (stage) stage.notify(k, v); } catch (e) { jsFail(errText(e)); } }, 'Parâmetros');
      jsStatus.className = 'console ok';
      jsStatus.replaceChildren(h('strong', {}, 'Executando'), h('span', {}, ' · o ponteiro e os parâmetros agem ao vivo'));
    }
    function jsFail(text) {
      jsStatus.className = 'console bad';
      jsStatus.replaceChildren(h('strong', {}, 'Erro'), h('pre', {}, text));
    }
    function loadJs(key) {
      let code, params, type;
      if (key.startsWith('anim:')) {
        const d = LAB.get(key.slice(5)); if (!d) return;
        code = dedent(d.run.toString()); params = LAB.defaults(d); type = d.stage.type;
      } else { const ex = JS[key]; if (!ex) return; type = ex[1]; params = ex[2]; code = jsText(ex[3]); }
      jsEd.set(code, 'js'); paramsTa.value = JSON.stringify(params, null, 2); typeSel.value = type; persistJs(); runJs();
    }
    const jsSel = h('select', { class: 'mini wide', 'aria-label': 'Exemplos de JavaScript', onchange: () => { if (jsSel.value) loadJs(jsSel.value); } },
      h('option', { value: '' }, 'Carregar exemplo…'),
      h('optgroup', { label: 'Modelos' }, Object.entries(JS).map(([k, v]) => h('option', { value: k }, v[0]))),
      h('optgroup', { label: 'Código das animações do catálogo' }, LAB.animations.map((d) => h('option', { value: 'anim:' + d.id }, d.title))));

    function jsStandalone() {
      let P = {}; try { P = JSON.parse(paramsTa.value || '{}'); } catch (_) { /* ignore */ }
      return buildStandalone({ title: 'Animação do playground', stage: { type: typeSel.value, maxDpr: 1.5 }, run: { toString: () => jsEd.get() } }, P);
    }
    const jsPane = h('div', { class: 'pg-pane', hidden: true },
      h('div', { class: 'pg-bar' }, jsSel, typeSel,
        h('div', { class: 'pg-bar-actions' },
          h('button', { class: 'btn ghost sm', type: 'button', html: icon('copy', 15) + '<span>Copiar HTML</span>', onclick: async () => toast((await copy(jsStandalone())) ? 'HTML standalone copiado' : 'Não foi possível copiar') }),
          h('button', { class: 'btn primary sm', type: 'button', html: icon('play', 15) + '<span>Executar</span>', onclick: runJs }))),
      jsEd.el,
      h('label', { class: 'params-label', for: 'pg-params' }, 'Parâmetros (JSON): viram controles ao lado'),
      Object.assign(paramsTa, { id: 'pg-params' }),
      jsStatus,
      h('p', { class: 'pg-help' }, 'Escreva ', h('code', {}, 'function run(stage, P, CORE) { … }'), ' e use Ctrl/Cmd + Enter para executar. Um laço infinito trava a aba: recarregue a página se isso acontecer.'));

    /* ---- modos ---- */
    const modeBtns = [['glsl', 'Shader GLSL'], ['js', 'JavaScript']].map(([k, label]) => h('button', {
      type: 'button', role: 'tab', 'aria-selected': k === mode ? 'true' : 'false', onclick: () => setMode(k),
    }, label));
    function setMode(m) {
      mode = m;
      modeBtns.forEach((b, i) => b.setAttribute('aria-selected', ['glsl', 'js'][i] === m ? 'true' : 'false'));
      glslPane.hidden = m !== 'glsl'; jsPane.hidden = m !== 'js';
      destroyStage(); msg.hidden = true; sliderSig = '';
      if (m === 'glsl') { uniforms = {}; compile(); } else runJs();
    }

    const hudTimer = setInterval(() => {
      hud.textContent = stage ? (stage.paused ? 'pausado' : Math.round(stage.fps) + ' fps') + (stage.canvas ? ` · ${stage.pw}×${stage.ph}` : '') : '';
    }, 500);
    cleanups.push(() => clearInterval(hudTimer));

    const el = h('div', { class: 'playground' },
      h('section', { class: 'page-head wrap' },
        h('p', { class: 'eyebrow' }, 'Laboratório'),
        h('h1', {}, 'Playground'),
        h('p', { class: 'lede' }, 'Escreva um shader ou uma animação em JavaScript e veja o resultado na hora. Carregue o código de qualquer animação do catálogo e modifique à vontade.')),
      h('section', { class: 'wrap' },
        h('div', { class: 'tabs', role: 'tablist', 'aria-label': 'Modo' }, modeBtns),
        h('div', { class: 'pg-grid' },
          h('div', { class: 'pg-left' }, glslPane, jsPane),
          h('div', { class: 'pg-right' }, frame, stageBar, ctlWrap))));

    return {
      el,
      mount() {
        if (opts && opts.load) { mode = 'js'; modeBtns.forEach((b, i) => b.setAttribute('aria-selected', i === 1 ? 'true' : 'false')); glslPane.hidden = true; jsPane.hidden = false; loadJs('anim:' + opts.load); }
        else setMode(mode);
      },
      destroy() { cleanups.forEach((f) => f()); clearTimeout(timer); destroyStage(); },
    };
  }

  return { view };
})();
