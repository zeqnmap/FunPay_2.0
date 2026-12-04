import assert from 'node:assert/strict';
import test, { after, before } from 'node:test';
import { chromium } from 'playwright-core';

const base = process.env.FUNPAY_URL ?? 'http://127.0.0.1:8080';
let browser;

before(async () => {
  browser = await chromium.launch(process.env.FUNPAY_CHROME
    ? { executablePath: process.env.FUNPAY_CHROME }
    : { channel: 'chrome' });
});
after(async () => { await browser?.close(); });

async function usePage(run, { width = 1280, motion = 'reduce' } = {}) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: motion });
  page.setDefaultTimeout(6000);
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

test('selects a game, filters its offers, and opens and closes game details', async () => {
  for (const width of [1440, 390, 320]) {
    await usePage(async (page) => {
      await page.goto(base + '/#market-catalog');
      const toggle = page.getByRole('button', { name: 'КАТАЛОГ' });
      await toggle.click();
      const close = page.getByRole('button', { name: 'Закрыть каталог игр' });
      assert.equal(await close.evaluate((node) => node === document.activeElement), true);
      const gameSearch = page.getByRole('searchbox', { name: 'Найти предложение' });
      await gameSearch.fill('Minecraft');
      await page.locator('#game-list button').getByText('Minecraft').click();
      assert.equal(await page.locator('#offer-count').innerText(), '18');
      await page.keyboard.press('Escape');
      assert.equal(await toggle.evaluate((node) => node === document.activeElement), true);
      await page.getByRole('searchbox', { name: 'Поиск', exact: true }).fill('Настройка сервера');
      const row = page.locator('.offer').first();
      await row.click();
      const detail = page.locator('#offer-panel');
      await detail.getByRole('heading', { name: 'Настройка сервера Minecraft' }).waitFor();
      await detail.getByRole('button', { name: 'Купить' }).click();
      await detail.getByText('Это демонстрация. Заказ не создан.').waitFor();
      const cover = detail.locator('img');
      await cover.evaluate((img) => img.decode());
      assert.ok(await cover.evaluate((img) => img.naturalWidth > 0));
      await row.click();
      assert.equal(await row.getAttribute('aria-pressed'), 'false');
      await page.getByRole('searchbox', { name: 'Поиск', exact: true }).fill('≠≠≠');
      await page.getByText('Предложения не найдены.').waitFor();
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    }, { width });
  }
});

test('preserves primary navigation, account destinations and the old messages URL', async () => {
  await usePage(async (page) => {
    await page.goto(base + '/#market-catalog');
    await page.locator('summary[aria-label="Аккаунт"]').click();
    const menu = page.getByRole('navigation', { name: 'Разделы аккаунта' });
    const marketplaceLinks = await menu.locator('a').evaluateAll((links) => links.map((link) => new URL(link.href).pathname + new URL(link.href).hash));
    assert.deepEqual(marketplaceLinks, ['/account/', '/account/#profile', '/account/#purchases', '/account/#wallet', '/account/#settings', '/account/#support']);
    await menu.getByRole('link', { name: 'Настройки' }).click();
    await page.waitForURL('**/account/#settings');
    await page.getByRole('heading', { name: 'Настройки', exact: true }).waitFor();
    await page.getByRole('navigation', { name: 'Основная навигация' }).getByRole('link', { name: 'Покупки' }).click();
    await page.waitForURL('**/#market-catalog');
    await page.getByRole('link', { name: 'Marketplace — наверх' }).click();
    assert.equal(await page.evaluate(() => scrollY), 0);
    await page.goto(base + '/#messages');
    await page.waitForURL('**/messages/');
    await page.locator('.conversation-link').first().waitFor();
  });
});

test('top-up switches service, validates recipient, and submits a demo request', async () => {
  await usePage(async (page) => {
    await page.goto(base + '/#market-catalog');
    const card = page.getByRole('region', { name: 'Пополнение' });
    await card.locator('.top-up-services').getByRole('button', { name: 'Xbox' }).click();
    const receiver = card.getByRole('textbox', { name: 'Тег игрока Xbox' });
    await receiver.fill('  ');
    await card.getByLabel('Регион').selectOption('Беларусь');
    await card.getByRole('button', { name: '500 ₽' }).click();
    assert.equal(await card.getByRole('button', { name: '500 ₽' }).getAttribute('aria-pressed'), 'true');
    await card.getByRole('button', { name: 'Пополнить' }).click();
    assert.equal(await receiver.evaluate((input) => input.validationMessage), 'Укажите получателя.');
    await receiver.fill('player');
    await card.getByRole('button', { name: 'Пополнить' }).click();
    await card.getByRole('status').getByText(/500\s₽ для Xbox \(Беларусь\)/).waitFor();
  });
});

test('intro finishes and unlocks navigation, and the carousel loops', async () => {
  await usePage(async (page) => {
    await page.goto(base + '/');
    const intro = page.locator('.header-intro');
    await intro.waitFor();
    assert.equal(await intro.locator('.header-tabs').getAttribute('inert'), '');
    await intro.waitFor({ state: 'detached' });
    assert.equal(await page.locator('.header-tabs').getAttribute('inert'), null);
  }, { motion: 'no-preference' });
  await usePage(async (page) => {
    await page.goto(base + '/#market-catalog');
    const waitForFirstGame = (id) => page.waitForFunction(
      (expected) => document.querySelector('.game-card[tabindex="0"]')?.getAttribute('data-game') === expected, id,
    );
    await waitForFirstGame('genshin');
    await page.getByRole('button', { name: 'Предыдущая игра' }).click();
    await waitForFirstGame('fortnite');
    await page.getByRole('button', { name: 'Следующая игра' }).click();
    await waitForFirstGame('genshin');
  });
});
