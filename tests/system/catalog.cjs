const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');

// Run with the seeded local catalog API and frontend. The request failure is isolated to one page.
async function main() {
  const origin = process.env.TEQUIO_TEST_WEB;
  assert.match(origin || '', /^http:\/\/(localhost|127\.0\.0\.1):\d+$/);
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    for (const width of [375, 768, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      await page.goto(origin + '/catalogo');
      const category = page.getByRole('button', { name: /Explorar categoría Alimentos/ });
      await category.focus();
      await page.keyboard.press('Enter');
      const search = page.getByPlaceholder('Buscar por nombre');
      await search.fill('Sierra QA');
      const card = page.getByRole('button', { name: /Apartar paquetes del lote Sierra QA/ });
      await card.waitFor();
      const bounds = await card.boundingBox();
      assert.ok(bounds.height >= 48 && bounds.width >= 48);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      await page.route('**/batches?**', route => route.abort('failed'));
      await search.fill('sin coincidencia');
      await page.getByRole('alert').waitFor();
      await page.unroute('**/batches?**');
      await page.getByRole('button', { name: 'Reintentar' }).click();
      await page.getByText(/No hay lotes activos/).waitFor();
      await page.goto(origin + '/recuperar');
      await page.getByRole('button', { name: 'Recuperar cuenta' }).click();
      const email = page.getByRole('textbox', { name: /correo/ });
      assert.equal(await email.getAttribute('aria-invalid'), 'true');
      await page.getByRole('alert').waitFor();
      const ratio = await page.getByRole('alert').evaluate(element => {
        function luminance(rgb) {
          const [red, green, blue] = rgb.match(/\d+/g).map(value => {
            const channel = Number(value) / 255;
            return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
          });
          return red * 0.2126 + green * 0.7152 + blue * 0.0722;
        }
        const foreground = luminance(getComputedStyle(element).color);
        for (let parent = element; parent; parent = parent.parentElement) {
          const background = getComputedStyle(parent).backgroundColor;
          if (background.startsWith('rgb(')) {
            const value = luminance(background);
            return (Math.max(value, foreground) + 0.05) / (Math.min(value, foreground) + 0.05);
          }
        }
        throw new Error('Expected an opaque form background');
      });
      assert.ok(ratio >= 4.5, 'Validation text needs 4.5:1 contrast');
      console.log('Error text contrast', ratio.toFixed(2), 'target', bounds.width, bounds.height);
      await page.close();
      console.log('Catalog, retry and accessible form errors passed at width', width);
    }
  } finally {
    await browser.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
