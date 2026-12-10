# Catálogo de animações

> Gerado automaticamente por `node tools/docs.js` a partir dos metadados de cada `LAB.register`. Não edite à mão.

**36 animações** · 5 categorias · 320 parâmetros ajustáveis ao vivo

## Generativo & Procedural (5)

| Animação | Nível | Custo | Técnicas | Arquivo |
|---|---|---|---|---|
| **Campo de Fluxo** <br><sub>Milhares de partículas seguem um campo vetorial de ruído de Perlin 3D e desenham trilhas luminosas.</sub> | ●●●○○ Intermediário | moderado | Canvas 2D, Ruído de Perlin, Partículas | `js/anim/canvas.js` |
| **Atratores Estranhos** <br><sub>Milhares de trajetórias de sistemas caóticos reais — Lorenz, Aizawa, Thomas e Halvorsen — integradas com Runge-Kutta e projetadas em 3D com câmera orbital arrastável.</sub> | ●●●○○ Intermediário | moderado | Canvas 2D, Runge-Kutta 4, Projeção 3D | `js/anim/canvas.js` |
| **Cerejeira Procedural** <br><sub>Uma árvore inteira gerada por regras: ramificação recursiva, crescimento por níveis, vento que se acumula do tronco às pontas e pétalas à deriva.</sub> | ●●●○○ Intermediário | leve | Canvas 2D, Recursão, L-system simplificado, PRNG com semente | `js/anim/canvas.js` |
| **Espirógrafo Harmônico** <br><sub>O brinquedo clássico recriado com as equações reais: uma engrenagem rolando por dentro ou por fora de outra, com a caneta em um ponto qualquer.</sub> | ●●○○○ Básico | leve | Canvas 2D, Curvas paramétricas, Hipotrocoide e epitrocoide | `js/anim/canvas2.js` |
| **Jogo da Vida** <br><sub>O autômato de Conway com cores pela idade da célula e um rastro fantasma das que morreram.</sub> | ●●○○○ Básico | leve | Canvas 2D, Autômato celular, Regras B/S, Toro | `js/anim/canvas3.js` |

## Partículas & Física (8)

| Animação | Nível | Custo | Técnicas | Arquivo |
|---|---|---|---|---|
| **Murmuração** <br><sub>Um bando de centenas de agentes com três regras simples — separar, alinhar, aproximar — gera o balé coletivo dos estorninhos.</sub> | ●●●●○ Avançado | moderado | Canvas 2D, Boids, Spatial hashing | `js/anim/canvas.js` |
| **Tecido Verlet** <br><sub>Um tecido simulado ponto a ponto: arraste-o, rasgue-o com o ponteiro e veja o vento de ruído de Perlin ondulá-lo.</sub> | ●●●●○ Avançado | moderado | Canvas 2D, Integração de Verlet, Restrições | `js/anim/canvas.js` |
| **Tipografia de Partículas** <br><sub>O texto é desenhado fora da tela, amostrado pixel a pixel e transformado em milhares de partículas presas por molas ao seu lugar.</sub> | ●●●○○ Intermediário | moderado | Canvas 2D, Pixel sampling, Molas | `js/anim/canvas.js` |
| **Fogos de Artifício** <br><sub>Foguetes sobem, explodem no ápice e espalham milhares de faíscas com gravidade e arrasto do ar.</sub> | ●●●○○ Intermediário | moderado | Canvas 2D, Física de partículas, Object pooling | `js/anim/canvas2.js` |
| **Gravidade Orbital** <br><sub>Até 16 mil estrelas de teste orbitando buracos negros que se atraem mutuamente: um disco, um sistema binário ou a colisão de duas galáxias.</sub> | ●●●○○ Intermediário | moderado | Canvas 2D, Gravidade newtoniana, Problema restrito de N-corpos | `js/anim/canvas2.js` |
| **Rede de Constelação** <br><sub>O clássico fundo "plexus" feito direito: partículas à deriva ligadas por linhas que ficam mais finas com a distância.</sub> | ●●○○○ Básico | leve | Canvas 2D, Spatial hashing, Grafos geométricos | `js/anim/canvas2.js` |
| **Areia e Água** <br><sub>Uma caixa de areia viva: pinte areia, água e pedra com o mouse.</sub> | ●●●○○ Intermediário | moderado | Canvas 2D, Autômato celular, ImageData, Simulação de grãos | `js/anim/canvas3.js` |
| **Pêndulo Duplo (Caos)** <br><sub>Dezenas de pêndulos duplos largados quase do mesmo ponto: no começo andam juntos e, de repente, cada um segue um destino.</sub> | ●●●●○ Avançado | leve | Canvas 2D, Mecânica Lagrangiana, Runge–Kutta 4, Sistemas caóticos | `js/anim/canvas3.js` |

## 3D em tempo real (6)

| Animação | Nível | Custo | Técnicas | Arquivo |
|---|---|---|---|---|
| **Esfera de Fibonacci** <br><sub>Milhares de pontos distribuídos uniformemente numa esfera pelo ângulo áureo, deformados por ruído 3D que respira e girados por uma câmera de órbita.</sub> | ●●●○○ Intermediário | moderado | Canvas 2D, 3D por projeção, Ruído de Perlin 3D, Ângulo áureo | `js/anim/canvas3.js` |
| **Galáxia na GPU** <br><sub>Até 400 mil estrelas geradas inteiramente no vertex shader — sem enviar um único vértice da CPU.</sub> | ●●●●○ Avançado | intenso | WebGL2, GLSL, Vertex shader, gl.POINTS, Blending aditivo | `js/anim/three-d.js` |
| **Nó Toroidal Iridescente** <br><sub>Uma malha 3D gerada por código: um nó toroidal (p,q) varrido por um tubo com quadro de referência, sombreado com Fresnel, reflexo de estúdio e filme fino iridescente.</sub> | ●●●●○ Avançado | moderado | WebGL2, GLSL, Geometria paramétrica, Fresnel, Iridescência | `js/anim/three-d.js` |
| **Terreno Synthwave** <br><sub>A estrada infinita dos anos 80: uma malha de 30 mil triângulos deslocada no vertex shader por ruído, linhas de grade antialiasadas por derivadas, um sol listrado e neblina de horizonte.</sub> | ●●●○○ Intermediário | moderado | WebGL2, GLSL, Vertex displacement, gl_VertexID, fwidth | `js/anim/three-d2.js` |
| **Grade de Cubos Instanciados** <br><sub>Até 20 mil cubos desenhados em uma única chamada de draw: o shader decide posição, altura e cor de cada um pelo gl_InstanceID.</sub> | ●●●○○ Intermediário | moderado | WebGL2, drawArraysInstanced, gl_InstanceID, Iluminação difusa | `js/anim/three-d2.js` |
| **Esfera de Mercúrio** <br><sub>Uma gota de metal líquido: uma esfera deformada por ruído 3D no vertex shader, com normais recalculadas por diferenças finitas e refletindo um estúdio de luz criado em código.</sub> | ●●●●○ Avançado | moderado | WebGL2, GLSL, Displacement, Normais por diferenças finitas, Env map procedural | `js/anim/three-d2.js` |

## CSS & Interface (7)

| Animação | Nível | Custo | Técnicas | Arquivo |
|---|---|---|---|---|
| **Grade Magnética** <br><sub>Uma grade de pontos que reage ao cursor como limalha de ferro num ímã: empurra, puxa ou faz girar, volta ao lugar com mola e, ao clicar, dispara uma onda de choque que atravessa tudo.</sub> | ●●○○○ Básico | leve | Canvas 2D, Molas amortecidas, Campos de força, Ondas de choque | `js/anim/canvas3.js` |
| **Cartão Holográfico** <br><sub>Um cartão colecionável que inclina em 3D, reflete luz e exibe um foil arco-íris que desliza conforme o ponteiro — tudo com CSS (gradientes e blend modes) e uma mola amortecida em JS.</sub> | ●●○○○ Básico | leve | CSS 3D, mix-blend-mode, Variáveis CSS, Mola amortecida | `js/anim/ui.js` |
| **Cena Guiada por Scroll** <br><sub>Um mini ScrollTrigger escrito do zero: a cena fica fixada (pin) enquanto o scroll controla uma linha do tempo com keyframes — céu que escurece, sol e lua em arco, montanhas em parallax e capítulos que surgem.</sub> | ●●●○○ Intermediário | leve | Scroll-driven, Position: sticky, Mini timeline engine, Easing | `js/anim/ui.js` |
| **Tipografia Cinética** <br><sub>Quatro motores de animação de texto sobre as mesmas letras: onda senoidal, campo magnético que reage ao ponteiro, decodificação estilo "hacker" e flip 3D escalonado.</sub> | ●●○○○ Básico | leve | DOM, Transforms 2D/3D, Per-letter animation, requestAnimationFrame | `js/anim/ui.js` |
| **Coleção de Loaders CSS** <br><sub>Doze indicadores de carregamento feitos só com CSS — sem imagens, sem JavaScript na animação.</sub> | ●○○○○ Iniciante | leve | CSS puro, @keyframes, conic-gradient, mask, color-mix() | `js/anim/ui2.js` |
| **Cartões com Holofote** <br><sub>Uma luz única atravessa a grade inteira: cada cartão recebe a posição do ponteiro em coordenadas locais e revela um brilho interno e uma borda iluminada — o efeito dos sites de produto modernos, só com variáveis CSS.</sub> | ●●○○○ Básico | leve | CSS Variables, radial-gradient, mask-composite, Pointer events | `js/anim/ui2.js` |
| **Blob SVG Elástico** <br><sub>Camadas de blobs SVG cujos pontos de controle são molas amortecidas: respiram com ruído senoidal e fogem do ponteiro como gelatina.</sub> | ●●●○○ Intermediário | leve | SVG, Catmull-Rom → Bézier, Molas, mix-blend-mode, filter: blur | `js/anim/ui2.js` |

## Shaders & GLSL (10)

| Animação | Nível | Custo | Técnicas | Arquivo |
|---|---|---|---|---|
| **Nebulosa Fluida** <br><sub>Gás cósmico procedural: ruído fractal (fBm) deformado por ele mesmo duas vezes — a técnica de domain warping — com campo de estrelas e uma lente gravitacional que segue o ponteiro.</sub> | ●●●○○ Intermediário | intenso | WebGL2, GLSL, fBm, Domain warping | `js/anim/shaders.js` |
| **Fractal de Julia** <br><sub>O conjunto de Julia calculado por pixel na GPU, com coloração suave (sem faixas), brilho por orbit-trap e navegação: arraste para mover, ajuste o zoom e deixe a constante c percorrer o círculo mágico — ou controle-a com o ponteiro.</sub> | ●●●○○ Intermediário | intenso | WebGL2, GLSL, Números complexos, Smooth coloring | `js/anim/shaders.js` |
| **Metabolhas Raymarched** <br><sub>Uma cena 3D inteira calculada num único fragment shader, sem malhas: esferas orgânicas fundidas por união suave, material iridescente, sombras suaves, oclusão ambiente e um piso com brilho.</sub> | ●●●●● Especialista | intenso | WebGL2, GLSL, Ray marching, SDF | `js/anim/shaders.js` |
| **Reação-Difusão** <br><sub>O modelo de Gray-Scott rodando 100% na GPU: dois químicos que reagem e se difundem geram corais, labirintos e células que se dividem.</sub> | ●●●●● Especialista | intenso | WebGL2, GLSL, Framebuffers float, Ping-pong, Gray-Scott | `js/anim/shaders.js` |
| **Fluido Interativo** <br><sub>Dinâmica de fluidos incompressível rodando inteira na GPU: velocidade, pressão e tinta vivem em texturas.</sub> | ●●●●● Especialista | intenso | WebGL2, Navier–Stokes, Ping-pong FBO, RGBA16F, Projeção de pressão | `js/anim/shaders2.js` |
| **Buraco Negro** <br><sub>Cada pixel dispara um raio de luz que é curvado passo a passo pela gravidade de Schwarzschild.</sub> | ●●●●● Especialista | intenso | WebGL2, GLSL, Geodésicas, Relatividade geral, Ray tracing | `js/anim/shaders2.js` |
| **Aurora Boreal** <br><sub>Cortinas de luz verde e violeta sobre um lago calmo, desenhadas por um shader original: dezenas de camadas de altura soma­das ao longo do raio de visão, montanhas em silhueta e o céu refletido na água com ondulação suave.</sub> | ●●●○○ Intermediário | moderado | WebGL2, GLSL, Volumetria em camadas, Reflexo em água | `js/anim/shaders2.js` |
| **Azulejos de Truchet** <br><sub>Uma grade de tiles com dois arcos cada, que giram 90° em momentos diferentes e reconectam o desenho em tempo real.</sub> | ●●○○○ Básico | leve | WebGL2, GLSL, Grade procedural, Distância assinada, fwidth | `js/anim/shaders2.js` |
| **Lago de Ondas** <br><sub>Uma equação de onda 2D resolvida a cada quadro na GPU: toque para soltar gotas, deixe chover ou arraste para criar marolas.</sub> | ●●●●○ Avançado | moderado | WebGL2, Equação de onda, Ping-pong FBO, RGBA32F, Refração | `js/anim/shaders2.js` |
| **Células de Voronoi** <br><sub>Pontos em movimento dividem a tela em células de Voronoi, com bordas de neon, cor própria por célula e brilho interno.</sub> | ●●●○○ Intermediário | leve | WebGL2, GLSL, Ruído celular (Worley), Distância de borda | `js/anim/shaders3.js` |

