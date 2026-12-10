/* Gera docs/CATALOGO.md e docs/catalogo.json a partir dos metadados reais das animações. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map((m) => m[1]).filter((s) => s.startsWith('js/anim/') || s === 'js/registry.js');
const sandbox = { console, performance: { now: () => 0 }, setTimeout, clearTimeout };
sandbox.window = sandbox; vm.createContext(sandbox);
for (const s of scripts) vm.runInContext(fs.readFileSync(path.join(root, s), 'utf8'), sandbox, { filename: s });
const LAB = sandbox.LAB, cats = LAB.categories, lv = LAB.levels, perf = LAB.perf;
const catName = (id) => (cats[id] && cats[id].label) || (Array.isArray(cats) ? (cats.find((c) => c.id === id) || {}).label : id) || id;
const levelName = (n) => (Array.isArray(lv) ? lv[n - 1] : lv[n]) || n;
const list = LAB.animations.map((a) => ({ id: a.id, title: a.title, category: a.category, categoryLabel: catName(a.category), difficulty: a.difficulty, level: levelName(a.difficulty), perf: a.perf, tech: a.tech, summary: a.summary, params: (a.params || []).length, stage: a.stage.type, file: scripts.find((s) => s.startsWith('js/anim/') && fs.readFileSync(path.join(root, s), 'utf8').includes(`id: '${a.id}'`)) }));
fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
fs.writeFileSync(path.join(root, 'docs/catalogo.json'), JSON.stringify(list, null, 2));
const stars = (n) => '●'.repeat(n) + '○'.repeat(5 - n);
const byCat = {};
list.forEach((a) => (byCat[a.categoryLabel] = byCat[a.categoryLabel] || []).push(a));
let md = '# Catálogo de animações\n\n> Gerado automaticamente por `node tools/docs.js` a partir dos metadados de cada `LAB.register`. Não edite à mão.\n\n';
md += `**${list.length} animações** · ${Object.keys(byCat).length} categorias · ${list.reduce((s, a) => s + a.params, 0)} parâmetros ajustáveis ao vivo\n\n`;
for (const [c, items] of Object.entries(byCat)) {
  md += `## ${c} (${items.length})\n\n| Animação | Nível | Custo | Técnicas | Arquivo |\n|---|---|---|---|---|\n`;
  for (const a of items) md += `| **${a.title}** <br><sub>${a.summary.split('. ')[0].replace(/\.$/, '')}.</sub> | ${stars(a.difficulty)} ${a.level} | ${a.perf} | ${a.tech.join(', ')} | \`${a.file}\` |\n`;
  md += '\n';
}
fs.writeFileSync(path.join(root, 'docs/CATALOGO.md'), md);
console.log('ok', list.length, Object.keys(byCat).map((k) => k + ':' + byCat[k].length).join(' '));
