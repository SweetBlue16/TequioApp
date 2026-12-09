const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { setTimeout: delay } = require('node:timers/promises');
const path = require('node:path');
const { chromium } = require('playwright-core');

async function main() {
  const api = process.env.TEQUIO_TEST_API;
  assert.match(api, /^http:\/\/127\.0\.0\.1:\d+\/api\/v1$/);
  const origin = 'http://127.0.0.1:49637';
  const vite = spawn(process.execPath, [path.resolve('node_modules/vite/bin/vite.js'), '--strictPort',
    '--host', '127.0.0.1', '--port', '49637'], {
    windowsHide: true, stdio: 'ignore', env: { ...process.env, VITE_API_BASE_URL: api },
  });
  let browser;
  try {
    let ready = false;
    for (let i = 0; i < 60 && !ready; i++) {
      assert.equal(vite.exitCode, null, 'The isolated Vite server must start');
      try { ready = (await fetch(origin)).ok; } catch { await delay(250); }
    }
    assert.ok(ready);
    browser = await chromium.launch({ channel: 'chrome' });
    for (const scope of ['producer', 'admin']) {
      const page = await browser.newPage();
      const response = await page.request.post(api + '/auth/login', { data: {
        email: scope === 'admin' ? 'admin@dashboard.invalid' : 'a@dashboard.invalid',
        password: process.env.TEQUIO_FIXTURE_PASSWORD,
      }});
      assert.equal(response.status(), 200);
      const { token } = await response.json();
      await page.addInitScript(value => localStorage.setItem('token',value),token);
      await page.goto(origin + (scope === 'admin' ? '/admin' : '/panel-vendedor') + '/estadisticas');
      for (const width of [375,768,1440]) {
        await page.setViewportSize({ width, height: 900 });
        await page.getByText(scope === 'producer' ? '$20.00' : '$95.00', { exact:true }).waitFor();
        await page.locator('figure svg.recharts-surface').nth(1).waitFor();
        const contrast = await page.locator('figure').first().evaluate(figure => {
          function luminance(color) {
            const channels = color.match(/[\d.]+/g).slice(0, 3).map(Number).map(channel => {
              const value = channel / 255;
              return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
            });
            return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
          }
          const background = luminance(getComputedStyle(figure).backgroundColor);
          function ratio(color) {
            const foreground = luminance(color);
            return (Math.max(background, foreground) + 0.05) / (Math.min(background, foreground) + 0.05);
          }
          return {
            caption: ratio(getComputedStyle(figure.querySelector('figcaption')).color),
            bar: ratio(getComputedStyle(figure.querySelector('.recharts-bar-rectangle path')).fill),
          };
        });
        assert.ok(contrast.caption >= 4.5 && contrast.bar >= 3);
        console.log(scope, width, 'contrast ratios', contrast);
        if (process.env.TEQUIO_SCREENSHOT_DIR) {
          await page.screenshot({ path: path.join(process.env.TEQUIO_SCREENSHOT_DIR, scope + '-' + width + '.png'), fullPage: true });
        }
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        const target = await page.getByLabel('Desde').boundingBox();
        assert.ok(target && target.height >= 48);
        await page.getByLabel('Desde').focus();
        assert.ok(await page.getByLabel('Desde').evaluate(el => el === document.activeElement));
        console.log(scope, width, 'KPI, two charts, keyboard focus, date target and width passed');
      }
      const file = page.waitForEvent('download');
      await page.getByRole('button',{name:'Descargar reporte de ventas'}).click();
      assert.match((await file).suggestedFilename(), /\.pdf$/);
      await page.getByLabel('Hasta').fill('1980-01-01');
      await page.getByText('Aún no hay ventas registradas en este periodo').waitFor();
      await page.close();
    }
    const page = await browser.newPage();
    await page.goto(origin+'/catalogo');
    await page.getByRole('button',{name:/Explorar categoría Alimentos/}).click();
    await page.getByPlaceholder('Buscar por nombre').fill('Sierra QA');
    const cards=page.getByRole('button',{name:/Apartar paquetes del lote Sierra QA/});
    await cards.nth(1).waitFor();
    const selector=page.getByRole('combobox',{name:'Punto de entrega'});
    const filtered=page.waitForResponse(r=>r.url().includes('deliveryPointId=') && r.status()===200);
    await selector.selectOption({label:'Punto alternativo'});
    const data=await (await filtered).json();
    assert.equal(data.totalCount,1);
    assert.equal(data.items[0].deliveryPointName,'Punto alternativo');
    await cards.nth(1).waitFor({state:'detached'});
    assert.equal(await cards.count(),1);
    await selector.selectOption('');
    await cards.nth(1).waitFor();
    console.log('CP-EXP-02 combined category, search and pickup filter passed');
  } finally {
    if (browser) await browser.close();
    vite.kill();
  }
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
