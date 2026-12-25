// Makes the share picture. The dev server must be running.
import { createRequire } from 'node:module'; const require = createRequire(import.meta.url), { chromium } = createRequire(new URL('../../cli/package.json', import.meta.url))('playwright-core'), sharp = require('sharp');
const b = await chromium.launch({ channel: 'chrome' }), p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 }); await p.goto('http://127.0.0.1:5199/share/share.html'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(900);
await sharp(await p.screenshot()).resize(1200, 630).jpeg({ quality: 88, mozjpeg: true }).toFile('public/img/share.jpg'); await sharp('public/img/share.jpg').metadata(); await b.close();
