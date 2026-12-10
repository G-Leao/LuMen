/* ==========================================================================
   Shaders & GLSL — fragment shaders em tela cheia (WebGL2, GLSL ES 3.00).
   Uniforms automáticos do helper createFullscreen: uRes, uTime, uMouse.
   ========================================================================== */

/* ---------------------------------------------------------------- 7 */
LAB.register({
  id: 'nebula-warp',
  title: 'Nebulosa Fluida',
  category: 'shaders',
  difficulty: 3,
  perf: 'intenso',
  tech: ['WebGL2', 'GLSL', 'fBm', 'Domain warping'],
  tags: ['nebulosa', 'ruído', 'fbm', 'warp', 'espaço', 'fluido', 'shader'],
  summary: 'Gás cósmico procedural: ruído fractal (fBm) deformado por ele mesmo duas vezes — a técnica de domain warping — com campo de estrelas e uma lente gravitacional que segue o ponteiro.',
  how: [
    'fBm soma oitavas de ruído de valor com frequência dobrando e amplitude caindo pela metade, criando detalhe em todas as escalas.',
    'Domain warping: f(p + fbm(p + fbm(p))). O ruído distorce as próprias coordenadas, gerando as dobras que parecem fluidos.',
    'A cor vem de uma paleta cosseno (a + b·cos(2π(c·t + d))) — barata, suave e rotacionável pelo parâmetro de matiz.',
    'Resolução adaptativa: se a taxa de quadros cai, o canvas é reduzido automaticamente e a imagem continua fluida.',
  ],
  stage: { type: 'webgl', maxDpr: 1.5, adaptive: true },
  poster: { frames: 2, dt: 1 / 30, t: 6 },
  params: [
    { key: 'speed', label: 'Velocidade', type: 'range', min: 0, max: 2.5, step: 0.05, value: 0.8 },
    { key: 'zoom', label: 'Zoom', type: 'range', min: 0.5, max: 4, step: 0.05, value: 1.6 },
    { key: 'warp', label: 'Intensidade do warp', type: 'range', min: 0, max: 8, step: 0.1, value: 4 },
    { key: 'hue', label: 'Matiz', type: 'range', min: 0, max: 1, step: 0.005, value: 0.58 },
    { key: 'bright', label: 'Brilho', type: 'range', min: 0.4, max: 2, step: 0.05, value: 1.1 },
    { key: 'stars', label: 'Estrelas', type: 'range', min: 0, max: 1, step: 0.02, value: 0.6 },
    { key: 'lens', label: 'Lente do ponteiro', type: 'range', min: 0, max: 2, step: 0.05, value: 1 },
  ],
  run: function run(stage, P, CORE) {
    const fs = CORE.createFullscreen(stage, `
      uniform float uSpeed, uZoom, uWarp, uHue, uBright, uStars, uLens, uPres;

      float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float vnoise(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        float a = hash(i), b = hash(i + vec2(1, 0)), c = hash(i + vec2(0, 1)), d = hash(i + vec2(1, 1));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }
      float fbm(vec2 p) {
        float v = 0.0, a = 0.5;
        mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
        for (int i = 0; i < 5; i++) { v += a * vnoise(p); p = m * p; a *= 0.5; }
        return v;
      }
      vec3 pal(float t, float h) { return 0.5 + 0.5 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67) + h)); }

      void main() {
        vec2 uv = (gl_FragCoord.xy * 2.0 - uRes) / min(uRes.x, uRes.y);
        vec2 m = (uMouse.xy * 2.0 - uRes) / min(uRes.x, uRes.y);
        float t = uTime * uSpeed;

        vec2 d = uv - m;
        float lens = uLens * uPres * exp(-dot(d, d) * 2.5);
        vec2 p = uv * uZoom + d * lens * 0.9;

        vec2 q = vec2(fbm(p + t * 0.10), fbm(p + vec2(5.2, 1.3) - t * 0.12));
        vec2 r = vec2(fbm(p + uWarp * q + vec2(1.7, 9.2) + 0.15 * t),
                      fbm(p + uWarp * q + vec2(8.3, 2.8) + 0.126 * t));
        float f = fbm(p + uWarp * r);

        vec3 col = pal(f * 0.9 + length(q) * 0.35, uHue);
        col *= smoothstep(0.1, 0.9, f) * 1.5 + 0.08;
        col = mix(col, pal(r.x + 0.3, uHue + 0.18), 0.35 * length(r));
        col *= uBright;

        vec2 sp = uv * 26.0, id = floor(sp), g = fract(sp) - 0.5;
        float h = hash(id);
        vec2 off = (vec2(hash(id + 3.1), hash(id + 7.7)) - 0.5) * 0.6;
        float star = smoothstep(0.07, 0.0, length(g - off)) * step(1.0 - uStars * 0.07, h);
        star *= 0.6 + 0.4 * sin(uTime * 2.0 + h * 40.0);
        col += star * (1.0 - clamp(f * 1.7, 0.0, 1.0));

        col *= 1.0 - 0.3 * dot(uv * 0.5, uv * 0.5);
        outColor = vec4(pow(max(col, 0.0), vec3(0.95)), 1.0);
      }`);
    let pres = 0;
    stage.onFrame((t, dt) => {
      pres += ((stage.pointer.inside ? 1 : 0) - pres) * Math.min(1, dt * 6);
      fs.draw((p) => {
        p.set('uSpeed', P.speed); p.set('uZoom', P.zoom); p.set('uWarp', P.warp); p.set('uHue', P.hue);
        p.set('uBright', P.bright); p.set('uStars', P.stars); p.set('uLens', P.lens); p.set('uPres', pres);
      });
    });
    stage.onDestroy(() => fs.destroy());
  },
});

/* ---------------------------------------------------------------- 8 */
LAB.register({
  id: 'julia-set',
  title: 'Fractal de Julia',
  category: 'shaders',
  difficulty: 3,
  perf: 'intenso',
  tech: ['WebGL2', 'GLSL', 'Números complexos', 'Smooth coloring'],
  tags: ['fractal', 'julia', 'mandelbrot', 'matemática', 'complexo', 'zoom'],
  summary: 'O conjunto de Julia calculado por pixel na GPU, com coloração suave (sem faixas), brilho por orbit-trap e navegação: arraste para mover, ajuste o zoom e deixe a constante c percorrer o círculo mágico — ou controle-a com o ponteiro.',
  how: [
    'Para cada pixel iteramos z → z² + c até |z| escapar ou atingir o limite; o número de iterações dá a cor.',
    'Coloração suave: n + 1 − log₂(log|z|) remove as faixas discretas das iterações inteiras, dando gradiente contínuo.',
    'Orbit trap: guardamos o quanto a órbita chega perto dos eixos — usado para dar luz ao interior do conjunto.',
    'No modo "animado", c = 0,7885·e^(iθ) percorre uma curva onde o conjunto passa por todas as suas formas clássicas.',
  ],
  stage: { type: 'webgl', maxDpr: 1.5, adaptive: true },
  poster: { frames: 2, dt: 1 / 30, t: 9 },
  params: [
    { key: 'mode', label: 'Constante c', type: 'select', value: 'anim', options: [
      { value: 'anim', label: 'Animada (arraste p/ mover)' }, { value: 'mouse', label: 'Controlada pelo ponteiro' }] },
    { key: 'speed', label: 'Velocidade da órbita', type: 'range', min: 0, max: 2, step: 0.02, value: 0.5 },
    { key: 'zoom', label: 'Zoom', type: 'range', min: 0.6, max: 60, step: 0.1, value: 1 },
    { key: 'iter', label: 'Iterações máximas', type: 'range', min: 32, max: 800, step: 8, value: 180 },
    { key: 'hue', label: 'Matiz', type: 'range', min: 0, max: 1, step: 0.005, value: 0.62 },
    { key: 'glow', label: 'Brilho do interior', type: 'range', min: 0, max: 2, step: 0.05, value: 1 },
  ],
  run: function run(stage, P, CORE) {
    const fs = CORE.createFullscreen(stage, `
      uniform float uZoom, uHue, uGlow, uAngle, uMode;
      uniform vec2 uCenter;
      uniform int uIter;

      vec3 pal(float t) { return 0.5 + 0.5 * cos(6.28318 * (t * vec3(0.9, 1.0, 1.1) + vec3(0.0, 0.12, 0.25) + uHue)); }

      void main() {
        vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
        vec2 m = (uMouse.xy - 0.5 * uRes) / uRes.y;
        vec2 c = uMode > 0.5 ? m * 2.4 : 0.7885 * vec2(cos(uAngle), sin(uAngle));
        vec2 z = uv * (2.6 / uZoom) + uCenter;

        float trap = 1e9;
        int i = 0;
        for (int k = 0; k < 800; k++) {
          if (k >= uIter) break;
          z = vec2(z.x * z.x - z.y * z.y, 2.0 * z.x * z.y) + c;
          trap = min(trap, min(abs(z.x), abs(z.y)));
          if (dot(z, z) > 256.0) break;
          i++;
        }

        vec3 col;
        if (i >= uIter) {
          col = vec3(0.012, 0.01, 0.03) + uGlow * 0.55 * pal(0.3 + trap) * exp(-trap * 5.0);
        } else {
          float nu = float(i) + 1.0 - log2(0.5 * log(dot(z, z)));
          col = pal(nu * 0.028);
          col *= 0.35 + 0.9 * smoothstep(0.0, 14.0, nu);
          col += uGlow * 0.25 * exp(-trap * 6.0) * pal(nu * 0.05 + 0.4);
        }
        col *= 1.0 - 0.35 * dot(uv * 0.6, uv * 0.6);
        outColor = vec4(col, 1.0);
      }`);
    const center = [0, 0];
    let angle = 0.3;
    stage.onFrame((t, dt) => {
      const p = stage.pointer;
      if (P.mode === 'anim') {
        angle += dt * P.speed * 0.25;
        if (p.down) {
          const k = (2.6 / P.zoom) / stage.h;
          center[0] -= p.dx * k; center[1] += p.dy * k;
        }
      }
      fs.draw((u) => {
        u.set('uZoom', P.zoom); u.set('uHue', P.hue); u.set('uGlow', P.glow);
        u.set('uAngle', angle); u.set('uMode', P.mode === 'mouse' ? 1 : 0);
        u.set('uCenter', center); u.seti('uIter', Math.floor(P.iter));
      });
    });
    stage.onDestroy(() => fs.destroy());
  },
});

/* ---------------------------------------------------------------- 9 */
LAB.register({
  id: 'sdf-metaballs',
  title: 'Metabolhas Raymarched',
  category: 'shaders',
  difficulty: 5,
  perf: 'intenso',
  tech: ['WebGL2', 'GLSL', 'Ray marching', 'SDF'],
  tags: ['raymarching', 'sdf', 'metaballs', 'iridescência', 'sombras', 'oclusão ambiente', '3d'],
  summary: 'Uma cena 3D inteira calculada num único fragment shader, sem malhas: esferas orgânicas fundidas por união suave, material iridescente, sombras suaves, oclusão ambiente e um piso com brilho. Arraste para orbitar a câmera.',
  how: [
    'Nada de triângulos: a cena é uma função de distância assinada (SDF). Cada pixel dispara um raio e avança pela distância ao objeto mais próximo (sphere tracing).',
    'smin (mínimo suave polinomial) funde as esferas como se fossem massa — o parâmetro k controla o "gosma".',
    'Normais por diferenças finitas (técnica do tetraedro, 4 amostras), sombras suaves marchando em direção à luz e AO com 5 amostras ao longo da normal.',
    'O material combina Fresnel, reflexo de um estúdio procedural (softboxes) e iridescência por filme fino via paleta cosseno.',
  ],
  stage: { type: 'webgl', maxDpr: 1.25, adaptive: true, minFps: 36 },
  poster: { frames: 2, dt: 1 / 30, t: 4.2 },
  params: [
    { key: 'count', label: 'Metabolhas', type: 'range', min: 2, max: 8, step: 1, value: 6 },
    { key: 'k', label: 'Fusão (smin k)', type: 'range', min: 0.05, max: 1.2, step: 0.01, value: 0.55 },
    { key: 'speed', label: 'Velocidade', type: 'range', min: 0, max: 2, step: 0.02, value: 0.6 },
    { key: 'hue', label: 'Matiz da iridescência', type: 'range', min: 0, max: 1, step: 0.005, value: 0.58 },
    { key: 'glow', label: 'Brilho no piso', type: 'range', min: 0, max: 2, step: 0.05, value: 1 },
    { key: 'dist', label: 'Distância da câmera', type: 'range', min: 3, max: 9, step: 0.1, value: 5.4 },
    { key: 'rotate', label: 'Rotação automática', type: 'range', min: 0, max: 1.5, step: 0.02, value: 0.15 },
    { key: 'floor', label: 'Mostrar piso', type: 'toggle', value: true },
  ],
  run: function run(stage, P, CORE) {
    const fs = CORE.createFullscreen(stage, `
      uniform vec3 uCam, uTarget;
      uniform float uK, uHue, uSpeed, uGlow, uFloor;
      uniform int uN;

      float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
      vec3 blobPos(int i, float t) {
        float f = float(i);
        return vec3(sin(t * 0.7 + f * 2.1) * 1.15 + cos(t * 0.31 + f) * 0.35,
                    1.05 + sin(t * 0.9 + f * 1.7) * 0.55,
                    cos(t * 0.6 + f * 1.3) * 1.15 + sin(t * 0.43 + f * 0.7) * 0.35);
      }
      float blobs(vec3 p, float t) {
        float d = 1e5;
        for (int i = 0; i < 8; i++) {
          if (i >= uN) break;
          float r = 0.36 + 0.1 * sin(float(i) * 3.0 + t * 0.8);
          d = smin(d, length(p - blobPos(i, t)) - r, uK);
        }
        return d;
      }
      float map(vec3 p, float t) { float b = blobs(p, t); return uFloor > 0.5 ? min(b, p.y) : b; }
      vec3 nrm(vec3 p, float t) {
        vec2 e = vec2(1.0, -1.0) * 0.0015;
        return normalize(e.xyy * map(p + e.xyy, t) + e.yyx * map(p + e.yyx, t) + e.yxy * map(p + e.yxy, t) + e.xxx * map(p + e.xxx, t));
      }
      float shadow(vec3 ro, vec3 rd, float t) {
        float res = 1.0, tt = 0.04;
        for (int i = 0; i < 28; i++) {
          float h = blobs(ro + rd * tt, t);
          res = min(res, 10.0 * h / tt);
          tt += clamp(h, 0.03, 0.35);
          if (res < 0.001 || tt > 6.0) break;
        }
        return clamp(res, 0.0, 1.0);
      }
      float ao(vec3 p, vec3 n, float t) {
        float o = 0.0, s = 1.0;
        for (int i = 1; i <= 5; i++) { float h = 0.04 + 0.11 * float(i); o += (h - map(p + n * h, t)) * s; s *= 0.7; }
        return clamp(1.0 - 1.6 * o, 0.0, 1.0);
      }
      vec3 env(vec3 rd) {
        vec3 c = mix(vec3(0.015, 0.018, 0.03), vec3(0.07, 0.09, 0.16), smoothstep(-0.2, 0.9, rd.y));
        c += vec3(1.0, 0.93, 0.85) * 2.2 * smoothstep(0.93, 0.99, dot(rd, normalize(vec3(0.5, 0.8, 0.3))));
        c += vec3(0.4, 0.6, 1.0) * 1.6 * smoothstep(0.90, 0.985, dot(rd, normalize(vec3(-0.7, 0.4, -0.5))));
        c += vec3(1.0, 0.4, 0.7) * 0.9 * smoothstep(0.92, 0.99, dot(rd, normalize(vec3(0.1, 0.3, -0.9))));
        return c;
      }
      vec3 pal(float x) { return 0.5 + 0.5 * cos(6.28318 * (x + vec3(0.0, 0.33, 0.67) + uHue)); }

      void main() {
        vec2 uv = (gl_FragCoord.xy * 2.0 - uRes) / uRes.y;
        float t = uTime * uSpeed;
        vec3 ro = uCam;
        vec3 ww = normalize(uTarget - ro), uu = normalize(cross(ww, vec3(0, 1, 0))), vv = cross(uu, ww);
        vec3 rd = normalize(uv.x * uu + uv.y * vv + 1.8 * ww);
        vec3 L = normalize(vec3(0.5, 0.8, 0.3));
        vec3 horizon = vec3(0.012, 0.014, 0.024);

        float tt = 0.0, hit = -1.0;
        for (int i = 0; i < 90; i++) {
          float d = map(ro + rd * tt, t);
          if (d < 0.0012 * tt) { hit = tt; break; }
          tt += d * 0.9;
          if (tt > 40.0) break;
        }
        vec3 col = mix(horizon, env(rd) * 0.2, 0.7);
        if (hit > 0.0) {
          vec3 p = ro + rd * hit, n = nrm(p, t), v = -rd;
          float db = blobs(p, t);
          bool isFloor = uFloor > 0.5 && p.y < db;
          float sh = shadow(p + n * 0.02, L, t);
          float occ = ao(p, n, t);
          float fre = pow(1.0 - max(dot(n, v), 0.0), 3.0);
          vec3 r = reflect(rd, n);
          if (isFloor) {
            vec2 g = p.xz; vec2 w = fwidth(g);
            vec2 a = abs(fract(g - 0.5) - 0.5) / max(w, vec2(1e-4));
            float line = 1.0 - min(min(a.x, a.y), 1.0);
            col = vec3(0.012, 0.014, 0.022) + line * vec3(0.05, 0.08, 0.14) * exp(-hit * 0.06);
            col *= 0.3 + 0.7 * sh;
            col += uGlow * pal(p.x * 0.05 + 0.1) * exp(-db * 2.4) * 0.55;
            col += env(r) * fre * 0.35 * occ;
          } else {
            vec3 irid = 0.5 + 0.5 * cos(6.28318 * (dot(n, v) * 1.1 + vec3(0.0, 0.33, 0.67) + uHue + p.y * 0.15));
            float dif = max(dot(n, L), 0.0) * sh;
            vec3 base = mix(irid * 0.35, irid, fre);
            col = base * (0.25 + 0.9 * dif) * occ;
            col += env(r) * (0.25 + 0.75 * fre) * occ * mix(vec3(1.0), irid, 0.6);
            col += irid * 0.5 * pow(max(dot(r, L), 0.0), 40.0) * sh;
          }
          col = mix(col, horizon, 1.0 - exp(-hit * 0.035));
        }
        col = 1.0 - exp(-col * 1.35);
        col = pow(col, vec3(1.0 / 2.2));
        col *= 1.0 - 0.3 * dot(uv * 0.5, uv * 0.5);
        outColor = vec4(col, 1.0);
      }`);
    const orbit = CORE.createOrbit(stage, { yaw: 0.6, pitch: 0.24, dist: P.dist, minPitch: 0.04, maxPitch: 1.4 });
    stage.onFrame((t, dt) => {
      orbit.auto = P.rotate; orbit.dist = P.dist; orbit.update(dt);
      fs.draw((u) => {
        u.set('uCam', orbit.eye([0, 0.95, 0])); u.set('uTarget', [0, 0.95, 0]);
        u.set('uK', P.k); u.set('uHue', P.hue); u.set('uSpeed', P.speed); u.set('uGlow', P.glow);
        u.set('uFloor', P.floor ? 1 : 0); u.seti('uN', Math.floor(P.count));
      });
    });
    stage.onDestroy(() => fs.destroy());
  },
});

/* ---------------------------------------------------------------- 10 */
LAB.register({
  id: 'reaction-diffusion',
  title: 'Reação-Difusão',
  category: 'shaders',
  difficulty: 5,
  perf: 'intenso',
  tech: ['WebGL2', 'GLSL', 'Framebuffers float', 'Ping-pong', 'Gray-Scott'],
  tags: ['reação-difusão', 'gray-scott', 'turing', 'padrões', 'biologia', 'fbo', 'simulação gpu'],
  summary: 'O modelo de Gray-Scott rodando 100% na GPU: dois químicos que reagem e se difundem geram corais, labirintos e células que se dividem. Pinte no canvas com o ponteiro para semear novos padrões.',
  how: [
    'O estado (U, V) vive numa textura float de 32 bits. Cada passo lê a textura atual e escreve na outra (ping-pong) — sem nenhuma volta à CPU.',
    'Cada pixel calcula o laplaciano de 9 pontos para a difusão e aplica as equações dU = Du∇²U − UV² + f(1−U), dV = Dv∇²V + UV² − (f+k)V.',
    'Vários passos por quadro aceleram a evolução; feed (f) e kill (k) escolhem a "espécie" do padrão — veja os presets.',
    'A tela é só a visualização: o gradiente de V vira uma normal falsa que ilumina o padrão como se fosse relevo líquido.',
  ],
  stage: { type: 'webgl', maxDpr: 1.5, adaptive: false },
  poster: { frames: 90, dt: 1 / 30 },
  params: [
    { key: 'preset', label: 'Preset', type: 'select', value: 'coral', options: [
      { value: 'coral', label: 'Corais' }, { value: 'mitosis', label: 'Mitose' }, { value: 'worms', label: 'Vermes' },
      { value: 'maze', label: 'Labirinto' }, { value: 'chaos', label: 'Caos' }] },
    { key: 'feed', label: 'Feed (f)', type: 'range', min: 0.01, max: 0.1, step: 0.0005, value: 0.0545 },
    { key: 'kill', label: 'Kill (k)', type: 'range', min: 0.045, max: 0.075, step: 0.0005, value: 0.062 },
    { key: 'steps', label: 'Passos por quadro', type: 'range', min: 1, max: 30, step: 1, value: 14 },
    { key: 'resolution', label: 'Resolução da simulação', type: 'select', value: '384', options: [
      { value: '256', label: '256 (rápido)' }, { value: '384', label: '384' }, { value: '512', label: '512 (detalhado)' }] },
    { key: 'brush', label: 'Pincel', type: 'range', min: 3, max: 30, step: 1, value: 10 },
    { key: 'hover', label: 'Pintar ao passar o mouse', type: 'toggle', value: false },
    { key: 'hue', label: 'Matiz', type: 'range', min: 0, max: 1, step: 0.005, value: 0.55 },
    { key: 'bump', label: 'Relevo', type: 'range', min: 0, max: 8, step: 0.1, value: 3 },
  ],
  run: function run(stage, P, CORE) {
    const gl = stage.gl;
    if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('Esta GPU não suporta texturas float renderizáveis (EXT_color_buffer_float).');
    const PRESETS = {
      coral: [0.0545, 0.062], mitosis: [0.0367, 0.0649], worms: [0.078, 0.061], maze: [0.029, 0.057], chaos: [0.026, 0.051],
    };
    const COMMON = `
      uniform sampler2D uTex; uniform vec2 uSim;
      vec2 S(ivec2 p) { ivec2 s = ivec2(uSim); p = (p + s) % s; return texelFetch(uTex, p, 0).rg; }`;
    const sim = CORE.createFullscreen(stage, COMMON + `
      uniform float uF, uK; uniform vec4 uBrush;
      void main() {
        ivec2 p = ivec2(gl_FragCoord.xy);
        vec2 c = S(p);
        vec2 lap = -c + 0.2 * (S(p + ivec2(1, 0)) + S(p + ivec2(-1, 0)) + S(p + ivec2(0, 1)) + S(p + ivec2(0, -1)))
                      + 0.05 * (S(p + ivec2(1, 1)) + S(p + ivec2(-1, 1)) + S(p + ivec2(1, -1)) + S(p + ivec2(-1, -1)));
        float uvv = c.x * c.y * c.y;
        vec2 n = c + vec2(1.0 * lap.x - uvv + uF * (1.0 - c.x), 0.5 * lap.y + uvv - (uF + uK) * c.y);
        if (uBrush.w > 0.5 && length(gl_FragCoord.xy - uBrush.xy) < uBrush.z) n = vec2(0.5, 1.0);
        outColor = vec4(clamp(n, 0.0, 1.0), 0.0, 1.0);
      }`);
    const view = CORE.createFullscreen(stage, COMMON + `
      uniform float uHue, uBump;
      vec2 bil(vec2 uv) {
        vec2 f = uv * uSim - 0.5; ivec2 i = ivec2(floor(f)); vec2 w = fract(f);
        return mix(mix(S(i), S(i + ivec2(1, 0)), w.x), mix(S(i + ivec2(0, 1)), S(i + ivec2(1, 1)), w.x), w.y);
      }
      void main() {
        vec2 uv = gl_FragCoord.xy / uRes, e = 1.0 / uSim;
        float v = bil(uv).y;
        float vx = bil(uv + vec2(e.x, 0.0)).y - bil(uv - vec2(e.x, 0.0)).y;
        float vy = bil(uv + vec2(0.0, e.y)).y - bil(uv - vec2(0.0, e.y)).y;
        vec3 n = normalize(vec3(-vx * uBump * 1.5, -vy * uBump * 1.5, 1.0));
        vec3 L = normalize(vec3(0.4, 0.6, 0.7));
        float dif = dot(n, L) * 0.5 + 0.5;
        float spec = pow(max(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0), 36.0);
        vec3 pal = 0.5 + 0.5 * cos(6.28318 * (v * 1.5 + vec3(0.0, 0.33, 0.67) + uHue));
        vec3 col = mix(vec3(0.016, 0.02, 0.034), pal * (0.2 + 0.9 * dif), smoothstep(0.02, 0.3, v));
        col += spec * smoothstep(0.05, 0.3, v) * 0.9;
        col *= 1.0 - 0.5 * dot(uv - 0.5, uv - 0.5);
        outColor = vec4(col, 1.0);
      }`);

    let W = 0, H = 0, tex = [null, null], fbo = [null, null], cur = 0;

    function makeTarget(data) {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, W, H, 0, gl.RGBA, gl.FLOAT, data);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
      const f = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      return [t, f];
    }
    function freeTargets() {
      tex.forEach((t) => t && gl.deleteTexture(t)); fbo.forEach((f) => f && gl.deleteFramebuffer(f));
    }
    function seed() {
      freeTargets();
      const simH = stage.poster ? 200 : parseInt(P.resolution, 10);
      H = simH; W = Math.max(64, Math.round(simH * stage.w / stage.h));
      const data = new Float32Array(W * H * 4);
      for (let i = 0; i < W * H; i++) { data[i * 4] = 1; data[i * 4 + 3] = 1; }
      const blobs = 70;
      for (let b = 0; b < blobs; b++) {
        const cx = Math.random() * W, cy = Math.random() * H, r = 3 + Math.random() * 8;
        for (let y = Math.max(0, cy - r) | 0; y < Math.min(H, cy + r); y++) for (let x = Math.max(0, cx - r) | 0; x < Math.min(W, cx + r); x++) {
          if ((x - cx) ** 2 + (y - cy) ** 2 < r * r) { const k = (y * W + x) * 4; data[k] = 0.5; data[k + 1] = 1; }
        }
      }
      [0, 1].forEach((i) => { const [t, f] = makeTarget(data); tex[i] = t; fbo[i] = f; });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      cur = 0;
    }
    stage.onResize(seed);
    stage.watch('resolution', seed);
    stage.watch('preset', (v) => {
      const pr = PRESETS[v]; if (!pr) return;
      P.feed = pr[0]; P.kill = pr[1]; stage.requestControlSync();
    });

    stage.onFrame(() => {
      const ptr = stage.pointer;
      const painting = ptr.down || (P.hover && ptr.inside);
      const brush = [(ptr.x / stage.w) * W, (1 - ptr.y / stage.h) * H, P.brush * (H / 384), painting ? 1 : 0];
      const steps = stage.poster ? 50 : Math.floor(P.steps);

      gl.viewport(0, 0, W, H);
      gl.activeTexture(gl.TEXTURE0);
      for (let s = 0; s < steps; s++) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo[1 - cur]);
        gl.bindTexture(gl.TEXTURE_2D, tex[cur]);
        sim.draw((u) => {
          u.seti('uTex', 0); u.set('uSim', [W, H]); u.set('uF', P.feed); u.set('uK', P.kill);
          u.set('uBrush', s === 0 ? brush : [0, 0, 0, 0]);
        });
        cur = 1 - cur;
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, stage.pw, stage.ph);
      gl.bindTexture(gl.TEXTURE_2D, tex[cur]);
      view.draw((u) => { u.seti('uTex', 0); u.set('uSim', [W, H]); u.set('uHue', P.hue); u.set('uBump', P.bump); });
    });
    stage.onDestroy(() => { freeTargets(); sim.destroy(); view.destroy(); });
  },
});
