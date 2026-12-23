<div align="center">

<img src="docs/img/home.jpg" alt="LUMEN: página inicial com o fundo de fios luminosos animados em WebGL" width="100%"/>

# LUMEN

### Animação que roda de verdade.

**Um laboratório interativo com 36 animações web avançadas, um Estúdio onde qualquer pessoa cria a própria animação e um playground de shaders. Zero dependências em tempo de execução, PWA instalável e um arquivo único para abrir offline.**

![animações](https://img.shields.io/badge/animações-36-8b5cf6?style=for-the-badge)
![dependências](https://img.shields.io/badge/dependências-0-22c55e?style=for-the-badge)
![WebGL2](https://img.shields.io/badge/WebGL2-GLSL%20ES%203.0-06b6d4?style=for-the-badge)
![Canvas](https://img.shields.io/badge/Canvas-2D-f59e0b?style=for-the-badge)
![PWA](https://img.shields.io/badge/PWA-instalável-0ea5e9?style=for-the-badge)
![licença](https://img.shields.io/badge/licença-MIT-64748b?style=for-the-badge)

### [Abrir o Lumen Lab →](https://lumen-lab-six.vercel.app)

[Início rápido](#-início-rápido) · [Tour](#-tour-do-app) · [Estúdio](#-estúdio-crie-a-sua-animação) · [Catálogo](#-catálogo) · [Arquitetura](#-arquitetura) · [Testes](#-testes)

</div>

---

## 🔭 O que é

LUMEN é uma **biblioteca viva de animações para quem faz front-end**. Cada item do catálogo é uma animação real, calculada e desenhada no seu navegador — não é GIF nem vídeo. Você pode:

1. **Ver** a animação rodando em tempo real, em tela cheia se quiser;
2. **Mexer** em cada parâmetro (320 no total) com sliders, seletores e cores, e ver o efeito na hora;
3. **Ler** o código-fonte exato que está rodando, com realce de sintaxe e explicação "como funciona";
4. **Levar** para o seu projeto: copiar a implementação ou baixar uma página HTML standalone com os parâmetros que você deixou;
5. **Criar a sua própria** no Estúdio, sem escrever código;
6. **Experimentar** no Playground, com editores de GLSL e de JavaScript que compilam enquanto você digita.

Tudo em **HTML, CSS e JavaScript puros** — sem framework, sem bundler e sem CDN em tempo de execução (só as fontes do Google Fonts, com fallback de sistema quando offline). O código que você lê no navegador é o que roda.

<div align="center">
<img src="docs/img/mosaico.jpg" alt="Mosaico com as 36 animações do catálogo" width="100%">
<sub>As 36 animações do catálogo, capturadas do próprio app.</sub>
</div>

## ✨ Destaques

| | |
|---|---|
| **36 animações reais** | Shaders GLSL, física de partículas, 3D em WebGL2, autômatos, simulação de fluidos, CSS avançado e SVG. Nada é vídeo. |
| **Estúdio de criação** | 15 formas, 9 movimentos, 8 paletas, fundo, mouse interativo, 10 modelos prontos, coleção salva e exportação de código. |
| **Playground** | Editor de GLSL (sliders gerados por comentários `// @range`) e de JavaScript, com erro de shader mostrado na linha certa. |
| **Código que você pode usar** | O código exibido **é** o código que roda (`run.toString()`), não uma cópia escrita à parte. |
| **Zero dependências** | Nada de npm ou bundler para rodar o app. Playwright só entra nos testes e nas capturas. |
| **PWA instalável** | Manifest + service worker (`stale-while-revalidate`): instala na tela inicial, abre offline depois da primeira visita e tem atalhos para Estúdio, Favoritos e Playground. |
| **Desempenho com cuidado** | Pausa fora da tela, DPR limitado/adaptativo, qualidade adaptativa, pooling, typed arrays e uma única animação ao vivo nos cartões. |
| **Responsivo e acessível** | Do celular ao monitor largo, navegação por teclado, foco visível e `prefers-reduced-motion` respeitado. |
| **Testado** | Um robô (Playwright/Chromium) percorre as 36 animações, o Estúdio, favoritos, busca, playground e overflow no celular. |

## 🚀 Início rápido

### 1. Só abrir (offline, sem instalar nada)

Abra **`dist/lumen.html`** com duplo clique: é o app inteiro em um arquivo único (≈ 450 KB).

### 2. Pasta de projeto

Abrir o `index.html` direto (`file://`) funciona. Se preferir um servidor local:

```bash
npm start                       # python3 -m http.server 8080
# abra http://localhost:8080
```

### 3. Desenvolvimento

```bash
npm install            # só instala o Playwright (testes e capturas)
npm run build          # gera dist/lumen.html + fragmentos de publicação
npm run docs           # regenera docs/CATALOGO.md e docs/catalogo.json
npm run shots          # regenera as imagens de docs/img
npm test               # robô de testes nas 36 animações
```

> **Requisito:** navegador moderno com **WebGL2** (Chrome, Edge, Firefox, Safari 15+) para as animações de shader e 3D. As de Canvas 2D e CSS/DOM rodam sem WebGL; onde ele falta, o app mostra uma mensagem clara em vez de quebrar.

## 🧭 Tour do app

### Catálogo (`#home`)
Busca por texto (atalho `/`), filtros por categoria, nível de dificuldade e família de técnica (Canvas 2D, WebGL2/GLSL, CSS/DOM) e ordenação (destaque, mais simples, mais avançadas, A–Z). Os cartões mostram uma prévia real capturada do próprio app; ao passar o mouse, a animação ganha vida — só uma por vez.

### Página de cada animação (`#anim-<id>`)
Palco grande com barra de ferramentas (pausar, velocidade, qualidade, captura de imagem, tela cheia, favoritar), painel de controles ao vivo, HUD com FPS/resolução, selo de custo (**Leve / Moderado / Intenso (GPU)**) e abas **Código**, **Como funciona** e **Tecnologia**, além de animações relacionadas. No celular, deslizar para o lado troca de animação.

### Código-fonte e exportação
Realce de sintaxe (JS, GLSL embutido e HTML) e três saídas: a **implementação**, uma **página HTML standalone** que funciona sozinha e os **parâmetros** atuais dos controles. Também dá para mandar a animação para o Playground e editar a partir dela.

### Playground (`#playground`)
Edite GLSL ou JavaScript e veja o resultado a cada tecla. Comentários `// @range min max padrão` viram sliders automaticamente, e dá para carregar o código de qualquer animação do catálogo como ponto de partida.

### Favoritos e atalhos (`#favorites`)
Favoritos e a coleção do Estúdio ficam salvos no navegador (`localStorage`, com fallback em memória se ele estiver bloqueado) — limpar os dados do site os apaga; para guardar uma criação, copie a **Receita (JSON)**.

| Tecla | Ação |
|---|---|
| `/` | Foca a busca do catálogo |
| `Espaço` | Pausa ou retoma a animação aberta |
| `←` `→` | Animação anterior / próxima |
| `F` | Favorita a animação aberta |
| `Esc` | Limpa a busca, fecha a captura de imagem |

## 🎨 Estúdio: crie a sua animação (`#studio`)

O Estúdio monta a sua animação **sem escrever código** — e, se quiser, você leva o código embora. No celular, a prévia fica fixa e os controles viram acordeões.

| Bloco | Opções |
|---|---|
| **Formas** (misture quantas quiser) | bolinha, quadrado, triângulo, estrela, coração, losango, hexágono, cruz, flor, lua, raio, anel, brilho, gota e **letra/emoji** |
| **Movimento** | flutuar, cair, subir, quicar, fonte, enxame, órbita, espiral, onda |
| **Cores** | 8 paletas (Neon, Pôr do sol, Oceano, Doce, Floresta, Ouro, Tinta, Amor), até 6 cores próprias, arco-íris animado |
| **Ajustes** | quantidade (até 700), tamanho e variação, velocidade, giro, pulsar, gravidade, rastro, brilho, preenchimento (cheio, contorno, vidro), mistura aditiva |
| **Fundo e mouse** | degradê ou cor sólida; mouse ignora, atrai, repele ou **segue**; clique dispara onda de choque |

Além disso: **10 modelos prontos**, botão **Surpreenda-me** (receita aleatória), captura de imagem, tela cheia e **coleção** com até 12 criações guardadas no navegador.

O código da criação se reescreve conforme você mexe, em três formatos: **Implementação** (função `run()` + parâmetros), **HTML standalone** (página completa) e **Receita (JSON)** — só os parâmetros, para compartilhar e importar de volta em **Importar receita**.

## 📚 Catálogo

**36 animações · 5 categorias · 320 parâmetros ajustáveis ao vivo.** A lista detalhada, com resumo, nível, custo e técnicas de cada animação, é gerada dos metadados reais em [`docs/CATALOGO.md`](docs/CATALOGO.md) (e em JSON, em [`docs/catalogo.json`](docs/catalogo.json)) — não edite à mão; rode `npm run docs`.

| Categoria | Qtd. | Exemplos |
|---|---:|---|
| Shaders & GLSL | 10 | Nebulosa Fluida, Buraco Negro, Fluido Interativo, Reação-Difusão |
| Partículas & Física | 8 | Murmuração (boids), Tecido Verlet, Gravidade Orbital, Areia e Água |
| CSS & Interface | 7 | Cartão Holográfico, Tipografia Cinética, Coleção de Loaders CSS |
| 3D em tempo real | 6 | Galáxia na GPU, Nó Toroidal Iridescente, Esfera de Mercúrio |
| Generativo & Procedural | 5 | Campo de Fluxo, Atratores Estranhos, Jogo da Vida |

## 🏗 Arquitetura

JavaScript clássico com scripts carregados em ordem pelo `index.html` — sem módulos nem build para rodar:

```
.
├── index.html              casca do app (carrega css + js em ordem)
├── css/app.css             estilos de todo o app
├── js/
│   ├── core.js             núcleo (CORE): stage Canvas/WebGL2, shaders,
│   │                       câmera orbital, DPR, pausa fora da tela
│   ├── registry.js         LAB: registro das animações, categorias, níveis
│   ├── anim/               as 36 animações (canvas*, shaders*, three-d*, ui*)
│   ├── util.js             utilidades (realce de código, exportação…)
│   ├── playground.js       editores GLSL/JS ao vivo
│   ├── studio.js           Estúdio de criação
│   └── app.js              roteador por hash, catálogo, página da animação
├── assets/                 ícones do PWA
├── manifest.webmanifest    PWA (nome, ícones, atalhos)
├── sw.js                   service worker (offline após a 1ª visita)
├── docs/                   CATALOGO.md, catalogo.json e imagens (gerados)
├── tools/                  build.js, docs.js, shots.js, test.js
├── dist/                   lumen.html (arquivo único) e fragmentos
└── vercel.json             deploy estático na Vercel (sem build)
```

- **Roteador por hash** (`#home`, `#anim-<id>`, `#favorites`, `#studio`, `#playground`); cada tela devolve `{ el, mount, destroy }` e `destroy()` libera loops, observadores e contextos WebGL. Quando suportado, a troca de tela usa a **View Transitions API**.
- **Contrato de uma animação:** cada arquivo em `js/anim/` chama `LAB.register({ id, title, category, params, run(stage, P, CORE), … })`; os `params` viram o painel de controles ao vivo e alimentam o catálogo gerado.
- **Prévias:** cada cartão mostra uma imagem real da animação, gerada por um stage pausado fora da tela e guardada em cache; só a animação sob o mouse fica ao vivo.
- **Por que sem Three.js/GSAP?** O desafio é mostrar as técnicas por baixo — matrizes, câmera, shaders, integração numérica. O núcleo (`core.js`) tem ~360 linhas.

### Como adicionar uma animação

1. Crie a definição com `LAB.register({...})` em um arquivo de `js/anim/` (ou um novo, incluído no `index.html` e no `sw.js`).
2. Descreva `params` — eles viram os controles automaticamente.
3. Rode `npm test` (percorre todas as animações registradas).
4. Atualize a documentação: `npm run build && npm run docs`.

## 📦 Exportação standalone

`npm run build` (`tools/build.js`) embute CSS e JS do `index.html` e gera:

- `dist/lumen.html` — app inteiro em um arquivo, abre offline com duplo clique;
- `dist/artifact.html` — fragmento pronto para publicar;
- `dist/artifact-multi.html` — versão com arquivos separados.

## 🧪 Testes

`npm test` (`tools/test.js`, Playwright + Chromium com WebGL por software) verifica as 36 animações (erros, controles, código), favoritos, busca (inclusive estado vazio), playground GLSL/JS, HTML standalone e overflow horizontal no celular. Requer `npm install` antes (baixa o Playwright).

## 🗺 Roadmap

- [ ] Desenhar o **caminho** do movimento com o mouse no Estúdio
- [ ] Exportar criações do Estúdio como **GIF/WebM** (via `MediaRecorder`)
- [ ] Modo claro e tema de alto contraste
- [ ] Mais modelos prontos e formas (setas, folhas, nuvem)
- [ ] Animações com **WebGPU** quando o suporte for amplo
- [ ] Compartilhar receita por link
- [ ] Modo "apresentação" que passa o catálogo em tela cheia

## 🙏 Créditos e referências

Os algoritmos têm origem em trabalhos públicos; as implementações aqui são originais. Entre eles: ruído de Perlin (SIGGRAPH 2002), boids de Craig Reynolds (1987), integração de Verlet, fluidos estáveis de Jos Stam (1999), reação-difusão de Gray–Scott, atratores de Lorenz/Aizawa/Thomas/Halvorsen, ruído celular de Worley e o Jogo da Vida de Conway. Tipografia: Instrument Sans, Syne e JetBrains Mono (Google Fonts, OFL), com fallbacks de sistema offline.

## 📄 Licença

[MIT](LICENSE). Use, modifique e distribua à vontade.

<div align="center">
<sub>Feito com Canvas, WebGL e curiosidade.</sub>
</div>
