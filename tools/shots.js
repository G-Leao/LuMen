/* Gera as imagens do README em docs/img (Playwright + Chromium). Uso: node tools/shots.js */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const root = path.join(__dirname, '..'), out = path.join(root, 'docs/img');
fs.mkdirSync(out, { recursive: true });
const url = 'file://' + path.join(root, 'index.html');
const jpg = { type: 'jpeg', quality: 84 };
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--use-gl=angle'] });
  const ctx = await browser.newContext({ viewport: { width: 1360, height: 860 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage(); page.setDefaultTimeout(20000);
  await page.route(/^https?:/, (r) => r.abort());
  await page.addInitScript(() => { try { localStorage.clear(); } catch (_) {} });
  const go = async (hash, wait) => { await page.goto(url + hash); await page.waitForTimeout(wait); };

  await go('#home', 4500);
  await page.screenshot({ path: out + '/home.jpg', ...jpg });

  // catálogo com posters
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.evaluate(() => document.querySelector('.catalog').scrollIntoView());
  for (let y = 0; y < 12500; y += 500) { await page.evaluate((v) => window.scrollTo(0, v), y); await page.waitForTimeout(200); }
  await page.waitForTimeout(2500);
  await page.evaluate(() => document.querySelector('.catalog').scrollIntoView());
  await page.waitForTimeout(500);
  await page.screenshot({ path: out + '/catalogo.jpg', ...jpg });

  // contact sheet de todas as animações (thumbs do catálogo)
  const thumbs = await page.$$eval('.card .thumb img', (els) => els.map((e) => e.src));
  console.log('thumbs', thumbs.length);
  fs.writeFileSync(path.join(__dirname, '.thumbs.json'), JSON.stringify(thumbs));

  const detail = async (id, name, wait = 3500, act) => {
    await go('#anim-' + id, wait); if (act) await act();
    await page.screenshot({ path: `${out}/${name}.jpg`, ...jpg });
  };
  await detail('fluid-sim', 'detalhe-fluido', 4500, async () => { await page.mouse.move(500, 420); await page.mouse.down(); for (let i = 0; i < 25; i++) await page.mouse.move(500 + i * 14, 420 + Math.sin(i / 3) * 60); await page.mouse.up(); await page.waitForTimeout(900); });
  await detail('black-hole', 'detalhe-buraco-negro', 4500);

  // Estúdio
  await go('#studio', 2500);
  await page.screenshot({ path: out + '/estudio.jpg', ...jpg });
  await page.click('.st-tpl .chip-btn >> nth=1'); await page.waitForTimeout(1800);
  await page.evaluate(() => document.querySelector('.st-frame').scrollIntoView({ block: 'center' }));
  await page.mouse.move(600, 400); await page.waitForTimeout(700);
  await page.screenshot({ path: out + '/estudio-coracoes.jpg', ...jpg });
  await page.click('.st-tpl .chip-btn >> nth=4'); await page.waitForTimeout(500);
  await page.mouse.move(520, 380); await page.waitForTimeout(1600);
  await page.screenshot({ path: out + '/estudio-enxame.jpg', ...jpg });
  await page.evaluate(() => document.querySelector('.code-bar').scrollIntoView({ block: 'start' })); await page.waitForTimeout(400);
  await page.screenshot({ path: out + '/estudio-codigo.jpg', ...jpg });

  // playground
  await go('#playground', 3500);
  await page.screenshot({ path: out + '/playground.jpg', ...jpg });

  // detalhe: aba código
  await go('#anim-constellation', 2500);
  await page.evaluate(() => document.querySelector('.d-tabs').scrollIntoView()); await page.waitForTimeout(500);
  await page.screenshot({ path: out + '/codigo.jpg', ...jpg });

  // mobile
  const m = await browser.newContext({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const mp = await m.newPage(); await mp.route(/^https?:/, (r) => r.abort());
  await mp.goto(url + '#studio'); await mp.waitForTimeout(2500);
  await mp.screenshot({ path: out + '/mobile-estudio.jpg', ...jpg });
  await mp.goto(url + '#anim-nebula-warp'); await mp.waitForTimeout(3500);
  await mp.screenshot({ path: out + '/mobile-detalhe.jpg', ...jpg });
  await browser.close();
  console.log('ok');
})().catch((e) => { console.error(e); process.exit(1); });
