/* ==========================================================================
   3D em tempo real — WebGL2 "cru": matrizes, buffers e shaders escritos à mão.
   Sem Three.js: cada demo mostra o pipeline completo e roda offline.
   ========================================================================== */

/* ---------------------------------------------------------------- 11 */
LAB.register({
  id: 'gpu-galaxy',
  title: 'Galáxia na GPU',
  category: '3d',
  difficulty: 4,
  perf: 'intenso',
  tech: ['WebGL2', 'GLSL', 'Vertex shader', 'gl.POINTS', 'Blending aditivo'],
  tags: ['galáxia', 'partículas', 'gpu', 'espiral', 'estrelas', 'sem buffers', '3d'],
  summary: 'Até 400 mil estrelas geradas inteiramente no vertex shader — sem enviar um único vértice da CPU. Braços espirais, rotação diferencial (o centro gira mais rápido) e brilho aditivo. Arraste para orbitar.',
  how: [
    'Zero buffers de vértice: o shader usa gl_VertexID como semente de um hash PCG e deriva posição, cor e tamanho de cada estrela.',
    'Raio com distribuição pow(r, 1,55) concentra estrelas no núcleo; o ângulo soma o braço escolhido e uma torção proporcional ao raio (a espiral).',
    'Rotação diferencial: velocidade angular ~ 1/(raio), como numa galáxia de verdade — a espiral se enrola com o tempo.',
    'Blending aditivo (ONE, ONE) sem depth test: onde as estrelas se sobrepõem a luz soma, formando o núcleo brilhante.',
  ],
  stage: { type: 'webgl', maxDpr: 1.5, adaptive: true, minFps: 40 },
  poster: { frames: 2, dt: 1 / 30, t: 3 },
  params: [
    { key: 'count', label: 'Estrelas', type: 'range', min: 20000, max: 400000, step: 10000, value: 170000 },
    { key: 'arms', label: 'Braços', type: 'range', min: 2, max: 6, step: 1, value: 3 },
    { key: 'twist', label: 'Torção da espiral', type: 'range', min: 0.2, max: 2.6, step: 0.05, value: 1.15 },
    { key: 'radius', label: 'Raio', type: 'range', min: 2, max: 7, step: 0.1, value: 4.6 },
    { key: 'rand', label: 'Dispersão', type: 'range', min: 0, max: 1, step: 0.01, value: 0.34 },
    { key: 'thick', label: 'Espessura do disco', type: 'range', min: 0.05, max: 1, step: 0.01, value: 0.32 },
    { key: 'size', label: 'Tamanho das estrelas', type: 'range', min: 0.5, max: 6, step: 0.1, value: 2.3 },
    { key: 'bright', label: 'Brilho', type: 'range', min: 0.2, max: 3, step: 0.05, value: 1 },
    { key: 'speed', label: 'Rotação das estrelas', type: 'range', min: 0, max: 3, step: 0.05, value: 1 },
    { key: 'rotate', label: 'Rotação da câmera', type: 'range', min: 0, max: 1, step: 0.01, value: 0.1 },
    { key: 'dist', label: 'Distância da câmera', type: 'range', min: 2.5, max: 14, step: 0.1, value: 5.6 },
    { key: 'inner', label: 'Cor do núcleo', type: 'color', value: '#ffb27a' },
    { key: 'outer', label: 'Cor das bordas', type: 'color', value: '#4f7dff' },
  ],
  run: function run(stage, P, CORE) {
    const gl = stage.gl;
    const prog = CORE.createProgram(gl, `#version 300 es
      precision highp float;
      uniform mat4 uVP;
      uniform float uTime, uSize, uRadius, uTwist, uRand, uThick, uArms, uSpeed, uScale, uBright;
      uniform vec3 uInner, uOuter;
      out vec3 vCol;

      uint pcg(uint v) { uint s = v * 747796405u + 2891336453u; uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
      float rnd(uint seed) { return float(pcg(seed)) / 4294967295.0; }

      void main() {
        uint id = uint(gl_VertexID);
        float r1 = rnd(id * 9u + 0u), r2 = rnd(id * 9u + 1u);
        float rad = pow(r1, 1.55) * uRadius;
        float arm = floor(r2 * uArms) / uArms * 6.28318;
        float omega = uSpeed / (0.35 + rad * 0.55);
        float ang = arm + rad * uTwist + uTime * omega * 0.35;

        float sx = rnd(id * 9u + 5u) < 0.5 ? 1.0 : -1.0;
        float sy = rnd(id * 9u + 6u) < 0.5 ? 1.0 : -1.0;
        float sz = rnd(id * 9u + 7u) < 0.5 ? 1.0 : -1.0;
        vec3 off = vec3(pow(rnd(id * 9u + 2u), 3.0) * sx,
                        pow(rnd(id * 9u + 3u), 3.0) * sy * uThick,
                        pow(rnd(id * 9u + 4u), 3.0) * sz) * uRand * (0.35 + rad);
        vec3 pos = vec3(cos(ang) * rad, 0.0, sin(ang) * rad) + off;

        vec4 clip = uVP * vec4(pos, 1.0);
        gl_Position = clip;
        float k = rnd(id * 9u + 8u);
        gl_PointSize = clamp(uSize * (0.4 + 1.3 * k) * uScale / clip.w * 0.012, 1.0, 24.0);
        vCol = mix(uInner, uOuter, clamp(rad / uRadius, 0.0, 1.0)) * (0.5 + k) * uBright;
      }`, `#version 300 es
      precision highp float;
      in vec3 vCol;
      out vec4 o;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = pow(smoothstep(0.5, 0.0, d), 2.2);
        o = vec4(vCol * a * 0.55, a);
      }`);
    const vao = gl.createVertexArray();
    const orbit = CORE.createOrbit(stage, { yaw: 0.4, pitch: 0.55, dist: P.dist, minPitch: -1.5, maxPitch: 1.5 });

    stage.onFrame((t, dt) => {
      orbit.auto = P.rotate; orbit.dist = P.dist; orbit.update(dt);
      const proj = CORE.mat4.perspective(0.9, stage.pw / stage.ph, 0.1, 100);
      const view = CORE.mat4.lookAt(orbit.eye(), [0, 0, 0], [0, 1, 0]);
      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      gl.clearColor(0.012, 0.014, 0.028, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      prog.use();
      prog.set('uVP', CORE.mat4.multiply(proj, view));
      prog.set('uTime', t); prog.set('uSize', P.size); prog.set('uRadius', P.radius); prog.set('uTwist', P.twist);
      prog.set('uRand', P.rand); prog.set('uThick', P.thick); prog.set('uArms', P.arms); prog.set('uSpeed', P.speed);
      prog.set('uScale', stage.ph * 0.5 / Math.tan(0.45)); prog.set('uBright', P.bright);
      prog.set('uInner', CORE.hex(P.inner)); prog.set('uOuter', CORE.hex(P.outer));
      gl.bindVertexArray(vao);
      gl.drawArrays(gl.POINTS, 0, Math.floor(P.count));
      gl.disable(gl.BLEND);
    });
    stage.onDestroy(() => { prog.destroy(); gl.deleteVertexArray(vao); });
  },
});

/* ---------------------------------------------------------------- 12 */
LAB.register({
  id: 'iridescent-knot',
  title: 'Nó Toroidal Iridescente',
  category: '3d',
  difficulty: 4,
  perf: 'moderado',
  tech: ['WebGL2', 'GLSL', 'Geometria paramétrica', 'Fresnel', 'Iridescência'],
  tags: ['malha', 'toro', 'nó', 'iridescência', 'fresnel', 'pbr', 'geometria procedural'],
  summary: 'Uma malha 3D gerada por código: um nó toroidal (p,q) varrido por um tubo com quadro de referência, sombreado com Fresnel, reflexo de estúdio e filme fino iridescente. Mude p e q para criar novos nós; a luz segue o ponteiro.',
  how: [
    'A curva (p,q) é amostrada em 280 segmentos; em cada um construímos um quadro T-N-B e giramos um círculo para formar o tubo — com normais exatas.',
    'A malha é interleaved (posição, normal, uv) em um único buffer + índices Uint16, e regenerada só quando p, q ou o raio mudam.',
    'O fragment shader mistura difuso, reflexo de um ambiente procedural (sem textura de cubemap) e uma paleta cosseno dependente do ângulo de visão: o efeito de bolha de sabão.',
    'Padrões (grade e listras) saem do uv + fwidth(): linhas com 1px de espessura independentes da distância.',
  ],
  stage: { type: 'webgl', maxDpr: 1.75, antialias: true, depth: true },
  poster: { frames: 3, dt: 1 / 30, t: 2 },
  params: [
    { key: 'p', label: 'p (voltas no eixo)', type: 'range', min: 1, max: 8, step: 1, value: 2 },
    { key: 'q', label: 'q (voltas no tubo)', type: 'range', min: 1, max: 9, step: 1, value: 3 },
    { key: 'tube', label: 'Espessura do tubo', type: 'range', min: 0.08, max: 0.5, step: 0.01, value: 0.27 },
    { key: 'pulse', label: 'Ondulação', type: 'range', min: 0, max: 0.14, step: 0.002, value: 0.03 },
    { key: 'waves', label: 'Nº de ondas', type: 'range', min: 1, max: 14, step: 1, value: 6 },
    { key: 'irid', label: 'Iridescência', type: 'range', min: 0, max: 1, step: 0.01, value: 0.9 },
    { key: 'hue', label: 'Matiz', type: 'range', min: 0, max: 1, step: 0.005, value: 0.62 },
    { key: 'pattern', label: 'Padrão', type: 'select', value: 'smooth', options: [
      { value: 'smooth', label: 'Liso' }, { value: 'grid', label: 'Grade' }, { value: 'stripes', label: 'Listras' }] },
    { key: 'rotate', label: 'Rotação automática', type: 'range', min: 0, max: 2, step: 0.02, value: 0.4 },
    { key: 'dist', label: 'Distância da câmera', type: 'range', min: 3, max: 10, step: 0.1, value: 5.2 },
  ],
  run: function run(stage, P, CORE) {
    const gl = stage.gl;
    const ENV = `
      vec3 env(vec3 rd) {
        vec3 c = mix(vec3(0.01, 0.012, 0.02), vec3(0.08, 0.1, 0.18), smoothstep(-0.3, 0.9, rd.y));
        c += vec3(1.0, 0.93, 0.85) * 2.4 * smoothstep(0.92, 0.99, dot(rd, normalize(vec3(0.5, 0.8, 0.4))));
        c += vec3(0.35, 0.6, 1.0) * 1.8 * smoothstep(0.88, 0.985, dot(rd, normalize(vec3(-0.8, 0.3, -0.4))));
        c += vec3(1.0, 0.35, 0.7) * 1.0 * smoothstep(0.9, 0.99, dot(rd, normalize(vec3(0.2, -0.2, -0.9))));
        return c;
      }`;
    const mesh = CORE.createProgram(gl, `#version 300 es
      precision highp float;
      layout(location = 0) in vec3 aPos; layout(location = 1) in vec3 aNor; layout(location = 2) in vec2 aUv;
      uniform mat4 uVP; uniform float uTime, uPulse, uWaves;
      out vec3 vN, vP; out vec2 vUv;
      void main() {
        float d = sin(uTime * 2.0 + aUv.x * 6.28318 * uWaves) * uPulse;
        vec3 p = aPos + aNor * d;
        vN = aNor; vP = p; vUv = aUv;
        gl_Position = uVP * vec4(p, 1.0);
      }`, `#version 300 es
      precision highp float;
      uniform vec3 uEye, uLight; uniform float uHue, uIrid; uniform int uPat;
      in vec3 vN, vP; in vec2 vUv;
      out vec4 o;
      ${ENV}
      void main() {
        vec3 n = normalize(vN), v = normalize(uEye - vP);
        if (dot(n, v) < 0.0) n = -n;
        float ndv = max(dot(n, v), 0.0), fre = pow(1.0 - ndv, 3.0);
        vec3 irid = 0.5 + 0.5 * cos(6.28318 * (ndv * 1.4 + vUv.x * 2.0 + vec3(0.0, 0.33, 0.67) + uHue));
        vec3 L = normalize(uLight), r = reflect(-v, n);
        vec3 tint = mix(vec3(0.9), irid, uIrid);
        vec3 col = mix(vec3(0.05), irid, uIrid) * (0.18 + 0.85 * max(dot(n, L), 0.0));
        col += env(r) * (0.3 + 0.9 * fre) * tint;
        col += pow(max(dot(r, L), 0.0), 70.0);
        if (uPat == 1) {
          vec2 g = vUv * vec2(120.0, 14.0);
          vec2 a = abs(fract(g - 0.5) - 0.5) / max(fwidth(g), vec2(1e-4));
          float line = 1.0 - min(min(a.x, a.y), 1.0);
          col = mix(col * 0.28, vec3(1.0) * tint + 0.2, line);
        } else if (uPat == 2) {
          float s = smoothstep(0.32, 0.5, abs(fract(vUv.x * 36.0) - 0.5));
          col = mix(col, col * 0.1, s);
        }
        col = 1.0 - exp(-col * 1.3);
        o = vec4(pow(col, vec3(1.0 / 2.2)), 1.0);
      }`);
    const bg = CORE.createFullscreen(stage, `
      uniform float uHue;
      void main() {
        vec2 uv = gl_FragCoord.xy / uRes; float d = length(uv - 0.5);
        vec3 tint = 0.5 + 0.5 * cos(6.28318 * (vec3(0.0, 0.33, 0.67) + uHue));
        vec3 col = vec3(0.012, 0.014, 0.024) + tint * 0.05 * exp(-d * 3.5);
        outColor = vec4(col * (1.0 - d * 0.8), 1.0);
      }`);

    const vao = gl.createVertexArray(), vbo = gl.createBuffer(), ibo = gl.createBuffer();
    let nIdx = 0;
    function build() {
      const p = Math.round(P.p), q = Math.round(P.q), T = 280, Rr = 28, tube = P.tube;
      const curve = (u, o) => {
        const cu = Math.cos(u), su = Math.sin(u), qa = (q / p) * u, cs = Math.cos(qa);
        o[0] = (2 + cs) * 0.5 * cu; o[1] = (2 + cs) * 0.5 * su; o[2] = Math.sin(qa) * 0.5;
      };
      const verts = new Float32Array((T + 1) * (Rr + 1) * 8);
      const P1 = [0, 0, 0], P2 = [0, 0, 0];
      let k = 0;
      for (let i = 0; i <= T; i++) {
        const u = (i / T) * p * Math.PI * 2;
        curve(u, P1); curve(u + 0.01, P2);
        let tx = P2[0] - P1[0], ty = P2[1] - P1[1], tz = P2[2] - P1[2];
        let nx = P2[0] + P1[0], ny = P2[1] + P1[1], nz = P2[2] + P1[2];
        let bx = ty * nz - tz * ny, by = tz * nx - tx * nz, bz = tx * ny - ty * nx;
        nx = by * tz - bz * ty; ny = bz * tx - bx * tz; nz = bx * ty - by * tx;
        let l = Math.hypot(bx, by, bz) || 1; bx /= l; by /= l; bz /= l;
        l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
        for (let j = 0; j <= Rr; j++) {
          const v = (j / Rr) * Math.PI * 2, cx = -tube * Math.cos(v), cy = tube * Math.sin(v);
          const x = P1[0] + cx * nx + cy * bx, y = P1[1] + cx * ny + cy * by, z = P1[2] + cx * nz + cy * bz;
          let ax = x - P1[0], ay = y - P1[1], az = z - P1[2]; l = Math.hypot(ax, ay, az) || 1;
          verts[k++] = x; verts[k++] = y; verts[k++] = z;
          verts[k++] = ax / l; verts[k++] = ay / l; verts[k++] = az / l;
          verts[k++] = i / T; verts[k++] = j / Rr;
        }
      }
      const idx = new Uint16Array(T * Rr * 6);
      let m = 0;
      for (let i = 1; i <= T; i++) for (let j = 1; j <= Rr; j++) {
        const a = (Rr + 1) * (i - 1) + (j - 1), b = (Rr + 1) * i + (j - 1), c = (Rr + 1) * i + j, d = (Rr + 1) * (i - 1) + j;
        idx[m++] = a; idx[m++] = b; idx[m++] = d; idx[m++] = b; idx[m++] = c; idx[m++] = d;
      }
      nIdx = idx.length;
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 32, 12);
      gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 32, 24);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
      gl.bindVertexArray(null);
    }
    build();
    stage.watch(['p', 'q', 'tube'], build);

    const orbit = CORE.createOrbit(stage, { yaw: 0.7, pitch: 0.35, dist: P.dist, minPitch: -1.5, maxPitch: 1.5 });
    stage.onFrame((t, dt) => {
      orbit.auto = P.rotate; orbit.dist = P.dist; orbit.update(dt);
      const eye = orbit.eye();
      const proj = CORE.mat4.perspective(0.78, stage.pw / stage.ph, 0.1, 50);
      const view = CORE.mat4.lookAt(eye, [0, 0, 0], [0, 1, 0]);
      /* luz relativa à câmera: acompanha o ponteiro */
      const el = Math.hypot(eye[0], eye[1], eye[2]) || 1, ed = [eye[0] / el, eye[1] / el, eye[2] / el];
      const rx = Math.cos(orbit.yaw), rz = -Math.sin(orbit.yaw), lx = stage.pointer.nx * 1.4, ly = stage.pointer.ny * 1.2 + 0.5;
      const light = [ed[0] + rx * lx, ed[1] + ly, ed[2] + rz * lx];

      gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST);
      bg.draw((u) => u.set('uHue', P.hue));
      gl.enable(gl.DEPTH_TEST);
      mesh.use();
      mesh.set('uVP', CORE.mat4.multiply(proj, view)); mesh.set('uTime', t);
      mesh.set('uPulse', P.pulse); mesh.set('uWaves', P.waves); mesh.set('uEye', eye); mesh.set('uLight', light);
      mesh.set('uHue', P.hue); mesh.set('uIrid', P.irid);
      mesh.seti('uPat', P.pattern === 'grid' ? 1 : P.pattern === 'stripes' ? 2 : 0);
      gl.bindVertexArray(vao);
      gl.drawElements(gl.TRIANGLES, nIdx, gl.UNSIGNED_SHORT, 0);
      gl.bindVertexArray(null);
      gl.disable(gl.DEPTH_TEST);
    });
    stage.onDestroy(() => { mesh.destroy(); bg.destroy(); gl.deleteVertexArray(vao); gl.deleteBuffer(vbo); gl.deleteBuffer(ibo); });
  },
});
