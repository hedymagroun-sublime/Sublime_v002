import puppeteer from 'puppeteer';
import path from 'path';
import { mkdirSync } from 'fs';

const BASE = 'http://localhost:5176';
const OUT  = 'C:/dev/Sublime_v002/screenshots';
mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({
  headless: true,
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--autoplay-policy=no-user-gesture-required'],
  defaultViewport: { width: 1440, height: 900 }
});

async function shot(name, url, waitMs = 3000) {
  const page = await browser.newPage();
  await page.goto(url, { waitUntil: 'networkidle0', timeout: 20000 });
  await new Promise(r => setTimeout(r, waitMs));
  await page.screenshot({ path: path.join(OUT, `${name}.png`) });
  console.log('✓', name);
  await page.close();
}

// Home — normal
await shot('home-idle', BASE + '/', 3500);

// Home — menu open
const pageMenu = await browser.newPage();
await pageMenu.goto(BASE + '/', { waitUntil: 'networkidle0', timeout: 20000 });
await new Promise(r => setTimeout(r, 2000));
await pageMenu.click('.burger');
await new Promise(r => setTimeout(r, 700));
await pageMenu.screenshot({ path: path.join(OUT, 'home-menu.png') });
console.log('✓ home-menu');
await pageMenu.close();

// Projects page
await shot('projects', BASE + '/projects', 2000);

// Detail
await shot('detail', BASE + '/projects/sublime-identity', 2500);

await browser.close();
console.log('done');
