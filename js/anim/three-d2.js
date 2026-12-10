/* ==========================================================================
   3D em tempo real (volume 2) — geometria gerada inteiramente no vertex
   shader (gl_VertexID / gl_InstanceID): nenhum buffer de vértices enviado.
   ========================================================================== */

/* ---------------------------------------------------------------- 21 */
LAB.register({
  id: 'synth-terrain',
  title: 'Terreno Synthwave',
  category: '3d',
  difficulty: 3,
  perf: 'moderado',
  tech: ['WebGL2', 'GLSL', 'Vertex displacement', 'gl_VertexID', 'fwidth'],
  tags: ['synthwave', 'retrô', 'grade', 'terreno', 'neon', 'sol', 'outrun', '80s'],
  summary: 'A estrada infinita dos anos 80: uma malha de 30 mil triângulos deslocada no vertex shader por ruído, linhas de grade antialiasadas por derivadas, um sol listrado e neblina de horizonte. O ponteiro guia a câmera.',
  how: [
    'A malha não vem de buffer: o vertex shader usa gl_VertexID para descobrir coluna, linha e canto de cada quad — geometria "de graça".',
    'A altura é ruído de valor em 3 oitavas, multiplicado por smoothstep(distância ao eixo) para manter um corredor plano no meio, como uma estrada.',
    'Os nós da malha ficam presos ao mundo (floor(offset / passo)), então só o mod() do deslocamento move a câmera — sem tremor ao rolar.',
    'As linhas da grade são desenhadas no fragment shader: fract(coordenada) → distância à linha ÷ fwidth(), o que dá espessura constante em pixels.',
  ],
  stage: { type: 'webgl', maxDpr: 1.5, depth: true, antialias: true },
  poster: { frames: 2, dt: 1 / 30, t: 3 },
  params: [
    { key: 'speed', label: 'Velocidade', type: 'range', min: 0, max: 8, step: 0.1, value: 3 },
    { key: 'camH', label: 'Altura da câmera', type: 'range', min: 0.6, max: 5, step: 0.05, value: 1.5 },
    { key: 'amp', label: 'Altura das montanhas', type: 'range', min: 0, max: 14, step: 0.2, value: 6.5 },
    { key: 'corr', label: 'Largura da estrada', type: 'range', min: 1, max: 14, step: 0.2, value: 5 },
    { key: 'cell', label: 'Tamanho da grade', type: 'range', min: 0.5, max: 4, step: 0.05, value: 1.5 },
    { key: 'hue', label: 'Matiz da grade', type: 'range', min: 0, max: 1, step: 0.005, value: 0.86 },
    { key: 'sun', label: 'Tamanho do sol', type: 'range', min: 0.2, max: 0.9, step: 0.01, value: 0.5 },
    { key: 'glow', label: 'Brilho das linhas', type: 'range', min: 0.3, max: 3, step: 0.05, value: 1.2 },
    { key: 'stars', label: 'Estrelas', type: 'range', min: 0, max: 2, step: 0.05, value: 1 },
    { key: 'curve', label: 'Curvatura do planeta', type: 'range', min: 0, max: 3, step: 0.05, value: 1 },
  ],
  run: function run(stage, P, CORE) {
    const gl = stage.gl;
    const COLS = 120, ROWS = 150, FAR = 150, WIDTH = 100;
    const HUE = `vec3 hue(float h){return clamp(abs(fract(h+vec3(0.0,0.6667,0.3333))*6.0-3.0)-1.0,0.0,1.0);}`;
    const mesh = CORE.createProgram(gl, `#version 300 es
      precision highp float;
      uniform mat4 uVP; uniform float uOff, uAmp, uCorr, uCurve;
      out vec3 vW; out float vH; out float vZ;
      const ivec2 K[6] = ivec2[6](ivec2(0,0), ivec2(1,0), ivec2(1,1), ivec2(0,0), ivec2(1,1), ivec2(0,1));
      float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float vn(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      float height(vec2 w) {
        float m = smoothstep(uCorr, uCorr + 16.0, abs(w.x));
        float n = vn(w * 0.06) * 0.62 + vn(w * 0.15 + 7.0) * 0.28 + vn(w * 0.37 + 3.0) * 0.1;
        return m * n * n * uAmp * 2.2;
      }
      void main() {
        int q = gl_VertexID / 6, c = gl_VertexID % 6;
        ivec2 k = K[c];
        int i = q % ${COLS}, j = q / ${COLS};
        float dz = float(${FAR}) / float(${ROWS});
        float x = (float(i + k.x) / float(${COLS}) - 0.5) * float(${WIDTH});
        float zrel = float(j + k.y - 1) * dz - mod(uOff, dz);
        float zw = zrel + uOff;
        float h = height(vec2(x, zw));
        vW = vec3(x, h - zrel * zrel * 0.0016 * uCurve, zw);
        vH = h; vZ = zrel;
        gl_Position = uVP * vec4(x, vW.y, zrel, 1.0);
      }`, `#version 300 es
      precision highp float;
      uniform float uCell, uHue, uGlow, uCorr;
      uniform vec3 uHorizon;
      in vec3 vW; in float vH; in float vZ;
      out vec4 o;
      ${HUE}
      float gridLine(float g) { float d = abs(fract(g - 0.5) - 0.5) / (fwidth(g) + 1e-5); return 1.0 - min(d, 1.0); }
      void main() {
        float gx = gridLine(vW.x / uCell), gz = gridLine(vW.z / uCell);
        float line = max(gx, gz);
        vec3 neon = mix(hue(uHue), hue(uHue - 0.32), clamp(vH * 0.18, 0.0, 1.0));
        float road = 1.0 - smoothstep(uCorr - 0.3, uCorr + 0.6, abs(vW.x));
        float edge = smoothstep(0.35, 0.0, abs(abs(vW.x) - uCorr));
        vec3 base = mix(vec3(0.03, 0.01, 0.07), vec3(0.09, 0.02, 0.16), clamp(vH * 0.2, 0.0, 1.0));
        vec3 col = base + neon * line * uGlow * (0.8 + vH * 0.12);
        col += hue(uHue - 0.32) * edge * uGlow * 0.7;
        float center = smoothstep(0.08, 0.0, abs(vW.x)) * step(0.5, fract(vW.z / 3.0));
        col += vec3(1.0, 0.9, 0.5) * center * road * 0.5;
        float fog = 1.0 - exp(-pow(max(vZ, 0.0) / 78.0, 1.7));
        col = mix(col, uHorizon, clamp(fog, 0.0, 1.0));
        o = vec4(col, 1.0);
      }`);
    const sky = CORE.createFullscreen(stage, `
      uniform float uHy, uSx, uSun, uHue, uStars;
      ${HUE}
      float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      void main() {
        vec2 uv = (gl_FragCoord.xy * 2.0 - uRes) / uRes.y;
        float asp = uRes.x / uRes.y;
        float y = uv.y - uHy;
        vec3 hz = mix(hue(uHue - 0.32), vec3(1.0, 0.45, 0.3), 0.6);
        vec3 top = vec3(0.025, 0.01, 0.1);
        vec3 col = mix(hz * 0.9, top, smoothstep(0.0, 1.2, y));
        col = mix(top * 0.6, col, smoothstep(-0.3, 0.0, y));
        /* estrelas */
        vec2 sp = uv * 22.0, id = floor(sp), f = fract(sp) - 0.5;
        float h = hash(id);
        float s = smoothstep(0.1, 0.0, length(f - (vec2(hash(id + 3.3), hash(id + 7.7)) - 0.5) * 0.6)) * step(0.93, h);
        col += s * uStars * smoothstep(0.15, 0.6, y) * (0.5 + 0.5 * sin(uTime * 2.0 + h * 40.0));
        /* sol */
        vec2 sc = vec2(uSx, uHy + uSun * 0.72);
        vec2 d = uv - sc;
        float r = length(d);
        float disc = smoothstep(uSun, uSun - 0.006, r);
        float t = clamp((d.y / uSun) * 0.5 + 0.5, 0.0, 1.0);
        vec3 sunC = mix(vec3(1.0, 0.2, 0.55), vec3(1.0, 0.92, 0.35), pow(t, 0.8));
        float bars = step(0.5, fract(d.y * 14.0 / (uSun * 2.0) * 2.0 + 0.0));
        float cutMask = d.y < 0.0 ? mix(1.0, bars, clamp(-d.y / uSun * 1.25, 0.0, 1.0)) : 1.0;
        col += hz * exp(-r * 2.2 / uSun) * 0.55;
        col = mix(col, sunC, disc * cutMask);
        /* faixa de horizonte */
        col += hz * exp(-abs(y) * 30.0) * 0.5;
        outColor = vec4(col, 1.0);
      }`);

    const vao = gl.createVertexArray();
    let yaw = 0, pitch = 0;
    stage.onFrame((t, dt) => {
      const p = stage.pointer;
      const ty = (p.inside ? p.nx * 0.5 : Math.sin(t * 0.25) * 0.12), tp = (p.inside ? p.ny * 0.1 : 0);
      const s = 1 - Math.exp(-dt * 3);
      yaw += (ty - yaw) * s; pitch += (tp - pitch) * s;
      const camH = P.camH + Math.sin(t * 0.6) * 0.04;
      const proj = CORE.mat4.perspective(1.0, stage.pw / stage.ph, 0.1, 400);
      const view = CORE.mat4.lookAt([0, camH, 0], [Math.sin(yaw) * 10, camH - 1.1 + pitch * 8, 10 * Math.cos(yaw)], [0, 1, 0]);
      const vp = CORE.mat4.multiply(proj, view);
      /* horizonte na tela: projeta um ponto muito distante, na altura do plano */
      const px = 0, py = 0, pz = 380;
      const cx = vp[0] * px + vp[4] * py + vp[8] * pz + vp[12], cy = vp[1] * px + vp[5] * py + vp[9] * pz + vp[13], cw = vp[3] * px + vp[7] * py + vp[11] * pz + vp[15];
      const hy = cy / cw, sx = (cx / cw) * (stage.pw / stage.ph);
      gl.disable(gl.DEPTH_TEST);
      sky.draw((u) => { u.set('uHy', hy); u.set('uSx', sx); u.set('uSun', P.sun * 0.55); u.set('uHue', P.hue); u.set('uStars', P.stars); });
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      mesh.use();
      mesh.set('uVP', vp); mesh.set('uOff', t * P.speed * 4); mesh.set('uAmp', P.amp); mesh.set('uCorr', P.corr); mesh.set('uCurve', P.curve);
      mesh.set('uCell', P.cell); mesh.set('uHue', P.hue); mesh.set('uGlow', P.glow);
      /* cor da neblina ≈ cor do horizonte do céu */
      const hzc = (function () { const h = P.hue - 0.32, f = (n) => Math.min(1, Math.max(0, Math.abs(((h + n) % 1 + 1) % 1 * 6 - 3) - 1)); const c = [f(0), f(0.6667), f(0.3333)]; return [c[0] * 0.4 + 0.6 * 1.0, c[1] * 0.4 + 0.6 * 0.45, c[2] * 0.4 + 0.6 * 0.3].map((v) => v * 0.9); })();
      mesh.set('uHorizon', hzc);
      gl.bindVertexArray(vao);
      gl.drawArrays(gl.TRIANGLES, 0, COLS * ROWS * 6);
      gl.bindVertexArray(null);
      gl.disable(gl.DEPTH_TEST);
    });
    stage.onDestroy(() => { mesh.destroy(); sky.destroy(); gl.deleteVertexArray(vao); });
  },
});

/* ---------------------------------------------------------------- 22 */
LAB.register({
  id: 'instanced-grid',
  title: 'Grade de Cubos Instanciados',
  category: '3d',
  difficulty: 3,
  perf: 'moderado',
  tech: ['WebGL2', 'drawArraysInstanced', 'gl_InstanceID', 'Iluminação difusa'],
  tags: ['instanciamento', 'cubos', 'ondas', 'barras', 'grade', 'equalizador', '3d', 'mosaico'],
  summary: 'Até 20 mil cubos desenhados em uma única chamada de draw: o shader decide posição, altura e cor de cada um pelo gl_InstanceID. Quatro campos (ondas, ruído, espiral, equalizador) e um raio que segue o ponteiro no plano.',
  how: [
    'drawArraysInstanced(TRIANGLES, 0, 36, N²) repete os 36 vértices de um cubo N² vezes; gl_InstanceID vira (x, z) da grade com resto e divisão inteira.',
    'Os 6 rostos do cubo são calculados em código: normal n, tangente t e bitangente n×t geram os 4 cantos — nenhum atributo é enviado.',
    'A altura é uma função f(x, z, t) avaliada por instância; mudar de campo é só trocar a fórmula — a GPU recalcula 20 mil alturas por quadro sem esforço.',
    'O ponteiro vira um raio de câmera interceptado com o plano y = 0 (matemática de 3 linhas); a posição entra como fonte de onda no shader.',
  ],
  stage: { type: 'webgl', maxDpr: 1.5, depth: true, antialias: true },
  poster: { frames: 2, dt: 1 / 30, t: 4 },
  params: [
    { key: 'mode', label: 'Campo', type: 'select', value: 'ripple', options: [
      { value: 'ripple', label: 'Ondas concêntricas' }, { value: 'noise', label: 'Dunas (ruído)' },
      { value: 'spiral', label: 'Espiral' }, { value: 'eq', label: 'Equalizador' }] },
    { key: 'n', label: 'Grade (N × N)', type: 'range', min: 8, max: 140, step: 2, value: 56 },
    { key: 'amp', label: 'Altura', type: 'range', min: 0.2, max: 5, step: 0.05, value: 2 },
    { key: 'freq', label: 'Frequência', type: 'range', min: 0.2, max: 3, step: 0.02, value: 1 },
    { key: 'speed', label: 'Velocidade', type: 'range', min: 0, max: 3, step: 0.05, value: 1 },
    { key: 'gap', label: 'Espaço entre cubos', type: 'range', min: 0, max: 0.7, step: 0.01, value: 0.12 },
    { key: 'ptr', label: 'Força do ponteiro', type: 'range', min: 0, max: 5, step: 0.1, value: 2 },
    { key: 'hue', label: 'Matiz', type: 'range', min: 0, max: 1, step: 0.005, value: 0.58 },
    { key: 'rotate', label: 'Rotação da câmera', type: 'range', min: 0, max: 1, step: 0.01, value: 0.12 },
    { key: 'dist', label: 'Distância da câmera', type: 'range', min: 8, max: 40, step: 0.2, value: 21 },
  ],
  run: function run(stage, P, CORE) {
    const gl = stage.gl;
    const EXTENT = 18;
    const prog = CORE.createProgram(gl, `#version 300 es
      precision highp float;
      uniform mat4 uVP; uniform float uTime, uAmp, uFreq, uGap, uPtrK, uCell;
      uniform int uN, uMode; uniform vec2 uPtr;
      out vec3 vN; out float vH; out vec2 vUV; out vec3 vW;
      const ivec2 K[6] = ivec2[6](ivec2(0,0), ivec2(1,0), ivec2(1,1), ivec2(0,0), ivec2(1,1), ivec2(0,1));
      const vec3 NRM[6] = vec3[6](vec3(1,0,0), vec3(-1,0,0), vec3(0,1,0), vec3(0,-1,0), vec3(0,0,1), vec3(0,0,-1));
      float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float vn(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      float field(vec2 g, ivec2 id) {
        float r = length(g), t = uTime;
        float w;
        if (uMode == 0) w = 0.5 + 0.5 * sin(r * uFreq * 1.4 - t * 2.4) * exp(-r * 0.07);
        else if (uMode == 1) w = vn(g * 0.16 * uFreq + vec2(t * 0.15, -t * 0.1)) * 0.75 + vn(g * 0.4 * uFreq - t * 0.2) * 0.25;
        else if (uMode == 2) w = 0.5 + 0.5 * sin(atan(g.y, g.x) * 3.0 + r * uFreq * 0.6 - t * 2.0);
        else {
          float c = hash(vec2(float(id.x), 3.0));
          float tt = t * (0.5 + c) * uFreq + c * 30.0;
          w = pow(0.5 + 0.5 * sin(tt) * sin(tt * 0.37 + float(id.y) * 0.08) , 1.5);
          w *= exp(-abs(float(id.y) - float(uN) * 0.5) / (float(uN) * 0.45));
        }
        float pd = length(g - uPtr);
        w += uPtrK * 0.25 * sin(pd * 2.2 - t * 5.0) * exp(-pd * 0.35);
        return clamp(w, 0.0, 2.2);
      }
      void main() {
        int face = gl_VertexID / 6, c = gl_VertexID % 6;
        vec2 cu = vec2(K[c]);
        vec3 n = NRM[face];
        vec3 tg = abs(n.y) > 0.5 ? vec3(1, 0, 0) : vec3(0, 1, 0);
        vec3 bt = cross(n, tg);
        vec3 lp = n * 0.5 + (cu.x - 0.5) * tg + (cu.y - 0.5) * bt;
        int ix = gl_InstanceID % uN, iz = gl_InstanceID / uN;
        vec2 g = (vec2(float(ix), float(iz)) - float(uN - 1) * 0.5) * uCell;
        float w = field(g, ivec2(ix, iz));
        float hgt = 0.12 + w * uAmp;
        vec3 pos = vec3(g.x + lp.x * uCell * (1.0 - uGap), (lp.y + 0.5) * hgt, g.y + lp.z * uCell * (1.0 - uGap));
        vN = n; vH = w; vUV = (face >= 4 ? lp.xy : face >= 2 ? lp.xz : lp.zy); vW = pos;
        gl_Position = uVP * vec4(pos, 1.0);
      }`, `#version 300 es
      precision highp float;
      uniform float uHue; uniform vec3 uEye, uLight;
      in vec3 vN; in float vH; in vec2 vUV; in vec3 vW;
      out vec4 o;
      void main() {
        vec3 n = normalize(vN);
        float dif = max(dot(n, normalize(uLight)), 0.0) * 0.7 + 0.3;
        float top = n.y > 0.5 ? 1.0 : 0.0;
        vec3 base = 0.5 + 0.5 * cos(6.28318 * (vec3(0.0, 0.18, 0.36) + uHue + vH * 0.22));
        vec3 col = base * dif * (0.35 + 0.65 * smoothstep(0.0, 1.4, vH + top * 0.3));
        col += base * top * smoothstep(0.5, 1.6, vH) * 0.55;
        float e = smoothstep(0.43, 0.5, max(abs(vUV.x), abs(vUV.y)));
        col *= 1.0 - e * 0.55;
        vec3 V = normalize(uEye - vW);
        col += pow(1.0 - max(dot(n, V), 0.0), 3.0) * base * 0.18;
        float d = length(vW - uEye);
        col = mix(col, vec3(0.012, 0.014, 0.03), 1.0 - exp(-d * d * 0.00045));
        o = vec4(pow(col, vec3(0.95)), 1.0);
      }`);
    const vao = gl.createVertexArray();
    const orbit = CORE.createOrbit(stage, { yaw: 0.7, pitch: 0.62, dist: P.dist, minPitch: 0.08, maxPitch: 1.45 });
    const MODES = { ripple: 0, noise: 1, spiral: 2, eq: 3 };
    let ptrX = 0, ptrZ = 0;

    stage.onFrame((t, dt) => {
      orbit.auto = P.rotate; orbit.dist = P.dist; orbit.update(dt);
      const eye = orbit.eye([0, 0.4, 0]);
      const fovy = 0.8, asp = stage.pw / stage.ph;
      const proj = CORE.mat4.perspective(fovy, asp, 0.5, 200);
      const view = CORE.mat4.lookAt(eye, [0, 0.4, 0], [0, 1, 0]);
      /* raio do ponteiro → plano y = 0 */
      let f = [-eye[0], 0.4 - eye[1], -eye[2]];
      const fl = Math.hypot(f[0], f[1], f[2]); f = f.map((v) => v / fl);
      let r = [-f[2], 0, f[0]]; const rl = Math.hypot(r[0], r[2]) || 1; r = [r[0] / rl, 0, r[2] / rl];
      const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
      const th = Math.tan(fovy / 2), ptr = stage.pointer;
      const dx = ptr.nx * th * asp, dy = ptr.ny * th;
      const ray = [f[0] + r[0] * dx + u[0] * dy, f[1] + r[1] * dx + u[1] * dy, f[2] + r[2] * dx + u[2] * dy];
      let hx = 1e4, hz = 1e4;
      if (ptr.inside && ray[1] < -0.01) { const s = -eye[1] / ray[1]; hx = eye[0] + ray[0] * s; hz = eye[2] + ray[2] * s; }
      const k = 1 - Math.exp(-dt * 10);
      if (hx > 1e3) { ptrX = 1e4; ptrZ = 1e4; } else if (ptrX > 1e3) { ptrX = hx; ptrZ = hz; } else { ptrX += (hx - ptrX) * k; ptrZ += (hz - ptrZ) * k; }

      const N = Math.floor(P.n);
      gl.clearColor(0.012, 0.014, 0.03, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      prog.use();
      prog.set('uVP', CORE.mat4.multiply(proj, view));
      prog.set('uTime', t * P.speed); prog.set('uAmp', P.amp); prog.set('uFreq', P.freq); prog.set('uGap', P.gap);
      prog.set('uPtrK', P.ptr); prog.set('uCell', EXTENT / N); prog.seti('uN', N); prog.seti('uMode', MODES[P.mode] || 0);
      prog.set('uPtr', [ptrX, ptrZ]); prog.set('uHue', P.hue); prog.set('uEye', eye); prog.set('uLight', [0.45, 0.85, 0.3]);
      gl.bindVertexArray(vao);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, N * N);
      gl.bindVertexArray(null);
      gl.disable(gl.DEPTH_TEST);
    });
    stage.onDestroy(() => { prog.destroy(); gl.deleteVertexArray(vao); });
  },
});

/* ---------------------------------------------------------------- 23 */
LAB.register({
  id: 'liquid-orb',
  title: 'Esfera de Mercúrio',
  category: '3d',
  difficulty: 4,
  perf: 'moderado',
  tech: ['WebGL2', 'GLSL', 'Displacement', 'Normais por diferenças finitas', 'Env map procedural'],
  tags: ['mercúrio', 'líquido', 'metal', 'esfera', 'reflexo', 'blob', 'iridescente', 'orgânico'],
  summary: 'Uma gota de metal líquido: uma esfera deformada por ruído 3D no vertex shader, com normais recalculadas por diferenças finitas e refletindo um estúdio de luz criado em código. O ponteiro puxa a superfície como se ela fosse elástica.',
  how: [
    'A esfera é gerada de gl_VertexID (longitude × latitude). Cada vértice é empurrado ao longo da direção por ruído 3D que evolui no tempo.',
    'Normais: deslocamos a posição em duas tangentes pequenas, recalculamos a posição deformada e o produto vetorial entrega a normal real da superfície deformada.',
    'Não existe textura de ambiente: env(r) soma um gradiente, softboxes e uma linha de horizonte em função da direção refletida — o que dá o visual de cromo de estúdio.',
    'Iridescência é um filme fino falso: uma paleta cosseno indexada por N·V, misturada por fresnel, como óleo sobre metal.',
  ],
  stage: { type: 'webgl', maxDpr: 1.75, depth: true, antialias: true },
  poster: { frames: 2, dt: 1 / 30, t: 3 },
  params: [
    { key: 'amp', label: 'Deformação', type: 'range', min: 0, max: 0.7, step: 0.01, value: 0.28 },
    { key: 'freq', label: 'Frequência do ruído', type: 'range', min: 0.5, max: 4, step: 0.05, value: 1.5 },
    { key: 'speed', label: 'Velocidade', type: 'range', min: 0, max: 3, step: 0.05, value: 0.7 },
    { key: 'detail', label: 'Malha', type: 'select', value: '160', options: [
      { value: '64', label: 'Baixa (64)' }, { value: '160', label: 'Média (160)' }, { value: '260', label: 'Alta (260)' }] },
    { key: 'tint', label: 'Cor do metal', type: 'color', value: '#d8e6ff' },
    { key: 'irid', label: 'Iridescência', type: 'range', min: 0, max: 1, step: 0.01, value: 0.45 },
    { key: 'rough', label: 'Rugosidade', type: 'range', min: 0, max: 1, step: 0.01, value: 0.08 },
    { key: 'push', label: 'Elasticidade do ponteiro', type: 'range', min: 0, max: 1.5, step: 0.02, value: 0.7 },
    { key: 'hue', label: 'Matiz do fundo', type: 'range', min: 0, max: 1, step: 0.005, value: 0.6 },
    { key: 'rotate', label: 'Rotação', type: 'range', min: 0, max: 1, step: 0.01, value: 0.12 },
  ],
  run: function run(stage, P, CORE) {
    const gl = stage.gl;
    const prog = CORE.createProgram(gl, `#version 300 es
      precision highp float;
      uniform mat4 uVP; uniform float uTime, uAmp, uFreq, uPush, uPtrS;
      uniform int uCols, uRows; uniform vec3 uPtr;
      out vec3 vN; out vec3 vP;
      const ivec2 K[6] = ivec2[6](ivec2(0,0), ivec2(1,0), ivec2(1,1), ivec2(0,0), ivec2(1,1), ivec2(0,1));
      float hash3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float vn3(vec3 x) {
        vec3 i = floor(x), f = fract(x); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
        return mix(mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y),
                   mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y), f.z);
      }
      vec3 surf(vec3 d) {
        float n = vn3(d * uFreq + vec3(0.0, uTime * 0.5, uTime * 0.2)) * 0.7 + vn3(d * uFreq * 2.3 - uTime * 0.35) * 0.3;
        float bump = uPush * uPtrS * exp((dot(d, uPtr) - 1.0) * 9.0);
        return d * (1.0 + (n - 0.5) * 2.0 * uAmp + bump);
      }
      void main() {
        int q = gl_VertexID / 6, c = gl_VertexID % 6;
        ivec2 k = K[c];
        int i = q % uCols, j = q / uCols;
        float th = float(i + k.x) / float(uCols) * 6.2831853;
        float ph = float(j + k.y) / float(uRows) * 3.1415927;
        vec3 d = vec3(sin(ph) * cos(th), cos(ph), sin(ph) * sin(th));
        vec3 t1 = normalize(cross(abs(d.y) > 0.99 ? vec3(1, 0, 0) : vec3(0, 1, 0), d));
        vec3 t2 = cross(d, t1);
        float e = 0.012;
        vec3 p0 = surf(d), p1 = surf(normalize(d + t1 * e)), p2 = surf(normalize(d + t2 * e));
        vec3 n = normalize(cross(p1 - p0, p2 - p0));
        if (dot(n, d) < 0.0) n = -n;
        vN = n; vP = p0;
        gl_Position = uVP * vec4(p0, 1.0);
      }`, `#version 300 es
      precision highp float;
      uniform vec3 uEye, uTint; uniform float uIrid, uRough, uHue, uTime;
      in vec3 vN; in vec3 vP;
      out vec4 o;
      vec3 pal(float t) { return 0.5 + 0.5 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67))); }
      vec3 env(vec3 r) {
        vec3 col = mix(vec3(0.015, 0.02, 0.035), vec3(0.22, 0.28, 0.42), smoothstep(-0.3, 1.0, r.y));
        col += vec3(0.05, 0.03, 0.08) * smoothstep(0.0, -1.0, r.y);
        col += vec3(1.0, 0.96, 0.9) * smoothstep(0.90, 0.95, dot(r, normalize(vec3(0.55, 0.75, 0.35)))) * 3.2;
        col += mix(vec3(0.3, 0.6, 1.0), vec3(1.0, 0.3, 0.7), 0.5 + 0.5 * r.y) * smoothstep(0.86, 0.9, dot(r, normalize(vec3(-0.8, 0.25, 0.55)))) * 2.2;
        col += vec3(1.0, 0.8, 0.55) * smoothstep(0.96, 0.985, dot(r, normalize(vec3(0.1, 0.1, -1.0)))) * 2.0;
        col += vec3(0.8, 0.9, 1.0) * exp(-abs(r.y) * 28.0) * 0.5;
        col += vec3(0.9, 0.9, 1.0) * smoothstep(0.1, 0.0, abs(r.x + 0.2 * r.z - 0.15)) * smoothstep(0.1, 0.7, r.y) * 0.9;
        return col;
      }
      void main() {
        vec3 n = normalize(vN), V = normalize(uEye - vP);
        float nv = max(dot(n, V), 0.0);
        vec3 R = reflect(-V, n);
        vec3 r = normalize(mix(R, n, uRough * 0.6));
        vec3 c = env(r) * uTint;
        float fres = pow(1.0 - nv, 3.0);
        vec3 film = pal(nv * 1.6 + uHue + uTime * 0.03);
        c = mix(c, c * film * 1.8, uIrid * (0.35 + 0.65 * fres));
        c += film * fres * uIrid * 0.35;
        c = c / (1.0 + c * 0.35);
        o = vec4(pow(c, vec3(0.92)), 1.0);
      }`);
    const bg = CORE.createFullscreen(stage, `
      uniform float uHue;
      void main() {
        vec2 uv = gl_FragCoord.xy / uRes; float d = length(uv - vec2(0.5, 0.55));
        vec3 tint = 0.5 + 0.5 * cos(6.28318 * (vec3(0.0, 0.33, 0.67) + uHue));
        vec3 col = vec3(0.01, 0.012, 0.022) + tint * 0.07 * exp(-d * 3.0);
        col += vec3(0.02) * smoothstep(0.35, 0.0, uv.y);
        outColor = vec4(col * (1.0 - d * 0.7), 1.0);
      }`);
    const vao = gl.createVertexArray();
    const orbit = CORE.createOrbit(stage, { yaw: 0.4, pitch: 0.18, dist: 4.4, minPitch: -1.3, maxPitch: 1.3 });
    let pd = [0, 0, 1], ps = 0;
    stage.onFrame((t, dt) => {
      orbit.auto = P.rotate; orbit.update(dt);
      const eye = orbit.eye();
      const asp = stage.pw / stage.ph, fovy = 0.7;
      const proj = CORE.mat4.perspective(fovy, asp, 0.1, 50);
      const view = CORE.mat4.lookAt(eye, [0, 0, 0], [0, 1, 0]);
      /* ponteiro → ponto da esfera mais próximo do raio (ou onda automática) */
      const l = Math.hypot(eye[0], eye[1], eye[2]);
      const f = [-eye[0] / l, -eye[1] / l, -eye[2] / l];
      let r = [-f[2], 0, f[0]]; const rl = Math.hypot(r[0], r[2]) || 1; r = [r[0] / rl, 0, r[2] / rl];
      const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
      const th = Math.tan(fovy / 2), ptr = stage.pointer;
      let nx = ptr.nx, ny = ptr.ny, want = ptr.inside ? 1 : 0;
      if (!ptr.inside) { nx = Math.sin(t * 0.7) * 0.45; ny = Math.cos(t * 0.53) * 0.35; want = 0.55; }
      const ray = [f[0] + r[0] * nx * th * asp + u[0] * ny * th, f[1] + r[1] * nx * th * asp + u[1] * ny * th, f[2] + r[2] * nx * th * asp + u[2] * ny * th];
      const rl2 = Math.hypot(ray[0], ray[1], ray[2]); const rd = ray.map((v) => v / rl2);
      const tt = -(eye[0] * rd[0] + eye[1] * rd[1] + eye[2] * rd[2]);
      const pc = [eye[0] + rd[0] * tt, eye[1] + rd[1] * tt, eye[2] + rd[2] * tt];
      const dist = Math.hypot(pc[0], pc[1], pc[2]) || 1;
      /* ponto de interseção com a esfera unitária, se acertar */
      let tgt = pc.map((v) => v / dist);
      if (dist < 1) { const s = tt - Math.sqrt(1 - dist * dist); tgt = [eye[0] + rd[0] * s, eye[1] + rd[1] * s, eye[2] + rd[2] * s]; }
      const k = 1 - Math.exp(-dt * 8);
      pd = pd.map((v, i) => v + (tgt[i] - v) * k);
      const pl = Math.hypot(pd[0], pd[1], pd[2]) || 1;
      ps += (want * Math.exp(-Math.max(dist - 1.15, 0) * 2.2) - ps) * k;

      const cols = Math.floor(parseInt(P.detail, 10) * 1.5 / 2) * 2, rows = Math.floor(parseInt(P.detail, 10) / 2) * 2;
      gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST);
      bg.draw((p) => p.set('uHue', P.hue));
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      prog.use();
      prog.set('uVP', CORE.mat4.multiply(proj, view)); prog.set('uTime', t * P.speed);
      prog.set('uAmp', P.amp); prog.set('uFreq', P.freq); prog.set('uPush', P.push); prog.set('uPtrS', ps);
      prog.seti('uCols', cols); prog.seti('uRows', rows);
      prog.set('uPtr', [pd[0] / pl, pd[1] / pl, pd[2] / pl]);
      prog.set('uEye', eye); prog.set('uTint', CORE.hex(P.tint)); prog.set('uIrid', P.irid);
      prog.set('uRough', P.rough); prog.set('uHue', P.hue);
      gl.bindVertexArray(vao);
      gl.drawArrays(gl.TRIANGLES, 0, cols * rows * 6);
      gl.bindVertexArray(null);
      gl.disable(gl.DEPTH_TEST);
    });
    stage.onDestroy(() => { prog.destroy(); bg.destroy(); gl.deleteVertexArray(vao); });
  },
});
