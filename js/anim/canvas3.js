/* ==========================================================================
   Canvas 2D (parte 3) — areia, jogo da vida, pêndulo duplo, esfera de
   Fibonacci e grade magnética.
   ========================================================================== */

/* ---------------------------------------------------------------- 31 */
LAB.register({
  id: 'sand-fall',
  title: 'Areia e Água',
  category: 'particulas',
  difficulty: 3,
  perf: 'moderado',
  tech: ['Canvas 2D', 'Autômato celular', 'ImageData', 'Simulação de grãos'],
  tags: ['areia', 'água', 'autômato', 'sandbox', 'falling sand', 'física', 'pintar', 'simulação'],
  summary: 'Uma caixa de areia viva: pinte areia, água e pedra com o mouse. A areia empilha em ângulo de repouso, afunda na água e a água escorre e se nivela. Cada grão é uma célula com três regras.',
  how: [
    'O mundo é uma grade de bytes (0 vazio, 1 areia, 2 água, 3 pedra). Cada quadro varre de baixo para cima, para que um grão que cai não seja movido duas vezes.',
    'Areia: tenta descer; se bloqueada, tenta a diagonal (esquerda ou direita sorteada). Essa regra simples cria o ângulo de repouso de 45° das pilhas.',
    'Água: desce, senão tenta a diagonal, senão escorre para o lado. A areia troca de lugar com a água abaixo dela, então afunda sem regra extra.',
    'A direção da varredura alterna a cada quadro, para evitar o viés de ir sempre para um lado. A imagem final vai para um ImageData do tamanho da grade e é ampliada sem suavização.',
  ],
  stage: { type: '2d', maxDpr: 1, touch: 'none' },
  poster: { frames: 240, dt: 1 / 30 },
  params: [
    { key: 'material', label: 'Pincel', type: 'select', value: 'sand', options: [
      { value: 'sand', label: 'Areia' }, { value: 'water', label: 'Água' }, { value: 'stone', label: 'Pedra' }, { value: 'erase', label: 'Borracha' }] },
    { key: 'brush', label: 'Tamanho do pincel', type: 'range', min: 1, max: 14, step: 1, value: 5 },
    { key: 'cell', label: 'Tamanho do grão (px)', type: 'range', min: 2, max: 8, step: 1, value: 4 },
    { key: 'rain', label: 'Chuva automática de areia', type: 'toggle', value: true },
    { key: 'rainbow', label: 'Areia arco-íris', type: 'toggle', value: true },
    { key: 'hue', label: 'Matiz da areia', type: 'range', min: 0, max: 360, step: 1, value: 38 },
    { key: 'steps', label: 'Passos por quadro', type: 'range', min: 1, max: 4, step: 1, value: 2 },
  ],
  run: function run(stage, P, CORE) {
    const ctx = stage.ctx;
    let cw = 0, ch = 0, T, V, off, octx, img, frame = 0, lx = -1, ly = -1;
    const LUT = new Uint8ClampedArray(256 * 4 * 3);
    function buildLUT() {
      for (let hI = 0; hI < 256; hI++) for (let v = 0; v < 4; v++) {
        const hh = P.rainbow ? (hI / 256) * 360 : P.hue + (hI % 16) * 0.8;
        const l = 0.5 + v * 0.045, s = 0.72, a = s * Math.min(l, 1 - l);
        const f = (n) => { const k = (n + hh / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); };
        const o = (hI * 4 + v) * 3; LUT[o] = f(0); LUT[o + 1] = f(8); LUT[o + 2] = f(4);
      }
    }
    function init() {
      cw = Math.max(24, Math.floor(stage.w / P.cell)); ch = Math.max(24, Math.floor(stage.h / P.cell));
      T = new Uint8Array(cw * ch); V = new Uint8Array(cw * ch);
      off = document.createElement('canvas'); off.width = cw; off.height = ch;
      octx = off.getContext('2d'); img = octx.createImageData(cw, ch);
      for (let s = 0; s < 3; s++) {   // prateleiras de pedra
        const y = Math.floor(ch * (0.45 + s * 0.17)), x0 = Math.floor(cw * (s % 2 ? 0.05 : 0.45)), x1 = x0 + Math.floor(cw * 0.5);
        for (let x = x0; x < x1; x++) for (let k = 0; k < 2; k++) T[Math.min(ch - 1, y + k) * cw + Math.min(cw - 1, x)] = 3;
      }
      buildLUT();
    }
    stage.onResize(init);
    stage.watch(['cell'], init);
    stage.watch(['rainbow', 'hue'], buildLUT);

    function stamp(cx, cy, mat, t) {
      const r = P.brush;
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy > r * r) continue;
        const x = cx + dx, y = cy + dy;
        if (x < 0 || y < 0 || x >= cw || y >= ch) continue;
        const i = y * cw + x;
        if (mat === 'erase') { T[i] = 0; continue; }
        if (mat === 'stone') { T[i] = 3; continue; }
        if (T[i] === 0 && Math.random() < 0.55) {
          if (mat === 'sand') { T[i] = 1; V[i] = P.rainbow ? ((t * 22) | 0) & 255 : (Math.random() * 255) | 0; } else { T[i] = 2; V[i] = (Math.random() * 255) | 0; }
        }
      }
    }
    function line(x0, y0, x1, y1, mat, t) {
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
      for (let s = 0; s <= n; s += Math.max(1, P.brush * 0.6)) stamp(Math.round(x0 + ((x1 - x0) * s) / n), Math.round(y0 + ((y1 - y0) * s) / n), mat, t);
    }
    function step(parity) {
      for (let y = ch - 2; y >= 0; y--) {
        for (let q = 0; q < cw; q++) {
          const x = parity ? q : cw - 1 - q, i = y * cw + x, t = T[i];
          if (t === 0 || t === 3) continue;
          const b = i + cw, a = Math.random() < 0.5 ? -1 : 1;
          if (T[b] === 0 || (t === 1 && T[b] === 2)) { const o = T[b]; T[b] = t; T[i] = o; V[b] = V[i]; continue; }
          const x1 = x + a, x2 = x - a;
          if (x1 >= 0 && x1 < cw && (T[b + a] === 0 || (t === 1 && T[b + a] === 2)) && T[i + a] !== 3) { const o = T[b + a]; T[b + a] = t; T[i] = o; V[b + a] = V[i]; continue; }
          if (x2 >= 0 && x2 < cw && (T[b - a] === 0 || (t === 1 && T[b - a] === 2)) && T[i - a] !== 3) { const o = T[b - a]; T[b - a] = t; T[i] = o; V[b - a] = V[i]; continue; }
          if (t === 2) {
            if (x1 >= 0 && x1 < cw && T[i + a] === 0) { T[i + a] = 2; T[i] = 0; V[i + a] = V[i]; }
            else if (x2 >= 0 && x2 < cw && T[i - a] === 0) { T[i - a] = 2; T[i] = 0; V[i - a] = V[i]; }
          }
        }
      }
    }

    stage.onFrame((t) => {
      frame++;
      const p = stage.pointer;
      if (P.rain) { const px = Math.floor(cw * (0.5 + 0.38 * Math.sin(t * 0.9) * Math.cos(t * 0.37))); for (let k = 0; k < 5; k++) { const x = px + k - 2; if (x >= 0 && x < cw && T[x] === 0) { T[x] = 1; V[x] = P.rainbow ? ((t * 22) | 0) & 255 : (Math.random() * 255) | 0; } } }
      if (p.down) {
        const gx = Math.floor((p.x / stage.w) * cw), gy = Math.floor((p.y / stage.h) * ch);
        if (lx >= 0) line(lx, ly, gx, gy, P.material, t); else stamp(gx, gy, P.material, t);
        lx = gx; ly = gy;
      } else lx = -1;
      for (let s = 0; s < P.steps; s++) step((frame + s) & 1);

      const d = img.data;
      for (let i = 0, n = cw * ch; i < n; i++) {
        const o = i * 4, tt = T[i];
        if (tt === 0) { d[o + 3] = 0; continue; }
        const v = V[i];
        if (tt === 1) { const l = ((v * 4 + ((i * 7) & 3)) * 3); d[o] = LUT[(v * 4 + ((i * 7 + (i >> 5)) & 3)) * 3]; d[o + 1] = LUT[(v * 4 + ((i * 7 + (i >> 5)) & 3)) * 3 + 1]; d[o + 2] = LUT[(v * 4 + ((i * 7 + (i >> 5)) & 3)) * 3 + 2]; d[o + 3] = 255; void l; }
        else if (tt === 2) { const sh = (v & 15) * 2; d[o] = 40 + sh; d[o + 1] = 120 + sh * 2; d[o + 2] = 230; d[o + 3] = 235; }
        else { const sh = ((i * 13) & 7) * 4; d[o] = 96 + sh; d[o + 1] = 100 + sh; d[o + 2] = 112 + sh; d[o + 3] = 255; }
      }
      octx.putImageData(img, 0, 0);
      const w = stage.w, h = stage.h;
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#0d1226'); g.addColorStop(1, '#05060d');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(off, 0, 0, cw, ch, 0, 0, w, h);
    });
  },
});

/* ---------------------------------------------------------------- 32 */
LAB.register({
  id: 'game-of-life',
  title: 'Jogo da Vida',
  category: 'generativo',
  difficulty: 2,
  perf: 'leve',
  tech: ['Canvas 2D', 'Autômato celular', 'Regras B/S', 'Toro'],
  tags: ['conway', 'vida', 'autômato', 'células', 'emergência', 'generativo', 'regras'],
  summary: 'O autômato de Conway com cores pela idade da célula e um rastro fantasma das que morreram. Troque a regra (HighLife, Sementes, Labirinto), pinte células com o mouse e veja a ordem emergir de três regras.',
  how: [
    'Cada célula olha seus 8 vizinhos. Na regra B3/S23: nasce com exatamente 3 vizinhos vivos e sobrevive com 2 ou 3. O resto morre de solidão ou superlotação.',
    'A grade é um toro: as bordas se ligam (índices com módulo), então planadores atravessam a tela e voltam do outro lado.',
    'Duas grades se alternam (atual e próxima), sem alocar nada por passo. A idade vira matiz, e um mapa de "fantasma" que decai dá o rastro das mortes recentes.',
    'As regras são strings B/S convertidas em tabelas de consulta, então trocar de B3/S23 para HighLife (B36/S23) é só trocar dois arrays.',
  ],
  stage: { type: '2d', maxDpr: 1, touch: 'none' },
  poster: { frames: 90, dt: 1 / 30 },
  params: [
    { key: 'rule', label: 'Regra', type: 'select', value: 'conway', options: [
      { value: 'conway', label: 'Conway (B3/S23)' }, { value: 'highlife', label: 'HighLife (B36/S23)' }, { value: 'seeds', label: 'Sementes (B2/S)' }, { value: 'maze', label: 'Labirinto (B3/S12345)' }, { value: 'coral', label: 'Coral (B3/S45678)' }] },
    { key: 'cell', label: 'Tamanho da célula (px)', type: 'range', min: 3, max: 14, step: 1, value: 6 },
    { key: 'rate', label: 'Gerações por segundo', type: 'range', min: 2, max: 60, step: 1, value: 18 },
    { key: 'density', label: 'Densidade inicial', type: 'range', min: 0.05, max: 0.6, step: 0.01, value: 0.28 },
    { key: 'revive', label: 'Renascer quando morrer', type: 'toggle', value: true },
    { key: 'ghost', label: 'Rastro fantasma', type: 'range', min: 0, max: 1, step: 0.02, value: 0.6 },
    { key: 'hue', label: 'Matiz', type: 'range', min: 0, max: 360, step: 1, value: 165 },
    { key: 'spread', label: 'Variação pela idade', type: 'range', min: 0, max: 240, step: 1, value: 110 },
    { key: 'seed', label: 'Semente (reinicia)', type: 'range', min: 1, max: 99, step: 1, value: 7 },
  ],
  run: function run(stage, P, CORE) {
    const ctx = stage.ctx, RULES = { conway: ['3', '23'], highlife: ['36', '23'], seeds: ['2', ''], maze: ['3', '12345'], coral: ['3', '45678'] };
    let cw = 0, ch = 0, A, B, AGE, GH, off, octx, img, acc = 0, born = new Uint8Array(9), surv = new Uint8Array(9), pop = 0, quiet = 0;
    function setRule() {
      const r = RULES[P.rule] || RULES.conway; born.fill(0); surv.fill(0);
      for (const c of r[0]) born[+c] = 1; for (const c of r[1]) surv[+c] = 1;
    }
    function fill() {
      const R = CORE.rng(Math.floor(P.seed) * 977 + Math.floor(performance.now()) % 997 * 0);
      for (let i = 0; i < cw * ch; i++) { A[i] = R() < P.density ? 1 : 0; AGE[i] = 0; GH[i] = 0; }
    }
    function init() {
      cw = Math.max(24, Math.floor(stage.w / P.cell)); ch = Math.max(24, Math.floor(stage.h / P.cell));
      A = new Uint8Array(cw * ch); B = new Uint8Array(cw * ch); AGE = new Uint8Array(cw * ch); GH = new Uint8Array(cw * ch);
      off = document.createElement('canvas'); off.width = cw; off.height = ch; octx = off.getContext('2d'); img = octx.createImageData(cw, ch);
      setRule(); fill();
    }
    stage.onResize(init);
    stage.watch(['cell', 'seed', 'density'], init);
    stage.watch('rule', () => { setRule(); fill(); });

    function gen() {
      pop = 0;
      for (let y = 0; y < ch; y++) {
        const ym = ((y + ch - 1) % ch) * cw, y0 = y * cw, yp = ((y + 1) % ch) * cw;
        for (let x = 0; x < cw; x++) {
          const xm = (x + cw - 1) % cw, xp = (x + 1) % cw;
          const n = A[ym + xm] + A[ym + x] + A[ym + xp] + A[y0 + xm] + A[y0 + xp] + A[yp + xm] + A[yp + x] + A[yp + xp];
          const i = y0 + x, alive = A[i];
          const nx = alive ? surv[n] : born[n];
          B[i] = nx; pop += nx;
          if (nx) { AGE[i] = alive ? Math.min(255, AGE[i] + 1) : 0; GH[i] = 255; } else { AGE[i] = 0; GH[i] = GH[i] > 0 ? Math.max(0, GH[i] - 28) : 0; }
        }
      }
      const tmp = A; A = B; B = tmp;
    }
    const rgb = (hh, s, l) => { hh = ((hh % 360) + 360) % 360; const a = s * Math.min(l, 1 - l), f = (n) => { const k = (n + hh / 30) % 12; return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return [f(0), f(8), f(4)]; };

    stage.onFrame((t, dt) => {
      const p = stage.pointer;
      if (p.down || (p.inside && p.dx * p.dx + p.dy * p.dy > 0 && stage.pointer.button === 0 && false)) {
        const gx = Math.floor((p.x / stage.w) * cw), gy = Math.floor((p.y / stage.h) * ch);
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const x = (gx + dx + cw) % cw, y = (gy + dy + ch) % ch; if (Math.random() < 0.7) { A[y * cw + x] = 1; GH[y * cw + x] = 255; } }
      }
      acc += dt * P.rate;
      while (acc >= 1) { acc -= 1; gen(); quiet = pop < cw * ch * 0.004 ? quiet + 1 : 0; if (P.revive && quiet > 40) { quiet = 0; fill(); } }
      const d = img.data, gh = P.ghost;
      for (let i = 0, n = cw * ch; i < n; i++) {
        const o = i * 4;
        if (A[i]) { const c = rgb(P.hue + Math.min(AGE[i], 120) * (P.spread / 120), 0.85, 0.35 + Math.min(AGE[i], 20) * 0.012 + (AGE[i] === 0 ? 0.25 : 0)); d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; }
        else if (GH[i] > 0 && gh > 0) { const c = rgb(P.hue + P.spread * 0.5, 0.7, 0.28); d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = GH[i] * gh * 0.55; }
        else d[o + 3] = 0;
      }
      octx.putImageData(img, 0, 0);
      const w = stage.w, h = stage.h;
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.7);
      g.addColorStop(0, '#0b1020'); g.addColorStop(1, '#04050a');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.imageSmoothingEnabled = false; ctx.drawImage(off, 0, 0, cw, ch, 0, 0, w, h);
    });
  },
});

/* ---------------------------------------------------------------- 33 */
LAB.register({
  id: 'double-pendulum',
  title: 'Pêndulo Duplo (Caos)',
  category: 'particulas',
  difficulty: 4,
  perf: 'leve',
  tech: ['Canvas 2D', 'Mecânica Lagrangiana', 'Runge–Kutta 4', 'Sistemas caóticos'],
  tags: ['pêndulo', 'caos', 'física', 'efeito borboleta', 'runge-kutta', 'trajetória', 'simulação'],
  summary: 'Dezenas de pêndulos duplos largados quase do mesmo ponto: no começo andam juntos e, de repente, cada um segue um destino. É o efeito borboleta ao vivo, com rastros coloridos nas pontas.',
  how: [
    'As equações de movimento vêm da mecânica de Lagrange: duas acelerações angulares que dependem dos ângulos e das velocidades dos dois braços.',
    'Elas são integradas com Runge–Kutta de 4ª ordem em vários subpassos por quadro. Euler simples ganha energia e "explode"; o RK4 conserva muito melhor.',
    'Todos os pêndulos começam com ângulos que diferem por uma fração de milésimo de radiano. Sensibilidade às condições iniciais: o erro cresce exponencialmente.',
    'O rastro é um retângulo translúcido por cima do quadro anterior, com a ponta de cada pêndulo desenhada como segmento entre duas posições.',
  ],
  stage: { type: '2d', maxDpr: 1.5 },
  poster: { frames: 220, dt: 1 / 60 },
  params: [
    { key: 'count', label: 'Pêndulos', type: 'range', min: 1, max: 80, step: 1, value: 40 },
    { key: 'spread', label: 'Diferença inicial (rad ×10⁻⁴)', type: 'range', min: 0.1, max: 40, step: 0.1, value: 6 },
    { key: 'gravity', label: 'Gravidade', type: 'range', min: 0.2, max: 3, step: 0.05, value: 1 },
    { key: 'ratio', label: 'Massa do 2º braço', type: 'range', min: 0.2, max: 3, step: 0.05, value: 1 },
    { key: 'speed', label: 'Velocidade', type: 'range', min: 0.1, max: 3, step: 0.05, value: 1 },
    { key: 'trail', label: 'Rastro', type: 'range', min: 0, max: 1, step: 0.01, value: 0.9 },
    { key: 'arms', label: 'Mostrar braços', type: 'toggle', value: true },
    { key: 'hue', label: 'Matiz', type: 'range', min: 0, max: 360, step: 1, value: 190 },
    { key: 'range', label: 'Variação de cor', type: 'range', min: 0, max: 360, step: 1, value: 220 },
  ],
  run: function run(stage, P, CORE) {
    const ctx = stage.ctx;
    let N = 0, A1, A2, W1, W2, PX, PY, fresh = true;
    function init() {
      N = Math.floor(P.count); A1 = new Float64Array(N); A2 = new Float64Array(N); W1 = new Float64Array(N); W2 = new Float64Array(N); PX = new Float32Array(N); PY = new Float32Array(N);
      for (let i = 0; i < N; i++) { A1[i] = 2.2 + (i / Math.max(1, N - 1)) * P.spread * 1e-4; A2[i] = 2.4 + (i / Math.max(1, N - 1)) * P.spread * 1e-4; }
      fresh = true;
    }
    stage.onResize(init);
    stage.watch(['count', 'spread'], init);

    function acc(a1, a2, w1, w2, g, m2) {
      const m1 = 1, d = a1 - a2, den = 2 * m1 + m2 - m2 * Math.cos(2 * d);
      return [
        (-g * (2 * m1 + m2) * Math.sin(a1) - m2 * g * Math.sin(a1 - 2 * a2) - 2 * Math.sin(d) * m2 * (w2 * w2 + w1 * w1 * Math.cos(d))) / den,
        (2 * Math.sin(d) * (w1 * w1 * (m1 + m2) + g * (m1 + m2) * Math.cos(a1) + w2 * w2 * m2 * Math.cos(d))) / den,
      ];
    }
    function rk4(i, h, g, m2) {
      const a1 = A1[i], a2 = A2[i], w1 = W1[i], w2 = W2[i];
      const k1 = acc(a1, a2, w1, w2, g, m2);
      const k2 = acc(a1 + (h / 2) * w1, a2 + (h / 2) * w2, w1 + (h / 2) * k1[0], w2 + (h / 2) * k1[1], g, m2);
      const k3 = acc(a1 + (h / 2) * (w1 + (h / 2) * k1[0]), a2 + (h / 2) * (w2 + (h / 2) * k1[1]), w1 + (h / 2) * k2[0], w2 + (h / 2) * k2[1], g, m2);
      const k4 = acc(a1 + h * (w1 + (h / 2) * k2[0]), a2 + h * (w2 + (h / 2) * k2[1]), w1 + h * k3[0], w2 + h * k3[1], g, m2);
      A1[i] += h * (w1 + (h / 6) * (k1[0] + k2[0] + k3[0]) * 1.0);
      A2[i] += h * (w2 + (h / 6) * (k1[1] + k2[1] + k3[1]) * 1.0);
      W1[i] += (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
      W2[i] += (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
    }

    stage.onFrame((t, dt) => {
      const w = stage.w, h = stage.h, L = Math.min(w, h) * 0.2, ox = w / 2, oy = h * 0.42;
      const g = 9.81 * P.gravity, sub = 6, hh = (Math.min(dt, 0.033) * P.speed * 2.2) / sub;
      for (let s = 0; s < sub; s++) for (let i = 0; i < N; i++) rk4(i, hh, g, P.ratio);

      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1 - P.trail * 0.97 + 0.02;
      ctx.fillStyle = '#05060c'; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      for (let i = 0; i < N; i++) {
        const x1 = ox + Math.sin(A1[i]) * L, y1 = oy + Math.cos(A1[i]) * L;
        const x2 = x1 + Math.sin(A2[i]) * L, y2 = y1 + Math.cos(A2[i]) * L;
        const col = CORE.hsl(P.hue + (i / Math.max(1, N - 1)) * P.range, 90, 62);
        if (!fresh) { ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(PX[i], PY[i]); ctx.lineTo(x2, y2); ctx.stroke(); }
        PX[i] = x2; PY[i] = y2;
        if (P.arms) {
          ctx.strokeStyle = CORE.hsl(P.hue + (i / Math.max(1, N - 1)) * P.range, 80, 70, Math.max(0.05, 0.5 / Math.sqrt(N)));
          ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
          ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x2, y2, 2.4, 0, CORE.TAU); ctx.fill();
        }
      }
      fresh = false;
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#e9ecf8'; ctx.beginPath(); ctx.arc(ox, oy, 4, 0, CORE.TAU); ctx.fill();
    });
  },
});

/* ---------------------------------------------------------------- 34 */
LAB.register({
  id: 'fibonacci-sphere',
  title: 'Esfera de Fibonacci',
  category: '3d',
  difficulty: 3,
  perf: 'moderado',
  tech: ['Canvas 2D', '3D por projeção', 'Ruído de Perlin 3D', 'Ângulo áureo'],
  tags: ['fibonacci', 'esfera', 'pontos', 'ângulo áureo', 'ruído', '3d', 'projeção', 'órbita'],
  summary: 'Milhares de pontos distribuídos uniformemente numa esfera pelo ângulo áureo, deformados por ruído 3D que respira e girados por uma câmera de órbita. 3D inteiro projetado à mão, sem WebGL.',
  how: [
    'O ângulo áureo (≈137,5°) espalha N pontos quase uniformemente: o ponto i fica na altura y = 1 − 2(i+½)/N e gira φ·i em torno do eixo.',
    'Cada ponto é empurrado ao longo do raio por ruído de Perlin 3D amostrado na própria posição, com o tempo como quarta coordenada. Isso cria ondas coerentes, não tremedeira.',
    'A rotação (yaw e pitch, vindos da câmera de órbita) e a projeção em perspectiva z-divisão são feitas em JavaScript puro, para 6.000 pontos por quadro.',
    'Para evitar uma chamada por ponto, eles caem em 36 baldes (12 matizes × 3 níveis de profundidade) e cada balde é desenhado com um único fill.',
  ],
  stage: { type: '2d', maxDpr: 1.5, touch: 'none' },
  poster: { frames: 40, dt: 1 / 30 },
  params: [
    { key: 'count', label: 'Pontos', type: 'range', min: 300, max: 6000, step: 100, value: 3200 },
    { key: 'amp', label: 'Deformação', type: 'range', min: 0, max: 0.9, step: 0.01, value: 0.38 },
    { key: 'freq', label: 'Frequência do ruído', type: 'range', min: 0.3, max: 4, step: 0.05, value: 1.5 },
    { key: 'speed', label: 'Velocidade da onda', type: 'range', min: 0, max: 2, step: 0.02, value: 0.5 },
    { key: 'spin', label: 'Rotação automática', type: 'range', min: 0, max: 1.5, step: 0.02, value: 0.25 },
    { key: 'size', label: 'Tamanho dos pontos', type: 'range', min: 0.6, max: 4, step: 0.05, value: 1.7 },
    { key: 'hue', label: 'Matiz', type: 'range', min: 0, max: 360, step: 1, value: 195 },
    { key: 'spread', label: 'Variação de cor', type: 'range', min: 0, max: 300, step: 1, value: 130 },
  ],
  run: function run(stage, P, CORE) {
    const ctx = stage.ctx, TAU = CORE.TAU, noise = CORE.createNoise(11), orbit = CORE.createOrbit(stage, { yaw: 0.6, pitch: 0.35, dist: 3.4 });
    const NH = 12, ND = 3, GA = Math.PI * (3 - Math.sqrt(5));
    let px, py, pz, N = 0, SX = new Float32Array(6000), SY = new Float32Array(6000), SR = new Float32Array(6000), SB = new Uint8Array(6000);
    function init() {
      N = Math.floor(P.count); px = new Float32Array(N); py = new Float32Array(N); pz = new Float32Array(N);
      for (let i = 0; i < N; i++) { const y = 1 - (2 * (i + 0.5)) / N, r = Math.sqrt(1 - y * y), a = GA * i; px[i] = Math.cos(a) * r; py[i] = y; pz[i] = Math.sin(a) * r; }
    }
    init(); stage.watch('count', init);

    stage.onFrame((t, dt) => {
      const w = stage.w, h = stage.h, S = Math.min(w, h) * 0.5;
      orbit.auto = P.spin; orbit.update(dt);
      const cy = Math.cos(orbit.yaw), sy = Math.sin(orbit.yaw), cp = Math.cos(orbit.pitch), sp = Math.sin(orbit.pitch), D = orbit.dist, tt = t * P.speed;
      let ns = 0;
      for (let i = 0; i < N; i++) {
        const nx = px[i], ny = py[i], nz = pz[i];
        const n = noise.n3(nx * P.freq + tt * 0.6, ny * P.freq, nz * P.freq + tt * 0.4);
        const r = 1 + P.amp * n;
        const x0 = nx * r, y0 = ny * r, z0 = nz * r;
        const x1 = x0 * cy + z0 * sy, z1 = -x0 * sy + z0 * cy;
        const y2 = y0 * cp - z1 * sp, z2 = y0 * sp + z1 * cp;
        const f = D / (D - z2);
        if (f <= 0) continue;
        SX[ns] = w / 2 + x1 * f * S * 0.62; SY[ns] = h / 2 - y2 * f * S * 0.62; SR[ns] = f;
        const hb = Math.max(0, Math.min(NH - 1, Math.floor(((n * 0.5 + 0.5) * 0.999 + (ny * 0.5 + 0.5) * 0.001) * NH)));
        const db = z2 < -0.3 ? 0 : z2 < 0.4 ? 1 : 2;
        SB[ns++] = hb * ND + db;
      }
      ctx.globalCompositeOperation = 'source-over';
      const bg = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.7);
      bg.addColorStop(0, '#0d1224'); bg.addColorStop(1, '#03040a');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      for (let b = 0; b < NH * ND; b++) {
        const hb = Math.floor(b / ND), db = b % ND;
        ctx.fillStyle = CORE.hsl(P.hue + (hb / (NH - 1)) * P.spread, 88, 48 + db * 10, 0.35 + db * 0.28);
        ctx.beginPath();
        const base = P.size * (0.7 + db * 0.3);
        for (let s = 0; s < ns; s++) if (SB[s] === b) { const r = base * SR[s]; ctx.moveTo(SX[s] + r, SY[s]); ctx.arc(SX[s], SY[s], r, 0, TAU); }
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    });
  },
});

/* ---------------------------------------------------------------- 35 */
LAB.register({
  id: 'magnetic-grid',
  title: 'Grade Magnética',
  category: 'ui',
  difficulty: 2,
  perf: 'leve',
  tech: ['Canvas 2D', 'Molas amortecidas', 'Campos de força', 'Ondas de choque'],
  tags: ['grade', 'pontos', 'mouse', 'magnético', 'mola', 'hover', 'fundo interativo', 'ripple'],
  summary: 'Uma grade de pontos que reage ao cursor como limalha de ferro num ímã: empurra, puxa ou faz girar, volta ao lugar com mola e, ao clicar, dispara uma onda de choque que atravessa tudo.',
  how: [
    'Cada ponto tem uma posição de repouso e uma posição real, ligadas por uma mola amortecida: F = −k·x − c·v. Sem o cursor, tudo volta suavemente à grade.',
    'O cursor soma uma força radial com queda suave (1 − d/R)². Em modo "giro", a força é tangencial e os pontos rodam em volta do ponteiro.',
    'O clique cria uma onda: um anel que cresce a velocidade constante e empurra quem está na frente dele. Várias ondas se sobrepõem naturalmente, só somando forças.',
    'Tamanho e cor de cada ponto vêm do quanto ele se deslocou, o que revela o campo de força. Pontos entram em 10 baldes de cor para desenhar em poucos fills.',
  ],
  stage: { type: '2d', maxDpr: 1.5, touch: 'none' },
  poster: { frames: 50, dt: 1 / 30 },
  params: [
    { key: 'spacing', label: 'Espaçamento (px)', type: 'range', min: 12, max: 50, step: 1, value: 22 },
    { key: 'mode', label: 'Cursor', type: 'select', value: 'push', options: [{ value: 'push', label: 'Empurra' }, { value: 'pull', label: 'Puxa' }, { value: 'swirl', label: 'Giro' }] },
    { key: 'strength', label: 'Força', type: 'range', min: 0.2, max: 3, step: 0.05, value: 1.2 },
    { key: 'radius', label: 'Raio de influência', type: 'range', min: 60, max: 400, step: 5, value: 190 },
    { key: 'stiffness', label: 'Rigidez da mola', type: 'range', min: 2, max: 40, step: 0.5, value: 14 },
    { key: 'damping', label: 'Amortecimento', type: 'range', min: 0.5, max: 12, step: 0.1, value: 4.2 },
    { key: 'shape', label: 'Forma', type: 'select', value: 'dots', options: [{ value: 'dots', label: 'Pontos' }, { value: 'lines', label: 'Linhas até a origem' }, { value: 'squares', label: 'Quadrados' }] },
    { key: 'ripple', label: 'Ondas ao clicar', type: 'toggle', value: true },
    { key: 'hue', label: 'Matiz', type: 'range', min: 0, max: 360, step: 1, value: 265 },
    { key: 'range', label: 'Variação de cor', type: 'range', min: 0, max: 200, step: 1, value: 110 },
  ],
  run: function run(stage, P, CORE) {
    const ctx = stage.ctx, TAU = CORE.TAU, NB = 10;
    let cols = 0, rows = 0, N = 0, HX, HY, X, Y, VX, VY, B, waves = [], wasDown = false;
    function init() {
      const s = P.spacing; cols = Math.floor(stage.w / s) + 1; rows = Math.floor(stage.h / s) + 1; N = cols * rows;
      const ox = (stage.w - (cols - 1) * s) / 2, oy = (stage.h - (rows - 1) * s) / 2;
      HX = new Float32Array(N); HY = new Float32Array(N); X = new Float32Array(N); Y = new Float32Array(N); VX = new Float32Array(N); VY = new Float32Array(N); B = new Uint8Array(N);
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const k = j * cols + i; HX[k] = X[k] = ox + i * s; HY[k] = Y[k] = oy + j * s; }
    }
    stage.onResize(init); stage.watch('spacing', init);

    stage.onFrame((t, dt) => {
      const w = stage.w, h = stage.h, p = stage.pointer, R = P.radius, R2 = R * R, k = P.stiffness, c = P.damping, st = P.strength * 2600;
      if (p.down && !wasDown && P.ripple) { waves.push({ x: p.x, y: p.y, r: 0 }); if (waves.length > 6) waves.shift(); }
      wasDown = p.down;
      if (!p.inside && waves.length === 0 && stage.frame < 5) { /* sem cursor: ondas de demonstração */ }
      if (P.ripple && !p.inside && stage.frame % 150 === 20) waves.push({ x: w * (0.25 + 0.5 * ((stage.frame / 150) % 1)), y: h / 2, r: 0 });
      for (const wv of waves) wv.r += 380 * dt;
      waves = waves.filter((wv) => wv.r < Math.hypot(w, h));
      const sub = Math.min(dt, 0.033);
      let sx = 0;
      for (let i = 0; i < N; i++) {
        let fx = (HX[i] - X[i]) * k - VX[i] * c, fy = (HY[i] - Y[i]) * k - VY[i] * c;
        if (p.inside) {
          const dx = X[i] - p.sx, dy = Y[i] - p.sy, d2 = dx * dx + dy * dy;
          if (d2 < R2 && d2 > 0.5) {
            const d = Math.sqrt(d2), q = 1 - d / R, f = q * q * st / (d + 20);
            if (P.mode === 'push') { fx += dx * f * 0.1; fy += dy * f * 0.1; }
            else if (P.mode === 'pull') { fx -= dx * f * 0.1; fy -= dy * f * 0.1; }
            else { fx += -dy * f * 0.1; fy += dx * f * 0.1; fx -= dx * f * 0.02; fy -= dy * f * 0.02; }
          }
        }
        for (let q = 0; q < waves.length; q++) {
          const wv = waves[q], dx = X[i] - wv.x, dy = Y[i] - wv.y, d = Math.hypot(dx, dy) + 0.1, band = Math.abs(d - wv.r);
          if (band < 46) { const f = (1 - band / 46) * 1800 * (1 - wv.r / Math.hypot(w, h)); fx += (dx / d) * f; fy += (dy / d) * f; }
        }
        VX[i] += fx * sub; VY[i] += fy * sub; X[i] += VX[i] * sub; Y[i] += VY[i] * sub;
        const dd = Math.hypot(X[i] - HX[i], Y[i] - HY[i]);
        B[i] = Math.min(NB - 1, (dd / 6) | 0); sx += dd;
      }
      ctx.globalCompositeOperation = 'source-over';
      const bg = ctx.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#0c0f1f'); bg.addColorStop(1, '#05060d');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      const base = P.spacing * 0.11 + 0.8;
      for (let b = 0; b < NB; b++) {
        const col = CORE.hsl(P.hue + (b / (NB - 1)) * P.range, 85, 52 + b * 3.5, 0.55 + b * 0.045);
        const sz = base * (1 + b * 0.32);
        if (P.shape === 'lines') {
          ctx.strokeStyle = col; ctx.lineWidth = Math.max(1, sz * 0.8); ctx.lineCap = 'round'; ctx.beginPath();
          for (let i = 0; i < N; i++) if (B[i] === b) { ctx.moveTo(HX[i], HY[i]); ctx.lineTo(X[i], Y[i]); }
          ctx.stroke();
        } else {
          ctx.fillStyle = col; ctx.beginPath();
          if (P.shape === 'squares') { for (let i = 0; i < N; i++) if (B[i] === b) ctx.rect(X[i] - sz, Y[i] - sz, sz * 2, sz * 2); }
          else for (let i = 0; i < N; i++) if (B[i] === b) { ctx.moveTo(X[i] + sz, Y[i]); ctx.arc(X[i], Y[i], sz, 0, TAU); }
          ctx.fill();
        }
      }
    });
  },
});
