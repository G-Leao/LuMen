<div align="center">

<img src="docs/img/home.jpg" alt="LUMEN: página inicial com o fundo de fios luminosos animados em WebGL" width="100%">

# LUMEN

### Animação que roda de verdade.

**Um laboratório interativo com 36 animações web avançadas, um Estúdio onde qualquer pessoa cria a própria animação e um playground de shaders. Zero dependências, um arquivo para abrir offline.**

![animações](https://img.shields.io/badge/anima%C3%A7%C3%B5es-36-8b5cf6?style=for-the-badge)
![dependências](https://img.shields.io/badge/depend%C3%AAncias-0-22c55e?style=for-the-badge)
![WebGL2](https://img.shields.io/badge/WebGL2-GLSL%20ES%203.0-06b6d4?style=for-the-badge)
![Canvas](https://img.shields.io/badge/Canvas-2D-f59e0b?style=for-the-badge)
![licença](https://img.shields.io/badge/licen%C3%A7a-MIT-64748b?style=for-the-badge)

[Início rápido](#-início-rápido) · [Tour](#-tour-do-app) · [Estúdio](#-estúdio-crie-a-sua-animação) · [Catálogo](#-catálogo-completo) · [Arquitetura](#-arquitetura) · [Adicionar uma animação](#-como-adicionar-uma-animação) · [Desempenho](#-desempenho-e-memória) · [FAQ](#-faq-e-solução-de-problemas)

</div>

---

## Sumário

- [O que é](#-o-que-é)
- [Destaques](#-destaques)
- [Início rápido](#-início-rápido)
- [Tour do app](#-tour-do-app)
- [Estúdio: crie a sua animação](#-estúdio-crie-a-sua-animação)
- [Catálogo completo](#-catálogo-completo)
- [Arquitetura](#-arquitetura)
- [O contrato de uma animação](#-o-contrato-de-uma-animação)
- [A API do núcleo (CORE)](#-a-api-do-núcleo-core)
- [Como adicionar uma animação](#-como-adicionar-uma-animação)
- [Exportação standalone](#-exportação-standalone)
- [Desempenho e memória](#-desempenho-e-memória)
- [Acessibilidade e responsividade](#-acessibilidade-e-responsividade)
- [Testes](#-testes)
- [Decisões de projeto](#-decisões-de-projeto)
- [FAQ e solução de problemas](#-faq-e-solução-de-problemas)
- [Roadmap](#-roadmap)
- [Créditos e referências](#-créditos-e-referências)
- [Licença](#-licença)

---

## 🔭 O que é

LUMEN é uma **biblioteca viva de animações para quem faz front-end**. Cada item do catálogo é uma animação real, calculada e desenhada no seu navegador, não um GIF nem um vídeo. Você pode:

1. **Ver** a animação rodando em tempo real, em tela cheia se quiser;
2. **Mexer** em cada parâmetro com sliders, seletores e cores e ver o efeito na hora;
3. **Ler** o código-fonte exato que está rodando, com realce de sintaxe e explicação "como funciona";
4. **Levar** para o seu projeto: copiar a implementação ou baixar uma página HTML standalone com os parâmetros que você deixou;
5. **Criar a sua própria** no Estúdio, escolhendo formas (estrela, coração, bolinha, quadrado…), movimento e cores;
6. **Experimentar** no Playground, com um editor de GLSL e de JavaScript que compila enquanto você digita.

<div align="center">
<img src="docs/img/mosaico.jpg" alt="Mosaico com as 36 animações do catálogo" width="100%">
<sub>As 36 animações do catálogo, capturadas do próprio app.</sub>
</div>

## ✨ Destaques

| | |
|---|---|
| **36 animações reais** | Shaders GLSL, física de partículas, 3D em WebGL, autômatos, simulação de fluidos, CSS avançado e SVG. Nada é vídeo. |
| **Estúdio de criação** | 15 formas, 9 movimentos, paletas, fundo, mouse interativo, modelos prontos, coleção salva e exportação de código. |
| **Playground** | Editor de GLSL (com sliders gerados por comentários `// @range`) e de JavaScript, com erro de shader mostrado na linha certa. |
| **Código que você pode usar** | O código mostrado **é** o código que roda (`run.toString()`), não uma cópia escrita à parte. |
| **Zero dependências** | Nada de npm, bundler ou CDN em tempo de execução. JavaScript clássico, GLSL e CSS. |
| **Desempenho com cuidado** | Pausa fora da tela, DPR limitado, qualidade adaptativa, pooling, typed arrays e uma única animação ao vivo nos cartões. |
| **Responsivo e acessível** | Do celular ao monitor largo, navegação por teclado, foco visível, `prefers-reduced-motion` respeitado. |
| **Testado** | Um robô percorre as 36 animações, o Estúdio, favoritos, busca, playground e overflow no celular. |

## 🚀 Início rápido

Escolha o jeito mais curto para você.

### 1. Só abrir (offline, sem instalar nada)

Abra **`dist/lumen.html`** com duplo clique. É o app inteiro em um arquivo único (≈ 430 KB).

### 2. Pasta de projeto

```text
lumen/
├── index.html      ← abra este arquivo no navegador
├── css/
└── js/
```

Abrir o `index.html` direto (`file://`) funciona. Se preferir um servidor local:

```bash
python3 -m http.server 8080      # ou: npm start
# abra http://localhost:8080
```

### 3. Desenvolvimento

```bash
npm install            # só instala o Playwright, usado nos testes e capturas
npm run build          # gera dist/lumen.html (arquivo único) e fragmentos de publicação
npm run docs           # regenera docs/CATALOGO.md e docs/catalogo.json
npm run shots          # regenera as imagens de docs/img
npm test               # roda o robô de testes nas 36 animações
```

> **Requisito:** um navegador moderno com **WebGL2** (Chrome, Edge, Firefox, Safari 15+). As animações de Canvas e CSS funcionam sem WebGL; as de shader e 3D mostram uma mensagem clara se o WebGL2 não estiver disponível.

## 🧭 Tour do app

### Catálogo

Busca por texto (atalho `/`), filtros por categoria, nível de dificuldade e família de técnica, e ordenação (destaque, mais simples, mais avançadas, A–Z). Os cartões mostram uma prévia real e, ao passar o mouse, a animação ganha vida. O brilho do cartão acompanha o cursor.

<img src="docs/img/catalogo.jpg" alt="Catálogo com cartões, filtros e busca" width="100%">

### Página de cada animação

Palco grande, barra de ferramentas (pausar, velocidade, qualidade, captura de imagem, tela cheia, favoritar), painel de controles ao vivo e abas com **Código**, **Como funciona** e **Tecnologia**, e uma seção de animações relacionadas no fim.

<table>
<tr>
<td width="50%"><img src="docs/img/detalhe-fluido.jpg" alt="Simulação de fluido com controles"></td>
<td width="50%"><img src="docs/img/detalhe-buraco-negro.jpg" alt="Buraco negro com lente gravitacional"></td>
</tr>
</table>

### Código-fonte e exportação

O código tem realce de sintaxe (JS, GLSL embutido e HTML), numeração de linhas e três saídas: a **implementação**, uma **página HTML standalone** que já funciona sozinha e os **parâmetros** atuais dos sliders.

<img src="docs/img/codigo.jpg" alt="Aba de código com realce de sintaxe e botão de copiar" width="100%">

### Playground

Edite GLSL ou JavaScript e veja o resultado a cada tecla. Comentários `// @range min max padrão` viram sliders automaticamente. Também dá para **carregar o código de qualquer animação do catálogo** como ponto de partida.

<img src="docs/img/playground.jpg" alt="Playground com editor e prévia" width="100%">

### Favoritos e atalhos

Marque com o coração; os favoritos ficam salvos no navegador (`localStorage`, com fallback em memória se ele estiver bloqueado).

| Tecla | Ação |
|---|---|
| `/` | Foca a busca do catálogo |
| `Espaço` | Pausa ou retoma a animação aberta |
| `←` `→` | Animação anterior / próxima |
| `F` | Favorita a animação aberta |
| `Esc` | Limpa a busca, fecha a captura de imagem |

## 🎨 Estúdio: crie a sua animação

O **Estúdio** (`#studio`) é o laboratório de criação: a pessoa monta a própria animação **sem escrever código** e, se quiser, leva o código embora.

<table>
<tr>
<td width="50%"><img src="docs/img/estudio-coracoes.jpg" alt="Estúdio com chuva de corações"></td>
<td width="50%"><img src="docs/img/estudio-enxame.jpg" alt="Estúdio com enxame elétrico de raios"></td>
</tr>
</table>

### O que dá para escolher

| Bloco | Opções |
|---|---|
| **Formas** (misture quantas quiser) | bolinha, quadrado, triângulo, estrela, coração, losango, hexágono, cruz, flor, lua, raio, anel, brilho, gota e **letra/emoji** (qualquer caractere vira forma) |
| **Movimento** | flutuar, cair, subir, quicar, fonte, enxame, órbita, espiral (filotaxia), onda |
| **Cores** | 8 paletas (Neon, Pôr do sol, Oceano, Doce, Floresta, Ouro, Tinta, Amor), até 6 cores próprias, modo arco-íris animado |
| **Ajustes** | quantidade (até 700), tamanho e variação, velocidade, giro, pulsar, gravidade, rastro, brilho, preenchimento (cheio, contorno, vidro), mistura aditiva |
| **Fundo** | degradê ou cor sólida, com duas cores |
| **Mouse** | ignora, atrai, repele ou **segue** (vira o centro do movimento). O clique dispara uma onda de choque |

Além disso: **10 modelos prontos** (Galáxia de estrelas, Chuva de corações, Confete, Bolhas, Enxame elétrico, Pétalas ao vento, Ondas de losangos, Sistema solar, Fonte de faíscas, Bolinhas quicando), o botão **Surpreenda-me** (receita aleatória), **captura de imagem**, tela cheia e **coleção** com até 12 criações guardadas no navegador, com miniatura.

### Código sempre atualizado

Embaixo do palco, o código da sua criação se reescreve conforme você mexe, em três formatos:

<img src="docs/img/estudio-codigo.jpg" alt="Estúdio: código gerado da criação" width="100%">

| Aba | Para quê |
|---|---|
| **Implementação** | Função `run()` + parâmetros, para colar no seu projeto depois do núcleo LUMEN |
| **HTML standalone** | Uma página completa que já funciona sozinha (núcleo, formas, parâmetros e motor embutidos) |
| **Receita (JSON)** | Só os parâmetros. Dá para mandar para outra pessoa, que cola em **Importar receita** |

### Formato da receita

```jsonc
{
  "shapes": ["heart", "star"],          // ids: circle square triangle star heart diamond hexagon plus
                                        //      flower moon bolt ring spark drop text
  "colors": ["#ff4d79", "#ffc2d1"],     // 1 a 6 cores #rrggbb
  "text": "❤",                          // usado quando "text" está em shapes
  "motion": "fall",                     // float fall rise bounce explode swarm orbit spiral wave
  "count": 130, "size": 20, "sizeVar": 0.6,
  "speed": 1, "spin": 0.4, "pulse": 0.3, "gravity": 1,
  "trail": 0, "glow": 0.2, "fillMode": "fill",   // fill | outline | both
  "additive": false, "rainbow": false,
  "mouse": "repel",                     // none | attract | repel | follow
  "bgStyle": "gradient", "bg": "#2a0f22", "bg2": "#0a0309",
  "seed": 1
}
```

A importação **valida** tudo: formas desconhecidas são descartadas, cores inválidas ignoradas e números fora do tipo removidos, então uma receita estranha nunca quebra a página.

### Como o motor funciona

- Cada forma é um **`Path2D` de raio 1** criado de uma string SVG (`SHAPE_D`). Desenhar é só aplicar uma matriz de transformação (posição, rotação, tamanho) e chamar `fill()` ou `stroke()`.
- As partículas moram em **typed arrays** (`Float32Array`), sem objetos por partícula, então o coletor de lixo não entra em cena.
- Os nove movimentos dividem-se em **por velocidade** (flutuar, cair, subir, quicar, fonte, enxame), em que o mouse altera a velocidade, e **por posição** (órbita, espiral, onda), em que a posição é calculada a cada quadro e o mouse cria um deslocamento com mola.
- O "brilho" **não usa `shadowBlur`** (muito caro por partícula). Ele desenha duas cópias maiores e translúcidas da forma por baixo, com mistura aditiva.

### Como adicionar uma forma nova ao Estúdio

Em `js/studio.js`, acrescente uma entrada em `SHAPE_D` (caminho SVG em coordenadas de raio 1, centro em 0,0) e uma linha em `SHAPES`:

```js
const SHAPE_D = {
  // …
  shield: 'M0 -1L0.85 -0.55V0.1C0.85 0.6 0.4 0.9 0 1C-0.4 0.9 -0.85 0.6 -0.85 0.1V-0.55Z',
};
const SHAPES = [ /* … */ ['shield', 'Escudo'] ];
```

Pronto: ela aparece no painel, no motor, no código gerado e na validação da receita.

## 📚 Catálogo completo

**36 animações · 5 categorias · 320 parâmetros ajustáveis ao vivo.** A lista abaixo é gerada dos metadados reais; a versão detalhada, com resumo e técnicas, está em [`docs/CATALOGO.md`](docs/CATALOGO.md) (e em JSON, em [`docs/catalogo.json`](docs/catalogo.json)).

Nível: ● = iniciante … ●●●●● = especialista. Custo: o peso aproximado para a máquina.

<details open>
<summary><b>Generativo & Procedural</b> (5)</summary>

| Animação | Nível | Custo | Técnicas |
|---|---|---|---|
| **Campo de Fluxo** (`flow-field`) | ●●●○○ | moderado | Canvas 2D, Ruído de Perlin, Partículas |
| **Atratores Estranhos** (`strange-attractors`) | ●●●○○ | moderado | Canvas 2D, Runge-Kutta 4, Projeção 3D |
| **Cerejeira Procedural** (`cherry-tree`) | ●●●○○ | leve | Canvas 2D, Recursão, L-system simplificado |
| **Espirógrafo Harmônico** (`spirograph`) | ●●○○○ | leve | Canvas 2D, Curvas paramétricas, Hipotrocoide e epitrocoide |
| **Jogo da Vida** (`game-of-life`) | ●●○○○ | leve | Canvas 2D, Autômato celular, Regras B/S |

</details>

<details open>
<summary><b>Partículas & Física</b> (8)</summary>

| Animação | Nível | Custo | Técnicas |
|---|---|---|---|
| **Murmuração** (`boids`) | ●●●●○ | moderado | Canvas 2D, Boids, Spatial hashing |
| **Tecido Verlet** (`verlet-cloth`) | ●●●●○ | moderado | Canvas 2D, Integração de Verlet, Restrições |
| **Tipografia de Partículas** (`particle-text`) | ●●●○○ | moderado | Canvas 2D, Pixel sampling, Molas |
| **Fogos de Artifício** (`fireworks`) | ●●●○○ | moderado | Canvas 2D, Física de partículas, Object pooling |
| **Gravidade Orbital** (`nbody-gravity`) | ●●●○○ | moderado | Canvas 2D, Gravidade newtoniana, Problema restrito de N-corpos |
| **Rede de Constelação** (`constellation`) | ●●○○○ | leve | Canvas 2D, Spatial hashing, Grafos geométricos |
| **Areia e Água** (`sand-fall`) | ●●●○○ | moderado | Canvas 2D, Autômato celular, ImageData |
| **Pêndulo Duplo (Caos)** (`double-pendulum`) | ●●●●○ | leve | Canvas 2D, Mecânica Lagrangiana, Runge–Kutta 4 |

</details>

<details open>
<summary><b>3D em tempo real</b> (6)</summary>

| Animação | Nível | Custo | Técnicas |
|---|---|---|---|
| **Esfera de Fibonacci** (`fibonacci-sphere`) | ●●●○○ | moderado | Canvas 2D, 3D por projeção, Ruído de Perlin 3D |
| **Galáxia na GPU** (`gpu-galaxy`) | ●●●●○ | intenso | WebGL2, GLSL, Vertex shader |
| **Nó Toroidal Iridescente** (`iridescent-knot`) | ●●●●○ | moderado | WebGL2, GLSL, Geometria paramétrica |
| **Terreno Synthwave** (`synth-terrain`) | ●●●○○ | moderado | WebGL2, GLSL, Vertex displacement |
| **Grade de Cubos Instanciados** (`instanced-grid`) | ●●●○○ | moderado | WebGL2, drawArraysInstanced, gl_InstanceID |
| **Esfera de Mercúrio** (`liquid-orb`) | ●●●●○ | moderado | WebGL2, GLSL, Displacement |

</details>

<details open>
<summary><b>CSS & Interface</b> (7)</summary>

| Animação | Nível | Custo | Técnicas |
|---|---|---|---|
| **Grade Magnética** (`magnetic-grid`) | ●●○○○ | leve | Canvas 2D, Molas amortecidas, Campos de força |
| **Cartão Holográfico** (`holo-card`) | ●●○○○ | leve | CSS 3D, mix-blend-mode, Variáveis CSS |
| **Cena Guiada por Scroll** (`scroll-scene`) | ●●●○○ | leve | Scroll-driven, Position: sticky, Mini timeline engine |
| **Tipografia Cinética** (`kinetic-type`) | ●●○○○ | leve | DOM, Transforms 2D/3D, Per-letter animation |
| **Coleção de Loaders CSS** (`css-loaders`) | ●○○○○ | leve | CSS puro, @keyframes, conic-gradient |
| **Cartões com Holofote** (`spotlight-cards`) | ●●○○○ | leve | CSS Variables, radial-gradient, mask-composite |
| **Blob SVG Elástico** (`svg-blob`) | ●●●○○ | leve | SVG, Catmull-Rom → Bézier, Molas |

</details>

<details open>
<summary><b>Shaders & GLSL</b> (10)</summary>

| Animação | Nível | Custo | Técnicas |
|---|---|---|---|
| **Nebulosa Fluida** (`nebula-warp`) | ●●●○○ | intenso | WebGL2, GLSL, fBm |
| **Fractal de Julia** (`julia-set`) | ●●●○○ | intenso | WebGL2, GLSL, Números complexos |
| **Metabolhas Raymarched** (`sdf-metaballs`) | ●●●●● | intenso | WebGL2, GLSL, Ray marching |
| **Reação-Difusão** (`reaction-diffusion`) | ●●●●● | intenso | WebGL2, GLSL, Framebuffers float |
| **Fluido Interativo** (`fluid-sim`) | ●●●●● | intenso | WebGL2, Navier–Stokes, Ping-pong FBO |
| **Buraco Negro** (`black-hole`) | ●●●●● | intenso | WebGL2, GLSL, Geodésicas |
| **Aurora Boreal** (`aurora`) | ●●●○○ | moderado | WebGL2, GLSL, Volumetria em camadas |
| **Azulejos de Truchet** (`truchet-tiles`) | ●●○○○ | leve | WebGL2, GLSL, Grade procedural |
| **Lago de Ondas** (`wave-lake`) | ●●●●○ | moderado | WebGL2, Equação de onda, Ping-pong FBO |
| **Células de Voronoi** (`voronoi-glow`) | ●●●○○ | leve | WebGL2, GLSL, Ruído celular (Worley) |

</details>


## 🏗 Arquitetura

O projeto é **JavaScript clássico** (sem módulos ES, sem bundler), organizado em camadas que só dependem das de baixo.

```mermaid
flowchart TD
  subgraph Runtime["Núcleo (js/core.js)"]
    CORE["CORE: createStage · createFullscreen · createProgram<br/>createOrbit · createNoise · rng · mat4 · cores"]
  end
  REG["js/registry.js<br/>LAB.register · categorias · níveis"]
  ANIM["js/anim/*.js<br/>36 × LAB.register({ …, run(stage, P, CORE) })"]
  UTIL["js/util.js (U)<br/>h() · createControls · highlight · exportação"]
  APP["js/app.js<br/>roteador · catálogo · página da animação · favoritos"]
  PG["js/playground.js<br/>editor GLSL/JS"]
  ST["js/studio.js<br/>Estúdio de criação"]
  CORE --> ANIM
  REG --> ANIM
  ANIM --> APP
  UTIL --> APP
  UTIL --> PG
  UTIL --> ST
  CORE --> PG
  CORE --> ST
  PG --> APP
  ST --> APP
```

### Estrutura de pastas

```text
lumen/
├── index.html            só a marcação (nav, <main>, footer) e os <script> na ordem certa
├── css/
│   └── app.css           toda a estilização: tokens, layout, cartões, detalhe, Estúdio, playground
├── js/
│   ├── core.js           runtime compartilhado (stage, GL, matemática, ruído, câmera)
│   ├── registry.js       LAB: registro, categorias, níveis, custo
│   ├── anim/
│   │   ├── canvas.js     Canvas 2D (campo de fluxo, boids, tecido, texto, atratores, cerejeira)
│   │   ├── canvas2.js    fogos, N-corpos, constelação, espirógrafo
│   │   ├── canvas3.js    areia, jogo da vida, pêndulo duplo, esfera de Fibonacci, grade magnética
│   │   ├── shaders.js    nebulosa, Julia, metaballs, reação-difusão
│   │   ├── shaders2.js   fluido, buraco negro, aurora, Truchet, lago de ondas
│   │   ├── shaders3.js   Voronoi
│   │   ├── three-d.js    galáxia na GPU, nó iridescente
│   │   ├── three-d2.js   terreno synthwave, grade instanciada, esfera líquida
│   │   ├── ui.js         cartão holográfico, cena com scroll, tipografia cinética
│   │   └── ui2.js        loaders CSS, cartões com holofote, blob SVG
│   ├── util.js           helpers de DOM, controles, realce de sintaxe, exportação
│   ├── playground.js     editor GLSL/JS
│   ├── studio.js         Estúdio
│   └── app.js            roteador e telas
├── tools/
│   ├── build.js          junta tudo em dist/lumen.html e gera fragmentos de publicação
│   ├── docs.js           gera docs/CATALOGO.md e catalogo.json dos metadados reais
│   ├── shots.js          gera as imagens de docs/img
│   └── test.js           robô de testes (Playwright)
├── docs/                 catálogo gerado e imagens do README
└── dist/lumen.html       o app inteiro em um arquivo
```

### Roteador

Navegação por **hash** (`#home`, `#favorites`, `#studio`, `#playground`, `#anim-<id>`). Cada tela é uma função que devolve `{ el, mount, destroy }`: `mount()` cria os stages e `destroy()` libera tudo (loops, observadores, contextos WebGL). Quando o navegador suporta, a troca de tela usa a **View Transitions API**.

### Prévias do catálogo

Cada cartão mostra uma imagem real da animação. Elas são geradas por um stage **pausado, fora da tela**: o app avança alguns quadros de simulação, captura um JPEG e guarda em cache. Só **uma** animação fica ao vivo por vez (a do cartão sob o mouse); as de DOM usam um stage pausado que toca no hover.

## 📜 O contrato de uma animação

Toda animação é um objeto passado para `LAB.register`. O app lê os metadados para montar cartão, filtros, painel de controles, abas e exportação, então **adicionar uma animação não exige mexer em nenhuma tela**.

```js
LAB.register({
  id: 'minha-animacao',            // único, vira #anim-minha-animacao
  title: 'Minha Animação',
  category: 'particulas',          // particulas | shaders | 3d | generativo | ui
  difficulty: 3,                   // 1 a 5 (Iniciante … Especialista)
  perf: 'moderado',                // leve | moderado | intenso
  tech: ['Canvas 2D', 'Verlet'],   // aparecem na ficha técnica e na busca
  tags: ['física', 'mola'],
  summary: 'Uma frase que vende a animação.',
  how: ['Passo 1 do como funciona…', 'Passo 2…'],

  stage: { type: '2d' },           // '2d' | 'webgl' | 'dom' (+ maxDpr, touch, adaptive…)
  poster: { frames: 90, dt: 1/30 },// quantos quadros simular para a prévia do cartão

  params: [                        // vira o painel de controles, tudo ao vivo
    { key: 'count', label: 'Quantidade', type: 'range', min: 10, max: 500, step: 10, value: 200 },
    { key: 'mode',  label: 'Modo', type: 'select', value: 'a', options: [{ value: 'a', label: 'A' }] },
    { key: 'glow',  label: 'Brilho', type: 'toggle', value: true },
    { key: 'tint',  label: 'Cor', type: 'color', value: '#66ccff' },
  ],

  run: function run(stage, P, CORE) {   // ← AUTOCONTIDA: só usa stage, P e CORE
    stage.onResize(() => { /* recalcule o que depende do tamanho */ });
    stage.watch('count', () => { /* reaja a um parâmetro */ });
    stage.onFrame((t, dt) => { /* desenhe */ });
  },
});
```

**Regra de ouro:** `run` precisa ser **autocontida**. O app exibe `run.toString()` como código e o embute nos exports standalone; qualquer variável de fora quebraria quem copiou.

### Tipos de parâmetro

| `type` | Campos | Valor |
|---|---|---|
| `range` | `min`, `max`, `step`, `value` | número |
| `select` | `options: [{value, label}]`, `value` | string |
| `toggle` | `value` | booleano |
| `color` | `value` (`#rrggbb`) | string |

`P` é o objeto vivo de parâmetros: ler `P.count` dentro do loop sempre dá o valor atual do slider.

## 🧩 A API do núcleo (CORE)

### `CORE.createStage(host, opts)`

Cria o palco (canvas 2D, canvas WebGL2 ou camada DOM) e cuida de tudo que é chato: DPR, redimensionamento, loop, ponteiro, pausa e limpeza.

| Opção | Padrão | O que faz |
|---|---|---|
| `type` | `'2d'` | `'2d'`, `'webgl'` ou `'dom'` |
| `maxDpr` | `2` | teto da densidade de pixels |
| `quality` | `1` | multiplicador de resolução |
| `adaptive` | `false` | reduz a qualidade sozinho se o FPS cair de `minFps` |
| `touch` | `'none'` | `touch-action` do canvas |
| `alpha`, `antialias`, `depth` | `false` | opções do contexto |

| Membro | Descrição |
|---|---|
| `stage.w`, `stage.h`, `stage.dpr` | tamanho em px CSS e densidade |
| `stage.t`, `stage.dt`, `stage.frame`, `stage.fps` | tempo, passo (limitado a 50 ms), contador, FPS suavizado |
| `stage.pointer` | `x y nx ny sx sy dx dy down inside` (`s*` = suavizado, `n*` = −1..1) |
| `stage.ctx` / `stage.gl` / `stage.root` | contexto 2D, WebGL2 ou raiz DOM, conforme o tipo |
| `onFrame(fn)` | `fn(t, dt, stage)` a cada quadro |
| `onResize(fn)` | chamada já na hora do registro e a cada mudança de tamanho |
| `watch(keys, fn)` | reage à mudança de parâmetros |
| `onDestroy(fn)` | limpeza |
| `pause()` `play()` `toggle()` `tick(dt)` | controle do loop (e avanço manual) |
| `setSpeed(s)` `setQuality(q)` | velocidade e resolução |
| `capture(type, quality)` | imagem do canvas |

O loop **pausa sozinho** quando o palco sai da tela (`IntersectionObserver`) ou a aba fica em segundo plano (`visibilitychange`).

### Ajudantes

| Função | Para quê |
|---|---|
| `createFullscreen(stage, fragSrc)` | Triângulo que cobre a tela + fragment shader estilo Shadertoy. Uniforms prontos: `uRes`, `uTime`, `uMouse` |
| `createProgram(gl, vs, fs)` | Compila e liga, com erro de shader legível e sem vazamento de objetos |
| `createOrbit(stage, opts)` | Câmera orbital arrastável com inércia (`yaw`, `pitch`, `dist`, `auto`) |
| `createNoise(seed)` | Ruído de Perlin 3D (`n3`) e 2D (`n2`) |
| `rng(seed)` | Gerador pseudoaleatório determinístico (mulberry32) |
| `mat4` | `perspective`, `lookAt`, `multiply` |
| `hex`, `hsl`, `lerp`, `clamp`, `smoothstep`, `map`, `TAU` | utilidades |

### Exemplo mínimo: um shader em 12 linhas

```js
LAB.register({
  id: 'ondas', title: 'Ondas', category: 'shaders', difficulty: 1, perf: 'leve',
  tech: ['WebGL2', 'GLSL'], tags: ['ondas'], summary: 'Anéis que se expandem a partir do mouse.',
  how: ['Distância ao mouse alimenta um seno que anda com o tempo.'],
  stage: { type: 'webgl' }, poster: { frames: 2, dt: 1 / 30, t: 3 },
  params: [{ key: 'freq', label: 'Frequência', type: 'range', min: 4, max: 60, step: 1, value: 24 }],
  run: function run(stage, P, CORE) {
    const fs = CORE.createFullscreen(stage, `
      uniform float uFreq;
      void main() {
        vec2 uv = gl_FragCoord.xy / uRes, m = uMouse.xy / uRes;
        float d = distance(uv, m);
        outColor = vec4(vec3(0.5 + 0.5 * sin(d * uFreq - uTime * 3.0)) * vec3(0.3, 0.6, 1.0), 1.0);
      }`);
    stage.onFrame(() => fs.draw((p) => p.set('uFreq', P.freq)));
    stage.onDestroy(() => fs.destroy());
  },
});
```

## ➕ Como adicionar uma animação

1. **Escolha o arquivo.** Coloque o `LAB.register(...)` no arquivo da categoria em `js/anim/` ou crie um novo (por exemplo `js/anim/meus.js`).
2. **Se criou um arquivo novo**, inclua o `<script src="js/anim/meus.js"></script>` no `index.html`, **depois** de `registry.js` e **antes** de `util.js`.
3. **Escreva `run` autocontida** (veja o contrato acima) e preencha todos os metadados.
4. **Abra o app.** A animação já aparece no catálogo, com cartão, controles, abas, código e exportação. Nada mais para ligar.
5. **Teste:** `npm test` percorre todas as animações registradas automaticamente.
6. **Atualize a documentação:** `npm run build && npm run docs`.

**Checklist de qualidade** para uma animação nova:

- [ ] Funciona em 60 fps com os parâmetros padrão numa máquina comum
- [ ] Reage ao ponteiro (mouse e toque)
- [ ] Todos os `params` têm `min`/`max` seguros (nada que trave a página no extremo)
- [ ] Usa `stage.onDestroy` para liberar tudo que criou (buffers, programas, texturas, listeners)
- [ ] O poster (`poster.frames`) mostra uma cena bonita, não uma tela vazia
- [ ] `how` explica a ideia em 3 ou 4 passos, em linguagem simples
- [ ] Se injetar CSS, usa **classes com prefixo** (veja o FAQ)

## 📦 Exportação standalone

O botão de download do código gera uma página HTML **que funciona sozinha**: embute o núcleo (`__lumenCoreSrc`), os parâmetros que você deixou nos sliders e o `run` da animação.

```text
<!doctype html> … <div id="palco"> …
<script>
  const CORE = (function __lumenCore() { … })();    ← o núcleo inteiro
  const P = { count: 320, hue: 200, … };            ← seus parâmetros
  const run = function run(stage, P, CORE) { … };   ← a animação
  const stage = CORE.createStage(document.getElementById('palco'), …);
  run(stage, P, CORE);
</script>
```

Por isso a regra de `run` autocontida importa tanto: o que está no código exibido é, literalmente, o que roda e o que sai no arquivo.

## ⚡ Desempenho e memória

| Técnica | Onde | Efeito |
|---|---|---|
| **Pausa fora da tela e em aba oculta** | `createStage` | 0% de CPU/GPU gasto no que ninguém vê |
| **DPR limitado** (`maxDpr`) | todos os stages | evita desenhar 4× pixels em telas retina sem ganho visível |
| **Qualidade adaptativa** | `adaptive: true` | se o FPS cai, a resolução cai sozinha até estabilizar |
| **`dt` limitado a 50 ms** | loop | uma aba que "acorda" não causa um salto gigante na física |
| **Typed arrays e pooling** | partículas, fogos, Estúdio | nenhum objeto novo por quadro, sem pausas do coletor de lixo |
| **Spatial hashing e grade** | boids, constelação | vizinhança em O(n) em vez de O(n²) |
| **Baldes de cor** | constelação, esfera, grade magnética | dezenas de milhares de formas em poucos `fill()` |
| **Ping-pong de framebuffers** | fluido, reação-difusão, lago | simulação inteira na GPU, sem ler pixels de volta |
| **Uma animação ao vivo por vez** | catálogo | os cartões usam imagens em cache; só o hover ganha stage |
| **Limpeza completa** | `destroy()` | cada tela libera loops, observers, programas e contextos |
| **Brilho sem `shadowBlur`** | Estúdio | camadas translúcidas, muito mais barato |

Cada animação traz um selo **Leve / Moderado / Intenso (GPU)** e o HUD no palco mostra o FPS ao vivo e a resolução.

## ♿ Acessibilidade e responsividade

- **Teclado:** tudo é alcançável com Tab; foco visível (`:focus-visible`); atalhos documentados acima; abas com setas.
- **Movimento:** `prefers-reduced-motion` desliga o ticker, as entradas animadas e as transições decorativas.
- **Leitores de tela:** controles com `label`, botões com `aria-label`, regiões com `aria-live` onde há mensagens.
- **Contraste:** tema escuro único, com texto claro sobre fundo quase preto e acentos de alto brilho.
- **Responsivo:** grade do catálogo fluida, painel de controles que vira coluna abaixo de 1040 px, ajustes para 640 px e áreas seguras (`safe-area-inset-*`) em celulares com notch.

<table>
<tr>
<td width="50%"><img src="docs/img/mobile-estudio.jpg" alt="Estúdio no celular"></td>
<td width="50%"><img src="docs/img/mobile-detalhe.jpg" alt="Página de animação no celular"></td>
</tr>
</table>

## 🧪 Testes

`npm test` (`tools/test.js`) abre o app num Chromium real, com WebGL por software, e verifica:

- **Cada animação registrada**: abre a página, espera rodar, confere que não houve erro, que o HUD está vivo e que o quadro **não está em branco** (desvio padrão dos pixels da captura);
- Favoritos (salvar e listar), busca por texto, estado de "nada encontrado";
- Playground: os 6 exemplos de GLSL compilam, o erro de shader aparece **com a linha**, os exemplos de JS rodam;
- **Overflow horizontal** no celular, na home, no detalhe e no playground;
- Também foi verificado, à parte, o **Estúdio**: os 10 modelos, sorteio, salvar na coleção e geração de código.

> O teste usa renderização por software, então os números de FPS dele **não representam uma GPU real**. Servem para detectar travamentos e quadros vazios, não para medir desempenho.

## 🧠 Decisões de projeto

**Por que HTML, CSS e JS puros?** Para o projeto ser, ele mesmo, uma demonstração: o código que você lê no navegador é o que roda, sem build, sem etapa invisível. Também permite entregar o app inteiro em **um arquivo offline**.

**Por que scripts clássicos e não módulos ES?** Módulos não funcionam via `file://` em vários navegadores. Com scripts clássicos, o duplo clique no `index.html` sempre funciona.

**Por que Three.js ou GSAP não estão aqui?** O desafio era mostrar as técnicas por baixo: matrizes, câmera, shaders, integração numérica. O núcleo ocupa ~360 linhas. Dá para usar as bibliotecas dentro do Playground ou trocá-las no seu projeto se preferir.

**Por que `run` autocontida?** Para a transparência "código exibido = código executado = código exportado" valer de verdade.

**Por que um tema só?** Animações são mostradas sobre fundo escuro, onde cor e brilho têm mais contraste. O chrome da interface é neutro para a cor vir do conteúdo; cada categoria tem um matiz (`--hue`) que tinge cartões, foco e controles.

## ❓ FAQ e solução de problemas

<details>
<summary><b>A animação mostra "WebGL2 não está disponível"</b></summary>

Seu navegador ou dispositivo não expôs WebGL2. Verifique se a **aceleração de hardware** está ligada nas configurações do navegador e se ele está atualizado. As animações de Canvas e CSS continuam funcionando.
</details>

<details>
<summary><b>Está lento / o ventilador subiu</b></summary>

Abra o painel da animação e baixe **Qualidade** ou os parâmetros pesados (quantidade de partículas, passos de simulação, resolução). As marcadas como "Intenso (GPU)" pedem uma placa de vídeo de verdade. No Estúdio, reduza a quantidade (máx. 700) ou o brilho.
</details>

<details>
<summary><b>Tela cheia ou download não funcionam</b></summary>

Se o app estiver dentro de um <code>iframe</code> restrito (alguns visualizadores), o navegador bloqueia tela cheia, downloads e <code>print</code>. O app detecta isso e usa alternativas (por exemplo, captura em janela de imagem em vez de download). Abrindo o arquivo direto no navegador, tudo funciona.
</details>

<details>
<summary><b>Meus favoritos e minha coleção sumiram</b></summary>

Eles ficam no <code>localStorage</code> do navegador. Limpar os dados do site, usar janela anônima ou trocar de navegador/dispositivo os esconde. Para não perder uma criação do Estúdio, copie a <b>Receita (JSON)</b>.
</details>

<details>
<summary><b>Posso usar as animações no meu projeto?</b></summary>

Sim, a licença é MIT. Use <b>Copiar código</b> ou o <b>HTML standalone</b> de cada animação. A implementação depende só do núcleo (<code>CORE</code>), que o export já embute.
</details>

<details>
<summary><b>Criei CSS dentro de uma animação e ele bagunçou outras telas</b></summary>

O CSS injetado por uma animação de DOM é global. Use sempre classes com prefixo único (<code>ldr-</code>, <code>spl-</code>…). Classes curtas como <code>.cl</code> colidiram uma vez com o realce de sintaxe da aba de código e cobriram a tela; foi um bug real corrigido e virou regra.
</details>

## 🗺 Roadmap

- [ ] Desenhar o **caminho** do movimento com o mouse no Estúdio
- [ ] Exportar criações do Estúdio como **GIF/WebM** (via `MediaRecorder`)
- [ ] Modo claro e tema de alto contraste
- [ ] Mais modelos prontos e formas (setas, folhas, nuvem)
- [ ] Animações com **WebGPU** quando o suporte for amplo
- [ ] Compartilhar receita por link
- [ ] Um modo "apresentação" que passa o catálogo em tela cheia

Sugestões e correções são bem-vindas.

## 🙏 Créditos e referências

Os algoritmos têm origem em trabalhos públicos; as implementações aqui são originais.

- **Ruído de Perlin melhorado**: Ken Perlin, *Improving Noise*, SIGGRAPH 2002.
- **Boids**: Craig Reynolds, *Flocks, Herds, and Schools*, 1987.
- **Integração de Verlet** e tecido com restrições: Thomas Jakobsen, *Advanced Character Physics*, GDC 2001.
- **Fluidos estáveis (advecção semi-lagrangiana, projeção)**: Jos Stam, *Stable Fluids*, 1999.
- **Reação-difusão (Gray–Scott)**: Pearson, 1993; visualizações de Karl Sims.
- **Atratores** (Lorenz, Aizawa, Thomas, Halvorsen) e **Runge–Kutta 4**: clássicos da dinâmica não linear.
- **Ruído celular (Worley)**: Steven Worley, *A Cellular Texture Basis Function*, SIGGRAPH 1996; técnicas de distância de borda de Inigo Quilez.
- **Autômato celular**: John Conway, *Game of Life*, 1970.
- **Pêndulo duplo**: equações de Lagrange, integradas com Runge–Kutta–Nyström.
- **Ângulo áureo / filotaxia**: Vogel, 1979.
- **Tipografia**: Instrument Sans, Syne e JetBrains Mono (Google Fonts, licença OFL), com fallbacks de sistema quando offline.

## 📄 Licença

[MIT](LICENSE). Use, modifique e distribua à vontade.

<div align="center">
<sub>Feito com Canvas, WebGL e curiosidade.</sub>
</div>
