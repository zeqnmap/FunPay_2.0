import assert from 'node:assert/strict';
import { after, before } from 'node:test';
import { chromium } from 'playwright-core';

export const base = process.env.FUNPAY_URL ?? 'http://127.0.0.1:8080';
let browser;

before(async () => {
  const executablePath = process.env.FUNPAY_CHROME;
  const options = executablePath ? { executablePath } : process.env.CI ? {} : { channel: 'chrome' };
  browser = await chromium.launch(options);
});
after(async () => { await browser?.close(); });

export async function usePage(run, { width = 1280, motion = 'reduce', mockSession = true } = {}) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: motion });
  page.setDefaultTimeout(6000);
  if (mockSession) {
    await page.route('**/api/auth/session/', async (route) => {
      await route.fulfill({ json: { authenticated: true, user: { name: 'Алексей Шевцов', email: 'alexey@funpay-demo.ru' }, csrfToken: 'test' } });
    });
  }
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (response) => {
    if (response.status() >= 400 && !response.url().endsWith('/favicon.ico')) errors.push(response.url());
  });
  page.on('console', (message) => {
    if (message.type() === 'error' && !message.location().url.endsWith('/favicon.ico')) errors.push(message.text());
  });
  try {
    await run(page);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}

