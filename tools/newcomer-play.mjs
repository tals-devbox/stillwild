// New-player QA harness: ordinary input, rendered screenshots and visible text only.
// No game source, storage, network responses or runtime globals are inspected.
import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('../.tools/playwright-core/package/index.js');

const artifactDir = 'C:/Users/User/Projects/Stillwild/artifacts/newcomer';
let browser, context, page;
let startedAt, activeSince = null, activeMs = 0, frameNumber = 0;
const log = async (event, details = {}) => {
  await fs.mkdir(artifactDir, { recursive: true });
  await fs.appendFile(path.join(artifactDir, 'input-log.jsonl'), JSON.stringify({
    time: new Date().toISOString(), event, ...details,
  }) + '\n');
};

export async function launch() {
  if (browser) throw new Error('Owned browser already open');
  startedAt = Date.now();
  browser = await chromium.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true, args: ['--mute-audio'],
  });
  context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  page = await context.newPage();
  await page.goto('https://tals-devbox.github.io/stillwild/', { waitUntil: 'domcontentloaded' });
  await log('launch', { viewport: { width: 1440, height: 900 }, headless: true, muted: true });
  return await frame('title');
}

export async function text() {
  const visibleText = await page.locator('body').innerText();
  await log('visible-text', { text: visibleText });
  return visibleText;
}

export async function frame(label = 'frame') {
  const filename = `${String(++frameNumber).padStart(3, '0')}-${label.replace(/[^a-zA-Z0-9_-]/g, '-')}.png`;
  const filenamePath = path.join(artifactDir, filename);
  await page.screenshot({ path: filenamePath });
  await log('frame', { path: filenamePath });
  return filenamePath;
}

export async function press(key) {
  await page.keyboard.press(key);
  await log('press', { key });
}

export async function hold(keys, ms) {
  if (!Array.isArray(keys)) keys = [keys];
  if (ms < 0 || ms > 30000) throw new Error('Hold duration must be 0–30000 ms');
  await log('hold-start', { keys, ms });
  try {
    for (const key of keys) await page.keyboard.down(key);
    await page.waitForTimeout(ms);
  } finally {
    for (const key of [...keys].reverse()) await page.keyboard.up(key);
  }
  await log('hold-end', { keys, ms });
}

export async function click(x, y) {
  await page.mouse.click(x, y);
  await log('click', { x, y });
}

export async function clickText(name) {
  await page.getByText(name, { exact: true }).click();
  await log('click-visible-text', { name });
}

export async function wait(ms) {
  if (ms < 0 || ms > 30000) throw new Error('Wait duration must be 0–30000 ms');
  await page.waitForTimeout(ms);
  await log('wait', { ms });
}

// Mark only when visible UI establishes gameplay versus title/journal/pause.
export async function markActive(active, reason) {
  if (active && activeSince === null) activeSince = Date.now();
  if (!active && activeSince !== null) {
    activeMs += Date.now() - activeSince;
    activeSince = null;
  }
  await log('active-state-observed', { active, reason });
}

export async function frameThenPress(label, key) {
  const screenshot = await frame(label);
  await press(key);
  return screenshot;
}

export function timing() {
  return {
    wallSeconds: startedAt ? (Date.now() - startedAt) / 1000 : 0,
    estimatedActiveSeconds: (activeMs + (activeSince === null ? 0 : Date.now() - activeSince)) / 1000,
    active: activeSince !== null,
  };
}

export async function close() {
  await markActive(false, 'Owned browser closing');
  await log('close', timing());
  await context?.close();
  await browser?.close();
  browser = context = page = undefined;
}
