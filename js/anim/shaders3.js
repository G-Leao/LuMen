/* ==========================================================================
   Shaders (parte 3) — células de Voronoi brilhantes.
   ========================================================================== */

/* ---------------------------------------------------------------- 36 */
LAB.register({
  id: 'voronoi-glow',
  title: 'Células de Voronoi',
  category: 'shaders',
  difficulty: 3,
  perf: 'leve',
  tech: ['WebGL2', 'GLSL', 'Ruído celular (Worley)', 'Distância de borda'],
  tags: ['voronoi', 'worley', 'células', 'vidro', 'bordas', 'neon', 'celular', 'procedural'],
  summary: 'Pontos em movimento dividem a tela em células de Voronoi, com bordas de neon, cor própria por célula e brilho interno. O mouse vira mais uma semente e as células ao redor se rearranjam em volta dele.',
  how: [
    'A tela é dividida numa grade; cada célula guarda um ponto com posição pseudoaleatória que orbita com o tempo. Para cada pixel, só os 9 vizinhos precisam ser testados.',
    'F1 é a distância ao ponto mais próximo (define a célula) e F2 ao segundo mais próximo. A borda fica onde F2 − F1 tende a zero: os pontos equidistantes.',
    'O id da célula vira cor pela paleta cosseno; a distância ao centro vira um núcleo luminoso e a borda ganha um halo exponencial para o efeito neon.',
    'O ponteiro entra no mesmo cálculo como mais uma semente, com id próprio. Sem código especial: as células vizinhas se encolhem sozinhas para abrir espaço.',
  ],
  stage: { type: 'webgl', maxDpr: 2, adaptive: false },
  poster: { frames: 2, dt: 1 / 30, t: 4 },
  params: [
    { key: 'scale', label: 'Quantidade de células', type: 'range', min: 2, max: 18, step: 0.5, value: 7 },
    { key: 'speed', label: 'Velocidade', type: 'range', min: 0, max: 3, step: 0.05, value: 0.55 },
    { key: 'edge', label: 'Espessura da borda', type: 'range', min: 0.005, max: 0.12, step: 0.002, value: 0.03 },
    { key: 'glow', label: 'Brilho da borda', type: 'range', min: 0, max: 3, step: 0.05, value: 1.3 },
    { key: 'fill', label: 'Preenchimento', type: 'range', min: 0, max: 1, step: 0.02, value: 0.55 },
    { key: 'core', label: 'Núcleo luminoso', type: 'range', min: 0, max: 2, step: 0.05, value: 0.9 },
    { key: 'hue', label: 'Matiz', type: 'range', min: 0, max: 1, step: 0.005, value: 0.55 },
    { key: 'spread', label: 'Variação de cor', type: 'range', min: 0, max: 1.5, step: 0.02, value: 0.26 },
    { key: 'mouse', label: 'Mouse como semente', type: 'toggle', value: true },
  ],
  run: function run(stage, P, CORE) {
    const fs = CORE.createFullscreen(stage, `
      uniform float uScale, uSpeed, uEdge, uGlow, uFill, uCore, uHue, uSpread;
      uniform float uUseMouse;

      vec2 hash2(vec2 p) {
        p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
        return fract(sin(p) * 43758.5453);
      }
      vec3 pal(float t) { return 0.5 + 0.5 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67))); }

      void main() {
        vec2 uv = (gl_FragCoord.xy * 2.0 - uRes) / min(uRes.x, uRes.y);
        vec2 m = (uMouse.xy * 2.0 - uRes) / min(uRes.x, uRes.y);
        vec2 p = uv * uScale, id = floor(p), f = fract(p);

        float d1 = 9.0, d2 = 9.0; vec2 c1 = vec2(0.0), mp1 = vec2(0.0); float cid = 0.0;
        for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
          vec2 g = vec2(float(i), float(j));
          vec2 o = hash2(id + g);
          vec2 pt = g + 0.5 + 0.42 * sin(uTime * uSpeed + 6.28318 * o);
          vec2 diff = pt - f;
          float d = dot(diff, diff);
          if (d < d1) { d2 = d1; d1 = d; c1 = pt; mp1 = id + g; cid = o.x; }
          else if (d < d2) d2 = d;
        }
        float f1 = sqrt(d1), f2 = sqrt(d2);

        if (uUseMouse > 0.5 && uMouse.w > 0.5) {
          vec2 mm = (m * uScale) - id;       /* mouse em coordenadas da célula atual */
          float dm = length(mm - f);
          if (dm < f1) { f2 = f1; f1 = dm; cid = 0.37; }
          else if (dm < f2) f2 = dm;
        }

        float edge = f2 - f1;
        float aa = fwidth(edge) * 1.3 + 1e-4;
        float line = 1.0 - smoothstep(uEdge - aa, uEdge + aa, edge);
        float halo = exp(-edge * 11.0 / (0.3 + uEdge * 8.0)) * uGlow * 0.5;
        vec3 base = pal(uHue + cid * uSpread);
        vec3 col = base * (0.04 + uFill * (0.25 + 0.75 * smoothstep(0.9, 0.0, f1)) * 0.7);
        col += base * uCore * exp(-f1 * 4.5) * 0.55;
        col += mix(base, vec3(1.0), 0.55) * line * 1.4;
        col += base * halo * (1.0 - line);
        col = 1.0 - exp(-col * 1.35);
        col *= 1.0 - 0.28 * dot(uv * 0.5, uv * 0.5);
        outColor = vec4(pow(col, vec3(0.95)), 1.0);
      }`);
    stage.onFrame(() => {
      fs.draw((p) => {
        p.set('uScale', P.scale); p.set('uSpeed', P.speed); p.set('uEdge', P.edge); p.set('uGlow', P.glow);
        p.set('uFill', P.fill); p.set('uCore', P.core); p.set('uHue', P.hue); p.set('uSpread', P.spread);
        p.set('uUseMouse', P.mouse ? 1 : 0);
      });
    });
    stage.onDestroy(() => fs.destroy());
  },
});
