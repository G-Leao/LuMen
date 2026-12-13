/* ==========================================================================
   LUMEN Estúdio — a pessoa monta a própria animação: escolhe formas
   (estrela, coração, bolinha, quadrado…), movimento, cores, fundo e
   interação com o mouse. Tudo roda ao vivo e vira código copiável.
   O motor é a função run(stage, P, CORE): autocontida, igual às do catálogo.
   ========================================================================== */
window.STUDIO = (function () {
  'use strict';
  const { h, icon, store, copy, toast, createControls, highlight, dedent } = U;

  /* ------------------------------------------------------------ formas (raio 1, centro 0,0) */
  const f2 = (n) => (Math.round(n * 1000) / 1000).toString();
  const poly = (pts) => 'M' + pts.map((p) => f2(p[0]) + ' ' + f2(p[1])).join('L') + 'Z';
  const star = (n, inner, rot = -Math.PI / 2) => poly(Array.from({ length: n * 2 }, (_, i) => {
    const r = i % 2 ? inner : 1, a = rot + (i * Math.PI) / n; return [Math.cos(a) * r, Math.sin(a) * r];
  }));
  const reg = (n, rot = -Math.PI / 2) => poly(Array.from({ length: n }, (_, i) => { const a = rot + (i * 2 * Math.PI) / n; return [Math.cos(a), Math.sin(a)]; }));
  const heartPts = Array.from({ length: 56 }, (_, i) => {
    const t = (i / 56) * Math.PI * 2;
    return [(16 * Math.pow(Math.sin(t), 3)) / 17, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17 + 0.08];
  });
  const flowerPts = Array.from({ length: 90 }, (_, i) => {
    const t = (i / 90) * Math.PI * 2, r = 0.62 + 0.38 * Math.cos(5 * t); return [Math.cos(t) * r, Math.sin(t) * r];
  });
  const SHAPE_D = {
    circle: 'M1 0A1 1 0 1 0 -1 0A1 1 0 1 0 1 0Z',
    square: 'M-0.82 -0.82H0.82V0.82H-0.82Z',
    triangle: reg(3),
    star: star(5, 0.42),
    heart: poly(heartPts),
    diamond: poly([[0, -1], [0.7, 0], [0, 1], [-0.7, 0]]),
    hexagon: reg(6, 0),
    plus: poly([[-0.3, -1], [0.3, -1], [0.3, -0.3], [1, -0.3], [1, 0.3], [0.3, 0.3], [0.3, 1], [-0.3, 1], [-0.3, 0.3], [-1, 0.3], [-1, -0.3], [-0.3, -0.3]]),
    flower: poly(flowerPts),
    moon: 'M0.3 -0.95A1 1 0 1 0 0.3 0.95A0.76 0.76 0 1 1 0.3 -0.95Z',
    bolt: poly([[0.28, -1], [-0.6, 0.12], [-0.08, 0.12], [-0.3, 1], [0.62, -0.22], [0.06, -0.22]]),
    ring: 'M1 0A1 1 0 1 0 -1 0A1 1 0 1 0 1 0ZM0.62 0A0.62 0.62 0 1 1 -0.62 0A0.62 0.62 0 1 1 0.62 0Z',
    spark: star(4, 0.2),
    drop: 'M0 -1C0.45 -0.35 0.8 0.05 0.8 0.35A0.8 0.8 0 0 1 -0.8 0.35C-0.8 0.05 -0.45 -0.35 0 -1Z',
  };
  const SHAPES = [
    ['circle', 'Bolinha'], ['square', 'Quadrado'], ['triangle', 'Triângulo'], ['star', 'Estrela'], ['heart', 'Coração'],
    ['diamond', 'Losango'], ['hexagon', 'Hexágono'], ['plus', 'Cruz'], ['flower', 'Flor'], ['moon', 'Lua'],
    ['bolt', 'Raio'], ['ring', 'Anel'], ['spark', 'Brilho'], ['drop', 'Gota'], ['text', 'Letra / emoji'],
  ];
  const MOTIONS = [
    ['float', 'Flutuar'], ['fall', 'Cair'], ['rise', 'Subir'], ['bounce', 'Quicar'], ['explode', 'Fonte'],
    ['swarm', 'Enxame'], ['orbit', 'Órbita'], ['spiral', 'Espiral'], ['wave', 'Onda'],
  ];
  const PALETTES = {
    neon: ['#ff2fd1', '#2ff3ff', '#b6ff3b', '#ffe53b'],
    sunset: ['#ff5e62', '#ff9966', '#ffd36e', '#c850c0'],
    ocean: ['#00c6ff', '#0072ff', '#7cf0e0', '#e6fbff'],
    candy: ['#ff9ad5', '#9be7ff', '#ffe28a', '#c3a6ff', '#a6ffcb'],
    forest: ['#2e8b57', '#9be564', '#e9f5a1', '#16a085'],
    gold: ['#ffd36e', '#fff4cf', '#ffb347', '#9ec5ff'],
    ink: ['#ffffff', '#c9d1e6', '#8d97b5'],
    love: ['#ff4d79', '#ff85a1', '#ffc2d1', '#ffffff'],
  };
  const PALETTE_NAMES = { neon: 'Neon', sunset: 'Pôr do sol', ocean: 'Oceano', candy: 'Doce', forest: 'Floresta', gold: 'Ouro', ink: 'Tinta', love: 'Amor' };

  /* ------------------------------------------------------------ o motor (autocontido) */
  function run(stage, P, CORE) {
    const ctx = stage.ctx, TAU = CORE.TAU, MAXN = 700;
    const paths = {};
    for (const k in SHAPE_D) paths[k] = new Path2D(SHAPE_D[k]);
    const X = new Float32Array(MAXN), Y = new Float32Array(MAXN), VX = new Float32Array(MAXN), VY = new Float32Array(MAXN);
    const OX = new Float32Array(MAXN), OY = new Float32Array(MAXN), OVX = new Float32Array(MAXN), OVY = new Float32Array(MAXN);
    const PH = new Float32Array(MAXN), SZ = new Float32Array(MAXN), ROT = new Float32Array(MAXN), VR = new Float32Array(MAXN);
    const AG = new Float32Array(MAXN), RD = new Float32Array(MAXN), LF = new Float32Array(MAXN);
    const CI = new Uint8Array(MAXN), SI = new Uint8Array(MAXN);
    let N = 0, R = Math.random, wasDown = false, rnd2 = Math.random;

    function origin() {
      const p = stage.pointer;
      return P.mouse === 'follow' && p.inside ? [p.sx, p.sy] : [stage.w / 2, stage.h / 2];
    }
    function spawn(i, o) {
      const a = R() * TAU, sp = 90 + R() * 330;
      X[i] = o[0]; Y[i] = o[1]; VX[i] = Math.cos(a) * sp; VY[i] = Math.sin(a) * sp - 120; LF[i] = 0;
    }
    function init() {
      N = Math.min(MAXN, Math.max(1, Math.floor(P.count)));
      R = CORE.rng((P.seed | 0) + 1);
      const w = stage.w, h = stage.h, o = origin();
      for (let i = 0; i < N; i++) {
        X[i] = R() * w; Y[i] = R() * h; const a = R() * TAU, s = 20 + R() * 60;
        VX[i] = Math.cos(a) * s; VY[i] = Math.sin(a) * s; OX[i] = OY[i] = OVX[i] = OVY[i] = 0;
        PH[i] = R() * TAU; SZ[i] = 1 - R() * R() * 0.85; ROT[i] = R() * TAU; VR[i] = (R() - 0.5) * 2;
        AG[i] = R() * TAU; RD[i] = R(); LF[i] = R();
        CI[i] = Math.floor(R() * Math.max(1, P.colors.length)); SI[i] = Math.floor(R() * Math.max(1, P.shapes.length));
        if (P.motion === 'explode') { spawn(i, o); LF[i] = R(); X[i] += VX[i] * LF[i] * 0.5; Y[i] += VY[i] * LF[i] * 0.5; }
      }
    }
    stage.onResize(init);
    stage.watch(['count', 'motion', 'seed', 'shapes', 'colors'], init);

    stage.onFrame((t, dt) => {
      const w = stage.w, h = stage.h, ptr = stage.pointer, sp = P.speed, sdt = dt * sp, tt = t * sp;
      const k = stage.pw / stage.w, mode = P.motion, shapes = P.shapes.length ? P.shapes : ['circle'], cols = P.colors.length ? P.colors : ['#ffffff'];
      const inside = ptr.inside, FR = 190;

      /* fundo (com rastro quando trail > 0) */
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1 - P.trail * 0.94;
      if (P.bgStyle === 'gradient') {
        const g = ctx.createRadialGradient(w / 2, h * 0.45, 0, w / 2, h / 2, Math.max(w, h) * 0.75);
        g.addColorStop(0, P.bg); g.addColorStop(1, P.bg2); ctx.fillStyle = g;
      } else ctx.fillStyle = P.bg;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;

      const pop = ptr.down && !wasDown; wasDown = ptr.down;
      const sgn = P.mouse === 'attract' ? 1 : P.mouse === 'repel' ? -1 : 0;
      const cen = origin(), cx = cen[0], cy = cen[1];
      const gc = Math.max(1, Math.round(Math.sqrt((N * w) / h))), gr = Math.ceil(N / gc);
      const maxR = Math.hypot(w, h) * 0.38;
      let tx = w / 2 + Math.cos(tt * 0.6) * w * 0.3, ty = h / 2 + Math.sin(tt * 0.9) * h * 0.25;
      if (inside && P.mouse !== 'none') { tx = ptr.sx; ty = ptr.sy; }

      ctx.globalCompositeOperation = P.additive ? 'lighter' : 'source-over';
      ctx.lineJoin = 'round';
      for (let i = 0; i < N; i++) {
        let x = X[i], y = Y[i], fade = 1, sc = SZ[i], rot = P.spin === 0 ? 0 : ROT[i];
        const posMode = mode === 'orbit' || mode === 'spiral' || mode === 'wave';
        let bx = 0, by = 0;

        if (!posMode) {
          /* pointer em modos de velocidade */
          if (inside && sgn !== 0 && mode !== 'swarm') {
            const dx = ptr.x - x, dy = ptr.y - y, d2 = dx * dx + dy * dy;
            if (d2 < FR * FR && d2 > 1) { const d = Math.sqrt(d2), f = (1 - d / FR) * 520 * sgn * sdt; VX[i] += (dx / d) * f; VY[i] += (dy / d) * f; }
          }
          if (pop) {
            const dx = x - ptr.x, dy = y - ptr.y, d = Math.hypot(dx, dy) + 1;
            if (d < 300) { const f = (1 - d / 300) * 700; VX[i] += (dx / d) * f; VY[i] += (dy / d) * f; }
          }
        }

        if (mode === 'float') {
          VX[i] += Math.cos(tt * 0.7 + PH[i] * 5) * 40 * sdt; VY[i] += Math.sin(tt * 0.6 + PH[i] * 4) * 40 * sdt;
          const dr = Math.exp(-0.9 * sdt); VX[i] *= dr; VY[i] *= dr;
        } else if (mode === 'fall' || mode === 'rise') {
          const dir = mode === 'rise' ? -1 : 1, e = Math.min(1, 2.2 * sdt);
          VX[i] += (Math.sin(tt * 0.8 + PH[i] * 3) * 28 - VX[i]) * e;
          VY[i] += (dir * (46 + 70 * RD[i]) * P.gravity - VY[i]) * e;
        } else if (mode === 'bounce') {
          VY[i] += 520 * P.gravity * sdt;
          const r = P.size * sc;
          if (x < r) { x = r; VX[i] = Math.abs(VX[i]); } else if (x > w - r) { x = w - r; VX[i] = -Math.abs(VX[i]); }
          if (y < r) { y = r; VY[i] = Math.abs(VY[i]); }
          if (y > h - r) { y = h - r; VY[i] = -Math.abs(VY[i]) * 0.9; if (Math.abs(VY[i]) < 60) VY[i] = -(280 + RD[i] * 520); }
          if (P.gravity === 0 && Math.hypot(VX[i], VY[i]) < 40) { VX[i] += 90; VY[i] += 90; }
        } else if (mode === 'explode') {
          LF[i] += sdt / (1.6 + 2.6 * RD[i]);
          if (LF[i] >= 1) { spawn(i, cen); x = X[i]; y = Y[i]; }
          VY[i] += 160 * P.gravity * sdt;
          const dr = Math.exp(-0.7 * sdt); VX[i] *= dr; VY[i] *= dr;
          fade = Math.max(0, 1 - LF[i] * LF[i]); sc *= 1 - LF[i] * 0.55;
        } else if (mode === 'swarm') {
          const a = AG[i] + tt * (0.5 + RD[i]), rr = 25 + RD[i] * 150;
          const gx = tx + Math.cos(a) * rr, gy = ty + Math.sin(a * 1.3) * rr * 0.7;
          VX[i] += ((gx - x) * 7 - VX[i] * 2.4) * sdt; VY[i] += ((gy - y) * 7 - VY[i] * 2.4) * sdt;
          if (inside && P.mouse === 'repel') {
            const dx = x - ptr.x, dy = y - ptr.y, d2 = dx * dx + dy * dy;
            if (d2 < 140 * 140 && d2 > 1) { const d = Math.sqrt(d2), f = (1 - d / 140) * 900 * sdt; VX[i] += (dx / d) * f; VY[i] += (dy / d) * f; }
          }
        } else if (mode === 'orbit') {
          const rho = 36 + RD[i] * Math.min(w, h) * 0.44;
          AG[i] += (170 / (rho + 30)) * sdt * (PH[i] > 3.14 ? 1 : 1);
          const ex = Math.cos(AG[i]) * rho, ey = Math.sin(AG[i]) * rho * 0.62, tl = 0.5;
          bx = cx + ex * Math.cos(tl) - ey * Math.sin(tl); by = cy + ex * Math.sin(tl) + ey * Math.cos(tl);
          sc *= 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(AG[i]));
        } else if (mode === 'spiral') {
          const rad = Math.sqrt((i + 0.5) / N) * maxR * (1 + 0.035 * Math.sin(tt * 1.2 - i * 0.02));
          const ang = i * 2.39996 + tt * 0.22;
          bx = cx + Math.cos(ang) * rad; by = cy + Math.sin(ang) * rad;
          sc *= 0.35 + 0.9 * (rad / maxR);
        } else if (mode === 'wave') {
          const gx = ((i % gc) + 0.5) / gc * w, gy = ((Math.floor(i / gc) + 0.5) / gr) * h;
          const ph = gx * 0.013 + gy * 0.009 + tt * 1.7;
          bx = gx + Math.cos(ph) * 10; by = gy + Math.sin(ph) * 26;
          sc *= 0.55 + 0.45 * Math.sin(ph * 1.0 + 1.2);
          rot = P.spin === 0 ? 0 : ph * P.spin * 0.5;
        }

        if (posMode) {
          if (inside && sgn !== 0) {
            const dx = ptr.x - (bx + OX[i]), dy = ptr.y - (by + OY[i]), d2 = dx * dx + dy * dy;
            if (d2 < FR * FR && d2 > 1) { const d = Math.sqrt(d2), f = (1 - d / FR) * 900 * sgn * sdt; OVX[i] += (dx / d) * f; OVY[i] += (dy / d) * f; }
          }
          if (pop) { const dx = bx - ptr.x, dy = by - ptr.y, d = Math.hypot(dx, dy) + 1; if (d < 320) { const f = (1 - d / 320) * 900; OVX[i] += (dx / d) * f; OVY[i] += (dy / d) * f; } }
          OVX[i] += (-OX[i] * 6 - OVX[i] * 2.6) * Math.min(sdt, 0.04); OVY[i] += (-OY[i] * 6 - OVY[i] * 2.6) * Math.min(sdt, 0.04);
          OX[i] += OVX[i] * sdt; OY[i] += OVY[i] * sdt;
          x = bx + OX[i]; y = by + OY[i];
        } else if (mode !== 'bounce') {
          x += VX[i] * sdt; y += VY[i] * sdt;
          const m = P.size * 1.4;
          if (mode !== 'explode') {
            if (x < -m) x = w + m; else if (x > w + m) x = -m;
            if (y < -m) { y = h + m; if (mode === 'rise') x = R() * w; } else if (y > h + m) { y = -m; if (mode === 'fall') x = R() * w; }
          }
        } else { x += VX[i] * sdt; y += VY[i] * sdt; }
        X[i] = x; Y[i] = y;
        if (P.spin !== 0) ROT[i] += VR[i] * P.spin * sdt;

        /* desenho */
        let s = P.size * sc * (1 + P.pulse * 0.4 * Math.sin(tt * 2.4 + PH[i] * 5));
        if (s < 0.4 || fade <= 0) continue;
        const id = shapes[SI[i] % shapes.length];
        const col = P.rainbow ? CORE.hsl(tt * 40 + (i / N) * 360, 88, 62) : cols[CI[i] % cols.length];
        const c = Math.cos(rot) * s * k, sn = Math.sin(rot) * s * k;
        ctx.setTransform(c, sn, -sn, c, x * k, y * k);
        ctx.globalAlpha = fade;
        ctx.fillStyle = col; ctx.strokeStyle = col;
        const lw = Math.max(1.4, P.stroke) / s;
        ctx.lineWidth = lw;
        if (P.glow > 0 && id !== 'text') {
          /* brilho barato: duas camadas maiores e translúcidas (sem shadowBlur, que é lento) */
          const pg = paths[id], ga = Math.min(1, P.glow);
          for (let g = 0; g < 2; g++) {
            const gs = g ? 1.35 : 2.1 + P.glow * 0.5;
            ctx.setTransform(c * gs, sn * gs, -sn * gs, c * gs, x * k, y * k);
            ctx.globalAlpha = fade * ga * (g ? 0.2 : 0.1);
            ctx.fill(pg);
          }
          ctx.setTransform(c, sn, -sn, c, x * k, y * k); ctx.globalAlpha = fade;
        }
        if (id === 'text') {
          ctx.scale(0.025, 0.025);
          ctx.font = '76px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          const txt = P.text || '★';
          if (P.fillMode === 'outline') { ctx.lineWidth = lw / 0.025; ctx.strokeText(txt, 0, 4); } else ctx.fillText(txt, 0, 4);
        } else {
          const pa = paths[id];
          if (P.fillMode === 'fill') ctx.fill(pa);
          else if (P.fillMode === 'outline') ctx.stroke(pa);
          else { ctx.globalAlpha = fade * 0.28; ctx.fill(pa); ctx.globalAlpha = fade; ctx.stroke(pa); }
        }
      }
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    });
  }

  /* ------------------------------------------------------------ padrão, modelos e sorteio */
  const BASE = {
    shapes: ['star'], colors: PALETTES.gold.slice(), text: '❤', motion: 'spiral', count: 320, size: 9, sizeVar: 0.5, speed: 1,
    spin: 1, pulse: 0.3, trail: 0.5, glow: 0.7, gravity: 1, stroke: 2, fillMode: 'fill', additive: true, rainbow: false,
    mouse: 'attract', bgStyle: 'gradient', bg: '#10122b', bg2: '#04050c', seed: 1,
  };
  const TEMPLATES = [
    ['Galáxia de estrelas', {}],
    ['Chuva de corações', { shapes: ['heart'], colors: PALETTES.love.slice(), motion: 'fall', count: 130, size: 20, sizeVar: 0.6, spin: 0.4, trail: 0, glow: 0.2, additive: false, mouse: 'repel', bg: '#2a0f22', bg2: '#0a0309' }],
    ['Confete', { shapes: ['square', 'triangle', 'circle', 'star'], colors: PALETTES.candy.concat(['#ff5e62']), motion: 'fall', count: 280, size: 10, spin: 3, trail: 0, glow: 0, additive: false, gravity: 1.3, mouse: 'repel', bg: '#14162b', bg2: '#07080f' }],
    ['Bolhas', { shapes: ['ring', 'circle'], colors: PALETTES.ocean.slice(), motion: 'rise', count: 70, size: 28, sizeVar: 0.9, spin: 0, trail: 0, glow: 0.5, fillMode: 'both', additive: true, gravity: 0.8, mouse: 'repel', bg: '#062b45', bg2: '#020912' }],
    ['Enxame elétrico', { shapes: ['bolt', 'spark'], colors: PALETTES.neon.slice(), motion: 'swarm', count: 170, size: 11, spin: 1.5, trail: 0.35, glow: 1, mouse: 'attract', bg: '#0a0a1a', bg2: '#020207' }],
    ['Pétalas ao vento', { shapes: ['flower', 'drop'], colors: ['#ffc2d1', '#ffffff', '#ff9ad5', '#ffe2ec'], motion: 'float', count: 90, size: 16, sizeVar: 0.7, spin: 1, trail: 0, glow: 0, additive: false, mouse: 'repel', bg: '#3a1a3f', bg2: '#12061a' }],
    ['Ondas de losangos', { shapes: ['diamond', 'square'], colors: PALETTES.ocean.slice(), motion: 'wave', count: 420, size: 11, sizeVar: 0.2, spin: 1, trail: 0.25, glow: 0.4, mouse: 'repel', bg: '#07182b', bg2: '#02060d' }],
    ['Sistema solar', { shapes: ['circle'], colors: PALETTES.sunset.slice(), motion: 'orbit', count: 260, size: 6, sizeVar: 0.7, spin: 0, trail: 0.7, glow: 0.8, mouse: 'follow', bg: '#12091f', bg2: '#030208' }],
    ['Fonte de faíscas', { shapes: ['spark', 'star'], colors: PALETTES.sunset.slice(), motion: 'explode', count: 360, size: 10, spin: 2, trail: 0.2, glow: 0.9, gravity: 1.2, mouse: 'follow', bg: '#0b0a14', bg2: '#020204' }],
    ['Bolinhas quicando', { shapes: ['circle'], colors: PALETTES.candy.slice(), motion: 'bounce', count: 40, size: 16, sizeVar: 0.7, spin: 0, trail: 0, glow: 0, additive: false, gravity: 0.7, mouse: 'repel', bg: '#171a33', bg2: '#0a0b17' }],
  ];
  const pick = (a, r) => a[Math.floor(r() * a.length)];
  function randomRecipe() {
    const r = Math.random, all = SHAPES.map((s) => s[0]).filter((s) => s !== 'text');
    const n = 1 + Math.floor(r() * 3), shapes = [];
    while (shapes.length < n) { const s = pick(all, r); if (!shapes.includes(s)) shapes.push(s); }
    const pal = pick(Object.keys(PALETTES), r), motion = pick(MOTIONS, r)[0];
    const dark = pick(['#10122b', '#0a0a1a', '#1a0f24', '#06192b', '#0b1410'], r);
    return Object.assign({}, BASE, {
      shapes, colors: PALETTES[pal].slice(), motion, count: Math.round(60 + r() * 340), size: Math.round(6 + r() * 20),
      sizeVar: +(r() * 0.8).toFixed(2), speed: +(0.6 + r() * 1.2).toFixed(2), spin: r() < 0.3 ? 0 : +(r() * 3).toFixed(1),
      pulse: +(r() * 0.6).toFixed(2), trail: r() < 0.5 ? 0 : +(r() * 0.8).toFixed(2), glow: r() < 0.4 ? 0 : +(r() * 1.2).toFixed(1),
      fillMode: pick(['fill', 'fill', 'outline', 'both'], r), additive: r() < 0.5, mouse: pick(['attract', 'repel', 'follow'], r),
      bgStyle: 'gradient', bg: dark, bg2: '#030307', seed: Math.floor(r() * 9999), rainbow: r() < 0.12,
    });
  }

  /* ------------------------------------------------------------ exportação */
  const safeScript = (s) => s.replace(/<\/script/gi, '<\\/script');
  const usedShapes = (P) => { const o = {}; P.shapes.forEach((s) => { if (SHAPE_D[s]) o[s] = SHAPE_D[s]; }); return o; };
  const runSrc = () => dedent(run.toString());
  function buildImpl(P) {
    return `/* Animação criada no Estúdio LUMEN — Canvas 2D · partículas · Path2D
   Requer o núcleo LUMEN (veja a aba "HTML standalone"). */

const SHAPE_D = ${JSON.stringify(usedShapes(P), null, 2)};

const params = ${JSON.stringify(P, null, 2)};

${runSrc()}

const stage = CORE.createStage(document.querySelector('#palco'), { type: '2d', maxDpr: 1.5 });
run(stage, params, CORE);

// Para mudar algo ao vivo:  params.size = 20;  stage.notify('count', 200);
`;
  }
  function buildStandalone(P) {
    return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Minha animação — LUMEN</title>
<style>
  html, body { margin: 0; height: 100%; background: ${P.bg2}; overflow: hidden; }
  #palco { position: fixed; inset: 0; }
</style>
</head>
<body>
<div id="palco"></div>
<script>
/* ===== Núcleo LUMEN ===== */
const CORE = (${safeScript(window.__lumenCoreSrc)})();

/* ===== Formas ===== */
const SHAPE_D = ${JSON.stringify(usedShapes(P))};

/* ===== Parâmetros ===== */
const P = ${JSON.stringify(P, null, 2)};

/* ===== Motor ===== */
const run = ${safeScript(runSrc())};

const stage = CORE.createStage(document.getElementById('palco'), { type: '2d', maxDpr: 1.5 });
run(stage, P, CORE);
<\/script>
</body>
</html>
`;
  }

  const svgShape = (id, size = 26) => (id === 'text'
    ? `<span class="shape-txt" style="font-size:${size * 0.8}px">Aa</span>`
    : `<svg width="${size}" height="${size}" viewBox="-1.12 -1.12 2.24 2.24" aria-hidden="true"><path d="${SHAPE_D[id]}" fill="currentColor"/></svg>`);

  /* ------------------------------------------------------------ a tela */
  function view() {
    const cleanups = [];
    const saved0 = store.get('studio:draft', null);
    const P = Object.assign({}, BASE, saved0 || {});
    P.shapes = Array.isArray(P.shapes) && P.shapes.length ? P.shapes.filter((s) => SHAPE_D[s] || s === 'text') : ['star'];
    P.colors = Array.isArray(P.colors) && P.colors.length ? P.colors.slice(0, 6) : PALETTES.gold.slice();
    if (!P.shapes.length) P.shapes = ['star'];
    let stage = null, controls = null, activeTpl = saved0 ? -1 : 0;

    const host = h('div', { class: 'stage-host' });
    const hud = h('div', { class: 'hud', 'aria-hidden': 'true' });
    const hint = h('div', { class: 'stage-hint' }, (matchMedia('(pointer: coarse)').matches ? 'Toque e arraste para explodir' : 'Mova o mouse, clique para explodir'));
    const msg = h('div', { class: 'stage-msg', hidden: true });
    const frame = h('div', { class: 'stage-frame st-frame' }, host, msg, hud, hint);

    const persist = () => store.set('studio:draft', P);
    let codeTimer = 0;
    const changed = (key) => {
      persist(); if (stage && key) stage.notify(key, P[key]);
      clearTimeout(codeTimer); codeTimer = setTimeout(renderCode, 250);
    };

    /* ---- formas ---- */
    const shapeBtns = SHAPES.map(([id, label]) => h('button', {
      type: 'button', class: 'shape-btn', title: label, 'aria-label': label, 'aria-pressed': 'false', html: svgShape(id),
      onclick: () => {
        const i = P.shapes.indexOf(id);
        if (i >= 0) { if (P.shapes.length > 1) P.shapes.splice(i, 1); else toast('Deixe pelo menos uma forma.'); } else P.shapes.push(id);
        paintShapes(); changed('shapes');
      },
    }));
    const textInput = h('input', { type: 'text', class: 'st-text', maxlength: 4, 'aria-label': 'Letra ou emoji', placeholder: '❤', spellcheck: 'false', autocomplete: 'off' });
    textInput.addEventListener('input', () => { P.text = textInput.value; changed(); });
    const textRow = h('label', { class: 'st-textrow' }, h('span', {}, 'Letra ou emoji'), textInput);
    function paintShapes() {
      shapeBtns.forEach((b, i) => b.setAttribute('aria-pressed', P.shapes.includes(SHAPES[i][0]) ? 'true' : 'false'));
      textRow.hidden = !P.shapes.includes('text');
      textInput.value = P.text || '';
    }

    /* ---- cores ---- */
    const swatchRow = h('div', { class: 'st-swatches' });
    const palRow = h('div', { class: 'st-pals' });
    Object.keys(PALETTES).forEach((k) => palRow.append(h('button', {
      type: 'button', class: 'pal', title: PALETTE_NAMES[k], 'aria-label': 'Paleta ' + PALETTE_NAMES[k],
      style: { background: `linear-gradient(90deg, ${PALETTES[k].map((c, i, a) => `${c} ${(i / a.length) * 100}% ${((i + 1) / a.length) * 100}%`).join(',')})` },
      onclick: () => { P.colors = PALETTES[k].slice(); P.rainbow = false; paintColors(); controls && controls.sync(); changed('colors'); },
    })));
    function paintColors() {
      swatchRow.replaceChildren(...P.colors.map((c, i) => {
        const inp = h('input', { type: 'color', value: c, 'aria-label': 'Cor ' + (i + 1) });
        inp.addEventListener('input', () => { P.colors[i] = inp.value; changed('colors'); });
        const del = h('button', { type: 'button', class: 'sw-x', 'aria-label': 'Remover cor', html: icon('x', 12), onclick: () => { if (P.colors.length > 1) { P.colors.splice(i, 1); paintColors(); changed('colors'); } } });
        return h('span', { class: 'sw' }, inp, P.colors.length > 1 ? del : null);
      }), P.colors.length < 6 ? h('button', { type: 'button', class: 'sw-add', 'aria-label': 'Adicionar cor', html: '+', onclick: () => { P.colors.push('#' + Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0')); paintColors(); changed('colors'); } }) : null);
    }

    /* ---- movimento ---- */
    const motionBtns = MOTIONS.map(([id, label]) => h('button', {
      type: 'button', class: 'chip-btn', 'aria-pressed': 'false', onclick: () => { P.motion = id; paintMotion(); changed('motion'); },
    }, label));
    const paintMotion = () => motionBtns.forEach((b, i) => b.setAttribute('aria-pressed', MOTIONS[i][0] === P.motion ? 'true' : 'false'));

    /* ---- modelos ---- */
    const tplBtns = TEMPLATES.map(([name, o], i) => h('button', { type: 'button', class: 'chip-btn', 'aria-pressed': 'false', onclick: () => applyRecipe(Object.assign({}, BASE, o, { seed: P.seed }), i) }, name));
    const paintTpl = () => tplBtns.forEach((b, i) => b.setAttribute('aria-pressed', i === activeTpl ? 'true' : 'false'));

    /* ---- sliders e seletores ---- */
    const params = [
      { key: 'count', label: 'Quantidade', type: 'range', min: 5, max: 700, step: 5, value: BASE.count },
      { key: 'size', label: 'Tamanho (px)', type: 'range', min: 3, max: 90, step: 1, value: BASE.size },
      { key: 'sizeVar', label: 'Variação de tamanho', type: 'range', min: 0, max: 1, step: 0.01, value: BASE.sizeVar },
      { key: 'speed', label: 'Velocidade', type: 'range', min: 0, max: 4, step: 0.05, value: BASE.speed },
      { key: 'spin', label: 'Giro', type: 'range', min: 0, max: 5, step: 0.1, value: BASE.spin },
      { key: 'pulse', label: 'Pulsar', type: 'range', min: 0, max: 1, step: 0.01, value: BASE.pulse },
      { key: 'gravity', label: 'Gravidade (cair, subir, quicar)', type: 'range', min: 0, max: 3, step: 0.05, value: BASE.gravity },
      { key: 'trail', label: 'Rastro', type: 'range', min: 0, max: 1, step: 0.01, value: BASE.trail },
      { key: 'glow', label: 'Brilho (glow)', type: 'range', min: 0, max: 1.6, step: 0.05, value: BASE.glow },
      { key: 'fillMode', label: 'Preenchimento', type: 'select', value: 'fill', options: [{ value: 'fill', label: 'Cheio' }, { value: 'outline', label: 'Só contorno' }, { value: 'both', label: 'Vidro (contorno + leve)' }] },
      { key: 'mouse', label: 'Mouse', type: 'select', value: 'attract', options: [{ value: 'none', label: 'Ignora' }, { value: 'attract', label: 'Atrai' }, { value: 'repel', label: 'Repele' }, { value: 'follow', label: 'Segue (centro do movimento)' }] },
      { key: 'additive', label: 'Mistura de luz (aditiva)', type: 'toggle', value: true },
      { key: 'rainbow', label: 'Arco-íris animado', type: 'toggle', value: false },
      { key: 'bgStyle', label: 'Fundo', type: 'select', value: 'gradient', options: [{ value: 'gradient', label: 'Degradê' }, { value: 'solid', label: 'Cor sólida' }] },
      { key: 'bg', label: 'Cor do fundo', type: 'color', value: BASE.bg },
      { key: 'bg2', label: 'Cor da borda do fundo', type: 'color', value: BASE.bg2 },
    ];
    controls = createControls(params, P, (k) => changed(k));

    /* ---- palco ---- */
    function showMsg(e) {
      msg.hidden = false;
      msg.replaceChildren(h('div', { class: 'msg-card' }, h('span', { html: icon('alert', 22) }), h('strong', {}, 'Não foi possível criar o palco'), h('p', {}, (e && e.message) || String(e))));
    }
    function startStage() {
      try {
        stage = CORE.createStage(host, { type: '2d', maxDpr: 1.5 });
        stage.onError = showMsg;
        run(stage, P, CORE);
      } catch (e) { showMsg(e); }
    }

    function applyRecipe(r, tplIndex = -1) {
      const keep = P.seed;
      Object.keys(P).forEach((k) => delete P[k]);
      Object.assign(P, BASE, JSON.parse(JSON.stringify(r)));
      if (r.seed === undefined) P.seed = keep;
      activeTpl = tplIndex; paintAll();
      ['shapes', 'colors', 'motion'].forEach((k) => stage && stage.notify(k, P[k]));
      persist(); renderCode();
    }
    function paintAll() { paintShapes(); paintColors(); paintMotion(); paintTpl(); controls.sync(); }

    /* ---- barra de ferramentas ---- */
    const tbtn = (ic, label, fn) => h('button', { class: 'tbtn', type: 'button', title: label, 'aria-label': label, html: icon(ic, 18), onclick: fn });
    const playBtn = h('button', { class: 'tbtn', type: 'button', title: 'Pausar / retomar', 'aria-label': 'Pausar ou retomar' });
    const paintPlay = () => { playBtn.innerHTML = icon(stage && stage.paused ? 'play' : 'pause', 18); };
    playBtn.addEventListener('click', () => { if (stage) { stage.toggle(); paintPlay(); } });
    paintPlay();
    function fullscreen() {
      try {
        if (document.fullscreenElement) document.exitFullscreen();
        else (frame.requestFullscreen ? frame.requestFullscreen() : Promise.reject(new Error('x'))).catch(() => toast('Tela cheia indisponível neste ambiente.'));
      } catch (_) { toast('Tela cheia indisponível neste ambiente.'); }
    }
    function shot() {
      if (!stage) return;
      const url = stage.capture('image/png');
      if (!url) return;
      const close = () => { box.remove(); document.removeEventListener('keydown', onKey, true); };
      const onKey = (e) => { if (e.key === 'Escape') close(); };
      const box = h('div', { class: 'lightbox', role: 'dialog', 'aria-label': 'Captura', onclick: close },
        h('img', { src: url, alt: 'Captura da sua animação' }),
        h('p', {}, 'Clique com o botão direito (ou mantenha pressionado) para salvar a imagem. Esc fecha.'));
      document.addEventListener('keydown', onKey, true); document.body.append(box);
    }
    const saveBtn = h('button', { class: 'btn primary sm', type: 'button', html: icon('heart', 15) + '<span>Salvar na minha coleção</span>', onclick: () => saveCreation() });
    const toolbar = h('div', { class: 'toolbar2' },
      playBtn, h('span', { class: 'tb-sep' }),
      tbtn('shuffle', 'Surpreenda-me (criação aleatória)', () => applyRecipe(randomRecipe())),
      tbtn('reset', 'Reiniciar a cena', () => { P.seed = (P.seed | 0) + 1; stage && stage.notify('seed', P.seed); persist(); }),
      tbtn('camera', 'Capturar imagem', shot),
      tbtn('expand', 'Tela cheia', fullscreen),
      h('span', { class: 'tb-grow' }), saveBtn);

    /* ---- código ---- */
    let fileKey = 'impl', currentText = '';
    const pre = h('pre', { class: 'code', tabindex: '0', 'aria-label': 'Código da sua animação' });
    const metaEl = h('span', { class: 'code-meta' });
    const copyBtn = h('button', { class: 'btn primary sm', type: 'button' });
    const setCopy = (ok) => { copyBtn.innerHTML = icon(ok ? 'check' : 'copy', 15) + '<span>' + (ok ? 'Copiado' : 'Copiar código') + '</span>'; copyBtn.classList.toggle('ok', !!ok); };
    setCopy(false);
    copyBtn.addEventListener('click', async () => {
      const ok = await copy(currentText);
      if (ok) { setCopy(true); toast('Código copiado'); setTimeout(() => setCopy(false), 1800); } else toast('Não foi possível copiar. Selecione o texto manualmente.', 'bad');
    });
    /* importar receita (JSON) colada por outra pessoa */
    const impTa = h('textarea', { class: 'params-ta', rows: 8, spellcheck: 'false', placeholder: 'Cole aqui uma receita em JSON (aba "Receita (JSON)" de outra criação)…', 'aria-label': 'Receita em JSON' });
    const impMsg = h('span', { class: 'pg-help', role: 'status' });
    const impBox = h('div', { class: 'st-import', hidden: true }, impTa,
      h('div', { class: 'st-import-bar' }, impMsg,
        h('button', { class: 'btn primary sm', type: 'button', onclick: () => {
          try {
            const r = JSON.parse(impTa.value);
            if (!r || typeof r !== 'object' || !Array.isArray(r.shapes) || !Array.isArray(r.colors)) throw new Error('faltam "shapes" e "colors"');
            const ok = r.shapes.filter((x) => SHAPE_D[x] || x === 'text');
            if (!ok.length) throw new Error('nenhuma forma válida');
            r.shapes = ok; r.colors = r.colors.filter((c) => /^#[0-9a-f]{6}$/i.test(c)).slice(0, 6);
            if (!r.colors.length) throw new Error('nenhuma cor válida (use #rrggbb)');
            if (!MOTIONS.some((m) => m[0] === r.motion)) r.motion = 'float';
            ['count', 'size', 'sizeVar', 'speed', 'spin', 'pulse', 'trail', 'glow', 'gravity'].forEach((k) => { if (typeof r[k] !== 'number' || !isFinite(r[k])) delete r[k]; });
            applyRecipe(r); impBox.hidden = true; toast('Receita importada');
          } catch (e) { impMsg.textContent = 'Receita inválida: ' + e.message; }
        } }, 'Aplicar receita')));
    const impBtn = h('button', { class: 'btn ghost sm', type: 'button', onclick: () => { impBox.hidden = !impBox.hidden; impMsg.textContent = ''; if (!impBox.hidden) impTa.focus(); } }, 'Importar receita');
    const files = [['impl', 'Implementação', 'js'], ['html', 'HTML standalone', 'html'], ['json', 'Receita (JSON)', 'js']];
    const fileBtns = files.map(([k, label]) => h('button', { type: 'button', class: 'seg', 'aria-pressed': 'false', onclick: () => { fileKey = k; renderCode(); } }, label));
    function renderCode() {
      const lang = files.find((f) => f[0] === fileKey)[2];
      currentText = fileKey === 'impl' ? buildImpl(P) : fileKey === 'html' ? buildStandalone(P) : JSON.stringify(P, null, 2);
      pre.innerHTML = highlight(currentText, lang);
      metaEl.textContent = `${currentText.split('\n').length} linhas · ${(currentText.length / 1024).toFixed(1)} KB`;
      fileBtns.forEach((b, i) => b.setAttribute('aria-pressed', files[i][0] === fileKey ? 'true' : 'false'));
    }

    /* ---- minha coleção ---- */
    const gallery = h('div', { class: 'grid compact st-saved' });
    const galleryWrap = h('section', { class: 'wrap related', 'aria-labelledby': 'st-saved-h' },
      h('h2', { id: 'st-saved-h' }, 'Minha coleção'), gallery);
    const listSaved = () => store.get('studio:saved', []);
    function paintGallery() {
      const list = listSaved();
      galleryWrap.hidden = false;
      if (!list.length) { gallery.replaceChildren(h('div', { class: 'empty' }, h('strong', {}, 'Nada salvo ainda'), h('p', {}, 'Monte uma animação, aperte “Salvar na minha coleção” e ela fica guardada neste navegador.'))); return; }
      gallery.replaceChildren(...list.map((c, i) => h('article', { class: 'card st-card' },
        h('button', { class: 'thumb st-thumb', type: 'button', 'aria-label': 'Abrir ' + c.name, onclick: () => { applyRecipe(c.recipe); window.scrollTo({ top: 0, behavior: 'smooth' }); toast('Criação carregada'); } },
          c.thumb ? h('img', { src: c.thumb, alt: '', loading: 'lazy' }) : null),
        h('div', { class: 'card-body' },
          h('h3', {}, c.name),
          h('p', {}, `${c.recipe.shapes.length} forma(s) · ${(MOTIONS.find((m) => m[0] === c.recipe.motion) || ['', ''])[1]} · ${c.recipe.count} peças`),
          h('div', { class: 'st-card-actions' },
            h('button', { class: 'btn ghost sm', type: 'button', onclick: () => { applyRecipe(c.recipe); window.scrollTo({ top: 0, behavior: 'smooth' }); } }, 'Abrir'),
            h('button', { class: 'btn ghost sm', type: 'button', 'aria-label': 'Excluir ' + c.name, onclick: () => { const l = listSaved(); l.splice(i, 1); store.set('studio:saved', l); paintGallery(); } }, 'Excluir'))))));
    }
    function thumb() {
      try {
        const src = stage && stage.canvas; if (!src) return '';
        stage.tick(0);
        const c = document.createElement('canvas'); c.width = 320; c.height = 200;
        const g = c.getContext('2d'), r = Math.max(320 / src.width, 200 / src.height);
        g.drawImage(src, (320 - src.width * r) / 2, (200 - src.height * r) / 2, src.width * r, src.height * r);
        return c.toDataURL('image/jpeg', 0.7);
      } catch (_) { return ''; }
    }
    function saveCreation() {
      const list = listSaved();
      const name = 'Criação ' + (list.length + 1) + ' · ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      list.unshift({ name, recipe: JSON.parse(JSON.stringify(P)), thumb: thumb() });
      store.set('studio:saved', list.slice(0, 12));
      paintGallery(); toast('Salvo na sua coleção');
    }

    /* ---- painel lateral ---- */
    const sec = (title, hint, ...kids) => {
      /* no celular cada seção vira um acordeão (a CSS só aplica isso em telas pequenas) */
      const closed = ['Cores', 'Movimento', 'Ajustes'].includes(title);
      const head = h('button', { type: 'button', class: 'st-h', 'aria-expanded': closed ? 'false' : 'true', onclick: () => {
        const c = s.classList.toggle('closed'); head.setAttribute('aria-expanded', c ? 'false' : 'true'); U.haptic(6);
      } }, h('h3', {}, title), hint ? h('span', {}, hint) : null, h('i', { class: 'st-chev', 'aria-hidden': 'true' }));
      const s = h('section', { class: 'st-sec' + (closed ? ' closed' : '') }, head, ...kids);
      return s;
    };
    const panel = h('aside', { class: 'd-panel st-panel', 'aria-label': 'Controles do Estúdio' },
      sec('Comece por um modelo', 'ou crie do zero', h('div', { class: 'chips st-tpl' }, tplBtns)),
      sec('Formas', 'escolha uma ou várias', h('div', { class: 'shape-grid' }, shapeBtns), textRow),
      sec('Cores', 'até 6 cores', palRow, swatchRow),
      sec('Movimento', null, h('div', { class: 'chips' }, motionBtns)),
      sec('Ajustes', 'duplo clique restaura', controls.el));

    const root = h('div', {},
      h('div', { class: 'wrap page-head' },
        h('p', { class: 'eyebrow' }, 'Estúdio'),
        h('h1', {}, 'Crie a sua animação'),
        h('p', { class: 'lede' }, 'Escolha as formas (estrela, coração, bolinha, quadrado…), o movimento e as cores. A animação muda na hora, e o código pronto para usar aparece embaixo.')),
      h('div', { class: 'wrap' }, h('div', { class: 'd-grid' }, h('div', { class: 'd-stage' }, frame, toolbar), panel)),
      h('section', { class: 'wrap d-tabs' },
        h('div', { class: 'code-bar' }, h('div', { class: 'segs', role: 'group', 'aria-label': 'Arquivo' }, fileBtns), h('div', { class: 'code-actions' }, metaEl, impBtn, copyBtn)),
        impBox,
        h('p', { class: 'code-note' }, 'Este é o código exato da sua animação, com os valores atuais. Cole em qualquer página depois do núcleo LUMEN, ou use o HTML standalone, que já funciona sozinho.'),
        pre),
      galleryWrap);

    const hudTimer = setInterval(() => { hud.textContent = stage ? (stage.paused ? 'pausado' : Math.round(stage.fps) + ' fps') + ` · ${Math.min(P.count, 700)} peças` : ''; }, 500);
    cleanups.push(() => clearInterval(hudTimer));
    cleanups.push(() => clearTimeout(codeTimer));
    const hintTimer = setTimeout(() => hint.classList.add('gone'), 5000);
    cleanups.push(() => clearTimeout(hintTimer));

    return {
      el: root,
      mount() {
        paintAll(); paintGallery(); renderCode(); paintPlay();
        startStage();
      },
      destroy() {
        cleanups.forEach((f) => { try { f(); } catch (_) { /* ignore */ } });
        if (stage) { try { stage.destroy(); } catch (_) { /* ignore */ } stage = null; }
      },
    };
  }

  return { view, run, SHAPE_D };
})();
