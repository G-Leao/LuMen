/* ==========================================================================
   Animações Canvas 2D — partículas, física e arte generativa.
   Regra do projeto: tudo o que a animação usa vive DENTRO de run(); assim o
   código exibido é exatamente o código executado e o export standalone funciona.
   ========================================================================== */

/* ---------------------------------------------------------------- 1 */
LAB.register({
  id: 'flow-field',
  title: 'Campo de Fluxo',
  category: 'generativo',
  difficulty: 3,
  perf: 'moderado',
  tech: ['Canvas 2D', 'Ruído de Perlin', 'Partículas'],
  tags: ['ruído', 'fluxo', 'trilhas', 'arte generativa', 'vetorial', 'perlin'],
  summary: 'Milhares de partículas seguem um campo vetorial de ruído de Perlin 3D e desenham trilhas luminosas. O ponteiro cria um vórtice que dobra o fluxo.',
  how: [
    'Cada partícula consulta ruído3D(x, y, tempo) e converte o valor em um ângulo de movimento — o tempo como 3ª dimensão faz o campo "respirar".',
    'Em vez de limpar o canvas, cada quadro é coberto com um retângulo semitransparente: o que fica para trás vira trilha.',
    'As partículas são agrupadas em baldes por ângulo e desenhadas com um único stroke por balde, evitando milhares de chamadas ao Canvas.',
    'Composição "lighter" soma a luz onde as trilhas se cruzam, criando o brilho nas dobras do fluxo.',
  ],
  stage: { type: '2d', maxDpr: 1.5 },
  poster: { frames: 90, dt: 1 / 30 },
  params: [
    { key: 'count', label: 'Partículas', type: 'range', min: 500, max: 20000, step: 500, value: 7000 },
    { key: 'scale', label: 'Escala do ruído', type: 'range', min: 0.5, max: 8, step: 0.1, value: 2.4 },
    { key: 'speed', label: 'Velocidade', type: 'range', min: 0.2, max: 4, step: 0.1, value: 1.4 },
    { key: 'fade', label: 'Apagamento das trilhas', type: 'range', min: 0.02, max: 0.25, step: 0.005, value: 0.06 },
    { key: 'swirl', label: 'Vórtice do ponteiro', type: 'range', min: 0, max: 6, step: 0.1, value: 2.4 },
    { key: 'hue', label: 'Matiz base', type: 'range', min: 0, max: 360, step: 1, value: 165 },
    { key: 'spread', label: 'Variação de cor', type: 'range', min: 0, max: 360, step: 1, value: 150 },
  ],
  run: function run(stage, P, CORE) {
    const ctx = stage.ctx;
    const noise = CORE.createNoise(11);
    const TAU = CORE.TAU, B = 18;
    let N = 0, X, Y, PX, PY, AGE, BUCKET;

    function respawn(i) {
      X[i] = PX[i] = Math.random() * stage.w;
      Y[i] = PY[i] = Math.random() * stage.h;
      AGE[i] = 120 + Math.random() * 300;
    }
    function init() {
      N = Math.floor(P.count);
      X = new Float32Array(N); Y = new Float32Array(N);
      PX = new Float32Array(N); PY = new Float32Array(N);
      AGE = new Float32Array(N); BUCKET = new Uint8Array(N);
      for (let i = 0; i < N; i++) respawn(i);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#06070b';
      ctx.fillRect(0, 0, stage.w, stage.h);
    }
    stage.onResize(init);
    stage.watch('count', init);

    stage.onFrame((t, dt) => {
      const w = stage.w, h = stage.h, ptr = stage.pointer;
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = `rgba(6,7,11,${P.fade})`;
      ctx.fillRect(0, 0, w, h);

      const k = P.scale / Math.min(w, h);
      const step = 90 * P.speed * dt;
      const pr = Math.min(w, h) * 0.2, pr2 = pr * pr;
      const useP = ptr.inside && P.swirl > 0;

      for (let i = 0; i < N; i++) {
        let x = X[i], y = Y[i];
        const a = noise.n3(x * k, y * k, t * 0.12) * TAU * 2.2;
        let vx = Math.cos(a), vy = Math.sin(a);
        if (useP) {
          const dx = x - ptr.x, dy = y - ptr.y, d2 = dx * dx + dy * dy;
          if (d2 < pr2 * 4) {
            const f = Math.exp(-d2 / pr2) * P.swirl, d = Math.sqrt(d2) + 1e-3;
            vx += (-dy / d) * f; vy += (dx / d) * f;
          }
        }
        PX[i] = x; PY[i] = y;
        x += vx * step; y += vy * step;
        AGE[i] -= 1;
        if (x < -4 || x > w + 4 || y < -4 || y > h + 4 || AGE[i] <= 0) respawn(i);
        else { X[i] = x; Y[i] = y; }
        let u = (a / TAU) % 1; if (u < 0) u += 1;
        BUCKET[i] = (u * B) | 0;
      }

      ctx.globalCompositeOperation = 'lighter';
      ctx.lineWidth = 1.1; ctx.lineCap = 'round';
      for (let b = 0; b < B; b++) {
        ctx.strokeStyle = CORE.hsl(P.hue + (b / B) * P.spread, 92, 58, 0.55);
        ctx.beginPath();
        for (let i = 0; i < N; i++) {
          if (BUCKET[i] === b) { ctx.moveTo(PX[i], PY[i]); ctx.lineTo(X[i], Y[i]); }
        }
        ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
    });
  },
});

/* ---------------------------------------------------------------- 2 */
LAB.register({
  id: 'boids',
  title: 'Murmuração',
  category: 'particulas',
  difficulty: 4,
  perf: 'moderado',
  tech: ['Canvas 2D', 'Boids', 'Spatial hashing'],
  tags: ['bando', 'enxame', 'flocking', 'comportamento emergente', 'ia', 'steering'],
  summary: 'Um bando de centenas de agentes com três regras simples — separar, alinhar, aproximar — gera o balé coletivo dos estorninhos. Quanto mais denso o grupo, mais quente a cor.',
  how: [
    'Cada boid aplica separação, alinhamento e coesão sobre os vizinhos dentro do raio de percepção (modelo de Craig Reynolds).',
    'Uma grade espacial (spatial hash) reduz a busca de vizinhos de O(n²) para ~O(n): cada boid só olha as 9 células ao redor.',
    'A cor vem da densidade local, medida de graça durante a busca de vizinhos.',
    'O ponteiro é um predador (repele) ou um atrator — pressione para atrair o bando.',
  ],
  stage: { type: '2d', maxDpr: 1.5 },
  poster: { frames: 140, dt: 1 / 30 },
  params: [
    { key: 'count', label: 'Agentes', type: 'range', min: 100, max: 3000, step: 50, value: 1100 },
    { key: 'radius', label: 'Raio de percepção', type: 'range', min: 30, max: 120, step: 1, value: 58 },
    { key: 'separation', label: 'Separação', type: 'range', min: 0, max: 3, step: 0.05, value: 1.3 },
    { key: 'alignment', label: 'Alinhamento', type: 'range', min: 0, max: 3, step: 0.05, value: 1 },
    { key: 'cohesion', label: 'Coesão', type: 'range', min: 0, max: 3, step: 0.05, value: 0.8 },
    { key: 'maxSpeed', label: 'Velocidade máxima', type: 'range', min: 1, max: 8, step: 0.1, value: 3.6 },
    { key: 'size', label: 'Tamanho', type: 'range', min: 2, max: 9, step: 0.5, value: 4 },
    { key: 'trail', label: 'Apagamento do rastro', type: 'range', min: 0.05, max: 0.7, step: 0.01, value: 0.24 },
    { key: 'hue', label: 'Matiz (bando esparso)', type: 'range', min: 0, max: 360, step: 1, value: 205 },
    { key: 'shift', label: 'Deslocamento (denso)', type: 'range', min: 0, max: 240, step: 1, value: 120 },
    { key: 'mouse', label: 'Ponteiro', type: 'select', value: 'repel', options: [
      { value: 'repel', label: 'Predador (repele)' }, { value: 'attract', label: 'Atrator' }, { value: 'off', label: 'Ignorar' }] },
  ],
  run: function run(stage, P, CORE) {
    const ctx = stage.ctx;
    const NB = 6;
    let N = 0, X, Y, VX, VY, DENS, head = null, next = null;

    function init() {
      N = Math.floor(P.count);
      X = new Float32Array(N); Y = new Float32Array(N);
      VX = new Float32Array(N); VY = new Float32Array(N);
      DENS = new Uint8Array(N); next = new Int32Array(N);
      for (let i = 0; i < N; i++) {
        X[i] = Math.random() * stage.w; Y[i] = Math.random() * stage.h;
        const a = Math.random() * CORE.TAU, s = 1 + Math.random() * 2;
        VX[i] = Math.cos(a) * s; VY[i] = Math.sin(a) * s;
      }
      ctx.fillStyle = '#06080e'; ctx.fillRect(0, 0, stage.w, stage.h);
    }
    stage.onResize(init);
    stage.watch('count', init);

    stage.onFrame((t, dt) => {
      const w = stage.w, h = stage.h, ptr = stage.pointer;
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = `rgba(6,8,14,${P.trail})`;
      ctx.fillRect(0, 0, w, h);

      /* 1. grade espacial */
      const cs = Math.max(16, P.radius), cols = Math.ceil(w / cs) + 1, rows = Math.ceil(h / cs) + 1;
      if (!head || head.length < cols * rows) head = new Int32Array(cols * rows);
      head.fill(-1);
      for (let i = 0; i < N; i++) {
        const c = Math.min(cols - 1, Math.max(0, (X[i] / cs) | 0)) + Math.min(rows - 1, Math.max(0, (Y[i] / cs) | 0)) * cols;
        next[i] = head[c]; head[c] = i;
      }

      /* 2. regras de steering */
      const r = P.radius, r2 = r * r, sepR = r * 0.45;
      const sd = Math.min(dt * 60, 3);
      const rm = 150, mode = P.mouse, attractAll = mode === 'attract' || ptr.down;
      const useMouse = ptr.inside && mode !== 'off';
      const minS = P.maxSpeed * 0.45, maxS = P.maxSpeed;

      for (let i = 0; i < N; i++) {
        const x = X[i], y = Y[i];
        let vx = VX[i], vy = VY[i];
        const cx0 = Math.min(cols - 1, Math.max(0, (x / cs) | 0)), cy0 = Math.min(rows - 1, Math.max(0, (y / cs) | 0));
        let sx = 0, sy = 0, ax = 0, ay = 0, cx = 0, cy = 0, n = 0;
        for (let gy = cy0 - 1; gy <= cy0 + 1; gy++) {
          if (gy < 0 || gy >= rows) continue;
          for (let gx = cx0 - 1; gx <= cx0 + 1; gx++) {
            if (gx < 0 || gx >= cols) continue;
            let j = head[gx + gy * cols];
            while (j >= 0) {
              if (j !== i) {
                const dx = X[j] - x, dy = Y[j] - y, d2 = dx * dx + dy * dy;
                if (d2 < r2 && d2 > 0.01) {
                  n++; ax += VX[j]; ay += VY[j]; cx += X[j]; cy += Y[j];
                  const d = Math.sqrt(d2);
                  if (d < sepR) { const f = 1 - d / sepR; sx -= (dx / d) * f; sy -= (dy / d) * f; }
                }
              }
              j = next[j];
            }
          }
        }
        let fx = sx * P.separation * 0.35, fy = sy * P.separation * 0.35;
        if (n > 0) {
          fx += (ax / n - vx) * P.alignment * 0.08; fy += (ay / n - vy) * P.alignment * 0.08;
          const ox = cx / n - x, oy = cy / n - y, od = Math.hypot(ox, oy) || 1;
          fx += (ox / od) * P.cohesion * 0.04; fy += (oy / od) * P.cohesion * 0.04;
        }
        /* bordas suaves */
        const m = 90;
        if (x < m) fx += (m - x) / m * 0.3; else if (x > w - m) fx -= (x - (w - m)) / m * 0.3;
        if (y < m) fy += (m - y) / m * 0.3; else if (y > h - m) fy -= (y - (h - m)) / m * 0.3;
        /* ponteiro */
        if (useMouse) {
          const dx = x - ptr.x, dy = y - ptr.y, d2 = dx * dx + dy * dy;
          if (d2 < rm * rm) {
            const d = Math.sqrt(d2) + 0.01, f = (1 - d / rm) * 0.9 * (attractAll ? -1 : 1);
            fx += (dx / d) * f; fy += (dy / d) * f;
          }
        }
        vx += fx * sd; vy += fy * sd;
        const sp = Math.hypot(vx, vy) || 1;
        const cl = sp > maxS ? maxS / sp : (sp < minS ? minS / sp : 1);
        vx *= cl; vy *= cl;
        VX[i] = vx; VY[i] = vy;
        X[i] = x + vx * sd; Y[i] = y + vy * sd;
        DENS[i] = Math.min(NB - 1, (n / 5) | 0);
      }

      /* 3. desenho: um path por faixa de densidade */
      ctx.globalCompositeOperation = 'lighter';
      const s = P.size;
      for (let b = 0; b < NB; b++) {
        ctx.fillStyle = CORE.hsl(P.hue + (b / (NB - 1)) * P.shift, 88, 42 + b * 6, 0.85);
        ctx.beginPath();
        for (let i = 0; i < N; i++) {
          if (DENS[i] !== b) continue;
          const vx = VX[i], vy = VY[i], l = Math.hypot(vx, vy) || 1, ux = vx / l, uy = vy / l;
          const x = X[i], y = Y[i];
          ctx.moveTo(x + ux * s * 1.4, y + uy * s * 1.4);
          ctx.lineTo(x - ux * s * 0.8 + uy * s * 0.6, y - uy * s * 0.8 - ux * s * 0.6);
          ctx.lineTo(x - ux * s * 0.8 - uy * s * 0.6, y - uy * s * 0.8 + ux * s * 0.6);
          ctx.closePath();
        }
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    });
  },
});

/* ---------------------------------------------------------------- 3 */
LAB.register({
  id: 'verlet-cloth',
  title: 'Tecido Verlet',
  category: 'particulas',
  difficulty: 4,
  perf: 'moderado',
  tech: ['Canvas 2D', 'Integração de Verlet', 'Restrições'],
  tags: ['física', 'tecido', 'cloth', 'verlet', 'simulação', 'rasgar', 'vento'],
  summary: 'Um tecido simulado ponto a ponto: arraste-o, rasgue-o com o ponteiro e veja o vento de ruído de Perlin ondulá-lo. Sem biblioteca de física — só posições, restrições e iterações.',
  how: [
    'Cada nó guarda posição atual e anterior; a velocidade é implícita (integração de Verlet), o que torna a simulação estável.',
    'Restrições de distância entre vizinhos (estruturais e de cisalhamento) são relaxadas várias vezes por passo — mais iterações = tecido mais rígido.',
    'Quando uma restrição estica além do limite ela é removida: o tecido rasga de forma natural.',
    'Passo fixo de 1/60 s com acumulador, para que a física não dependa da taxa de quadros.',
  ],
  stage: { type: '2d', maxDpr: 1.5 },
  poster: { frames: 80, dt: 1 / 30 },
  params: [
    { key: 'resolution', label: 'Resolução (colunas)', type: 'range', min: 16, max: 70, step: 1, value: 44 },
    { key: 'iterations', label: 'Iterações', type: 'range', min: 2, max: 16, step: 1, value: 7 },
    { key: 'gravity', label: 'Gravidade', type: 'range', min: 0, max: 3, step: 0.05, value: 1 },
    { key: 'wind', label: 'Vento', type: 'range', min: 0, max: 4, step: 0.05, value: 2.1 },
    { key: 'tear', label: 'Resistência ao rasgo (×)', type: 'range', min: 1.4, max: 8, step: 0.1, value: 3.4 },
    { key: 'pinEvery', label: 'Fixação (a cada N colunas)', type: 'range', min: 1, max: 12, step: 1, value: 5 },
    { key: 'mode', label: 'Ponteiro', type: 'select', value: 'drag', options: [
      { value: 'drag', label: 'Arrastar' }, { value: 'cut', label: 'Cortar' }] },
    { key: 'style', label: 'Estilo', type: 'select', value: 'cloth', options: [
      { value: 'cloth', label: 'Tecido' }, { value: 'mesh', label: 'Malha' }, { value: 'dots', label: 'Pontos' }] },
    { key: 'hue', label: 'Matiz', type: 'range', min: 0, max: 360, step: 1, value: 190 },
    { key: 'hueRange', label: 'Gradiente de cor', type: 'range', min: 0, max: 240, step: 1, value: 110 },
  ],
  run: function run(stage, P, CORE) {
    const ctx = stage.ctx;
    const noise = CORE.createNoise(3);
    let cols = 0, rows = 0, spacing = 0;
    let PX, PY, OX, OY, PIN, CA, CB, CR, ALIVE, HC, VC, nCons = 0;
    let grab = -1, acc = 0;

    function build() {
      const w = stage.w, h = stage.h;
      cols = Math.floor(P.resolution);
      const cw = Math.min(w * 0.74, h * 0.74 * 1.5);
      spacing = cw / (cols - 1);
      rows = Math.max(4, Math.floor(Math.min(h * 0.62, cw / 1.4) / spacing) + 1);
      const n = cols * rows, x0 = (w - cw) / 2, y0 = Math.max(24, h * 0.09);
      PX = new Float32Array(n); PY = new Float32Array(n); OX = new Float32Array(n); OY = new Float32Array(n);
      PIN = new Uint8Array(n);
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        PX[i] = OX[i] = x0 + c * spacing; PY[i] = OY[i] = y0 + r * spacing;
        if (r === 0 && (c % Math.floor(P.pinEvery) === 0 || c === cols - 1)) PIN[i] = 1;
      }
      const max = n * 4;
      CA = new Int32Array(max); CB = new Int32Array(max); CR = new Float32Array(max); ALIVE = new Uint8Array(max);
      HC = new Int32Array(n).fill(-1); VC = new Int32Array(n).fill(-1);
      nCons = 0;
      const add = (a, b, k) => { CA[nCons] = a; CB[nCons] = b; CR[nCons] = spacing * k; ALIVE[nCons] = 1; return nCons++; };
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        if (c < cols - 1) HC[i] = add(i, i + 1, 1);
        if (r < rows - 1) VC[i] = add(i, i + cols, 1);
      }
      for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) {
        const i = r * cols + c;
        add(i, i + cols + 1, Math.SQRT2); add(i + 1, i + cols, Math.SQRT2);
      }
      grab = -1;
    }
    stage.onResize(build);
    stage.watch(['resolution', 'pinEvery'], build);

    function simulate(t) {
      const g = 0.25 * P.gravity, n = cols * rows;
      for (let i = 0; i < n; i++) {
        if (PIN[i]) continue;
        const x = PX[i], y = PY[i];
        const wv = P.wind * 0.1 * (0.55 + noise.n3(x * 0.004, y * 0.004, t * 0.45) * 1.6);
        const vx = (x - OX[i]) * 0.992, vy = (y - OY[i]) * 0.992;
        OX[i] = x; OY[i] = y;
        PX[i] = x + vx + wv; PY[i] = y + vy + g + Math.abs(wv) * 0.15;
      }
      const ptr = stage.pointer;
      if (grab >= 0 && P.mode === 'drag') {
        PX[grab] += (ptr.x - PX[grab]) * 0.7; PY[grab] += (ptr.y - PY[grab]) * 0.7;
        OX[grab] = PX[grab]; OY[grab] = PY[grab];
      }
      const tearLen = P.tear;
      for (let it = 0; it < P.iterations; it++) {
        for (let k = 0; k < nCons; k++) {
          if (!ALIVE[k]) continue;
          const a = CA[k], b = CB[k];
          const dx = PX[b] - PX[a], dy = PY[b] - PY[a];
          const d = Math.sqrt(dx * dx + dy * dy) || 0.0001;
          if (d > CR[k] * tearLen) { ALIVE[k] = 0; continue; }
          const diff = (d - CR[k]) / d;
          const wa = PIN[a] || a === grab ? 0 : 1, wb = PIN[b] || b === grab ? 0 : 1, ws = wa + wb;
          if (ws === 0) continue;
          const ox = dx * diff / ws, oy = dy * diff / ws;
          PX[a] += ox * wa; PY[a] += oy * wa; PX[b] -= ox * wb; PY[b] -= oy * wb;
        }
      }
    }

    stage.onFrame((t, dt) => {
      const w = stage.w, h = stage.h, ptr = stage.pointer;
      /* interação */
      if (!ptr.down) grab = -1;
      else if (P.mode === 'drag' && grab < 0) {
        let best = 70 * 70;
        for (let i = 0; i < cols * rows; i++) {
          const dx = PX[i] - ptr.x, dy = PY[i] - ptr.y, d2 = dx * dx + dy * dy;
          if (d2 < best) { best = d2; grab = i; }
        }
      } else if (P.mode === 'cut') {
        const ax = ptr.px, ay = ptr.py, bx = ptr.x, by = ptr.y;
        const sx = bx - ax, sy = by - ay, sl = sx * sx + sy * sy || 1;
        for (let k = 0; k < nCons; k++) {
          if (!ALIVE[k]) continue;
          const mx = (PX[CA[k]] + PX[CB[k]]) / 2, my = (PY[CA[k]] + PY[CB[k]]) / 2;
          const u = Math.max(0, Math.min(1, ((mx - ax) * sx + (my - ay) * sy) / sl));
          const qx = ax + sx * u - mx, qy = ay + sy * u - my;
          if (qx * qx + qy * qy < 196) ALIVE[k] = 0;
        }
      }
      /* física em passo fixo */
      acc += Math.min(dt, 0.1);
      let guard = 0;
      while (acc >= 1 / 60 && guard++ < 4) { simulate(t); acc -= 1 / 60; }

      /* desenho */
      ctx.globalCompositeOperation = 'source-over';
      const bg = ctx.createRadialGradient(w / 2, h * 0.35, 20, w / 2, h / 2, Math.max(w, h) * 0.75);
      bg.addColorStop(0, '#12182a'); bg.addColorStop(1, '#05060a');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);

      if (P.style === 'cloth') {
        const area0 = spacing * spacing;
        for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) {
          const i = r * cols + c;
          if (HC[i] < 0 || !ALIVE[HC[i]] || !ALIVE[HC[i + cols]] || !ALIVE[VC[i]] || !ALIVE[VC[i + 1]]) continue;
          const i1 = i + 1, i2 = i + cols + 1, i3 = i + cols;
          const e1x = PX[i1] - PX[i], e1y = PY[i1] - PY[i], e2x = PX[i3] - PX[i], e2y = PY[i3] - PY[i];
          const ratio = Math.abs(e1x * e2y - e1y * e2x) / area0;
          const l = 46 + (e1y / spacing) * 22 + (ratio - 1) * 26 - (r / rows) * 8;
          ctx.fillStyle = ctx.strokeStyle = CORE.hsl(P.hue + (c / cols) * P.hueRange, 72, Math.max(14, Math.min(76, l)));
          ctx.beginPath();
          ctx.moveTo(PX[i], PY[i]); ctx.lineTo(PX[i1], PY[i1]); ctx.lineTo(PX[i2], PY[i2]); ctx.lineTo(PX[i3], PY[i3]);
          ctx.closePath(); ctx.fill(); ctx.lineWidth = 0.6; ctx.stroke();
        }
      } else if (P.style === 'mesh') {
        ctx.lineWidth = 1;
        for (let c = 0; c < cols; c++) {
          ctx.strokeStyle = CORE.hsl(P.hue + (c / cols) * P.hueRange, 85, 62, 0.9);
          ctx.beginPath();
          for (let r = 0; r < rows; r++) {
            const i = r * cols + c;
            if (HC[i] >= 0 && ALIVE[HC[i]]) { ctx.moveTo(PX[i], PY[i]); ctx.lineTo(PX[i + 1], PY[i + 1]); }
            if (VC[i] >= 0 && ALIVE[VC[i]]) { ctx.moveTo(PX[i], PY[i]); ctx.lineTo(PX[i + cols], PY[i + cols]); }
          }
          ctx.stroke();
        }
      } else {
        for (let c = 0; c < cols; c++) {
          ctx.fillStyle = CORE.hsl(P.hue + (c / cols) * P.hueRange, 85, 66);
          ctx.beginPath();
          for (let r = 0; r < rows; r++) { const i = r * cols + c; ctx.rect(PX[i] - 1.5, PY[i] - 1.5, 3, 3); }
          ctx.fill();
        }
      }
      /* pinos */
      ctx.fillStyle = '#f4f6ff';
      ctx.beginPath();
      for (let c = 0; c < cols; c++) if (PIN[c]) ctx.rect(PX[c] - 2.5, PY[c] - 2.5, 5, 5);
      ctx.fill();
      if (grab >= 0) {
        ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(PX[grab], PY[grab], 9, 0, CORE.TAU); ctx.stroke();
      }
    });
  },
});

/* ---------------------------------------------------------------- 4 */
LAB.register({
  id: 'particle-text',
  title: 'Tipografia de Partículas',
  category: 'particulas',
  difficulty: 3,
  perf: 'moderado',
  tech: ['Canvas 2D', 'Pixel sampling', 'Molas'],
  tags: ['texto', 'tipografia', 'partículas', 'morph', 'mola', 'interativo'],
  summary: 'O texto é desenhado fora da tela, amostrado pixel a pixel e transformado em milhares de partículas presas por molas ao seu lugar. Edite o texto e as partículas se reorganizam em tempo real.',
  how: [
    'Um canvas invisível renderiza o texto; getImageData devolve a máscara e cada N pixels opacos vira o alvo de uma partícula.',
    'Cada partícula é atraída ao alvo por uma mola amortecida — o "morph" entre textos acontece sozinho ao trocar os alvos.',
    'O ponteiro aplica uma força radial (repulsão ou atração) com queda quadrática; clicar multiplica a força.',
    'A cor combina posição horizontal e velocidade: o que está em movimento brilha mais.',
  ],
  stage: { type: '2d', maxDpr: 1.5 },
  poster: { frames: 120, dt: 1 / 30 },
  params: [
    { key: 'text', label: 'Texto', type: 'text', value: 'LUMEN' },
    { key: 'size', label: 'Tamanho', type: 'range', min: 0.4, max: 1.3, step: 0.02, value: 1 },
    { key: 'density', label: 'Espaçamento (px)', type: 'range', min: 3, max: 10, step: 1, value: 5 },
    { key: 'dot', label: 'Tamanho da partícula', type: 'range', min: 1, max: 4, step: 0.25, value: 2.25 },
    { key: 'force', label: 'Força do ponteiro', type: 'range', min: 0, max: 4, step: 0.1, value: 1.6 },
    { key: 'radius', label: 'Raio do ponteiro', type: 'range', min: 40, max: 280, step: 5, value: 120 },
    { key: 'mode', label: 'Ponteiro', type: 'select', value: 'repel', options: [
      { value: 'repel', label: 'Repelir' }, { value: 'attract', label: 'Atrair' }] },
    { key: 'stiffness', label: 'Rigidez da mola', type: 'range', min: 0.3, max: 3, step: 0.05, value: 1 },
    { key: 'hue', label: 'Matiz', type: 'range', min: 0, max: 360, step: 1, value: 150 },
    { key: 'range', label: 'Variação de cor', type: 'range', min: 0, max: 240, step: 1, value: 130 },
  ],
  run: function run(stage, P, CORE) {
    const ctx = stage.ctx;
    const MAX = 14000;
    const X = new Float32Array(MAX), Y = new Float32Array(MAX), VX = new Float32Array(MAX), VY = new Float32Array(MAX);
    const TX = new Float32Array(MAX), TY = new Float32Array(MAX), BK = new Uint8Array(MAX);
    let n = 0;
    const off = document.createElement('canvas');
    const octx = off.getContext('2d', { willReadFrequently: true });

    function sample() {
      const w = Math.max(2, Math.floor(stage.w)), h = Math.max(2, Math.floor(stage.h));
      off.width = w; off.height = h;
      const text = String(P.text || ' ').slice(0, 28);
      const font = (px) => `900 ${px}px "Arial Black", Impact, ui-sans-serif, system-ui, sans-serif`;
      let fs = Math.min(h * 0.46 * P.size, 420);
      octx.font = font(fs);
      const mw = octx.measureText(text).width;
      if (mw > w * 0.9) { fs *= (w * 0.9) / mw; octx.font = font(fs); }
      octx.textAlign = 'center'; octx.textBaseline = 'middle'; octx.fillStyle = '#fff';
      octx.fillText(text, w / 2, h / 2 + fs * 0.04);
      const data = octx.getImageData(0, 0, w, h).data;
      const gap = Math.max(2, Math.floor(P.density));
      const pts = [];
      for (let y = 0; y < h; y += gap) for (let x = 0; x < w; x += gap) {
        if (data[(y * w + x) * 4 + 3] > 128) pts.push(x, y);
      }
      let m = pts.length / 2;
      /* embaralha para o morph atravessar o caos de forma bonita */
      for (let i = m - 1; i > 0; i--) {
        const j = (Math.random() * (i + 1)) | 0;
        const a = pts[i * 2], b = pts[i * 2 + 1];
        pts[i * 2] = pts[j * 2]; pts[i * 2 + 1] = pts[j * 2 + 1]; pts[j * 2] = a; pts[j * 2 + 1] = b;
      }
      m = Math.min(m, MAX);
      for (let i = 0; i < m; i++) {
        TX[i] = pts[i * 2]; TY[i] = pts[i * 2 + 1];
        if (i >= n) { X[i] = w / 2 + (Math.random() - 0.5) * w * 0.2; Y[i] = h / 2 + (Math.random() - 0.5) * h * 0.2; VX[i] = (Math.random() - 0.5) * 14; VY[i] = (Math.random() - 0.5) * 14; }
      }
      n = m;
    }
    stage.onResize(() => { sample(); ctx.fillStyle = '#06070b'; ctx.fillRect(0, 0, stage.w, stage.h); });
    stage.watch(['text', 'size', 'density'], sample);

    const NB = 18;
    stage.onFrame((t, dt) => {
      const w = stage.w, h = stage.h, ptr = stage.pointer;
      const sd = Math.min(dt * 60, 3);
      const spring = 0.035 * P.stiffness, damp = Math.pow(0.86, sd);
      const R = P.radius, R2 = R * R;
      const f0 = P.force * (ptr.down ? 3.2 : 1) * (P.mode === 'attract' ? -0.6 : 1);
      const near = ptr.inside;
      for (let i = 0; i < n; i++) {
        let vx = VX[i] + (TX[i] - X[i]) * spring * sd, vy = VY[i] + (TY[i] - Y[i]) * spring * sd;
        if (near) {
          const dx = X[i] - ptr.x, dy = Y[i] - ptr.y, d2 = dx * dx + dy * dy;
          if (d2 < R2) {
            const d = Math.sqrt(d2) + 0.01, q = 1 - d / R, f = q * q * f0 * 6;
            vx += (dx / d) * f * sd; vy += (dy / d) * f * sd;
          }
        }
        vx *= damp; vy *= damp;
        VX[i] = vx; VY[i] = vy; X[i] += vx * sd; Y[i] += vy * sd;
        const sp = Math.min(2, ((Math.abs(vx) + Math.abs(vy)) * 0.18) | 0);
        const band = Math.min(5, Math.max(0, ((X[i] / w) * 6) | 0));
        BK[i] = band * 3 + sp;
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(6,7,11,0.38)'; ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      const s = P.dot;
      for (let b = 0; b < NB; b++) {
        const band = (b / 3) | 0, sp = b % 3;
        ctx.fillStyle = CORE.hsl(P.hue + (band / 5) * P.range, 85, 52 + sp * 10, 0.9);
        ctx.beginPath();
        for (let i = 0; i < n; i++) if (BK[i] === b) ctx.rect(X[i] - s / 2, Y[i] - s / 2, s, s);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    });
  },
});

/* ---------------------------------------------------------------- 5 */
LAB.register({
  id: 'strange-attractors',
  title: 'Atratores Estranhos',
  category: 'generativo',
  difficulty: 3,
  perf: 'moderado',
  tech: ['Canvas 2D', 'Runge-Kutta 4', 'Projeção 3D'],
  tags: ['caos', 'lorenz', 'aizawa', 'thomas', 'sistemas dinâmicos', '3d', 'matemática'],
  summary: 'Milhares de trajetórias de sistemas caóticos reais — Lorenz, Aizawa, Thomas e Halvorsen — integradas com Runge-Kutta e projetadas em 3D com câmera orbital arrastável.',
  how: [
    'Cada sistema é um conjunto de EDOs (dx/dt, dy/dt, dz/dt). Integramos com Runge-Kutta de 4ª ordem, bem mais estável que Euler.',
    'Todas as partículas começam quase no mesmo ponto; a sensibilidade às condições iniciais (efeito borboleta) as espalha pelo atrator.',
    'Uma projeção em perspectiva feita à mão rotaciona e achata os pontos 3D; arraste para girar a câmera.',
    'A cor codifica a profundidade, o que dá leitura de volume mesmo sem iluminação.',
  ],
  stage: { type: '2d', maxDpr: 1.5 },
  poster: { frames: 120, dt: 1 / 30 },
  params: [
    { key: 'system', label: 'Sistema', type: 'select', value: 'lorenz', options: [
      { value: 'lorenz', label: 'Lorenz' }, { value: 'aizawa', label: 'Aizawa' },
      { value: 'thomas', label: 'Thomas' }, { value: 'halvorsen', label: 'Halvorsen' }] },
    { key: 'count', label: 'Trajetórias', type: 'range', min: 300, max: 6000, step: 100, value: 2600 },
    { key: 'speed', label: 'Passos por quadro', type: 'range', min: 1, max: 8, step: 1, value: 3 },
    { key: 'zoom', label: 'Zoom', type: 'range', min: 0.5, max: 1.7, step: 0.02, value: 1 },
    { key: 'rotate', label: 'Rotação automática', type: 'range', min: 0, max: 3, step: 0.05, value: 1 },
    { key: 'fade', label: 'Apagamento', type: 'range', min: 0.02, max: 0.3, step: 0.005, value: 0.09 },
    { key: 'hue', label: 'Matiz', type: 'range', min: 0, max: 360, step: 1, value: 20 },
    { key: 'range', label: 'Variação de cor', type: 'range', min: 0, max: 300, step: 1, value: 190 },
  ],
  run: function run(stage, P, CORE) {
    const ctx = stage.ctx;
    const SYS = {
      lorenz: { c: [0, 0, 25], s: 1 / 27, dt: 0.0075, start: [0.1, 0, 0],
        f(x, y, z, o) { o[0] = 10 * (y - x); o[1] = x * (28 - z) - y; o[2] = x * y - (8 / 3) * z; } },
      aizawa: { c: [0, 0, 0.1], s: 1 / 1.35, dt: 0.014, start: [0.1, 0, 0],
        f(x, y, z, o) {
          const a = 0.95, b = 0.7, c = 0.6, d = 3.5, e = 0.25, f = 0.1;
          o[0] = (z - b) * x - d * y; o[1] = d * x + (z - b) * y;
          o[2] = c + a * z - (z * z * z) / 3 - (x * x + y * y) * (1 + e * z) + f * z * x * x * x;
        } },
      thomas: { c: [0, 0, 0], s: 1 / 3.6, dt: 0.07, start: [0.1, 0, 0.3],
        f(x, y, z, o) { const b = 0.208186; o[0] = Math.sin(y) - b * x; o[1] = Math.sin(z) - b * y; o[2] = Math.sin(x) - b * z; } },
      halvorsen: { c: [-2.5, -2.5, -2.5], s: 1 / 8, dt: 0.0065, start: [-1.48, -1.51, 2.04],
        f(x, y, z, o) {
          const a = 1.89;
          o[0] = -a * x - 4 * y - 4 * z - y * y; o[1] = -a * y - 4 * z - 4 * x - z * z; o[2] = -a * z - 4 * x - 4 * y - x * x;
        } },
    };
    const k1 = [0, 0, 0], k2 = [0, 0, 0], k3 = [0, 0, 0], k4 = [0, 0, 0];
    const orbit = CORE.createOrbit(stage, { yaw: 0.6, pitch: 0.35, dist: 3 });
    const B = 10;
    let N = 0, PX, PY, PZ, SX, SY, QX, QY, BK, sys = SYS.lorenz;

    function rk4(i, dt) {
      const f = sys.f, x = PX[i], y = PY[i], z = PZ[i], h2 = dt / 2;
      f(x, y, z, k1);
      f(x + k1[0] * h2, y + k1[1] * h2, z + k1[2] * h2, k2);
      f(x + k2[0] * h2, y + k2[1] * h2, z + k2[2] * h2, k3);
      f(x + k3[0] * dt, y + k3[1] * dt, z + k3[2] * dt, k4);
      PX[i] = x + (dt / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
      PY[i] = y + (dt / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
      PZ[i] = z + (dt / 6) * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]);
    }
    function init() {
      sys = SYS[P.system] || SYS.lorenz;
      N = Math.floor(P.count);
      PX = new Float64Array(N); PY = new Float64Array(N); PZ = new Float64Array(N);
      SX = new Float32Array(N).fill(NaN); SY = new Float32Array(N);
      QX = new Float32Array(N); QY = new Float32Array(N); BK = new Uint8Array(N);
      for (let i = 0; i < N; i++) {
        const r = 0.45 / sys.s;
        PX[i] = sys.c[0] + (Math.random() - 0.5) * 2 * r;
        PY[i] = sys.c[1] + (Math.random() - 0.5) * 2 * r;
        PZ[i] = sys.c[2] + (Math.random() - 0.5) * 2 * r;
        const warm = 200 + ((Math.random() * 1600) | 0);
        for (let k = 0; k < warm; k++) rk4(i, sys.dt);
      }
      ctx.fillStyle = '#06070b'; ctx.fillRect(0, 0, stage.w, stage.h);
    }
    stage.onResize(() => { ctx.fillStyle = '#06070b'; ctx.fillRect(0, 0, stage.w, stage.h); });
    stage.watch(['system', 'count'], init);
    init();

    stage.onFrame((t, dt) => {
      const w = stage.w, h = stage.h;
      orbit.auto = P.rotate * 0.25; orbit.update(dt);
      const cy = Math.cos(orbit.yaw), sy = Math.sin(orbit.yaw), cp = Math.cos(orbit.pitch), sp = Math.sin(orbit.pitch);
      const R = Math.min(w, h) * 0.42 * P.zoom;
      const c = sys.c, s = sys.s, steps = Math.floor(P.speed);

      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = `rgba(6,7,11,${P.fade})`; ctx.fillRect(0, 0, w, h);

      for (let i = 0; i < N; i++) {
        for (let k = 0; k < steps; k++) rk4(i, sys.dt);
        const ux = (PX[i] - c[0]) * s, uy = (PY[i] - c[1]) * s, uz = (PZ[i] - c[2]) * s;
        const x1 = ux * cy - uz * sy, z1 = ux * sy + uz * cy;
        const y1 = uy * cp - z1 * sp, z2 = uy * sp + z1 * cp;
        const sc = 3 / (3 + z2);
        const sx = w / 2 + x1 * sc * R, syy = h / 2 - y1 * sc * R;
        QX[i] = Number.isNaN(SX[i]) ? sx : SX[i]; QY[i] = Number.isNaN(SX[i]) ? syy : SY[i];
        SX[i] = sx; SY[i] = syy;
        BK[i] = Math.max(0, Math.min(B - 1, (((z2 + 1.2) / 2.4) * B) | 0));
      }
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineWidth = 1; ctx.lineCap = 'round';
      for (let b = 0; b < B; b++) {
        ctx.strokeStyle = CORE.hsl(P.hue + (b / B) * P.range, 92, 56, 0.5);
        ctx.beginPath();
        for (let i = 0; i < N; i++) if (BK[i] === b) { ctx.moveTo(QX[i], QY[i]); ctx.lineTo(SX[i], SY[i]); }
        ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
    });
  },
});

/* ---------------------------------------------------------------- 6 */
LAB.register({
  id: 'cherry-tree',
  title: 'Cerejeira Procedural',
  category: 'generativo',
  difficulty: 3,
  perf: 'leve',
  tech: ['Canvas 2D', 'Recursão', 'L-system simplificado', 'PRNG com semente'],
  tags: ['árvore', 'fractal', 'procedural', 'natureza', 'vento', 'pétalas', 'semente'],
  summary: 'Uma árvore inteira gerada por regras: ramificação recursiva, crescimento por níveis, vento que se acumula do tronco às pontas e pétalas à deriva. A semente decide cada árvore — a mesma semente sempre gera a mesma árvore.',
  how: [
    'A estrutura é gerada uma vez por recursão com PRNG determinístico (mulberry32); cada galho guarda só o ângulo relativo ao pai.',
    'Como os galhos são armazenados em ordem pai→filho, um único laço por quadro recalcula todas as posições com o vento já acumulado.',
    'O crescimento libera um nível de ramificação por vez, com easing, para a árvore "brotar" do tronco para as pontas.',
    'Tropismo: cada galho é puxado levemente para cima, o que dá o porte natural em vez de uma simetria de manual.',
  ],
  stage: { type: '2d', maxDpr: 1.5 },
  poster: { frames: 200, dt: 1 / 30 },
  params: [
    { key: 'seed', label: 'Semente', type: 'range', min: 1, max: 999, step: 1, value: 42 },
    { key: 'depth', label: 'Níveis de ramificação', type: 'range', min: 5, max: 11, step: 1, value: 9 },
    { key: 'spread', label: 'Abertura (rad)', type: 'range', min: 0.2, max: 1.1, step: 0.01, value: 0.55 },
    { key: 'decay', label: 'Redução do comprimento', type: 'range', min: 0.6, max: 0.86, step: 0.01, value: 0.76 },
    { key: 'wind', label: 'Vento', type: 'range', min: 0, max: 3, step: 0.05, value: 1 },
    { key: 'growTime', label: 'Tempo de crescimento (s)', type: 'range', min: 1, max: 12, step: 0.5, value: 5 },
    { key: 'hue', label: 'Matiz das flores', type: 'range', min: 280, max: 380, step: 1, value: 338 },
    { key: 'petals', label: 'Pétalas caindo', type: 'toggle', value: true },
  ],
  run: function run(stage, P, CORE) {
    const ctx = stage.ctx, noise = CORE.createNoise(5);
    const TAU = CORE.TAU;
    let br = [], growth = 0;
    const petals = Array.from({ length: 150 }, () => ({ x: 0, y: 0, vy: 0, ph: Math.random() * 6, r: 0, s: 0 }));
    const stars = Array.from({ length: 90 }, (_, i) => { const r = CORE.rng(i * 17 + 3); return { x: r(), y: r() * 0.6, s: 0.4 + r() * 1.2, p: r() * 6 }; });

    function build() {
      const rand = CORE.rng(Math.floor(P.seed) * 97 + 13), maxD = Math.floor(P.depth);
      br = [];
      (function grow(parent, depth, a, len) {
        const idx = br.length;
        br.push({ parent, depth, a, len, x0: 0, y0: 0, x1: 0, y1: 0, ang: 0, g: 0 });
        if (depth >= maxD) return;
        const kids = rand() < 0.2 ? 3 : 2;
        for (let k = 0; k < kids; k++) {
          const side = kids === 2 ? (k === 0 ? -1 : 1) : k - 1;
          const da = side * P.spread * (0.55 + rand() * 0.7) + (rand() - 0.5) * 0.25;
          grow(idx, depth + 1, da, len * P.decay * (0.88 + rand() * 0.24));
        }
      })(-1, 0, 0, 1);
      growth = 0;
    }
    stage.watch(['seed', 'depth', 'spread', 'decay'], build);
    build();

    function resetPetal(p, w, h, initial) {
      p.x = w * (0.2 + Math.random() * 0.6); p.y = initial ? h * (0.1 + Math.random() * 0.8) : h * (0.08 + Math.random() * 0.3);
      p.vy = 14 + Math.random() * 22; p.r = Math.random() * TAU; p.s = 2 + Math.random() * 2.6;
    }
    stage.onResize(() => petals.forEach((p) => resetPetal(p, stage.w, stage.h, true)));

    stage.onFrame((t, dt) => {
      const w = stage.w, h = stage.h, maxD = Math.floor(P.depth);
      growth = Math.min(1, growth + dt / P.growTime);
      const ground = h * 0.9, L = Math.min(h * 0.19, w * 0.2);

      /* céu crepuscular */
      const sky = ctx.createLinearGradient(0, 0, 0, ground);
      sky.addColorStop(0, '#070a1c'); sky.addColorStop(0.6, '#1c1535'); sky.addColorStop(1, '#4a1f45');
      ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
      for (const s of stars) {
        ctx.fillStyle = `rgba(255,255,255,${0.25 + 0.5 * (0.5 + 0.5 * Math.sin(t * 1.5 + s.p))})`;
        ctx.fillRect(s.x * w, s.y * h, s.s, s.s);
      }
      const mx = w * 0.82, my = h * 0.2, mr = Math.min(w, h) * 0.055;
      const glow = ctx.createRadialGradient(mx, my, mr * 0.3, mx, my, mr * 5);
      glow.addColorStop(0, 'rgba(255,236,214,.35)'); glow.addColorStop(1, 'rgba(255,236,214,0)');
      ctx.fillStyle = glow; ctx.fillRect(mx - mr * 5, my - mr * 5, mr * 10, mr * 10);
      ctx.fillStyle = '#fff3e4'; ctx.beginPath(); ctx.arc(mx, my, mr, 0, TAU); ctx.fill();

      /* colinas */
      for (let l = 0; l < 2; l++) {
        ctx.fillStyle = l ? '#0d0a18' : '#1a1230';
        ctx.beginPath(); ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += 12) ctx.lineTo(x, ground - 6 + l * 8 - Math.sin(x * 0.006 + l * 2) * (14 - l * 6) - Math.sin(x * 0.017 + l) * 4);
        ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
      }

      /* posições com vento acumulado */
      const wind = P.wind;
      for (let i = 0; i < br.length; i++) {
        const b = br[i], par = b.parent >= 0 ? br[b.parent] : null;
        const local = Math.max(0, Math.min(1, growth * (maxD + 2) - b.depth));
        const e = local * local * (3 - 2 * local);
        b.g = e;
        const gust = noise.n3(t * 0.35, b.depth * 0.3, 0) * 0.9 + Math.sin(t * 1.1 + b.depth * 0.7 + i * 0.013) * 0.35;
        const sway = gust * wind * 0.022;
        if (par) {
          b.x0 = par.x1; b.y0 = par.y1;
          let ang = par.ang + b.a + sway;
          ang += (-Math.PI / 2 - ang) * 0.07;
          b.ang = ang;
        } else { b.x0 = w / 2; b.y0 = ground - 2; b.ang = -Math.PI / 2 + sway * 0.4; }
        const len = b.len * L * (b.depth === 0 ? 1.15 : 1) * e;
        b.x1 = b.x0 + Math.cos(b.ang) * len; b.y1 = b.y0 + Math.sin(b.ang) * len;
      }

      /* galhos: um path por nível */
      ctx.lineCap = 'round';
      for (let d = 0; d <= maxD; d++) {
        const f = d / maxD;
        ctx.strokeStyle = `hsl(${25 + f * ((P.hue - 360) - 25)},${28 + f * 30}%,${22 + f * 24}%)`;
        ctx.lineWidth = Math.max(0.7, (maxD - d + 1) * (L / 70) * 1.1);
        ctx.beginPath();
        for (let i = 0; i < br.length; i++) { const b = br[i]; if (b.depth === d && b.g > 0.001) { ctx.moveTo(b.x0, b.y0); ctx.lineTo(b.x1, b.y1); } }
        ctx.stroke();
      }

      /* flores nas pontas */
      const bl = CORE.hsl(P.hue, 82, 80, 0.78), bl2 = CORE.hsl(P.hue - 12, 85, 70, 0.7), bl3 = CORE.hsl(P.hue + 14, 90, 88, 0.8);
      [bl, bl2, bl3].forEach((col, k) => {
        ctx.fillStyle = col; ctx.beginPath();
        for (let i = 0; i < br.length; i++) {
          const b = br[i];
          if (b.depth < maxD - 2 || b.g < 0.05 || (i + k) % 3 !== 0) continue;
          const r = (2 + (b.depth - maxD + 3) * 1.4) * (L / 90) * b.g;
          ctx.moveTo(b.x1 + r, b.y1); ctx.arc(b.x1, b.y1, r, 0, TAU);
        }
        ctx.fill();
      });

      /* pétalas */
      if (P.petals && growth > 0.85) {
        ctx.fillStyle = CORE.hsl(P.hue, 80, 84, 0.85);
        for (const p of petals) {
          p.y += p.vy * dt; p.r += dt * 2;
          p.x += (Math.sin(t * 0.8 + p.ph) * 14 + wind * 22 + noise.n3(p.x * 0.003, p.y * 0.003, t * 0.2) * 30) * dt;
          if (p.y > ground || p.x > w + 20) resetPetal(p, w, h, false);
          ctx.beginPath(); ctx.ellipse(p.x, p.y, p.s, p.s * 0.55, p.r, 0, TAU); ctx.fill();
        }
      }
    });
  },
});
