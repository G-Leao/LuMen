# ◉ LUMEN LAB
### Interactive Web Animation Laboratory

<p align="center">
  <strong>EXPLORE. EXPERIMENT. CREATE.</strong>
  <br/>
  Um laboratório criativo para explorar os limites das animações web.
</p>

<p align="center">
  <a href="https://lumen-lab.vercel.app/">LIVE DEMO</a> ·
  <a href="#-sobre-o-projeto">SOBRE</a> ·
  <a href="#-experiências">EXPERIÊNCIAS</a> ·
  <a href="#-playground">PLAYGROUND</a>
</p>

---

## ◉ 01 — Sobre o projeto

**LUMEN LAB** é um laboratório interativo dedicado à exploração de animações, efeitos visuais e experiências gráficas diretamente no navegador.

A proposta é transformar conceitos de desenvolvimento visual em experiências práticas: em vez de apenas observar uma animação, você pode interagir com ela, modificar seus parâmetros, investigar sua implementação e experimentar novas possibilidades.

De simulações físicas a shaders executados pela GPU, cada experiência foi construída para demonstrar diferentes técnicas de programação gráfica e animação web.

> Não é apenas sobre ver o que a tecnologia pode fazer. É sobre entender, experimentar e construir.

## ◉ 02 — Experiências

O laboratório reúne 15 experiências interativas, organizadas em diferentes categorias.

| Categoria | Experiências |
|:--|:--|
| `GENERATIVE` | Campo de Fluxo, Atratores Estranhos, Cerejeira Procedural |
| `PARTICLES` | Murmuração, Tecido Verlet, Tipografia de Partículas |
| `SHADERS` | Nebulosa Fluida, Fractal de Julia, Metabolhas Raymarched, Reação-Difusão |
| `3D` | Galáxia na GPU, Nó Toroidal Iridescente |
| `INTERFACE` | Cartão Holográfico, Cena Guiada por Scroll, Tipografia Cinética |

### O que você pode explorar?

- Simulações de partículas e comportamento coletivo.
- Sistemas generativos e padrões matemáticos.
- Shaders fragmentados com GLSL.
- Renderização 3D diretamente com WebGL2.
- Animações tipográficas e transformações 3D.
- Efeitos visuais responsivos à interação do usuário.
- Simulações físicas utilizando sistemas de partículas.

## ◉ 03 — Recursos interativos

**01. Interactive Catalog**

Explore as experiências em um catálogo com busca, filtros por categoria, dificuldade e desempenho.

**02. Live Controls**

Modifique parâmetros como velocidade, intensidade, cores e outros atributos em tempo real, observando imediatamente o resultado.

**03. Source Code Explorer**

Investigue a implementação de cada experiência, visualize o código-fonte e copie os exemplos para seus próprios projetos.

**04. Favorites System**

Salve suas experiências favoritas e mantenha sua seleção disponível entre sessões.

**05. Standalone Export**

Exporte experiências como arquivos HTML independentes, permitindo executar animações individualmente.

**06. Keyboard Shortcuts**

Navegue pelo laboratório utilizando atalhos de teclado.

| Atalho | Ação |
|:--|:--|
| `/` | Abrir a busca |
| `Space` | Pausar ou continuar |
| `←` / `→` | Navegar entre experiências |
| `F` | Adicionar aos favoritos |

## ◉ 04 — Playground

O Playground é o espaço para experimentar, modificar e desenvolver suas próprias animações.

Ele oferece dois ambientes de criação:

### GLSL Shader Editor

Escreva shaders GLSL e visualize os resultados diretamente na GPU.

- Editor de shaders.
- Compilação em tempo real.
- Visualização instantânea.
- Parâmetros configuráveis.
- Exemplos prontos para experimentação.

### JavaScript Animation Editor

Desenvolva animações utilizando JavaScript e o motor gráfico compartilhado do LUMEN.

- Editor de código com destaque de sintaxe.
- Execução instantânea.
- Configuração de parâmetros via JSON.
- Carregamento de exemplos do catálogo.
- Exportação de HTML independente.

**O objetivo:** transformar o aprendizado de animações web em uma experiência prática.

## ◉ 05 — Tecnologias

O projeto utiliza tecnologias nativas da plataforma web, sem depender de frameworks gráficos externos.

| Tecnologia | Aplicação |
|:--|:--|
| HTML5 | Estrutura e organização |
| CSS3 | Interface, responsividade e animações |
| JavaScript | Lógica, interações e motor de animação |
| Canvas API | Renderização gráfica 2D |
| WebGL2 | Renderização acelerada por GPU |
| GLSL ES 3.00 | Programação de shaders |
| LocalStorage | Persistência de preferências e favoritos |
| requestAnimationFrame | Ciclos de animação |

### Architecture

O laboratório possui um motor central compartilhado, responsável por fornecer recursos matemáticos, renderização, gerenciamento de cenas, interação com o ponteiro e ciclo de vida das animações.

Essa arquitetura permite que diferentes experiências utilizem a mesma infraestrutura sem precisar reconstruir toda a lógica de renderização.

## ◉ 06 — Performance & Accessibility

Alguns cuidados presentes no projeto:

- Ajuste de resolução e densidade de pixels.
- Gerenciamento do ciclo de vida das animações.
- Monitoramento de FPS.
- Diferentes níveis de exigência gráfica.
- Layout responsivo para diferentes dispositivos.
- Suporte à preferência de movimento reduzido.
- Navegação por teclado e indicadores de foco.

O desempenho pode variar conforme o navegador, dispositivo e capacidade da GPU.

## ◉ 07 — Executando localmente

O LUMEN LAB pode ser executado diretamente no navegador.

**1. Clone o repositório**

```bash
git clone https://github.com/SEU-USUARIO/SEU-REPOSITORIO.git
```

**2. Entre na pasta**

```bash
cd SEU-REPOSITORIO
```

**3. Execute o projeto**

Abra o `index.html` no navegador ou utilize a extensão Live Server do VS Code.

Não é necessário instalar frameworks ou dependências de terceiros para executar o projeto.

## ◉ 08 — Project Philosophy

O LUMEN LAB nasceu da ideia de explorar o desenvolvimento web além das interfaces convencionais.

Cada experiência representa uma oportunidade de estudar conceitos como matemática aplicada, geometria, física, computação gráfica, manipulação do DOM e programação de GPU.

A intenção não é apenas apresentar resultados visuais, mas disponibilizar um ambiente onde curiosidade e experimentação fazem parte do desenvolvimento.

---

<p align="center">
  <strong>LUMEN LAB</strong>
  <br/>
  <sub>A space where code becomes motion.</sub>
  <br/><br/>
  <a href="https://lumen-lab.vercel.app/">EXPLORE THE LAB ↗</a>
</p>

<p align="center">
  <sub>Designed & Developed by Gustavo Leão</sub>
</p>
