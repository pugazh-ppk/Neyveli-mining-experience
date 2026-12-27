/* Renders the illustrative stills from the 3D scene. Needs the dev server running, and Playwright with Chromium.
   Usage: node tools/render-stills.mjs [name ...] */
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
const { chromium } = createRequire(import.meta.url)('playwright');
const out = new URL('../client/public/stills/', import.meta.url); await mkdir(out, { recursive: true });
const SHOTS = {
  mine: [[74, 8, 160], [-104, -52, -136], 40, 1920, 1080], bwe: [[96, 0, -200], [42, -12, -262], 44], conveyor: [[-176, -58, 58], [-330, -52, 14], 42],
  spreader: [[92, 2, 300], [22, -14, 226], 48], stacker: [[-628, 20, -98], [-694, 6, -152], 46], power: [[-560, 46, -250], [-830, 48, -560], 40], land: [[-60, 20, 590], [-180, 0, 420], 44], truck: null
};
const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(SHOTS);
for (const name of names) {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), [, , , w = 1280, h = 800] = SHOTS[name] || [];
  const page = await browser.newPage({ viewport: { width: w, height: h }, reducedMotion: 'reduce' }); page.setDefaultTimeout(120000);
  await page.goto('http://localhost:5173/?quality=high'); await page.waitForFunction(() => !document.querySelector('.loader'));
  await page.addStyleTag({ content: '.page{opacity:0!important}' });
  await page.evaluate(shot => { if (!shot) { const t = window.__mineWorld.fleet[0].m, p = t.position, a = t.rotation.y, at = (f, s, y) => [p.x + Math.cos(a) * f + Math.sin(a) * s, p.y + y, p.z - Math.sin(a) * f + Math.cos(a) * s]; shot = [at(17, 13, 6), at(0, 0, 3), 40]; } window.__pose = shot; }, SHOTS[name]);
  await page.waitForTimeout(6000); await page.screenshot({ path: new URL(`${name}.png`, out).pathname }); await browser.close(); console.log(name);
}
