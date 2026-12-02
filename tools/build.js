#!/usr/bin/env node
/* Gera dist/lumen.html (arquivo único, abre offline) e dist/artifact.html
   (fragmento pronto para publicar: sem <html>/<head>/<body>). */
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const safe = (s) => s.replace(/<\/script/gi, '<\\/script');

const html = read('index.html');
const css = read('css/app.css');
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map((m) => m[1]);
const js = scripts.map((s) => `/* ---- ${s} ---- */\n${read(s)}`).join('\n');

const inlineScript = `<script>\n${safe(js)}\n</script>`;
const title = html.match(/<title>[\s\S]*?<\/title>/)[0];
const fonts = html.match(/<link rel="stylesheet" href="https:\/\/fonts[^>]*>/)[0];
const icon = html.match(/<link rel="icon"[^>]*>/)[0];
const desc = html.match(/<meta name="description"[^>]*>/)[0];
const bodyInner = html.match(/<body>([\s\S]*)<\/body>/)[1].replace(/<script src="[^"]+"><\/script>\s*/g, '').trim();

fs.mkdirSync(path.join(root, 'dist'), { recursive: true });

const full = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
${title}
${desc}
${icon}
${fonts}
<style>[hidden]{display:none!important}\n${css}</style>
</head>
<body>
${bodyInner}
${inlineScript}
</body>
</html>
`;
fs.writeFileSync(path.join(root, 'dist/lumen.html'), full);

const fragment = `${title}
<meta name="claude:viewport-fit-sides" content="cover">
${fonts}
<style>\n${css}</style>
${bodyInner}
${inlineScript}
`;
fs.writeFileSync(path.join(root, 'dist/artifact.html'), fragment);

/* versão multi-arquivo: páginas separadas (index / css / js) para publicar com supporting files */
const multi = `${title}
<meta name="claude:viewport-fit-sides" content="cover">
${fonts}
<link rel="stylesheet" href="css/app.css">
${bodyInner}
${scripts.map((s) => `<script src="${s}"></script>`).join('\n')}
`;
fs.writeFileSync(path.join(root, 'dist/artifact-multi.html'), multi);
const kb = (f) => (fs.statSync(path.join(root, f)).size / 1024).toFixed(0) + ' KB';
console.log('dist/lumen.html', kb('dist/lumen.html'), '· dist/artifact.html', kb('dist/artifact.html'));
