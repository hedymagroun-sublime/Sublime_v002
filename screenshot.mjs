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

// 1 — Intro gate (no interaction)
const p1 = await browser.newPage();
await p1.goto(BASE + '/', { waitUntil: 'networkidle0', timeout: 20000 });
await new Promise(r => setTimeout(r, 3000));
await p1.screenshot({ path: path.join(OUT, 'intro-gate.png') });
console.log('✓ intro-gate');
await p1.close();

// 2 — After clicking "Entrer"
const p2 = await browser.newPage();
await p2.goto(BASE + '/', { waitUntil: 'networkidle0', timeout: 20000 });
await new Promise(r => setTimeout(r, 3000));
await p2.click('.intro-enter');
await new Promise(r => setTimeout(r, 1200));
await p2.screenshot({ path: path.join(OUT, 'experience-active.png') });
console.log('✓ experience-active');
await p2.close();

// 3 — Menu open
const p3 = await browser.newPage();
await p3.goto(BASE + '/', { waitUntil: 'networkidle0', timeout: 20000 });
await new Promise(r => setTimeout(r, 2000));
await p3.click('.burger');
await new Promise(r => setTimeout(r, 700));
await p3.screenshot({ path: path.join(OUT, 'menu-open.png') });
console.log('✓ menu-open');
await p3.close();

await browser.close();
console.log('done');
