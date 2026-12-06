// Genera los íconos PNG de la PWA a partir de public/icon.svg.
// Uso: node scripts/generate-icons.mjs
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const raiz = fileURLToPath(new URL('..', import.meta.url));
const svg = await readFile(`${raiz}public/icon.svg`, 'utf8');

const salidas = [
  { archivo: 'pwa-192x192.png', tam: 192, margen: 0 },
  { archivo: 'pwa-512x512.png', tam: 512, margen: 0 },
  // Maskable: el sistema puede recortar hasta un 20 % en los bordes.
  { archivo: 'maskable-512x512.png', tam: 512, margen: 0.12 },
  { archivo: 'apple-touch-icon.png', tam: 180, margen: 0 },
];

// CHROMIUM_PATH permite usar un Chromium ya instalado en lugar del de Playwright.
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const page = await browser.newPage({ deviceScaleFactor: 1 });
for (const { archivo, tam, margen } of salidas) {
  const interior = Math.round(tam * (1 - margen * 2));
  await page.setViewportSize({ width: tam, height: tam });
  await page.setContent(
    `<html><body style="margin:0;width:${tam}px;height:${tam}px;display:grid;place-items:center;background:${margen ? '#1f6f5c' : 'transparent'}">
      <div style="width:${interior}px;height:${interior}px">${svg.replace('<svg ', `<svg width="${interior}" height="${interior}" `)}</div>
    </body></html>`,
  );
  await page.screenshot({ path: `${raiz}public/${archivo}`, omitBackground: !margen });
  console.log('✓', archivo);
}
await browser.close();
