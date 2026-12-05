# LUMEN — laboratório de animações web

36 animações reais (WebGL2/GLSL, Canvas 2D, física, 3D, CSS) com controles ao vivo, código-fonte copiável, favoritos, busca/filtros e playground GLSL + JavaScript. Zero dependências.

## Usar
- Abra `dist/lumen.html` (arquivo único, funciona offline), ou `index.html` na raiz.
- `node tools/build.js` regenera `dist/`. `node tools/test.js` roda o teste no Chromium (Playwright).

## Estrutura
```
js/core.js        stage (loop, DPR, ponteiro, pausa fora da tela, destroy), helpers WebGL, ruído, matrizes
js/registry.js    registro e categorias
js/anim/*.js      uma definição por animação: metadados + params + run(stage, P, CORE)
js/util.js        realce de sintaxe, exportação standalone, controles, editor
js/playground.js  editor GLSL (compila ao vivo, sliders via // @range) e JS
js/app.js         roteador por hash, catálogo, páginas, favoritos
```

## Adicionar uma animação
```js
LAB.register({
  id: 'minha-anim', title: 'Nome', category: 'shaders', difficulty: 3, perf: 'moderado',
  tech: ['WebGL2'], tags: ['…'], summary: '…', how: ['…'],
  stage: { type: 'webgl' },            // '2d' | 'webgl' | 'dom'
  poster: { frames: 2, dt: 1 / 30 },   // quadros usados na miniatura
  params: [{ key: 'speed', label: 'Velocidade', type: 'range', min: 0, max: 3, step: 0.1, value: 1 }],
  run: function run(stage, P, CORE) { /* tudo que a animação usa vive aqui dentro */ },
});
```
O código exibido na página é o `run` que está executando, e o export HTML standalone embute o núcleo + `run`.

## Estrutura de arquivos (v2)

```
index.html          só a marcação (nav, <main>, footer) + <script> na ordem certa
css/app.css         toda a estilização (tokens, layout, cartões, detalhe, playground)
js/core.js          runtime: stage, DPR, loop, ponteiro, helpers WebGL
js/registry.js      registro LAB e categorias
js/anim/*.js        as 30 animações (canvas, shaders, three-d, ui + versões *2.js)
js/util.js, playground.js, app.js
tools/build.js      gera dist/lumen.html (arquivo único) e fragmentos para publicar
tools/test.js       teste Playwright de todas as animações
```

Dica: ao criar CSS dentro de uma animação de DOM, prefixe as classes (`ldr-`, `spl-`…).
Classes curtas como `.cl` colidem com o realce de sintaxe da aba de código.

## v3: Estúdio e mais animações

- `#studio` (js/studio.js): a pessoa escolhe formas (15, incluindo letra/emoji), movimento (9), cores, fundo e
  interação com o mouse. O motor é uma função `run(stage, P, CORE)` autocontida, então o código exibido e o
  HTML standalone exportado são exatamente o que roda. Modelos prontos, botão "surpreenda-me" e coleção salva
  no navegador (até 12 criações, com miniatura).
- Novas animações: sand-fall, game-of-life, double-pendulum, fibonacci-sphere, magnetic-grid (canvas3.js) e
  voronoi-glow (shaders3.js).
