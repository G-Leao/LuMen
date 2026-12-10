/* ==========================================================================
   Shaders & GLSL (volume 2) — simulação de fluidos, relatividade, auroras,
   padrões procedurais e ondas na GPU. WebGL2 / GLSL ES 3.00.
   ========================================================================== */

/* ---------------------------------------------------------------- 16 */
LAB.register({
  id: 'fluid-sim',
  title: 'Fluido Interativo',
  category: 'shaders',
  difficulty: 5,
  perf: 'intenso',
  tech: ['WebGL2', 'Navier–Stokes', 'Ping-pong FBO', 'RGBA16F', 'Projeção de pressão'],
  tags: ['fluido', 'navier-stokes', 'tinta', 'simulação', 'vorticidade', 'gpu', 'fbo'],
  summary: 'Dinâmica de fluidos incompressível rodando inteira na GPU: velocidade, pressão e tinta vivem em texturas. Arraste para injetar tinta e força; sem tocar, três emissores desenham turbilhões sozinhos.',
  how: [
    'Advecção semi-lagrangiana: cada pixel pergunta "de onde eu vim?" voltando no campo de velocidade — estável com qualquer passo de tempo.',
    'Para o fluido ser incompressível calculamos a divergência, resolvemos a pressão com iterações de Jacobi e subtraímos o gradiente da pressão da velocidade.',
    'Confinamento de vorticidade devolve os pequenos redemoinhos que a difusão numérica apaga — é o que dá o aspecto de tinta em água.',
    'Dois pares de texturas (ping-pong) alternam leitura e escrita; a tinta tem resolução maior que a velocidade, onde detalhe é barato.',
  ],
  stage: { type: 'webgl', maxDpr: 1.5, adaptive: false },
  poster: { frames: 140, dt: 1 / 30 },
  params: [
    { key: 'simRes', label: 'Resolução da velocidade', type: 'select', value: '128', options: [
      { value: '96', label: '96 (rápido)' }, { value: '128', label: '128' }, { value: '192', label: '192 (detalhado)' }] },
    { key: 'dyeRes', label: 'Resolução da tinta', type: 'select', value: '512', options: [
      { value: '256', label: '256' }, { value: '512', label: '512' }, { value: '768', label: '768 (nítido)' }] },
    { key: 'iters', label: 'Iterações de pressão', type: 'range', min: 4, max: 40, step: 1, value: 18 },
    { key: 'curl', label: 'Vorticidade', type: 'range', min: 0, max: 50, step: 1, value: 24 },
    { key: 'velDiss', label: 'Atrito da velocidade', type: 'range', min: 0, max: 3, step: 0.05, value: 0.35 },
    { key: 'dyeDiss', label: 'Esmaecer da tinta', type: 'range', min: 0, max: 3, step: 0.05, value: 0.7 },
    { key: 'radius', label: 'Raio do pincel', type: 'range', min: 0.05, max: 1, step: 0.01, value: 0.25 },
    { key: 'force', label: 'Força', type: 'range', min: 0, max: 20, step: 0.2, value: 7 },
    { key: 'auto', label: 'Emissores automáticos', type: 'toggle', value: true },
    { key: 'hue', label: 'Matiz base', type: 'range', min: 0, max: 1, step: 0.005, value: 0.55 },
    { key: 'rainbow', label: 'Variação de cor', type: 'range', min: 0, max: 1, step: 0.01, value: 0.45 },
  ],
  run: function run(stage, P, CORE) {
    const gl = stage.gl;
    if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('Esta GPU não suporta texturas float renderizáveis (EXT_color_buffer_float).');

    const C = 'uniform sampler2D uSrc, uVel, uPrs, uDiv, uCrl; uniform vec2 uTexel, uSimTexel; uniform float uDt, uDiss;\n';
    const mk = (src) => CORE.createFullscreen(stage, C + src);
    const advect = mk(`void main(){
      vec2 uv = gl_FragCoord.xy * uTexel;
      vec2 p = uv - uDt * texture(uVel, uv).xy * uSimTexel;
      outColor = texture(uSrc, p) / (1.0 + uDiss * uDt);
    }`);
    const splat = mk(`uniform vec2 uPt; uniform vec3 uCol; uniform float uR, uAsp;
      void main(){
        vec2 uv = gl_FragCoord.xy * uTexel, d = uv - uPt; d.x *= uAsp;
        outColor = texture(uSrc, uv) + vec4(uCol * exp(-dot(d, d) / uR), 0.0);
      }`);
    const curlP = mk(`void main(){
      vec2 uv = gl_FragCoord.xy * uTexel;
      float L = texture(uVel, uv - vec2(uTexel.x, 0)).y, R = texture(uVel, uv + vec2(uTexel.x, 0)).y;
      float B = texture(uVel, uv - vec2(0, uTexel.y)).x, T = texture(uVel, uv + vec2(0, uTexel.y)).x;
      outColor = vec4(0.5 * (R - L - T + B), 0, 0, 1);
    }`);
    const vort = mk(`uniform float uCurl;
      void main(){
        vec2 uv = gl_FragCoord.xy * uTexel;
        float L = texture(uCrl, uv - vec2(uTexel.x, 0)).x, R = texture(uCrl, uv + vec2(uTexel.x, 0)).x;
        float B = texture(uCrl, uv - vec2(0, uTexel.y)).x, T = texture(uCrl, uv + vec2(0, uTexel.y)).x;
        float c = texture(uCrl, uv).x;
        vec2 f = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
        f /= length(f) + 1e-4; f *= uCurl * c; f.y = -f.y;
        vec2 v = texture(uVel, uv).xy + f * uDt;
        outColor = vec4(clamp(v, -1000.0, 1000.0), 0, 1);
      }`);
    const diverge = mk(`void main(){
      vec2 uv = gl_FragCoord.xy * uTexel;
      float L = texture(uVel, uv - vec2(uTexel.x, 0)).x, R = texture(uVel, uv + vec2(uTexel.x, 0)).x;
      float B = texture(uVel, uv - vec2(0, uTexel.y)).y, T = texture(uVel, uv + vec2(0, uTexel.y)).y;
      vec2 c = texture(uVel, uv).xy;
      if (uv.x - uTexel.x < 0.0) L = -c.x; if (uv.x + uTexel.x > 1.0) R = -c.x;
      if (uv.y - uTexel.y < 0.0) B = -c.y; if (uv.y + uTexel.y > 1.0) T = -c.y;
      outColor = vec4(0.5 * (R - L + T - B), 0, 0, 1);
    }`);
    const scale = mk('void main(){ outColor = texture(uSrc, gl_FragCoord.xy * uTexel) * uDiss; }');
    const jacobi = mk(`void main(){
      vec2 uv = gl_FragCoord.xy * uTexel;
      float L = texture(uPrs, uv - vec2(uTexel.x, 0)).x, R = texture(uPrs, uv + vec2(uTexel.x, 0)).x;
      float B = texture(uPrs, uv - vec2(0, uTexel.y)).x, T = texture(uPrs, uv + vec2(0, uTexel.y)).x;
      outColor = vec4((L + R + B + T - texture(uDiv, uv).x) * 0.25, 0, 0, 1);
    }`);
    const grad = mk(`void main(){
      vec2 uv = gl_FragCoord.xy * uTexel;
      float L = texture(uPrs, uv - vec2(uTexel.x, 0)).x, R = texture(uPrs, uv + vec2(uTexel.x, 0)).x;
      float B = texture(uPrs, uv - vec2(0, uTexel.y)).x, T = texture(uPrs, uv + vec2(0, uTexel.y)).x;
      vec2 v = texture(uVel, uv).xy - vec2(R - L, T - B);
      /* paredes: sem fluxo atravessando a borda */
      if (uv.x < uTexel.x || uv.x > 1.0 - uTexel.x) v.x = 0.0;
      if (uv.y < uTexel.y || uv.y > 1.0 - uTexel.y) v.y = 0.0;
      outColor = vec4(v, 0, 1);
    }`);
    const show = mk(`void main(){
      vec2 uv = gl_FragCoord.xy / uRes;
      vec3 d = texture(uSrc, uv).rgb;
      vec2 e = 1.5 / uRes;
      float l = dot(texture(uSrc, uv + vec2(e.x, 0)).rgb - texture(uSrc, uv - vec2(e.x, 0)).rgb, vec3(0.33));
      float u = dot(texture(uSrc, uv + vec2(0, e.y)).rgb - texture(uSrc, uv - vec2(0, e.y)).rgb, vec3(0.33));
      vec3 col = 1.0 - exp(-d * 1.35);
      col += vec3(0.9, 0.95, 1.0) * clamp((l * -0.6 + u * 0.8) * 0.5, 0.0, 1.0) * 0.35;
      vec3 bg = mix(vec3(0.012, 0.016, 0.03), vec3(0.03, 0.04, 0.075), uv.y);
      col = bg + col * (1.0 - 0.35 * dot(uv - 0.5, uv - 0.5) * 2.0);
      outColor = vec4(col, 1);
    }`);
    const all = [advect, splat, curlP, vort, diverge, scale, jacobi, grad, show];

    function target(w, h) {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      return { tex, fbo, w, h };
    }
    function pair(w, h) {
      let a = target(w, h), b = target(w, h);
      return { w, h, get read() { return a; }, get write() { return b; }, swap() { const t = a; a = b; b = t; },
        free() { [a, b].forEach((x) => { gl.deleteTexture(x.tex); gl.deleteFramebuffer(x.fbo); }); } };
    }
    let vel, dye, prs, dv, crl;
    const bindTex = (unit, tex) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); };
    function blit(prog, dst, fn) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.fbo : null);
      gl.viewport(0, 0, dst ? dst.w : stage.pw, dst ? dst.h : stage.ph);
      prog.draw((u) => {
        u.set('uTexel', dst ? [1 / dst.w, 1 / dst.h] : [1 / stage.pw, 1 / stage.ph]);
        u.seti('uSrc', 0); u.seti('uVel', 1); u.seti('uPrs', 2); u.seti('uDiv', 3); u.seti('uCrl', 4);
        fn && fn(u);
      });
    }
    function build() {
      if (vel) { [vel, dye, prs].forEach((p) => p.free()); [dv, crl].forEach((x) => { gl.deleteTexture(x.tex); gl.deleteFramebuffer(x.fbo); }); }
      const asp = stage.w / stage.h;
      const sh = stage.poster ? 96 : parseInt(P.simRes, 10), dh = stage.poster ? 256 : parseInt(P.dyeRes, 10);
      const sz = (h) => [Math.max(32, Math.round(h * (asp > 1 ? asp : 1))), Math.max(32, Math.round(h * (asp > 1 ? 1 : 1 / asp)))];
      const [sw, sH] = sz(sh), [dw, dH] = sz(dh);
      vel = pair(sw, sH); dye = pair(dw, dH); prs = pair(sw, sH); dv = target(sw, sH); crl = target(sw, sH);
    }
    stage.onResize(build);
    stage.watch(['simRes', 'dyeRes'], build);

    const hsv = (h, s, v) => {
      const i = Math.floor(h * 6), f = h * 6 - i, p = v * (1 - s), q = v * (1 - f * s), t = v * (1 - (1 - f) * s);
      return [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][((i % 6) + 6) % 6];
    };
    function addSplat(x, y, fx, fy, hue, amount) {
      const asp = stage.w / stage.h, r = (P.radius * 0.01) / (asp > 1 ? 1 : 1 / asp);
      blit(splat, vel.write, (u) => {
        bindTex(0, vel.read.tex);
        u.set('uPt', [x, y]); u.set('uCol', [fx, fy, 0]); u.set('uR', r); u.set('uAsp', asp);
      }); vel.swap();
      const c = hsv(((hue % 1) + 1) % 1, 0.78, amount);
      blit(splat, dye.write, (u) => {
        bindTex(0, dye.read.tex);
        u.set('uPt', [x, y]); u.set('uCol', c); u.set('uR', r * 0.8); u.set('uAsp', asp);
      }); dye.swap();
    }

    let first = true;
    stage.onFrame((t, dt) => {
      const h = Math.min(dt, 1 / 30);
      const ptr = stage.pointer;
      gl.disable(gl.BLEND);
      const k = stage.poster ? 1.4 : 1;

      if (ptr.down || (ptr.inside && (Math.abs(ptr.dx) + Math.abs(ptr.dy) > 0.5))) {
        const f = P.force * (ptr.down ? 1 : 0.6) * 100;
        addSplat(ptr.x / stage.w, 1 - ptr.y / stage.h, ptr.dx / stage.w * f, -ptr.dy / stage.h * f, P.hue + (t * 0.07) * P.rainbow, 0.8);
      }
      if (P.auto || first) {
        for (let i = 0; i < 3; i++) {
          const w = 1 + i * 0.31, ph = i * 2.1;
          const x = 0.5 + 0.34 * Math.sin(t * 0.45 * w + ph), y = 0.5 + 0.3 * Math.cos(t * 0.38 * w + ph * 0.8);
          const vx = 0.34 * 0.45 * w * Math.cos(t * 0.45 * w + ph), vy = -0.3 * 0.38 * w * Math.sin(t * 0.38 * w + ph * 0.8);
          const mag = 1 / (Math.hypot(vx, vy) + 1e-3);
          addSplat(x, y, vx * mag * P.force * 7 * k, vy * mag * P.force * 7 * k, P.hue + P.rainbow * (i / 3 + t * 0.03), 0.22 * k);
        }
      }
      first = false;

      /* vorticidade */
      blit(curlP, crl, (u) => bindTex(1, vel.read.tex));
      blit(vort, vel.write, (u) => { bindTex(1, vel.read.tex); bindTex(4, crl.tex); u.set('uCurl', P.curl); u.set('uDt', h); }); vel.swap();
      /* divergência + pressão */
      blit(diverge, dv, () => bindTex(1, vel.read.tex));
      blit(scale, prs.write, (u) => { bindTex(0, prs.read.tex); u.set('uDiss', 0.8); }); prs.swap();
      const n = stage.poster ? 12 : Math.floor(P.iters);
      for (let i = 0; i < n; i++) {
        blit(jacobi, prs.write, () => { bindTex(2, prs.read.tex); bindTex(3, dv.tex); }); prs.swap();
      }
      blit(grad, vel.write, () => { bindTex(1, vel.read.tex); bindTex(2, prs.read.tex); }); vel.swap();
      /* advecção */
      const st = [1 / vel.w, 1 / vel.h];
      blit(advect, vel.write, (u) => {
        bindTex(0, vel.read.tex); bindTex(1, vel.read.tex);
        u.set('uDt', h); u.set('uDiss', P.velDiss); u.set('uSimTexel', st);
      }); vel.swap();
      blit(advect, dye.write, (u) => {
        bindTex(0, dye.read.tex); bindTex(1, vel.read.tex);
        u.set('uDt', h); u.set('uDiss', P.dyeDiss); u.set('uSimTexel', st);
      }); dye.swap();

      blit(show, null, () => bindTex(0, dye.read.tex));
    });
    stage.onDestroy(() => {
      [vel, dye, prs].forEach((p) => p && p.free());
      [dv, crl].forEach((x) => { if (x) { gl.deleteTexture(x.tex); gl.deleteFramebuffer(x.fbo); } });
      all.forEach((p) => p.destroy());
    });
  },
});

/* ---------------------------------------------------------------- 17 */
LAB.register({
  id: 'black-hole',
  title: 'Buraco Negro',
  category: 'shaders',
  difficulty: 5,
  perf: 'intenso',
  tech: ['WebGL2', 'GLSL', 'Geodésicas', 'Relatividade geral', 'Ray tracing'],
  tags: ['buraco negro', 'lente gravitacional', 'interstellar', 'disco de acreção', 'doppler', 'relatividade'],
  summary: 'Cada pixel dispara um raio de luz que é curvado passo a passo pela gravidade de Schwarzschild. O resultado: sombra do horizonte, anel de fótons, o disco de acreção dobrado por cima e por baixo e o brilho Doppler do lado que se aproxima. Arraste para orbitar.',
  how: [
    'A luz segue geodésicas; na métrica de Schwarzschild a aceleração do raio é a = −1,5·rs·h²·r̂ / r⁴, com h = |posição × direção| conservado. Integramos isso a cada pixel.',
    'Se o raio cai abaixo de r = rs, ele cruzou o horizonte de eventos: pixel preto. A "sombra" é maior que o horizonte porque raios próximos também são capturados.',
    'O disco vive no plano y = 0. Cada cruzamento do raio com esse plano soma emissão; a imagem de cima e a de baixo (curvada atrás do buraco) aparecem sem truques.',
    'O lado do disco que gira em nossa direção é amplificado por (1 / (1 − β·cosθ))^p — efeito Doppler relativístico, a assimetria que você vê no brilho.',
  ],
  stage: { type: 'webgl', maxDpr: 1.25, adaptive: true, minFps: 36 },
  poster: { frames: 3, dt: 1 / 30, t: 2 },
  params: [
    { key: 'rs', label: 'Massa (rs)', type: 'range', min: 0.3, max: 1.6, step: 0.02, value: 1 },
    { key: 'inner', label: 'Borda interna do disco', type: 'range', min: 1.6, max: 5, step: 0.05, value: 2.9 },
    { key: 'outer', label: 'Borda externa do disco', type: 'range', min: 5, max: 16, step: 0.1, value: 9.5 },
    { key: 'dop', label: 'Efeito Doppler', type: 'range', min: 0, max: 1, step: 0.02, value: 0.75 },
    { key: 'bright', label: 'Brilho do disco', type: 'range', min: 0.3, max: 3, step: 0.05, value: 1.3 },
    { key: 'hue', label: 'Temperatura / cor', type: 'range', min: -0.15, max: 0.6, step: 0.005, value: 0 },
    { key: 'speed', label: 'Rotação do disco', type: 'range', min: 0, max: 3, step: 0.05, value: 1 },
    { key: 'stars', label: 'Estrelas', type: 'range', min: 0, max: 2, step: 0.05, value: 1 },
    { key: 'steps', label: 'Qualidade (passos)', type: 'range', min: 60, max: 320, step: 10, value: 150 },
    { key: 'rotate', label: 'Órbita automática', type: 'range', min: 0, max: 0.6, step: 0.01, value: 0.07 },
    { key: 'dist', label: 'Distância da câmera', type: 'range', min: 4, max: 30, step: 0.2, value: 12 },
  ],
  run: function run(stage, P, CORE) {
    const fs = CORE.createFullscreen(stage, `
      uniform float uRs, uIn, uOut, uDop, uBright, uHue, uSpeed, uStars;
      uniform int uSteps;
      uniform vec3 uCam, uRight, uUp, uFwd;

      float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float hash3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float vn(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      float vn3(vec3 x) {
        vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y),
                   mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y), f.z);
      }
      vec3 blackbody(float t) {
        /* aproximação: vermelho-escuro → laranja → branco-azulado */
        t = clamp(t, 0.0, 1.5);
        vec3 c = vec3(1.0, 0.35 + 0.5 * t, 0.08 + 0.7 * t * t);
        c = mix(c, vec3(0.7, 0.85, 1.1), smoothstep(0.9, 1.5, t));
        return c * t;
      }
      vec3 sky(vec3 d) {
        vec3 col = vec3(0.004, 0.006, 0.014);
        /* via láctea */
        vec3 ax = normalize(vec3(0.35, 0.8, 0.45));
        float band = exp(-pow(dot(d, ax) * 3.2, 2.0));
        float n = vn3(d * 3.0) * 0.6 + vn3(d * 7.0) * 0.4;
        col += vec3(0.05, 0.06, 0.1) * band * (0.4 + n * 1.2);
        /* estrelas */
        for (int k = 0; k < 2; k++) {
          float sc = k == 0 ? 55.0 : 110.0;
          vec3 q = d * sc, id = floor(q), f = fract(q) - 0.5;
          float h = hash3(id + float(k) * 7.0);
          vec3 off = (vec3(hash3(id + 1.7), hash3(id + 3.1), hash3(id + 5.3)) - 0.5) * 0.6;
          float s = smoothstep(0.16, 0.0, length(f - off)) * step(0.93 - 0.03 * float(k), h);
          col += s * mix(vec3(1.0, 0.8, 0.6), vec3(0.6, 0.8, 1.0), hash3(id + 9.1)) * (0.5 + 1.5 * hash3(id + 2.2)) * uStars;
        }
        return col;
      }

      void main() {
        vec2 uv = (gl_FragCoord.xy * 2.0 - uRes) / uRes.y;
        vec3 rd = normalize(uv.x * uRight + uv.y * uUp + 1.7 * uFwd);
        vec3 p = uCam, v = rd;
        vec3 hv = cross(p, v);
        float h2 = dot(hv, hv);
        vec3 acc = vec3(0.0);
        float trans = 1.0;
        bool dead = false;

        for (int i = 0; i < 400; i++) {
          if (i >= uSteps) break;
          float r2 = dot(p, p), r = sqrt(r2);
          if (r < uRs) { dead = true; break; }
          if (r > 70.0 && dot(p, v) > 0.0) break;
          float ds = clamp(0.045 * r, 0.015, 0.8);
          vec3 a = -1.5 * uRs * h2 * p / (r2 * r2 * r);
          vec3 np = p + v * ds;
          v = normalize(v + a * ds);
          /* cruzamento do plano do disco */
          if (p.y * np.y < 0.0 && trans > 0.01) {
            float f = p.y / (p.y - np.y);
            vec3 hp = mix(p, np, f);
            float rr = length(hp.xz);
            if (rr > uIn && rr < uOut) {
              float ang = atan(hp.z, hp.x);
              float om = uSpeed * 2.2 / pow(rr, 1.5);
              float a2 = ang + uTime * om;
              float tex = vn(vec2(rr * 2.4, a2 * 2.0)) * 0.6 + vn(vec2(rr * 7.0, a2 * 6.0)) * 0.3 + 0.35;
              float ring = 0.75 + 0.25 * sin(rr * 9.0 + vn(vec2(rr, a2)) * 6.0);
              float temp = pow(uIn / rr, 0.9) * 1.15 + uHue;
              float edge = smoothstep(uIn, uIn + 0.35, rr) * (1.0 - smoothstep(uOut - 2.5, uOut, rr));
              vec3 vorb = normalize(vec3(-hp.z, 0.0, hp.x));
              float beta = clamp(0.62 * sqrt(uIn / rr), 0.0, 0.85);
              float g = 1.0 / (1.0 - uDop * beta * dot(vorb, -v));
              float boost = clamp(pow(g, 3.0), 0.05, 7.0);
              vec3 e = blackbody(temp * clamp(g, 0.5, 1.8)) * tex * ring * boost * edge * uBright * 1.6;
              float alpha = clamp(edge * (0.55 + 0.4 * tex), 0.0, 0.95);
              acc += e * trans * alpha;
              trans *= 1.0 - alpha * 0.8;
            }
          }
          p = np;
        }

        vec3 col = acc;
        if (!dead) col += sky(v) * trans;
        /* brilho suave perto do horizonte */
        col = 1.0 - exp(-col * 1.1);
        col = pow(col, vec3(0.92));
        col *= 1.0 - 0.25 * dot(uv * 0.5, uv * 0.5);
        outColor = vec4(col, 1.0);
      }`);
    const orbit = CORE.createOrbit(stage, { yaw: 0.5, pitch: 0.2, dist: P.dist, minPitch: -1.3, maxPitch: 1.3 });
    stage.onFrame((t, dt) => {
      orbit.auto = P.rotate; orbit.dist = P.dist; orbit.update(dt);
      const eye = orbit.eye();
      const l = Math.hypot(eye[0], eye[1], eye[2]) || 1;
      const f = [-eye[0] / l, -eye[1] / l, -eye[2] / l];
      let r = [-f[2], 0, f[0]]; // cross(f, up) com up = (0,1,0)
      const rl = Math.hypot(r[0], r[1], r[2]) || 1; r = [r[0] / rl, r[1] / rl, r[2] / rl];
      const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
      fs.draw((p) => {
        p.set('uRs', P.rs); p.set('uIn', Math.max(P.inner, P.rs * 1.6)); p.set('uOut', Math.max(P.outer, P.inner + 1));
        p.set('uDop', P.dop); p.set('uBright', P.bright); p.set('uHue', P.hue); p.set('uSpeed', P.speed);
        p.set('uStars', P.stars); p.seti('uSteps', Math.floor(P.steps));
        p.set('uCam', eye); p.set('uRight', r); p.set('uUp', u); p.set('uFwd', f);
      });
    });
    stage.onDestroy(() => fs.destroy());
  },
});

/* ---------------------------------------------------------------- 18 */
LAB.register({
  id: 'aurora',
  title: 'Aurora Boreal',
  category: 'shaders',
  difficulty: 3,
  perf: 'moderado',
  tech: ['WebGL2', 'GLSL', 'Volumetria em camadas', 'Reflexo em água'],
  tags: ['aurora', 'boreal', 'céu', 'lago', 'reflexo', 'noturno', 'volumétrico'],
  summary: 'Cortinas de luz verde e violeta sobre um lago calmo, desenhadas por um shader original: dezenas de camadas de altura soma­das ao longo do raio de visão, montanhas em silhueta e o céu refletido na água com ondulação suave.',
  how: [
    'Cada pixel traça um raio para o céu e visita camadas horizontais a alturas crescentes; em cada uma mede a densidade da "cortina" e soma a luz — volumetria barata, sem ray marching real.',
    'Cada camada é uma faixa ao redor de uma curva senoidal deformada por ruído; modular a densidade com ruído de alta frequência em x cria os raios verticais.',
    'A cor depende da altura: verde (oxigênio) embaixo, violeta/rosa (nitrogênio) no topo — a mesma razão física das auroras reais.',
    'A água espelha a direção do raio (rd.y → −rd.y) distorcida por ondulações, escurecida e misturada ao fundo.',
  ],
  stage: { type: 'webgl', maxDpr: 1.5, adaptive: true },
  poster: { frames: 2, dt: 1 / 30, t: 8 },
  params: [
    { key: 'intensity', label: 'Intensidade', type: 'range', min: 0.2, max: 3, step: 0.05, value: 1.9 },
    { key: 'speed', label: 'Velocidade', type: 'range', min: 0, max: 3, step: 0.05, value: 1 },
    { key: 'height', label: 'Altura das cortinas', type: 'range', min: 0.4, max: 2, step: 0.02, value: 1 },
    { key: 'hue', label: 'Matiz base', type: 'range', min: 0, max: 1, step: 0.005, value: 0.36 },
    { key: 'shift', label: 'Cor do topo', type: 'range', min: 0, max: 0.6, step: 0.005, value: 0.32 },
    { key: 'layers', label: 'Camadas (qualidade)', type: 'range', min: 10, max: 48, step: 1, value: 26 },
    { key: 'stars', label: 'Estrelas', type: 'range', min: 0, max: 2, step: 0.05, value: 1 },
    { key: 'water', label: 'Lago com reflexo', type: 'toggle', value: true },
  ],
  run: function run(stage, P, CORE) {
    const fs = CORE.createFullscreen(stage, `
      uniform float uInt, uSpeed, uHeight, uHue, uShift, uStars, uWater;
      uniform int uLayers;

      float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float hash3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float vn(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      vec3 hue(float h) { return clamp(abs(fract(h + vec3(0.0, 0.6667, 0.3333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); }

      vec3 aurora(vec3 rd, float t) {
        vec3 acc = vec3(0.0);
        if (rd.y < 0.02) return acc;
        float N = float(uLayers);
        for (int i = 0; i < 48; i++) {
          if (i >= uLayers) break;
          float f = float(i) / N;
          float h = (3.0 + f * 7.0 * uHeight);
          float tt = h / (rd.y + 0.12);
          vec2 q = rd.xz * tt;
          float curve = 9.0 * sin(q.x * 0.045 + t * 0.12) + 5.0 * vn(vec2(q.x * 0.09 + t * 0.07, f * 3.0)) + 4.0 * sin(q.x * 0.11 - t * 0.09 + f * 2.0);
          float w = 1.8 + 1.6 * vn(vec2(q.x * 0.05, t * 0.05));
          float d = (q.y - 22.0 - curve) / w;
          float band = exp(-d * d);
          float rays = 0.45 + 0.55 * vn(vec2(q.x * 1.35 + f * 5.0, t * 0.4 + f * 3.0));
          rays *= 0.6 + 0.4 * vn(vec2(q.x * 0.35 - t * 0.1, f * 9.0));
          float fade = smoothstep(0.0, 0.12, f) * (1.0 - smoothstep(0.55, 1.0, f) * 0.6);
          vec3 c = mix(hue(uHue), hue(uHue + uShift), smoothstep(0.1, 0.95, f));
          c = mix(c, vec3(1.0), 0.18 * (1.0 - f));
          acc += c * band * rays * fade * (1.0 / N) * 4.2 * smoothstep(0.0, 0.25, rd.y);
        }
        return acc * uInt;
      }

      vec3 night(vec3 rd, float t) {
        vec3 col = mix(vec3(0.01, 0.02, 0.04), vec3(0.003, 0.006, 0.02), clamp(rd.y * 1.6, 0.0, 1.0));
        col += vec3(0.02, 0.05, 0.06) * exp(-abs(rd.y) * 7.0);
        vec3 q = rd * 70.0, id = floor(q), f = fract(q) - 0.5;
        float s = smoothstep(0.17, 0.0, length(f - (vec3(hash3(id + 1.7), hash3(id + 3.1), hash3(id + 5.3)) - 0.5) * 0.6)) * step(0.9, hash3(id));
        s *= 0.55 + 0.45 * sin(t * 2.0 + hash3(id) * 50.0);
        col += s * uStars * vec3(0.9, 0.95, 1.0) * smoothstep(0.0, 0.15, rd.y);
        col += aurora(rd, t);
        return col;
      }

      float ridge(float x) {
        return 0.5 * vn(vec2(x * 1.1, 3.0)) + 0.3 * vn(vec2(x * 2.7, 8.0)) + 0.2 * vn(vec2(x * 6.1, 1.0));
      }

      void main() {
        vec2 uv = (gl_FragCoord.xy * 2.0 - uRes) / uRes.y;
        vec2 m = (uMouse.xy * 2.0 - uRes) / uRes.y;
        float t = uTime * uSpeed;
        float yh = -0.28 + (uMouse.w > 0.5 ? m.y * 0.05 : 0.0);
        float shiftx = (uMouse.w > 0.5 ? m.x * 0.25 : 0.0);
        float mtn = 0.015 + 0.12 * pow(ridge(uv.x * 1.2 + shiftx + 4.0), 1.4);
        vec3 col;
        float dy = uv.y - yh;
        if (dy >= 0.0 || uWater < 0.5) {
          float yy = uWater < 0.5 ? max(uv.y + 0.9, 0.0) : dy;
          vec3 rd = normalize(vec3(uv.x * 0.9 + shiftx, yy * 1.05, 1.15));
          col = night(rd, t);
          float mk = smoothstep(mtn + 0.004, mtn - 0.004, yy);
          vec3 mc = vec3(0.004, 0.008, 0.012) + col * 0.06 + vec3(0.0, 0.015, 0.012) * (yy / max(mtn, 0.01));
          col = mix(col, mc, mk);
        } else {
          /* água: espelha raio + ondulações */
          float ay = -dy;
          float ripple = (vn(vec2(uv.x * 26.0 + t * 0.4, ay * 120.0)) - 0.5) * 0.028 * (0.3 + ay * 2.5)
                       + sin(uv.x * 40.0 + t * 0.9 + ay * 60.0) * 0.003;
          float yy = max(ay + ripple, 0.0);
          vec3 rd = normalize(vec3(uv.x * 0.9 + shiftx + ripple * 2.0, yy * 1.05, 1.15));
          vec3 sk = night(rd, t);
          float mk = smoothstep(mtn + 0.004, mtn - 0.004, yy);
          sk = mix(sk, vec3(0.004, 0.008, 0.012) + sk * 0.06, mk);
          float fres = 0.42 + 0.4 * (1.0 - exp(-ay * 4.0));
          col = sk * fres + vec3(0.0, 0.012, 0.02) * (1.0 - fres);
        }
        col *= 1.0 - 0.3 * dot(uv * 0.5, uv * 0.5);
        col = 1.0 - exp(-col * 1.15);
        outColor = vec4(pow(col, vec3(0.95)), 1.0);
      }`);
    stage.onFrame(() => {
      fs.draw((p) => {
        p.set('uInt', P.intensity); p.set('uSpeed', P.speed); p.set('uHeight', P.height); p.set('uHue', P.hue);
        p.set('uShift', P.shift); p.set('uStars', P.stars); p.set('uWater', P.water ? 1 : 0); p.seti('uLayers', Math.floor(P.layers));
      });
    });
    stage.onDestroy(() => fs.destroy());
  },
});

/* ---------------------------------------------------------------- 19 */
LAB.register({
  id: 'truchet-tiles',
  title: 'Azulejos de Truchet',
  category: 'shaders',
  difficulty: 2,
  perf: 'leve',
  tech: ['WebGL2', 'GLSL', 'Grade procedural', 'Distância assinada', 'fwidth'],
  tags: ['truchet', 'azulejo', 'padrão', 'grade', 'arcos', 'geométrico', 'procedural'],
  summary: 'Uma grade de tiles com dois arcos cada, que giram 90° em momentos diferentes e reconectam o desenho em tempo real. Camadas em escalas distintas, listras concêntricas e brilho neon; o ponteiro acelera os tiles ao redor.',
  how: [
    'A tela é dividida em células com floor(uv·escala); fract() dá a coordenada local. Cada célula tem um hash próprio que decide fase e rotação.',
    'O tile é simétrico a cada 90°, então rodar suavemente de 0 a 90° troca a conectividade dos arcos — o desenho "se reescreve" sem cortes.',
    'A distância ao arco mais próximo (|‖p − canto‖ − ½|) vira linha, listras e brilho; fwidth() mantém as bordas nítidas em qualquer zoom.',
    'Camadas com escalas 1×, 2× e 4× somam profundidade; a cor vem da paleta cosseno indexada pelo hash e pelo ângulo ao longo do arco.',
  ],
  stage: { type: 'webgl', maxDpr: 2, adaptive: false },
  poster: { frames: 2, dt: 1 / 30, t: 5 },
  params: [
    { key: 'scale', label: 'Escala da grade', type: 'range', min: 2, max: 16, step: 0.5, value: 6 },
    { key: 'layers', label: 'Camadas', type: 'range', min: 1, max: 3, step: 1, value: 2 },
    { key: 'speed', label: 'Velocidade', type: 'range', min: 0, max: 3, step: 0.05, value: 0.6 },
    { key: 'width', label: 'Espessura', type: 'range', min: 0.02, max: 0.3, step: 0.005, value: 0.11 },
    { key: 'stripes', label: 'Listras internas', type: 'range', min: 0, max: 1, step: 0.02, value: 0.6 },
    { key: 'glow', label: 'Brilho neon', type: 'range', min: 0, max: 3, step: 0.05, value: 1.1 },
    { key: 'hue', label: 'Matiz', type: 'range', min: 0, max: 1, step: 0.005, value: 0.82 },
    { key: 'spread', label: 'Variação de cor', type: 'range', min: 0, max: 1.5, step: 0.02, value: 0.5 },
    { key: 'mouse', label: 'Influência do ponteiro', type: 'range', min: 0, max: 4, step: 0.1, value: 2 },
  ],
  run: function run(stage, P, CORE) {
    const fs = CORE.createFullscreen(stage, `
      uniform float uScale, uSpeed, uWidth, uStripes, uGlow, uHue, uSpread, uMouseK;
      uniform int uLayers;

      float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      vec3 pal(float t) { return 0.5 + 0.5 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67))); }

      vec3 layer(vec2 uv, float sc, float seed, vec2 m) {
        vec2 p = uv * sc, id = floor(p), f = fract(p) - 0.5;
        float h = hash(id + seed * 13.7);
        float near = exp(-length((id + 0.5) / sc - m) * 3.0) * uMouseK;
        float ph = uTime * uSpeed * (0.35 + h * 0.65) * (1.0 + near * 2.5) + h * 30.0;
        float st = floor(ph), fr = fract(ph);
        fr = smoothstep(0.0, 1.0, smoothstep(0.15, 0.85, fr));
        float a = (st + fr) * 1.5708 + floor(h * 4.0) * 1.5708;
        float ca = cos(a), sa = sin(a);
        f = mat2(ca, -sa, sa, ca) * f;
        vec2 c1 = vec2(0.5), c2 = vec2(-0.5);
        float d1 = abs(length(f - c1) - 0.5), d2 = abs(length(f - c2) - 0.5);
        bool first = d1 < d2;
        float d = first ? d1 : d2;
        vec2 cc = first ? c1 : c2;
        float ang = atan(f.y - cc.y, f.x - cc.x);
        float aa = fwidth(d) * 1.2 + 1e-4;
        float core = smoothstep(uWidth + aa, uWidth - aa, d);
        float stripe = 0.5 + 0.5 * cos(d / max(uWidth, 0.01) * 3.14159 * 5.0);
        float k = core * mix(1.0, 0.25 + 0.75 * stripe, uStripes);
        float halo = exp(-max(d - uWidth, 0.0) * 14.0 / (0.4 + uWidth * 3.0)) * uGlow * 0.35;
        vec3 col = pal(uHue + h * uSpread + ang * 0.08 + uTime * 0.02 + seed * 0.12);
        return col * (k * 1.25 + halo * (1.0 - core * 0.6)) / (1.0 + 0.5 * seed);
      }

      void main() {
        vec2 uv = (gl_FragCoord.xy * 2.0 - uRes) / min(uRes.x, uRes.y);
        vec2 m = (uMouse.xy * 2.0 - uRes) / min(uRes.x, uRes.y);
        if (uMouse.w < 0.5) m = vec2(9.0);
        vec3 col = vec3(0.02, 0.016, 0.04) + vec3(0.03, 0.01, 0.05) * (1.0 - length(uv) * 0.5);
        for (int i = 0; i < 3; i++) {
          if (i >= uLayers) break;
          float sc = uScale * exp2(float(i));
          col += layer(uv + vec2(float(i) * 0.37, float(i) * 0.21), sc, float(i), m);
        }
        col = 1.0 - exp(-col * 1.3);
        col *= 1.0 - 0.3 * dot(uv * 0.5, uv * 0.5);
        outColor = vec4(pow(col, vec3(0.95)), 1.0);
      }`);
    stage.onFrame(() => {
      fs.draw((p) => {
        p.set('uScale', P.scale); p.set('uSpeed', P.speed); p.set('uWidth', P.width); p.set('uStripes', P.stripes);
        p.set('uGlow', P.glow); p.set('uHue', P.hue); p.set('uSpread', P.spread); p.set('uMouseK', P.mouse);
        p.seti('uLayers', Math.floor(P.layers));
      });
    });
    stage.onDestroy(() => fs.destroy());
  },
});

/* ---------------------------------------------------------------- 20 */
LAB.register({
  id: 'wave-lake',
  title: 'Lago de Ondas',
  category: 'shaders',
  difficulty: 4,
  perf: 'moderado',
  tech: ['WebGL2', 'Equação de onda', 'Ping-pong FBO', 'RGBA32F', 'Refração'],
  tags: ['água', 'ondas', 'ripple', 'chuva', 'refração', 'cáustica', 'simulação'],
  summary: 'Uma equação de onda 2D resolvida a cada quadro na GPU: toque para soltar gotas, deixe chover ou arraste para criar marolas. A superfície refrata um fundo de azulejos, reflete o céu e concentra luz em cáusticas.',
  how: [
    'Cada pixel guarda altura h e velocidade v. A cada passo: v += c·(vizinhos − 4h); v *= amortecimento; h += v — a discretização da equação da onda.',
    'As bordas refletem (coordenadas limitadas), então as ondas batem nas margens e voltam, interferindo umas com as outras.',
    'A normal vem do gradiente da altura; ela desloca a leitura do fundo (refração) e entra no termo de Fresnel que mistura reflexo do céu.',
    'Cáusticas aproximadas pelo laplaciano: onde a superfície é côncava a luz converge e o fundo brilha.',
  ],
  stage: { type: 'webgl', maxDpr: 1.5, adaptive: false },
  poster: { frames: 120, dt: 1 / 30 },
  params: [
    { key: 'speed', label: 'Velocidade da onda (c)', type: 'range', min: 0.05, max: 0.48, step: 0.01, value: 0.34 },
    { key: 'damp', label: 'Amortecimento', type: 'range', min: 0.97, max: 1, step: 0.0005, value: 0.992 },
    { key: 'steps', label: 'Passos por quadro', type: 'range', min: 1, max: 6, step: 1, value: 2 },
    { key: 'rain', label: 'Chuva (gotas/s)', type: 'range', min: 0, max: 30, step: 0.5, value: 4 },
    { key: 'drop', label: 'Força da gota', type: 'range', min: 0.1, max: 3, step: 0.05, value: 1 },
    { key: 'brush', label: 'Raio do toque', type: 'range', min: 2, max: 24, step: 0.5, value: 7 },
    { key: 'hover', label: 'Ondular ao passar o mouse', type: 'toggle', value: true },
    { key: 'refr', label: 'Refração', type: 'range', min: 0, max: 3, step: 0.05, value: 1.2 },
    { key: 'caustic', label: 'Cáusticas', type: 'range', min: 0, max: 3, step: 0.05, value: 1.2 },
    { key: 'hue', label: 'Cor da água', type: 'range', min: 0, max: 1, step: 0.005, value: 0.5 },
    { key: 'sun', label: 'Reflexo do sol', type: 'range', min: 0, max: 2, step: 0.05, value: 1 },
  ],
  run: function run(stage, P, CORE) {
    const gl = stage.gl;
    if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('Esta GPU não suporta texturas float renderizáveis (EXT_color_buffer_float).');
    const COMMON = `
      uniform sampler2D uTex; uniform vec2 uSim;
      vec2 S(ivec2 p) { return texelFetch(uTex, clamp(p, ivec2(0), ivec2(uSim) - 1), 0).rg; }`;
    const sim = CORE.createFullscreen(stage, COMMON + `
      uniform float uC, uDamp; uniform vec4 uDrop;
      void main() {
        ivec2 p = ivec2(gl_FragCoord.xy);
        vec2 c = S(p);
        float lap = S(p + ivec2(1, 0)).x + S(p + ivec2(-1, 0)).x + S(p + ivec2(0, 1)).x + S(p + ivec2(0, -1)).x - 4.0 * c.x;
        float v = (c.y + uC * lap) * uDamp;
        float h = c.x + v;
        if (uDrop.w > 0.0) {
          float d = length(gl_FragCoord.xy - uDrop.xy) / uDrop.z;
          if (d < 1.0) h += uDrop.w * (0.5 + 0.5 * cos(d * 3.14159));
        }
        outColor = vec4(h, v, 0.0, 1.0);
      }`);
    const view = CORE.createFullscreen(stage, COMMON + `
      uniform float uHue, uRefr, uCaustic, uSun;
      float H(vec2 uv) {
        vec2 f = uv * uSim - 0.5; ivec2 i = ivec2(floor(f)); vec2 w = fract(f);
        return mix(mix(S(i).x, S(i + ivec2(1, 0)).x, w.x), mix(S(i + ivec2(0, 1)).x, S(i + ivec2(1, 1)).x, w.x), w.y);
      }
      vec3 pal(float t) { return 0.5 + 0.5 * cos(6.28318 * (t + vec3(0.0, 0.1, 0.2))); }
      void main() {
        vec2 uv = gl_FragCoord.xy / uRes, e = 1.0 / uSim;
        float h = H(uv);
        float hx = H(uv + vec2(e.x, 0)) - H(uv - vec2(e.x, 0));
        float hy = H(uv + vec2(0, e.y)) - H(uv - vec2(0, e.y));
        float lap = H(uv + vec2(e.x, 0)) + H(uv - vec2(e.x, 0)) + H(uv + vec2(0, e.y)) + H(uv - vec2(0, e.y)) - 4.0 * h;
        vec3 n = normalize(vec3(-hx * 6.0, -hy * 6.0, 1.0));

        /* fundo: azulejos da piscina */
        vec2 bu = uv * vec2(uRes.x / uRes.y, 1.0) * 7.0 + n.xy * uRefr * 1.2;
        vec2 g = abs(fract(bu) - 0.5);
        float line = smoothstep(0.455, 0.49, max(g.x, g.y));
        float chk = mod(floor(bu.x) + floor(bu.y), 2.0);
        vec3 water = pal(uHue) * vec3(0.35, 0.8, 1.0);
        vec3 floorC = mix(water * (0.55 + 0.2 * chk), vec3(0.85, 0.95, 1.0) * 0.8, line * 0.8);
        float depthFade = 0.75 + 0.25 * sin(uv.x * 3.0) * sin(uv.y * 2.0);
        floorC *= depthFade;
        floorC *= 1.0 + clamp(-lap * 7.0, -0.5, 4.0) * 0.5 * uCaustic;

        /* céu refletido + sol */
        vec3 R = reflect(vec3(0, 0, -1), n);
        vec3 sky = mix(vec3(0.55, 0.75, 0.95), vec3(0.1, 0.2, 0.45), clamp(R.y * 0.5 + 0.5, 0.0, 1.0));
        vec3 L = normalize(vec3(0.35, 0.5, 0.8));
        float spec = pow(max(dot(R, L), 0.0), 120.0) * uSun * 3.0;
        float fres = 0.04 + 0.96 * pow(1.0 - n.z, 4.0) * 6.0;
        fres = clamp(fres, 0.0, 0.85);
        vec3 col = mix(floorC, sky, fres) + vec3(1.0, 0.95, 0.85) * spec;
        col += vec3(0.5, 0.8, 1.0) * clamp(h * 0.4, 0.0, 0.3);
        col *= 1.0 - 0.35 * dot(uv - 0.5, uv - 0.5);
        outColor = vec4(pow(max(col, 0.0), vec3(0.95)), 1.0);
      }`);

    let W = 0, H = 0, tex = [null, null], fbo = [null, null], cur = 0, drops = [];
    function makeTarget() {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, W, H, 0, gl.RGBA, gl.FLOAT, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const f = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      return [t, f];
    }
    function free() { tex.forEach((t) => t && gl.deleteTexture(t)); fbo.forEach((f) => f && gl.deleteFramebuffer(f)); }
    function build() {
      free();
      const sh = stage.poster ? 200 : 320;
      H = sh; W = Math.max(64, Math.round(sh * stage.w / stage.h));
      [0, 1].forEach((i) => { const [t, f] = makeTarget(); tex[i] = t; fbo[i] = f; });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      cur = 0;
    }
    stage.onResize(build);

    let rainAcc = 0, lastX = -1, lastY = -1, lastDrop = 0;
    stage.onFrame((t, dt) => {
      const ptr = stage.pointer, rnd = Math.random;
      const k = H / 320;
      if (ptr.down && !ptr.wasDown) drops.push([ptr.x / stage.w * W, (1 - ptr.y / stage.h) * H, P.brush * 1.6 * k, 0.9 * P.drop]);
      if (ptr.down || (P.hover && ptr.inside)) {
        const x = ptr.x / stage.w * W, y = (1 - ptr.y / stage.h) * H;
        if (ptr.down || Math.hypot(ptr.dx, ptr.dy) > 1.5) drops.push([x, y, P.brush * k * (ptr.down ? 1 : 0.7), (ptr.down ? 0.18 : 0.12) * P.drop]);
      }
      ptr.wasDown = ptr.down;
      rainAcc += P.rain * dt * (stage.poster ? 4 : 1);
      while (rainAcc >= 1) {
        rainAcc -= 1;
        drops.push([rnd() * W, rnd() * H, (3 + rnd() * 5) * k, (0.5 + rnd() * 0.9) * P.drop]);
      }
      const steps = stage.poster ? 3 : Math.floor(P.steps);
      gl.activeTexture(gl.TEXTURE0);
      for (let s = 0; s < steps; s++) {
        const d = drops.length ? drops.shift() : null;
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo[1 - cur]);
        gl.viewport(0, 0, W, H);
        gl.bindTexture(gl.TEXTURE_2D, tex[cur]);
        sim.draw((u) => {
          u.seti('uTex', 0); u.set('uSim', [W, H]); u.set('uC', P.speed); u.set('uDamp', P.damp);
          u.set('uDrop', d || [0, 0, 1, 0]);
        });
        cur = 1 - cur;
      }
      if (drops.length > 24) drops.length = 24;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, stage.pw, stage.ph);
      gl.bindTexture(gl.TEXTURE_2D, tex[cur]);
      view.draw((u) => {
        u.seti('uTex', 0); u.set('uSim', [W, H]); u.set('uHue', P.hue); u.set('uRefr', P.refr);
        u.set('uCaustic', P.caustic); u.set('uSun', P.sun);
      });
    });
    stage.onDestroy(() => { free(); sim.destroy(); view.destroy(); });
  },
});
