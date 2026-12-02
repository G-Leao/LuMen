/* ==========================================================================
   CSS, SVG & Interface (volume 2) — loaders em CSS puro, iluminação que
   segue o ponteiro e curvas SVG com física. Palco do tipo 'dom'.
   ========================================================================== */

/* ---------------------------------------------------------------- 24 */
LAB.register({
  id: 'css-loaders',
  title: 'Coleção de Loaders CSS',
  category: 'ui',
  difficulty: 1,
  perf: 'leve',
  tech: ['CSS puro', '@keyframes', 'conic-gradient', 'mask', 'color-mix()'],
  tags: ['loader', 'spinner', 'carregando', 'css', 'keyframes', 'skeleton', 'progresso'],
  summary: 'Doze indicadores de carregamento feitos só com CSS — sem imagens, sem JavaScript na animação. Ajuste cor, tamanho e velocidade; clique em qualquer um para copiar o HTML + CSS pronto para colar no seu projeto.',
  how: [
    'Tudo é parametrizado por três variáveis: --c (cor), --s (tamanho) e --t (multiplicador de tempo). Os cálculos usam calc(var(--s) * fração), então o loader escala sem perder proporção.',
    'As propriedades individuais rotate, scale e translate (CSS moderno) evitam reescrever transform inteiro e deixam as chaves de animação legíveis.',
    'O anel degradê usa conic-gradient com uma máscara radial — o buraco do meio é recortado pela máscara, sem elemento extra.',
    'Apenas transform, opacity e border-radius são animados; a composição na GPU mantém 60 fps mesmo com os doze rodando juntos.',
  ],
  stage: { type: 'dom', touch: 'pan-y' },
  poster: { frames: 20, dt: 1 / 30 },
  params: [
    { key: 'color', label: 'Cor', type: 'color', value: '#5ee0c0' },
    { key: 'size', label: 'Tamanho (px)', type: 'range', min: 24, max: 84, step: 1, value: 48 },
    { key: 'speed', label: 'Velocidade', type: 'range', min: 0.3, max: 3, step: 0.05, value: 1 },
    { key: 'surface', label: 'Fundo dos cartões', type: 'select', value: 'dark', options: [
      { value: 'dark', label: 'Escuro' }, { value: 'light', label: 'Claro' }, { value: 'glass', label: 'Vidro (degradê)' }] },
    { key: 'labels', label: 'Mostrar nomes', type: 'toggle', value: true },
  ],
  run: function run(stage, P, CORE) {
    const root = stage.root;
    const L = [
      ['Anel', '<i></i>',
        '& i{display:block;width:var(--s);aspect-ratio:1;border-radius:50%;border:calc(var(--s)*.11) solid color-mix(in srgb,var(--c) 18%,transparent);border-top-color:var(--c);animation:@k calc(.9s*var(--t)) linear infinite}@keyframes @k{to{rotate:1turn}}'],
      ['Pontos saltitantes', '<i></i><i></i><i></i>',
        '&{display:flex;gap:calc(var(--s)*.15)}& i{width:calc(var(--s)*.22);aspect-ratio:1;border-radius:50%;background:var(--c);animation:@k calc(.7s*var(--t)) ease-in-out infinite alternate}& i:nth-child(2){animation-delay:calc(.15s*var(--t))}& i:nth-child(3){animation-delay:calc(.3s*var(--t))}@keyframes @k{to{translate:0 calc(var(--s)*-.35);opacity:.35}}'],
      ['Equalizador', '<i></i><i></i><i></i><i></i><i></i>',
        '&{display:flex;gap:calc(var(--s)*.08);align-items:center;height:var(--s)}& i{width:calc(var(--s)*.12);height:100%;background:var(--c);border-radius:99px;animation:@k calc(1s*var(--t)) ease-in-out infinite}& i:nth-child(2){animation-delay:calc(.1s*var(--t))}& i:nth-child(3){animation-delay:calc(.2s*var(--t))}& i:nth-child(4){animation-delay:calc(.3s*var(--t))}& i:nth-child(5){animation-delay:calc(.4s*var(--t))}@keyframes @k{0%,100%{scale:1 .3}50%{scale:1 1}}'],
      ['Ondas', '<i></i><i></i>',
        '&{position:relative;width:var(--s);aspect-ratio:1}& i{position:absolute;inset:0;border-radius:50%;border:calc(var(--s)*.05) solid var(--c);opacity:0;animation:@k calc(1.6s*var(--t)) ease-out infinite}& i+i{animation-delay:calc(.8s*var(--t))}@keyframes @k{0%{scale:.1;opacity:1}100%{scale:1;opacity:0}}'],
      ['Órbita com rastro', '<i></i>',
        '& i{display:block;position:relative;width:var(--s);aspect-ratio:1;border-radius:50%;animation:@k calc(1.2s*var(--t)) linear infinite}& i::before{content:"";position:absolute;left:50%;top:0;width:calc(var(--s)*.2);aspect-ratio:1;translate:-50% 0;border-radius:50%;background:var(--c);box-shadow:0 0 calc(var(--s)*.2) var(--c)}& i::after{content:"";position:absolute;inset:0;border-radius:50%;background:conic-gradient(transparent 0 55%,color-mix(in srgb,var(--c) 45%,transparent));-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - var(--s)*.06),#000 calc(100% - var(--s)*.06 + 1px));mask:radial-gradient(farthest-side,transparent calc(100% - var(--s)*.06),#000 calc(100% - var(--s)*.06 + 1px))}@keyframes @k{to{rotate:1turn}}'],
      ['Grade em onda', '<i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>',
        '&{display:grid;grid-template-columns:repeat(3,1fr);gap:calc(var(--s)*.08);width:var(--s)}& i{aspect-ratio:1;background:var(--c);border-radius:15%;animation:@k calc(1.2s*var(--t)) ease-in-out infinite}& i:nth-child(2),& i:nth-child(4){animation-delay:calc(.1s*var(--t))}& i:nth-child(3),& i:nth-child(5),& i:nth-child(7){animation-delay:calc(.2s*var(--t))}& i:nth-child(6),& i:nth-child(8){animation-delay:calc(.3s*var(--t))}& i:nth-child(9){animation-delay:calc(.4s*var(--t))}@keyframes @k{0%,70%,100%{scale:1}35%{scale:.2;opacity:.4}}'],
      ['Gota orgânica', '<i></i>',
        '& i{display:block;width:var(--s);aspect-ratio:1;background:linear-gradient(135deg,var(--c),color-mix(in srgb,var(--c) 35%,#fff));animation:@k calc(3s*var(--t)) ease-in-out infinite}@keyframes @k{0%,100%{border-radius:42% 58% 70% 30%/45% 45% 55% 55%;rotate:0deg}50%{border-radius:58% 42% 35% 65%/60% 35% 65% 40%;rotate:180deg}}'],
      ['Cubo giratório', '<i></i>',
        '& i{display:block;width:calc(var(--s)*.6);aspect-ratio:1;background:var(--c);border-radius:12%;animation:@k calc(1.4s*var(--t)) ease-in-out infinite}@keyframes @k{0%{transform:perspective(120px) rotateX(0) rotateY(0)}50%{transform:perspective(120px) rotateX(-180deg) rotateY(0)}100%{transform:perspective(120px) rotateX(-180deg) rotateY(-180deg)}}'],
      ['Anel degradê', '<i></i>',
        '& i{display:block;width:var(--s);aspect-ratio:1;border-radius:50%;background:conic-gradient(transparent 8%,var(--c));-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - var(--s)*.12),#000 calc(100% - var(--s)*.12 + 1px));mask:radial-gradient(farthest-side,transparent calc(100% - var(--s)*.12),#000 calc(100% - var(--s)*.12 + 1px));animation:@k calc(1s*var(--t)) linear infinite}@keyframes @k{to{rotate:1turn}}'],
      ['Duplo pulso', '<i></i><i></i>',
        '&{position:relative;width:var(--s);aspect-ratio:1;animation:@k calc(2s*var(--t)) linear infinite}& i{position:absolute;top:50%;width:calc(var(--s)*.34);aspect-ratio:1;translate:0 -50%;border-radius:50%;background:var(--c);animation:@kb calc(1s*var(--t)) ease-in-out infinite alternate}& i:first-child{left:0}& i:last-child{right:0;background:color-mix(in srgb,var(--c) 45%,#fff);animation-delay:calc(-.5s*var(--t))}@keyframes @k{to{rotate:1turn}}@keyframes @kb{to{scale:.45}}'],
      ['Barra de progresso', '<i></i>',
        '&{width:calc(var(--s)*2);height:calc(var(--s)*.1);border-radius:99px;background:color-mix(in srgb,var(--c) 18%,transparent);overflow:hidden;position:relative}& i{position:absolute;inset:0;width:40%;border-radius:inherit;background:var(--c);animation:@k calc(1.2s*var(--t)) ease-in-out infinite}@keyframes @k{0%{translate:-100%}100%{translate:250%}}'],
      ['Relógio', '<i></i>',
        '& i{display:block;position:relative;width:var(--s);aspect-ratio:1;border:calc(var(--s)*.07) solid var(--c);border-radius:50%}& i::before,& i::after{content:"";position:absolute;left:50%;bottom:50%;width:calc(var(--s)*.06);translate:-50% 0;background:var(--c);border-radius:99px;transform-origin:50% 100%}& i::before{height:36%;animation:@k calc(1.2s*var(--t)) linear infinite}& i::after{height:26%;animation:@k calc(14.4s*var(--t)) linear infinite}@keyframes @k{to{rotate:1turn}}'],
    ];
    const codeOf = (n, html, css) => {
      const cls = 'ld' + n;
      const body = css.replace(/@k/g, cls).replace(/&/g, '.' + cls);
      return { cls, body, snippet: `<div class="${cls}">${html}</div>\n\n<style>\n.${cls}{--c:#5ee0c0;--s:48px;--t:1}\n${body.replace(/\}(?=[.@])/g, '}\n')}\n</style>` };
    };
    const items = L.map((l, i) => Object.assign({ name: l[0], html: l[1] }, codeOf(i + 1, l[1], l[2])));
    root.innerHTML = `
    <style>
      .ldr{position:absolute;inset:0;overflow:auto;padding:clamp(12px,3vw,26px);background:radial-gradient(ellipse at 20% 0%,#171c33,#080a12 70%);
        --c:#5ee0c0;--s:48px;--t:1;--play:running;font-family:ui-sans-serif,system-ui,"Segoe UI",sans-serif;color:#dfe5ff}
      .ldr-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:clamp(8px,1.6vw,14px)}
      .ldr-card{position:relative;display:grid;grid-template-rows:1fr auto;min-height:clamp(120px,22vh,170px);border-radius:16px;border:1px solid rgba(255,255,255,.09);
        background:rgba(255,255,255,.035);cursor:pointer;overflow:hidden;transition:transform .25s,border-color .25s,box-shadow .25s;font:inherit;color:inherit;text-align:center;padding:0}
      .ldr-card:hover{transform:translateY(-3px);border-color:color-mix(in srgb,var(--c) 55%,transparent);box-shadow:0 14px 34px -14px color-mix(in srgb,var(--c) 40%,transparent)}
      .ldr-card:focus-visible{outline:2px solid var(--c);outline-offset:2px}
      .ldr-stage{display:grid;place-items:center;padding:18px 8px 6px;min-height:calc(var(--s) + 30px)}
      .ldr-name{display:flex;justify-content:space-between;gap:8px;align-items:center;padding:8px 12px 10px;font-size:11.5px;letter-spacing:.04em;opacity:.78}
      .ldr-name small{font-size:10px;letter-spacing:.1em;text-transform:uppercase;opacity:.65}
      .ldr.no-labels .ldr-name{display:none}
      .ldr.light .ldr-card{background:#f3f5ff;border-color:#d9defa}
      .ldr.light .ldr-name{color:#242a52}
      .ldr.glass .ldr-card{background:linear-gradient(135deg,rgba(255,255,255,.12),rgba(255,255,255,.02));backdrop-filter:blur(8px)}
      .ldr-card.ok .ldr-name small{color:var(--c);opacity:1}
      .ldr *,.ldr *::before,.ldr *::after{animation-play-state:var(--play)}
      ${items.map((x) => x.body).join('\n')}
    </style>
    <div class="ldr"><div class="ldr-grid">
      ${items.map((x) => `<button class="ldr-card" data-i="${x.cls}" type="button" title="Clique para copiar o código"><div class="ldr-stage"><div class="${x.cls}">${x.html}</div></div><div class="ldr-name"><span>${x.name}</span><small>copiar</small></div></button>`).join('')}
    </div></div>`;

    const box = root.querySelector('.ldr');
    const timers = [];
    root.querySelectorAll('.ldr-card').forEach((btn, i) => {
      btn.addEventListener('click', () => {
        const done = () => {
          btn.classList.add('ok'); const s = btn.querySelector('small'); s.textContent = 'copiado ✓';
          timers.push(setTimeout(() => { btn.classList.remove('ok'); s.textContent = 'copiar'; }, 1400));
        };
        const fallback = () => {
          const ta = document.createElement('textarea'); ta.value = items[i].snippet; ta.style.cssText = 'position:fixed;opacity:0';
          document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (e) { /* ignora */ } ta.remove();
        };
        try { navigator.clipboard.writeText(items[i].snippet).then(done, fallback); } catch (e) { fallback(); }
      });
    });
    const sync = setInterval(() => box.style.setProperty('--play', stage.paused ? 'paused' : 'running'), 150);
    stage.onFrame(() => {
      box.style.setProperty('--c', P.color);
      box.style.setProperty('--s', P.size + 'px');
      box.style.setProperty('--t', (1 / P.speed).toFixed(3));
      box.classList.toggle('light', P.surface === 'light');
      box.classList.toggle('glass', P.surface === 'glass');
      box.classList.toggle('no-labels', !P.labels);
    });
    stage.onDestroy(() => { clearInterval(sync); timers.forEach(clearTimeout); });
  },
});

/* ---------------------------------------------------------------- 25 */
LAB.register({
  id: 'spotlight-cards',
  title: 'Cartões com Holofote',
  category: 'ui',
  difficulty: 2,
  perf: 'leve',
  tech: ['CSS Variables', 'radial-gradient', 'mask-composite', 'Pointer events'],
  tags: ['spotlight', 'glow', 'borda', 'hover', 'cartões', 'grade', 'bento', 'linear'],
  summary: 'Uma luz única atravessa a grade inteira: cada cartão recebe a posição do ponteiro em coordenadas locais e revela um brilho interno e uma borda iluminada — o efeito dos sites de produto modernos, só com variáveis CSS.',
  how: [
    'O JS só calcula a posição do ponteiro relativa a cada cartão e escreve --x e --y; todo o visual vem de radial-gradient posicionado nessas variáveis.',
    'A borda luminosa usa uma máscara com mask-composite: exclude entre content-box e a caixa inteira — sobra apenas o anel de 1px onde o gradiente aparece.',
    'Como a posição é calculada para todos os cartões a partir do mesmo ponteiro, a luz parece contínua mesmo entre os espaços da grade.',
    'Sem o ponteiro, um ponto de luz percorre a grade em uma curva de Lissajous; a posição é suavizada com decaimento exponencial.',
  ],
  stage: { type: 'dom', touch: 'pan-y' },
  poster: { frames: 90, dt: 1 / 30 },
  params: [
    { key: 'radius', label: 'Raio da luz (px)', type: 'range', min: 80, max: 600, step: 10, value: 260 },
    { key: 'intensity', label: 'Intensidade interna', type: 'range', min: 0, max: 2, step: 0.02, value: 1 },
    { key: 'border', label: 'Brilho da borda', type: 'range', min: 0, max: 2, step: 0.02, value: 1.1 },
    { key: 'hue', label: 'Matiz', type: 'range', min: 0, max: 360, step: 1, value: 262 },
    { key: 'hue2', label: 'Matiz secundário (°)', type: 'range', min: 0, max: 180, step: 1, value: 70 },
    { key: 'lift', label: 'Elevação no hover', type: 'range', min: 0, max: 14, step: 0.5, value: 4 },
    { key: 'idle', label: 'Luz automática', type: 'toggle', value: true },
  ],
  run: function run(stage, P, CORE) {
    const root = stage.root;
    const cards = [
      ['M4 18 10 6l4 8 3-4 3 8H4Z', 'Núcleo sem dependências', 'Um registro, um runtime e um contrato: cada animação é uma função autossuficiente.'],
      ['M12 3a9 9 0 1 0 9 9M12 7v5l3 2', 'Loop adaptativo', 'Pausa fora da tela, reduz a resolução quando o FPS cai e respeita a aba em segundo plano.'],
      ['M3 12h4l3-8 4 16 3-8h4', 'Física em tempo real', 'Verlet, N-corpos e boids com passos fixos para comportamento estável em qualquer taxa.'],
      ['M12 2 2 7l10 5 10-5-10-5Zm-10 10 10 5 10-5M2 17l10 5 10-5', 'Shaders na GPU', 'GLSL ES 3.00 com uniforms automáticos e erros de compilação mostrados com a linha certa.'],
      ['M8 6 3 12l5 6m8-12 5 6-5 6M14 4l-4 16', 'Código visível', 'O que você lê é exatamente o que roda: exporte como página HTML independente.'],
      ['M12 21s-7-4.5-7-11a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 6.5-7 11-7 11Z', 'Favoritos e filtros', 'Busca por título, tag e técnica; filtre por dificuldade e custo de desempenho.'],
    ];
    root.innerHTML = `
    <style>
      .spl{position:absolute;inset:0;overflow:auto;display:grid;align-items:center;padding:clamp(14px,3.4vw,34px);background:#07080f;
        --h:262;--h2:70;--r:260px;--int:1;--bd:1.1;--lift:4px;font-family:ui-sans-serif,system-ui,"Segoe UI",sans-serif;color:#e7eaff}
      .spl-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:clamp(10px,1.6vw,16px);max-width:980px;margin:0 auto;width:100%}
      .spl-card{--x:-999px;--y:-999px;position:relative;padding:clamp(16px,2.4vw,24px);border-radius:18px;background:hsl(var(--h) 25% 8%);
        min-height:clamp(130px,20vh,190px);isolation:isolate;transition:transform .35s cubic-bezier(.2,.8,.2,1)}
      .spl-card:hover{transform:translateY(calc(var(--lift)*-1))}
      .spl-card::before{content:"";position:absolute;inset:0;border-radius:inherit;z-index:-1;pointer-events:none;
        background:radial-gradient(var(--r) circle at var(--x) var(--y),hsl(var(--h) 90% 62% / calc(.2*var(--int))),hsl(calc(var(--h) + var(--h2)) 90% 60% / calc(.07*var(--int))) 45%,transparent 70%)}
      .spl-card::after{content:"";position:absolute;inset:0;border-radius:inherit;padding:1.5px;pointer-events:none;
        background:radial-gradient(calc(var(--r)*.85) circle at var(--x) var(--y),hsl(calc(var(--h) + var(--h2)*.4) 95% 72% / calc(var(--bd)*.95)),hsl(var(--h) 90% 60% / calc(var(--bd)*.4)) 40%,rgba(255,255,255,.07) 75%);
        -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0)}
      .spl-card>svg{width:26px;height:26px;fill:none;stroke:hsl(calc(var(--h) + var(--h2)*.4) 95% 78%);stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;margin-bottom:14px}
      .spl-card h4{margin:0 0 6px;font-size:15px;font-weight:650;letter-spacing:-.01em}
      .spl-card p{margin:0;font-size:12.5px;line-height:1.55;color:#9aa3cf}
    </style>
    <div class="spl"><div class="spl-grid">
      ${cards.map((c) => `<article class="spl-card"><svg viewBox="0 0 24 24"><path d="${c[0]}"/></svg><h4>${c[1]}</h4><p>${c[2]}</p></article>`).join('')}
    </div></div>`;
    const box = root.querySelector('.spl'), els = [...root.querySelectorAll('.spl-card')];
    let x = -999, y = -999, o = 0, ax = 0.5, ay = 0.4, inited = false;

    stage.onFrame((t, dt) => {
      const p = stage.pointer, hr = stage.host.getBoundingClientRect();
      let tx, ty;
      if (p.inside) { tx = p.x; ty = p.y; }
      else if (P.idle) { tx = hr.width * (0.5 + 0.38 * Math.sin(t * 0.55)); ty = hr.height * (0.5 + 0.3 * Math.sin(t * 0.83 + 1)); }
      else { tx = -9999; ty = -9999; }
      if (!inited || tx < -999) { x = tx; y = ty; inited = tx > -999; }
      else { const k = 1 - Math.exp(-dt * 12); x += (tx - x) * k; y += (ty - y) * k; }
      const st = box.style;
      st.setProperty('--h', P.hue); st.setProperty('--h2', P.hue2); st.setProperty('--r', P.radius + 'px');
      st.setProperty('--int', P.intensity); st.setProperty('--bd', P.border); st.setProperty('--lift', P.lift + 'px');
      for (const el of els) {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--x', (x - (r.left - hr.left)).toFixed(1) + 'px');
        el.style.setProperty('--y', (y - (r.top - hr.top)).toFixed(1) + 'px');
      }
    });
  },
});

/* ---------------------------------------------------------------- 26 */
LAB.register({
  id: 'svg-blob',
  title: 'Blob SVG Elástico',
  category: 'ui',
  difficulty: 3,
  perf: 'leve',
  tech: ['SVG', 'Catmull-Rom → Bézier', 'Molas', 'mix-blend-mode', 'filter: blur'],
  tags: ['svg', 'blob', 'orgânico', 'mola', 'gooey', 'curva', 'bézier', 'líquido'],
  summary: 'Camadas de blobs SVG cujos pontos de controle são molas amortecidas: respiram com ruído senoidal e fogem do ponteiro como gelatina. A curva suave passa por todos os pontos graças à conversão Catmull-Rom → Bézier.',
  how: [
    'Cada blob é um polígono de N pontos em círculo; o raio de cada ponto segue uma soma de senos defasados, o que gera formas orgânicas sem tabela de ruído.',
    'Para a curva fechada passar suave por todos os pontos usamos Catmull-Rom convertido em Bézier cúbico: c1 = p1 + (p2 − p0)/6 e c2 = p2 − (p3 − p1)/6.',
    'Cada ponto tem uma mola 2D (a = −k·x − c·v). O ponteiro aplica uma força radial de falloff quadrático — soltou, a mola devolve o ponto balançando.',
    'As camadas usam gradientes diferentes com mix-blend-mode: screen e um blur no grupo para o brilho; só o atributo d dos <path> muda a cada quadro.',
  ],
  stage: { type: 'dom', touch: 'none' },
  poster: { frames: 90, dt: 1 / 30 },
  params: [
    { key: 'points', label: 'Pontos de controle', type: 'range', min: 4, max: 16, step: 1, value: 8 },
    { key: 'rough', label: 'Irregularidade', type: 'range', min: 0, max: 0.6, step: 0.01, value: 0.22 },
    { key: 'speed', label: 'Velocidade', type: 'range', min: 0, max: 3, step: 0.05, value: 1 },
    { key: 'layers', label: 'Camadas', type: 'range', min: 1, max: 5, step: 1, value: 3 },
    { key: 'push', label: 'Força do ponteiro', type: 'range', min: 0, max: 3, step: 0.05, value: 1.2 },
    { key: 'stiff', label: 'Rigidez da mola', type: 'range', min: 20, max: 300, step: 5, value: 90 },
    { key: 'hue', label: 'Matiz', type: 'range', min: 0, max: 360, step: 1, value: 280 },
    { key: 'spread', label: 'Variação entre camadas (°)', type: 'range', min: 0, max: 120, step: 1, value: 45 },
    { key: 'glow', label: 'Brilho (blur)', type: 'range', min: 0, max: 14, step: 0.5, value: 4 },
    { key: 'stroke', label: 'Contorno', type: 'toggle', value: true },
  ],
  run: function run(stage, P, CORE) {
    const root = stage.root, NS = 'http://www.w3.org/2000/svg';
    root.innerHTML = `
    <style>
      .sbb{position:absolute;inset:0;display:grid;place-items:center;background:radial-gradient(ellipse at 50% 40%,#171433,#07060f 72%)}
      .sbb svg{width:100%;height:100%;display:block;overflow:visible}
    </style>
    <div class="sbb"><svg viewBox="-100 -100 200 200" preserveAspectRatio="xMidYMid meet">
      <defs></defs><g class="blur"></g>
    </svg></div>`;
    const svg = root.querySelector('svg'), defs = svg.querySelector('defs'), g = svg.querySelector('g');
    const filter = document.createElementNS(NS, 'filter');
    filter.setAttribute('id', 'sbb-blur'); filter.setAttribute('x', '-50%'); filter.setAttribute('y', '-50%'); filter.setAttribute('width', '200%'); filter.setAttribute('height', '200%');
    const fe = document.createElementNS(NS, 'feGaussianBlur'); fe.setAttribute('stdDeviation', '4');
    filter.appendChild(fe); defs.appendChild(filter);
    g.setAttribute('filter', 'url(#sbb-blur)');
    g.style.mixBlendMode = 'screen';

    const MAXL = 5, MAXN = 16, layers = [];
    for (let l = 0; l < MAXL; l++) {
      const grad = document.createElementNS(NS, 'linearGradient');
      grad.setAttribute('id', 'sbb-g' + l); grad.setAttribute('x1', '0'); grad.setAttribute('y1', '0'); grad.setAttribute('x2', '1'); grad.setAttribute('y2', '1');
      const s1 = document.createElementNS(NS, 'stop'), s2 = document.createElementNS(NS, 'stop');
      s1.setAttribute('offset', '0'); s2.setAttribute('offset', '1');
      grad.append(s1, s2); defs.appendChild(grad);
      const path = document.createElementNS(NS, 'path');
      path.setAttribute('fill', `url(#sbb-g${l})`); path.style.mixBlendMode = 'screen';
      g.appendChild(path);
      const pts = [];
      for (let i = 0; i < MAXN; i++) pts.push({ ox: 0, oy: 0, vx: 0, vy: 0 });
      layers.push({ path, s1, s2, pts });
    }
    const wave = (a, t, s) => 0.5 * Math.sin(a * 2 + t * 0.9 + s) + 0.3 * Math.sin(a * 3 - t * 1.3 + s * 1.7) + 0.2 * Math.sin(a * 5 + t * 0.6 + s * 2.3);
    let clock = 0;

    stage.onFrame((t, dt) => {
      const h = Math.min(dt, 1 / 30), ptr = stage.pointer;
      clock += h * P.speed;
      const sc = 200 / Math.min(stage.w, stage.h);
      const px = (ptr.x - stage.w / 2) * sc, py = (ptr.y - stage.h / 2) * sc;
      const N = Math.floor(P.points), nl = Math.floor(P.layers);
      const k = P.stiff, c = 2 * Math.sqrt(k) * 0.32;
      fe.setAttribute('stdDeviation', P.glow);

      for (let l = 0; l < MAXL; l++) {
        const L = layers[l];
        L.path.style.display = l < nl ? '' : 'none';
        if (l >= nl) continue;
        const base = 56 - l * 7, rot = clock * (0.12 + l * 0.05) * (l % 2 ? -1 : 1);
        const hue = P.hue + P.spread * (l / Math.max(1, nl - 1) - 0.5) * 2;
        L.s1.setAttribute('stop-color', `hsl(${hue} 95% 62%)`); L.s2.setAttribute('stop-color', `hsl(${hue + 55} 95% 58%)`);
        L.path.setAttribute('fill-opacity', (0.78 - l * 0.08).toFixed(2));
        if (P.stroke) { L.path.setAttribute('stroke', `hsl(${hue + 30} 100% 82% / .7)`); L.path.setAttribute('stroke-width', '0.6'); }
        else L.path.removeAttribute('stroke');
        const xy = [];
        for (let i = 0; i < N; i++) {
          const a = (i / N) * Math.PI * 2 + rot, pt = L.pts[i];
          const r = base * (1 + P.rough * wave(a, clock, l * 1.9));
          const bx = Math.cos(a) * r, by = Math.sin(a) * r;
          const wx = bx + pt.ox, wy = by + pt.oy;
          if (ptr.inside) {
            const dx = wx - px, dy = wy - py, d = Math.hypot(dx, dy) || 1, R = 55;
            if (d < R) {
              const f = Math.pow(1 - d / R, 2) * P.push * 900;
              pt.vx += (dx / d) * f * h; pt.vy += (dy / d) * f * h;
            }
          }
          pt.vx += (-pt.ox * k - pt.vx * c) * h; pt.vy += (-pt.oy * k - pt.vy * c) * h;
          pt.ox += pt.vx * h; pt.oy += pt.vy * h;
          xy.push([bx + pt.ox, by + pt.oy]);
        }
        let d = `M${xy[0][0].toFixed(2)},${xy[0][1].toFixed(2)}`;
        for (let i = 0; i < N; i++) {
          const p0 = xy[(i - 1 + N) % N], p1 = xy[i], p2 = xy[(i + 1) % N], p3 = xy[(i + 2) % N];
          d += `C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(2)},${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(2)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(2)},${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(2)} ${p2[0].toFixed(2)},${p2[1].toFixed(2)}`;
        }
        L.path.setAttribute('d', d + 'Z');
      }
    });
  },
});
