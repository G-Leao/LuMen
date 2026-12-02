/* ==========================================================================
   Canvas 2D (parte 2) — fogos de artifício, gravidade, redes e espirógrafo.
   ========================================================================== */

/* ---------------------------------------------------------------- 16 */
LAB.register({
  id: 'fireworks',
  title: 'Fogos de Artifício',
  category: 'particulas',
  difficulty: 3,
  perf: 'moderado',
  tech: ['Canvas 2D', 'Física de partículas', 'Object pooling'],
  tags: ['fogos', 'explosão', 'partículas', 'gravidade', 'arrasto', 'celebração', 'pool'],
  summary: 'Foguetes sobem, explodem no ápice e espalham milhares de faíscas com gravidade e arrasto do ar. Cinco formatos de explosão (esfera, anel, coração, salgueiro), cidade ao fundo e clique para lançar na direção do ponteiro.',
  how: [
    'As faíscas vivem em arrays tipados pré-alocados (object pooling): nenhuma alocação por quadro, então o coletor de lixo não causa engasgos.',
    'Cada faísca integra v ← v·e^(−k·dt) + g·dt. O arrasto exponencial dá o "freio" característico: sai rápido e desacelera até cair.',
    'Anel e coração são só uma escolha diferente de velocidade inicial: um círculo uniforme, ou a curva paramétrica x=16·sin³t, y=−(13cos t − 5cos 2t − 2cos 3t − cos 4t).',
    'O desenho agrupa as faíscas por matiz e vida restante em poucos paths com composição aditiva, em vez de um fillStyle novo por partícula.',
  ],
  stage: { type: '2d', maxDpr: 1.5 },
  poster: { frames: 210, dt: 1 / 30 },
  params: [
    { key: 'rate', label: 'Lançamentos por segundo', type: 'range', min: 0.2, max: 6, step: 0.1, value: 1.8 },
    { key: 'count', label: 'Faíscas por explosão', type: 'range', min: 40, max: 420, step: 10, value: 200 },
    { key: 'power', label: 'Potência', type: 'range', min: 0.5, max: 1.8, step: 0.05, value: 1 },
    { key: 'gravity', label: 'Gravidade', type: 'range', min: 0.2, max: 2.5, step: 0.05, value: 1 },
    { key: 'drag', label: 'Arrasto do ar', type: 'range', min: 0.2, max: 3, step: 0.05, value: 1.1 },
    { key: 'shape', label: 'Formato', type: 'select', value: 'mix', options: [
      { value: 'mix', label: 'Variado' }, { value: 'sphere', label: 'Esfera' }, { value: 'ring', label: 'Anel' },
      { value: 'heart', label: 'Coração' }, { value: 'willow', label: 'Salgueiro' }] },
    { key: 'colors', label: 'Cores', type: 'select', value: 'rainbow', options: [
      { value: 'rainbow', label: 'Arco-íris' }, { value: 'gold', label: 'Ouro' }, { value: 'ice', label: 'Gelo' }, { value: 'ember', label: 'Brasa' }] },
    { key: 'trail', label: 'Apagamento do rastro', type: 'range', min: 0.05, max: 0.5, step: 0.01, value: 0.2 },
    { key: 'sparkle', label: 'Cintilação final', type: 'toggle', value: true },
    { key: 'skyline', label: 'Silhueta da cidade', type: 'toggle', value: true },
  ],
  run: function run(stage, P, CORE) {
    const ctx = stage.ctx, TAU = CORE.TAU;
    const MAX = 12000, NB = 14;
    const X = new Float32Array(MAX), Y = new Float32Array(MAX), PX = new Float32Array(MAX), PY = new Float32Array(MAX);
    const VX = new Float32Array(MAX), VY = new Float32Array(MAX), LIFE = new Float32Array(MAX), TOTAL = new Float32Array(MAX);
    const HUE = new Float32Array(MAX), BK = new Uint8Array(MAX);
    let n = 0, wait = 0.15, wasDown = false, skyline = [];
    const rockets = [], flashes = [];
    const ROCKET_G = 300;

    function buildSkyline() {
      const r = CORE.rng(9);
      skyline = [];
      for (let x = -10; x < stage.w + 10;) {
        const w = 26 + r() * 62, h = stage.h * (0.05 + r() * 0.15);
        const wins = [];
        for (let k = 0, m = Math.floor((w * h) / 300); k < m; k++) wins.push([r(), r(), r()]);
        skyline.push({ x, w, h, wins });
        x += w - 2;
      }
    }
    stage.onResize(buildSkyline);

    const hueFor = (base) => {
      if (P.colors === 'gold') return 36 + Math.random() * 16;
      if (P.colors === 'ice') return 190 + Math.random() * 40;
      if (P.colors === 'ember') return Math.random() * 28;
      return base;
    };
    function emit(x, y, vx, vy, life, hue) {
      if (n >= MAX) return;
      const i = n++;
      X[i] = PX[i] = x; Y[i] = PY[i] = y; VX[i] = vx; VY[i] = vy; LIFE[i] = TOTAL[i] = life; HUE[i] = hue;
    }
    function burst(x, y, hue) {
      const shape = P.shape === 'mix' ? ['sphere', 'ring', 'heart', 'willow', 'sphere'][(Math.random() * 5) | 0] : P.shape;
      const cnt = Math.floor(P.count), sp = 260 * P.power, hue2 = hue + 40 + Math.random() * 40;
      for (let k = 0; k < cnt; k++) {
        const a = (k / cnt) * TAU;
        let vx, vy, life = 1.1 + Math.random() * 0.9, hh = hueFor(hue);
        if (shape === 'ring') {
          vx = Math.cos(a) * sp * 0.9; vy = Math.sin(a) * sp * 0.9;
          if (k % 2) hh = hueFor(hue2);
        } else if (shape === 'heart') {
          const hx = 16 * Math.pow(Math.sin(a), 3);
          const hy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a));
          vx = hx * sp * 0.05; vy = hy * sp * 0.05; life = 1.4 + Math.random() * 0.5;
        } else if (shape === 'willow') {
          const s = sp * (0.35 + Math.random() * 0.65), b = Math.random() * TAU;
          vx = Math.cos(b) * s; vy = Math.sin(b) * s; life = 2.2 + Math.random() * 1.4;
          hh = P.colors === 'rainbow' ? 36 + Math.random() * 12 : hh;
        } else {
          const s = sp * (0.72 + Math.random() * 0.28), b = Math.random() * TAU;
          vx = Math.cos(b) * s; vy = Math.sin(b) * s;
          if (k % 3 === 0) hh = hueFor(hue2);
        }
        emit(x, y, vx, vy, life, hh);
      }
      flashes.push({ x, y, hue, life: 0.35 });
      if (flashes.length > 8) flashes.shift();
    }
    function launch(tx, ty) {
      const w = stage.w, h = stage.h;
      const sx = tx != null ? w * (0.3 + Math.random() * 0.4) : w * (0.12 + Math.random() * 0.76);
      const top = ty != null ? ty : h * (0.12 + Math.random() * 0.33);
      const vy0 = -Math.sqrt(2 * ROCKET_G * Math.max(60, h - top));
      const tt = -vy0 / ROCKET_G, dx = (tx != null ? tx : sx + (Math.random() - 0.5) * w * 0.2) - sx;
      rockets.push({ x: sx, y: h, vx: dx / tt, vy: vy0, hue: Math.random() * 360 });
    }

    stage.onFrame((t, dt) => {
      const w = stage.w, h = stage.h, ptr = stage.pointer;
      wait -= dt;
      if (wait <= 0) { launch(); wait = (0.4 + Math.random() * 1.2) / P.rate; }
      if (ptr.down && !wasDown) launch(ptr.x, ptr.y);
      wasDown = ptr.down;

      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.x += r.vx * dt; r.y += r.vy * dt; r.vy += ROCKET_G * dt;
        emit(r.x, r.y, (Math.random() - 0.5) * 20, 30 + Math.random() * 40, 0.25 + Math.random() * 0.2, 38);
        if (r.vy >= -12) { burst(r.x, r.y, r.hue); rockets.splice(i, 1); }
      }

      const G = 220 * P.gravity, k = Math.exp(-dt * P.drag);
      for (let i = n - 1; i >= 0; i--) {
        LIFE[i] -= dt;
        if (LIFE[i] <= 0) {
          n--;
          X[i] = X[n]; Y[i] = Y[n]; PX[i] = PX[n]; PY[i] = PY[n]; VX[i] = VX[n]; VY[i] = VY[n];
          LIFE[i] = LIFE[n]; TOTAL[i] = TOTAL[n]; HUE[i] = HUE[n]; BK[i] = BK[n];
          continue;
        }
        PX[i] = X[i]; PY[i] = Y[i];
        VX[i] *= k; VY[i] = VY[i] * k + G * dt;
        X[i] += VX[i] * dt; Y[i] += VY[i] * dt;
        const a = LIFE[i] / TOTAL[i], lvl = a > 0.66 ? 2 : a > 0.33 ? 1 : 0;
        const hb = ((((HUE[i] % 360) + 360) % 360) / 360 * NB) | 0;
        BK[i] = P.sparkle && lvl === 0 && Math.random() < 0.5 ? 255 : hb * 3 + lvl;
      }

      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = `rgba(3,4,10,${P.trail})`;
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      for (const f of flashes) {
        f.life -= dt;
        if (f.life <= 0) continue;
        const rad = 160 * (1 - f.life / 0.35 * 0.4), g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, rad);
        g.addColorStop(0, CORE.hsl(f.hue, 90, 70, f.life * 1.1)); g.addColorStop(1, CORE.hsl(f.hue, 90, 50, 0));
        ctx.fillStyle = g; ctx.fillRect(f.x - rad, f.y - rad, rad * 2, rad * 2);
      }
      while (flashes.length && flashes[0].life <= 0) flashes.shift();

      ctx.lineCap = 'round'; ctx.lineWidth = 1.8;
      const alpha = [0.35, 0.7, 1];
      for (let b = 0; b < NB * 3; b++) {
        ctx.strokeStyle = CORE.hsl((((b / 3) | 0) + 0.5) * (360 / NB), 100, 62, alpha[b % 3]);
        ctx.beginPath();
        for (let i = 0; i < n; i++) if (BK[i] === b) { ctx.moveTo(PX[i], PY[i]); ctx.lineTo(X[i] + 0.01, Y[i]); }
        ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';

      if (P.skyline) {
        ctx.fillStyle = '#05060c';
        for (const b of skyline) {
          ctx.fillRect(b.x, h - b.h, b.w, b.h + 2);
        }
        ctx.fillStyle = 'rgba(255,214,140,0.5)';
        ctx.beginPath();
        for (const b of skyline) for (const q of b.wins) {
          if (q[2] < 0.35) continue;
          ctx.rect(b.x + 4 + q[0] * (b.w - 10), h - b.h + 4 + q[1] * (b.h - 8), 2, 2.5);
        }
        ctx.fill();
      }
    });
  },
});

/* ---------------------------------------------------------------- 17 */
LAB.register({
  id: 'nbody-gravity',
  title: 'Gravidade Orbital',
  category: 'particulas',
  difficulty: 3,
  perf: 'moderado',
  tech: ['Canvas 2D', 'Gravidade newtoniana', 'Problema restrito de N-corpos'],
  tags: ['gravidade', 'galáxia', 'órbita', 'colisão', 'n-corpos', 'física', 'astronomia'],
  summary: 'Até 16 mil estrelas de teste orbitando buracos negros que se atraem mutuamente: um disco, um sistema binário ou a colisão de duas galáxias. Segure o ponteiro para criar um poço gravitacional e puxar o disco.',
  how: [
    'É o problema restrito de N-corpos: poucos corpos massivos interagem entre si (O(B²)) e milhares de estrelas de teste só sentem a gravidade deles (O(N·B)), o que escala para dezenas de milhares.',
    'Aceleração com amortecimento de Plummer: a = GM·r / (r² + ε²)^(3/2). O ε evita a singularidade quando uma estrela passa perto demais.',
    'Cada estrela nasce em órbita circular, com v = √(GM/r) tangente. Qualquer perturbação (a outra galáxia, o ponteiro) gera caudas de maré como em colisões reais.',
    'Integração semi-implícita (v primeiro, depois x) com dois subpassos por quadro: simplética, então a energia não deriva como no Euler explícito.',
  ],
  stage: { type: '2d', maxDpr: 1.5 },
  poster: { frames: 120, dt: 1 / 30 },
  params: [
    { key: 'scenario', label: 'Cenário', type: 'select', value: 'collision', options: [
      { value: 'disk', label: 'Disco único' }, { value: 'binary', label: 'Sistema binário' }, { value: 'collision', label: 'Colisão de galáxias' }] },
    { key: 'count', label: 'Estrelas', type: 'range', min: 1000, max: 16000, step: 500, value: 7000 },
    { key: 'gm', label: 'Massa central (×10⁶)', type: 'range', min: 1, max: 12, step: 0.5, value: 5 },
    { key: 'timescale', label: 'Velocidade do tempo', type: 'range', min: 0.2, max: 3, step: 0.05, value: 1 },
    { key: 'pointerGM', label: 'Poço do ponteiro', type: 'range', min: 0, max: 12, step: 0.5, value: 4 },
    { key: 'size', label: 'Tamanho das estrelas', type: 'range', min: 0.8, max: 3, step: 0.1, value: 1.4 },
    { key: 'trail', label: 'Apagamento do rastro', type: 'range', min: 0.04, max: 0.6, step: 0.01, value: 0.2 },
    { key: 'hue', label: 'Matiz (estrelas lentas)', type: 'range', min: 0, max: 360, step: 1, value: 18 },
    { key: 'shift', label: 'Deslocamento (rápidas)', type: 'range', min: 0, max: 300, step: 1, value: 200 },
  ],
  run: function run(stage, P, CORE) {
    const ctx = stage.ctx, TAU = CORE.TAU, NB = 9;
    let N = 0, X, Y, VX, VY, BK, bodies = [], unit = 1;

    function init() {
      const w = stage.w, h = stage.h, s = Math.min(w, h);
      unit = s / 700;
      N = Math.floor(P.count);
      X = new Float32Array(N); Y = new Float32Array(N); VX = new Float32Array(N); VY = new Float32Array(N); BK = new Uint8Array(N);
      bodies = [];
      const GM = P.gm * 1e6 * unit * unit * unit;
      let idx = 0;
      function galaxy(cx, cy, vx0, vy0, gm, R, count, dir) {
        bodies.push({ x: cx, y: cy, vx: vx0, vy: vy0, gm });
        for (let k = 0; k < count && idx < N; k++, idx++) {
          const r = R * 0.07 + R * 0.93 * Math.sqrt(Math.random()), a = Math.random() * TAU;
          const vc = Math.sqrt(gm / r) * (1 + (Math.random() - 0.5) * 0.04);
          X[idx] = cx + Math.cos(a) * r; Y[idx] = cy + Math.sin(a) * r;
          VX[idx] = vx0 - Math.sin(a) * vc * dir; VY[idx] = vy0 + Math.cos(a) * vc * dir;
        }
      }
      if (P.scenario === 'disk') galaxy(w / 2, h / 2, 0, 0, GM, s * 0.46, N, 1);
      else if (P.scenario === 'binary') {
        const sep = s * 0.34, g = GM * 0.6, v = Math.sqrt(g / (2 * sep));
        galaxy(w / 2 - sep / 2, h / 2, 0, -v, g, sep * 0.4, N >> 1, 1);
        galaxy(w / 2 + sep / 2, h / 2, 0, v, g, sep * 0.4, N - (N >> 1), 1);
      } else {
        const g = GM * 0.6, v = 80 * unit;
        galaxy(w / 2 - s * 0.5, h / 2 - s * 0.14, v, v * 0.3, g, s * 0.26, N >> 1, 1);
        galaxy(w / 2 + s * 0.5, h / 2 + s * 0.14, -v, -v * 0.3, g, s * 0.26, N - (N >> 1), -1);
      }
      ctx.fillStyle = '#05060a'; ctx.fillRect(0, 0, w, h);
    }
    stage.onResize(init);
    stage.watch(['scenario', 'count', 'gm'], init);

    const EPS2 = 36;
    stage.onFrame((t, dt) => {
      const w = stage.w, h = stage.h, ptr = stage.pointer;
      const sub = 2, ds = Math.min(dt, 1 / 30) * P.timescale / sub;
      const pgm = (ptr.inside || ptr.down) ? P.pointerGM * 1e6 * unit * unit * unit * (ptr.down ? 2.5 : 1) : 0;
      const B = bodies.length;

      for (let s = 0; s < sub; s++) {
        for (let i = 0; i < B; i++) {
          const a = bodies[i];
          let ax = 0, ay = 0;
          for (let j = 0; j < B; j++) {
            if (i === j) continue;
            const o = bodies[j], dx = o.x - a.x, dy = o.y - a.y, d2 = dx * dx + dy * dy + EPS2 * 25, inv = o.gm / (d2 * Math.sqrt(d2));
            ax += dx * inv; ay += dy * inv;
          }
          if (pgm) { const dx = ptr.x - a.x, dy = ptr.y - a.y, d2 = dx * dx + dy * dy + EPS2 * 25; ax += dx * pgm / (d2 * Math.sqrt(d2)); ay += dy * pgm / (d2 * Math.sqrt(d2)); }
          a.vx += ax * ds; a.vy += ay * ds;
        }
        for (let i = 0; i < B; i++) { bodies[i].x += bodies[i].vx * ds; bodies[i].y += bodies[i].vy * ds; }

        for (let i = 0; i < N; i++) {
          const x = X[i], y = Y[i];
          let ax = 0, ay = 0;
          for (let j = 0; j < B; j++) {
            const o = bodies[j], dx = o.x - x, dy = o.y - y, d2 = dx * dx + dy * dy + EPS2, inv = o.gm / (d2 * Math.sqrt(d2));
            ax += dx * inv; ay += dy * inv;
          }
          if (pgm) { const dx = ptr.x - x, dy = ptr.y - y, d2 = dx * dx + dy * dy + EPS2 * 4, inv = pgm / (d2 * Math.sqrt(d2)); ax += dx * inv; ay += dy * inv; }
          const vx = VX[i] + ax * ds, vy = VY[i] + ay * ds;
          VX[i] = vx; VY[i] = vy; X[i] = x + vx * ds; Y[i] = y + vy * ds;
        }
      }

      const vs = 320 * unit;
      for (let i = 0; i < N; i++) BK[i] = Math.min(NB - 1, ((Math.hypot(VX[i], VY[i]) / vs) * NB) | 0);

      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = `rgba(5,6,10,${P.trail})`; ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      const sz = P.size;
      for (let b = 0; b < NB; b++) {
        ctx.fillStyle = CORE.hsl(P.hue + (b / (NB - 1)) * P.shift, 90, 46 + b * 4, 0.9);
        ctx.beginPath();
        for (let i = 0; i < N; i++) if (BK[i] === b) ctx.rect(X[i] - sz / 2, Y[i] - sz / 2, sz, sz);
        ctx.fill();
      }
      for (const a of bodies) {
        const g = ctx.createRadialGradient(a.x, a.y, 0, a.x, a.y, 26);
        g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.2, CORE.hsl(P.hue, 90, 65, 0.5)); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.fillRect(a.x - 26, a.y - 26, 52, 52);
      }
      if (pgm && ptr.inside) {
        ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(ptr.x, ptr.y, ptr.down ? 14 : 9, 0, TAU); ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
    });
  },
});

/* ---------------------------------------------------------------- 18 */
LAB.register({
  id: 'constellation',
  title: 'Rede de Constelação',
  category: 'particulas',
  difficulty: 2,
  perf: 'leve',
  tech: ['Canvas 2D', 'Spatial hashing', 'Grafos geométricos'],
  tags: ['rede', 'partículas', 'linhas', 'conexões', 'plexus', 'hero', 'fundo animado'],
  summary: 'O clássico fundo "plexus" feito direito: partículas à deriva ligadas por linhas que ficam mais finas com a distância. O ponteiro atrai, repele ou só se conecta aos pontos vizinhos. Ótimo como fundo de herói.',
  how: [
    'Testar todos os pares é O(n²). Uma grade com células do tamanho da distância máxima de ligação reduz a busca: cada ponto só olha as 9 células vizinhas.',
    'A opacidade da linha cai com (1 − d/D)^1,5, o que dá um desvanecimento mais natural que o linear.',
    'As linhas são agrupadas em 6 faixas de opacidade e desenhadas com um stroke por faixa, em vez de uma chamada por segmento.',
    'O ponteiro é só "mais um ponto" no cálculo de ligações; por isso a rede se estende até ele sem código especial.',
  ],
  stage: { type: '2d', maxDpr: 1.5 },
  poster: { frames: 60, dt: 1 / 30 },
  params: [
    { key: 'count', label: 'Pontos', type: 'range', min: 30, max: 500, step: 10, value: 170 },
    { key: 'distance', label: 'Distância de ligação', type: 'range', min: 50, max: 220, step: 1, value: 120 },
    { key: 'speed', label: 'Velocidade', type: 'range', min: 0.05, max: 3, step: 0.05, value: 0.7 },
    { key: 'radius', label: 'Raio do ponteiro', type: 'range', min: 60, max: 320, step: 5, value: 190 },
    { key: 'mode', label: 'Ponteiro', type: 'select', value: 'attract', options: [
      { value: 'attract', label: 'Atrai' }, { value: 'repel', label: 'Repele' }, { value: 'link', label: 'Só conecta' }] },
    { key: 'width', label: 'Espessura das linhas', type: 'range', min: 0.3, max: 3, step: 0.1, value: 1.1 },
    { key: 'size', label: 'Tamanho dos pontos', type: 'range', min: 0.8, max: 5, step: 0.1, value: 2.2 },
    { key: 'hue', label: 'Matiz', type: 'range', min: 0, max: 360, step: 1, value: 205 },
    { key: 'spread', label: 'Variação de cor', type: 'range', min: 0, max: 200, step: 1, value: 70 },
  ],
  run: function run(stage, P, CORE) {
    const ctx = stage.ctx, TAU = CORE.TAU, NBK = 6;
    let N = 0, X, Y, VX, VY, head = null, next = null, SA, SB, SK, segCap = 0;

    function init() {
      N = Math.floor(P.count);
      X = new Float32Array(N); Y = new Float32Array(N); VX = new Float32Array(N); VY = new Float32Array(N); next = new Int32Array(N);
      for (let i = 0; i < N; i++) {
        X[i] = Math.random() * stage.w; Y[i] = Math.random() * stage.h;
        const a = Math.random() * TAU, s = 12 + Math.random() * 24;
        VX[i] = Math.cos(a) * s; VY[i] = Math.sin(a) * s;
      }
      segCap = N * 10; SA = new Float32Array(segCap * 4); SK = new Uint8Array(segCap);
    }
    stage.onResize(init);
    stage.watch('count', init);

    stage.onFrame((t, dt) => {
      const w = stage.w, h = stage.h, ptr = stage.pointer, D = P.distance, D2 = D * D, sd = Math.min(dt, 0.05) * P.speed;
      const useP = ptr.inside && P.mode !== 'link', R2 = P.radius * P.radius, sign = P.mode === 'attract' ? 1 : -1;
      for (let i = 0; i < N; i++) {
        if (useP) {
          const dx = ptr.x - X[i], dy = ptr.y - Y[i], d2 = dx * dx + dy * dy;
          if (d2 < R2 && d2 > 1) { const d = Math.sqrt(d2), f = (1 - d / P.radius) * 140 * sign; VX[i] += (dx / d) * f * dt; VY[i] += (dy / d) * f * dt; }
        }
        VX[i] *= 0.995; VY[i] *= 0.995;
        const sp = Math.hypot(VX[i], VY[i]);
        if (sp < 10) { VX[i] *= 10 / (sp + 0.01); VY[i] *= 10 / (sp + 0.01); }
        X[i] += VX[i] * sd; Y[i] += VY[i] * sd;
        if (X[i] < 0) { X[i] = 0; VX[i] = Math.abs(VX[i]); } else if (X[i] > w) { X[i] = w; VX[i] = -Math.abs(VX[i]); }
        if (Y[i] < 0) { Y[i] = 0; VY[i] = Math.abs(VY[i]); } else if (Y[i] > h) { Y[i] = h; VY[i] = -Math.abs(VY[i]); }
      }

      const cols = Math.ceil(w / D) + 1, rows = Math.ceil(h / D) + 1;
      if (!head || head.length < cols * rows) head = new Int32Array(cols * rows);
      head.fill(-1);
      for (let i = 0; i < N; i++) {
        const c = Math.min(cols - 1, (X[i] / D) | 0) + Math.min(rows - 1, (Y[i] / D) | 0) * cols;
        next[i] = head[c]; head[c] = i;
      }
      let ns = 0;
      const push = (ax, ay, bx, by, d2) => {
        if (ns >= segCap) return;
        const q = 1 - Math.sqrt(d2) / D;
        SA[ns * 4] = ax; SA[ns * 4 + 1] = ay; SA[ns * 4 + 2] = bx; SA[ns * 4 + 3] = by;
        SK[ns++] = Math.min(NBK - 1, ((Math.pow(q, 1.5)) * NBK) | 0);
      };
      for (let i = 0; i < N; i++) {
        const cx = Math.min(cols - 1, (X[i] / D) | 0), cy = Math.min(rows - 1, (Y[i] / D) | 0);
        for (let gy = cy - 1; gy <= cy + 1; gy++) {
          if (gy < 0 || gy >= rows) continue;
          for (let gx = cx - 1; gx <= cx + 1; gx++) {
            if (gx < 0 || gx >= cols) continue;
            for (let j = head[gx + gy * cols]; j >= 0; j = next[j]) {
              if (j <= i) continue;
              const dx = X[j] - X[i], dy = Y[j] - Y[i], d2 = dx * dx + dy * dy;
              if (d2 < D2) push(X[i], Y[i], X[j], Y[j], d2);
            }
          }
        }
        if (ptr.inside) {
          const dx = ptr.x - X[i], dy = ptr.y - Y[i], d2 = dx * dx + dy * dy;
          if (d2 < D2 * 1.8) push(X[i], Y[i], ptr.x, ptr.y, Math.min(d2 / 1.8, D2 - 1));
        }
      }

      ctx.globalCompositeOperation = 'source-over';
      const bg = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.7);
      bg.addColorStop(0, '#0b1020'); bg.addColorStop(1, '#04050a');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineWidth = P.width; ctx.lineCap = 'round';
      for (let b = 0; b < NBK; b++) {
        ctx.strokeStyle = CORE.hsl(P.hue + (b / NBK) * P.spread, 85, 62, 0.08 + (b / (NBK - 1)) * 0.75);
        ctx.beginPath();
        for (let s = 0; s < ns; s++) if (SK[s] === b) { ctx.moveTo(SA[s * 4], SA[s * 4 + 1]); ctx.lineTo(SA[s * 4 + 2], SA[s * 4 + 3]); }
        ctx.stroke();
      }
      for (let k = 0; k < 3; k++) {
        ctx.fillStyle = CORE.hsl(P.hue + (k / 2) * P.spread, 90, 74, 0.9);
        ctx.beginPath();
        for (let i = k; i < N; i += 3) { ctx.moveTo(X[i] + P.size, Y[i]); ctx.arc(X[i], Y[i], P.size, 0, TAU); }
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    });
  },
});

/* ---------------------------------------------------------------- 19 */
LAB.register({
  id: 'spirograph',
  title: 'Espirógrafo Harmônico',
  category: 'generativo',
  difficulty: 2,
  perf: 'leve',
  tech: ['Canvas 2D', 'Curvas paramétricas', 'Hipotrocoide e epitrocoide'],
  tags: ['espirógrafo', 'matemática', 'curvas', 'simetria', 'mandala', 'trocoide', 'geométrico'],
  summary: 'O brinquedo clássico recriado com as equações reais: uma engrenagem rolando por dentro ou por fora de outra, com a caneta em um ponto qualquer. Várias camadas respiram em fases diferentes e giram juntas, formando mandalas.',
  how: [
    'Hipotrocoide: x = (R−r)·cos t + d·cos(((R−r)/r)·t), y = (R−r)·sin t − d·sin(((R−r)/r)·t). A epitrocoide troca R−r por R+r e rola por fora.',
    'A curva fecha depois de t = 2π·r/mdc(R, r) voltas. Calculamos o mdc para desenhar exatamente um período, sem emendas.',
    'A caneta (d) oscila devagar: a forma "respira" sem nunca deixar de ser uma curva fechada.',
    'O desenho é dividido em 24 trechos, cada um com sua cor, e cada camada é rotacionada por uma fração de 2π, o que cria a simetria radial.',
  ],
  stage: { type: '2d', maxDpr: 2 },
  poster: { frames: 70, dt: 1 / 30 },
  params: [
    { key: 'mode', label: 'Engrenagem', type: 'select', value: 'hypo', options: [{ value: 'hypo', label: 'Por dentro (hipotrocoide)' }, { value: 'epi', label: 'Por fora (epitrocoide)' }] },
    { key: 'R', label: 'Raio fixo (R)', type: 'range', min: 3, max: 15, step: 1, value: 11 },
    { key: 'r', label: 'Raio da roda (r)', type: 'range', min: 1, max: 12, step: 1, value: 4 },
    { key: 'pen', label: 'Posição da caneta (d/r)', type: 'range', min: 0.2, max: 2, step: 0.01, value: 1.15 },
    { key: 'layers', label: 'Camadas', type: 'range', min: 1, max: 8, step: 1, value: 4 },
    { key: 'breath', label: 'Respiração', type: 'range', min: 0, max: 0.6, step: 0.01, value: 0.22 },
    { key: 'speed', label: 'Rotação', type: 'range', min: 0, max: 3, step: 0.05, value: 0.8 },
    { key: 'width', label: 'Espessura', type: 'range', min: 0.5, max: 4, step: 0.1, value: 1.4 },
    { key: 'fade', label: 'Rastro (1 = sem)', type: 'range', min: 0.05, max: 1, step: 0.01, value: 0.28 },
    { key: 'hue', label: 'Matiz', type: 'range', min: 0, max: 360, step: 1, value: 30 },
    { key: 'range', label: 'Variação de cor', type: 'range', min: 0, max: 360, step: 1, value: 200 },
  ],
  run: function run(stage, P, CORE) {
    const ctx = stage.ctx, TAU = CORE.TAU, SEG = 24;
    const gcd = (a, b) => (b ? gcd(b, a % b) : a);

    stage.onResize(() => { ctx.fillStyle = '#05060a'; ctx.fillRect(0, 0, stage.w, stage.h); });
    stage.onFrame((t) => {
      const w = stage.w, h = stage.h;
      const R = Math.round(P.R), r = Math.round(P.r), epi = P.mode === 'epi';
      const turns = r / gcd(R, r);
      const pts = Math.min(5000, Math.max(240, Math.floor(turns * 420)));
      const k = epi ? (R + r) / r : (R - r) / r, base = epi ? R + r : R - r;
      const L = Math.floor(P.layers);

      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = `rgba(5,6,10,${P.fade})`; ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.lineWidth = P.width; ctx.lineJoin = 'round'; ctx.lineCap = 'round';

      for (let l = 0; l < L; l++) {
        const d = P.pen * r * (1 + P.breath * Math.sin(t * 0.6 + l * 1.3));
        const extent = Math.abs(base) + d, sc = (Math.min(w, h) * 0.45) / extent;
        const rot = t * P.speed * 0.25 * (l % 2 ? -1 : 1) + (l * TAU) / (L * 2);
        const cr = Math.cos(rot), sr = Math.sin(rot);
        for (let s = 0; s < SEG; s++) {
          ctx.strokeStyle = CORE.hsl(P.hue + (s / SEG) * P.range + (l / L) * 40, 90, 60, 0.55);
          ctx.beginPath();
          const i0 = Math.floor((s * pts) / SEG), i1 = Math.floor(((s + 1) * pts) / SEG);
          for (let i = i0; i <= i1; i++) {
            const a = (i / pts) * TAU * turns;
            let x, y;
            if (epi) { x = base * Math.cos(a) - d * Math.cos(k * a); y = base * Math.sin(a) - d * Math.sin(k * a); }
            else { x = base * Math.cos(a) + d * Math.cos(k * a); y = base * Math.sin(a) - d * Math.sin(k * a); }
            x *= sc; y *= sc;
            const px = x * cr - y * sr, py = x * sr + y * cr;
            if (i === i0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
      }
      ctx.restore();
      ctx.globalCompositeOperation = 'source-over';
    });
  },
});
