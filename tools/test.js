/* Teste de fumaça no Chromium headless (WebGL por software). Uso: node tools/test.js [arquivo.html] */
const path = require('path');
const { chromium } = require('playwright');
let sharp = null; try { sharp = require('/opt/npm-tools/node_modules/sharp'); } catch (_) { /* opcional */ }

const file = process.argv[2] || path.join(__dirname, '..', 'index.html');
const OUT = process.env.OUT || '/tmp/lumen-shots';
require('fs').mkdirSync(OUT, { recursive: true });

(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--use-gl=angle'] });
  const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 }, deviceScaleFactor: 1 });
  await ctx.route(/^https?:/, (r) => r.abort());
  const page = await ctx.newPage();
  const problems = [];
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) { const t = m.text(); if (!/Failed to load resource|ERR_FAILED|net::/.test(t)) problems.push(`[console.${m.type()}] ${t}`); } });
  page.on('pageerror', (e) => problems.push('[pageerror] ' + e.message));

  await page.goto('file://' + file);
  await page.waitForSelector('.card', { timeout: 15000 });
  const ids = await page.evaluate(() => LAB.animations.map((a) => a.id));
  console.log('animações:', ids.length);

  /* WebGL por software não aguenta 170 mil pontos: reduz só no teste */
  await page.evaluate(() => { LAB.get('gpu-galaxy').params.find((p) => p.key === 'count').value = 20000; });
  /* --- catálogo: rola a página para disparar as miniaturas e espera --- */
  for (let y = 0; y < 12500; y += 500) { await page.evaluate((v) => window.scrollTo(0, v), y); await page.waitForTimeout(250); }
  await page.waitForFunction(() => document.querySelectorAll('.thumb.loading').length === 0, null, { timeout: 280000 }).catch(() => console.log('!! miniaturas ainda carregando'));
  await page.evaluate(() => window.scrollTo(0, 0));
  const thumbs = await page.evaluate(() => [...document.querySelectorAll('.card')].map((c) => ({ t: c.querySelector('h3').textContent, cls: c.querySelector('.thumb').className, err: c.querySelector('.thumb').dataset.err || '' })));
  thumbs.filter((t) => /failed/.test(t.cls)).forEach((t) => console.log('!! miniatura falhou:', t.t, t.err));
  await page.screenshot({ path: OUT + '/home.png' });
  await page.evaluate(() => document.getElementById('catalog').scrollIntoView());
  await page.waitForTimeout(700);
  await page.screenshot({ path: OUT + '/catalog.png' });

  /* --- cada animação --- */
  for (const id of ids) {
    problems.length = 0;
    await page.evaluate((i) => { location.hash = 'anim-' + i; }, id);
    await page.waitForSelector('.stage-frame', { timeout: 10000 });
    await page.waitForTimeout(['reaction-diffusion','cherry-tree','fluid-sim','wave-lake'].includes(id) ? 3500 : 2600);
    const info = await page.evaluate(() => {
      const msg = document.querySelector('.stage-msg');
      const hud = document.querySelector('.hud');
      return { err: msg && !msg.hidden ? msg.textContent : '', hud: hud ? hud.textContent : '', code: document.querySelector('pre.code') ? document.querySelectorAll('pre.code .cl').length : 0, ctl: document.querySelectorAll('.controls .ctl').length };
    });
    const el = await page.$('.stage-frame');
    const buf = await el.screenshot({ path: `${OUT}/${id}.png` });
    let sd = '';
    if (sharp) { const st = await sharp(buf).stats(); sd = st.channels.slice(0, 3).map((c) => c.stdev.toFixed(1)).join('/'); }
    console.log(`${info.err ? 'XX' : 'ok'} ${id.padEnd(20)} ${info.hud.padEnd(18)} stdev ${sd.padEnd(14)} controles ${info.ctl} linhas ${info.code}${info.err ? ' ERRO: ' + info.err.slice(0, 160) : ''}`);
    problems.forEach((p) => console.log('   ' + p));
  }

  /* --- interações básicas --- */
  problems.length = 0;
  await page.evaluate(() => { location.hash = 'anim-flow-field'; });
  await page.waitForSelector('.controls input[type=range]');
  await page.evaluate(() => { const i = document.querySelector('.controls input[type=range]'); i.value = i.max; i.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.waitForTimeout(500);
  await page.click('.fav[data-fav="flow-field"]');
  const favs = await page.evaluate(() => JSON.parse(localStorage.getItem('lumen:favs') || '[]'));
  console.log('favoritos salvos:', favs);
  await page.click('.seg:nth-child(2)'); await page.waitForTimeout(200);
  const htmlLines = await page.evaluate(() => document.querySelectorAll('pre.code .cl').length);
  console.log('HTML standalone linhas:', htmlLines);
  await page.screenshot({ path: OUT + '/detail-full.png', fullPage: true });
  await page.evaluate(() => { location.hash = 'favorites'; }); await page.waitForTimeout(800);
  console.log('cartões em favoritos:', await page.evaluate(() => document.querySelectorAll('.card').length));
  /* busca */
  await page.evaluate(() => { location.hash = 'home'; }); await page.waitForSelector('#q');
  await page.fill('#q', 'ruido'); await page.waitForTimeout(300);
  console.log('busca "ruido":', await page.evaluate(() => [...document.querySelectorAll('.card h3')].map((h) => h.textContent)));
  await page.fill('#q', 'zzzz'); await page.waitForTimeout(200);
  console.log('busca vazia mostra estado:', await page.evaluate(() => !!document.querySelector('.empty')));

  /* --- playground --- */
  problems.length = 0;
  await page.evaluate(() => { location.hash = 'playground'; });
  await page.waitForSelector('.editor'); await page.waitForTimeout(2500);
  console.log('playground GLSL:', await page.evaluate(() => document.querySelector('.console').textContent.slice(0, 80)));
  await page.screenshot({ path: OUT + '/playground-glsl.png' });
  const ex = await page.$$eval('.pg-pane:not([hidden]) select option', (o) => o.map((x) => x.value).filter(Boolean));
  for (const k of ex) {
    await page.selectOption('.pg-pane:not([hidden]) select', k); await page.waitForTimeout(1100);
    const t = await page.evaluate(() => document.querySelector('.pg-pane:not([hidden]) .console').textContent.slice(0, 120));
    console.log(' glsl', k.padEnd(8), /Compilado/.test(t) ? 'ok' : 'XX ' + t);
  }
  /* erro de compilação */
  await page.fill('.pg-pane:not([hidden]) .ed-ta', 'void main() { outColor = vec4(foo); }');
  await page.waitForTimeout(900);
  console.log('erro GLSL:', await page.evaluate(() => document.querySelector('.pg-pane:not([hidden]) .console').textContent.slice(0, 120)));
  await page.click('.tabs button:nth-child(2)'); await page.waitForTimeout(1500);
  console.log('playground JS:', await page.evaluate(() => document.querySelector('.pg-pane:not([hidden]) .console').textContent.slice(0, 100)));
  await page.screenshot({ path: OUT + '/playground-js.png' });
  const jsOpts = await page.$$eval('.pg-pane:not([hidden]) select:first-of-type option', (o) => o.map((x) => x.value).filter(Boolean));
  let bad = 0;
  for (const k of jsOpts) {
    await page.selectOption('.pg-pane:not([hidden]) select:first-of-type', k); await page.waitForTimeout(k.startsWith('anim:reaction') ? 1800 : 900);
    const t = await page.evaluate(() => document.querySelector('.pg-pane:not([hidden]) .console').textContent.slice(0, 140));
    if (!/Executando/.test(t)) { bad++; console.log(' js', k, 'XX', t); }
  }
  console.log('playground JS:', jsOpts.length - bad, '/', jsOpts.length, 'ok');
  problems.forEach((p) => console.log('   ' + p));

  /* --- mobile --- */
  const m = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await m.route(/^https?:/, (r) => r.abort());
  const mp = await m.newPage();
  await mp.goto('file://' + file); await mp.waitForSelector('.card');
  await mp.waitForTimeout(2500);
  await mp.screenshot({ path: OUT + '/m-home.png' });
  const ow = await mp.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  console.log('mobile overflow-x (home):', ow);
  await mp.evaluate(() => { location.hash = 'anim-boids'; }); await mp.waitForTimeout(2500);
  await mp.screenshot({ path: OUT + '/m-detail.png', fullPage: false });
  console.log('mobile overflow-x (detalhe):', await mp.evaluate(() => document.documentElement.scrollWidth - innerWidth));
  await mp.evaluate(() => { location.hash = 'playground'; }); await mp.waitForTimeout(2000);
  console.log('mobile overflow-x (playground):', await mp.evaluate(() => document.documentElement.scrollWidth - innerWidth));
  await mp.screenshot({ path: OUT + '/m-playground.png' });
  await browser.close();
})().catch((e) => { console.error('FALHA NO TESTE', e); process.exit(1); });
