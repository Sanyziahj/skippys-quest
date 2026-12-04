// The old title suite, updated for the story list.
// The first screen is the chapter list. Skippy's Quest is confirmed there,
// then NEW GAME still has to open the dream. Touch emulation on the phone page.
const { chromium } = require('playwright-core');
const URL = process.argv[2] || 'https://sanyziahj.github.io/skippys-quest/';
const D = process.argv[3] || '/opt/cursor/artifacts/skippy-old-suite/';
const R = [];
const ok = (n, c, d) => { R.push((c ? 'PASS ' : 'FAIL ') + n + (d !== undefined ? ' ' + JSON.stringify(d) : '')); console.log(R[R.length - 1]); };
(async () => {
  require('fs').mkdirSync(D, { recursive: true });
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required'] });
  const errs = [];
  const ctx = await b.newContext({ viewport: { width: 960, height: 900 } });
  const p = await ctx.newPage();
  await p.addInitScript(() => { window.__SQ_DEBUG = true; try { localStorage.clear(); } catch (e) {} });
  p.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  p.on('console', (x) => { if (x.type() === 'error') errs.push(x.text()); });
  await p.goto(URL);
  await p.waitForFunction(() => window.__SQ && __SQ.G && __SQ.G.state);
  await p.focus('#game');
  const S = (f, a) => p.evaluate(f, a);
  const W = async (f, n = 60, ms = 100) => { for (let i = 0; i < n; i++) { if (await S(f)) return true; await p.waitForTimeout(ms); } return false; };
  const key = async (k, ms = 60) => { await p.keyboard.down(k); await p.waitForTimeout(ms); await p.keyboard.up(k); await p.waitForTimeout(40); };

  ok('story list is the first screen', await S(() => __SQ.G.state === 'stories' && __SQ.G.menu === 0 && !__SQ.G.hasSave));
  await p.keyboard.press('ArrowDown');
  ok('story list moves off Skippy', await W(() => __SQ.G.state === 'stories' && __SQ.G.menu === 1, 20, 50));
  await p.keyboard.press('ArrowUp');
  ok('story list returns to Skippy', await W(() => __SQ.G.state === 'stories' && __SQ.G.menu === 0, 20, 50));
  await p.waitForTimeout(200);
  await p.keyboard.press('KeyX');
  const opened = await W(() => __SQ.G.state === 'title' && __SQ.story() === 'skippy' && __SQ.G.menu === 0 && !__SQ.G.hasSave, 40);
  ok('confirming Skippy opens NEW GAME with no save', opened, await S(() => ({ state: __SQ.G.state, story: __SQ.story(), menu: __SQ.G.menu, hasSave: __SQ.G.hasSave })));
  await p.waitForTimeout(300);
  await p.keyboard.press('KeyX');
  ok('NEW GAME starts the dream', await W(() => __SQ.A.id === 'dream' && __SQ.G.state === 'play' && __SQ.story() === 'skippy', 80));
  ok('no page errors on desktop', errs.length === 0, errs.slice(0, 3));

  const m = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await m.addInitScript(() => { window.__SQ_DEBUG = true; try { localStorage.clear(); } catch (e) {} });
  m.on('pageerror', (e) => errs.push('m: ' + e.message));
  await m.goto(URL);
  await m.waitForFunction(() => document.querySelectorAll('#srml-rows button').length >= 7);
  const rows = await m.locator('#srml-rows button').allInnerTexts();
  ok('phone story list has Skippy first and at least seven chapters', /SKIPPY'S QUEST/.test(rows[0].replace(/\s+/g, ' ')) && rows.length >= 7, rows.map((t) => t.replace(/\s+/g, ' ').trim()));
  await m.locator('#srml-rows button').first().tap();
  await m.waitForFunction(() => [...document.querySelectorAll('button')].some((e) => e.offsetParent && e.textContent.trim() === 'NEW GAME'));
  const titleBtns = await m.evaluate(() => [...document.querySelectorAll('button')].filter((e) => e.offsetParent).map((e) => e.textContent.replace(/\s+/g, ' ').trim()));
  ok('phone title shows NEW GAME and CONTINUE', titleBtns.includes('NEW GAME') && titleBtns.includes('CONTINUE'), titleBtns);
  await m.locator('button', { hasText: /^NEW GAME$/ }).tap();
  await m.waitForFunction(() => __SQ.G.state === 'play' && __SQ.A.id === 'dream' && __SQ.story() === 'skippy', { timeout: 8000 });
  ok('phone NEW GAME starts the dream', true);

  for (const [w, h, name] of [[390, 844, 'upright'], [844, 390, 'sideways']]) {
    await m.setViewportSize({ width: w, height: h });
    await m.waitForTimeout(300);
    const fit = await m.evaluate(({ w, h }) => {
      const cv = document.getElementById('game').getBoundingClientRect();
      const buttons = [...document.querySelectorAll('#srml-rows button, #srml-menu .srml-b, #srml-act [data-b], #srup-rock')].filter((e) => e.getBoundingClientRect().width > 2);
      return {
        canvas: { x: cv.x, y: cv.y, r: cv.right, b: cv.bottom },
        n: buttons.length,
        off: buttons.filter((e) => {
          const r = e.getBoundingClientRect();
          return r.x < -1 || r.y < -1 || r.right > w + 1 || r.bottom > h + 1;
        }).map((e) => (e.textContent || e.id || '').trim().slice(0, 20)),
      };
    }, { w, h });
    ok(name + ' touch emulation: controls that are showing stay on screen', fit.off.length === 0, fit.off);
  }
  ok('no page errors', errs.filter((e) => e.startsWith('m:')).length === 0, errs.filter((e) => e.startsWith('m:')).slice(0, 3));
  console.log(R.filter((l) => l.startsWith('FAIL')).length === 0 ? 'ALL PASSED' : 'FAILED');
  await b.close();
  process.exit(R.some((l) => l.startsWith('FAIL')) ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
