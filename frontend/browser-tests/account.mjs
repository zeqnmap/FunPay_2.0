import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { base, usePage } from './browser.mjs';

const sections = {
  overview: 'Личный кабинет', profile: 'Профиль', settings: 'Настройки',
  purchases: 'Мои покупки', sales: 'Мои продажи', listings: 'Мои объявления',
  wallet: 'Баланс', reviews: 'Отзывы', support: 'Поддержка',
};
const image = {
  name: 'cover.png', mimeType: 'image/png',
  buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEElEQVR4nGNYufU/EDFAKABA4gl1SMZ+nQAAAABJRU5ErkJggg==', 'base64'),
};
const invalidImage = { name: 'note.txt', mimeType: 'text/plain', buffer: Buffer.from('demo') };
const active = (locator) => locator.evaluate((element) => element === document.activeElement);
const text = (page, selector) => page.locator(selector).innerText();
const go = (page, section) => page.goto(base + '/account/#' + section);
const button = (page, name) => page.getByRole('button', { name, exact: true });

test('preserves direct links, reloads, history, sidebar and shared header across account widths', async () => {
  for (const width of [320, 390, 768, 1280, 1440]) {
    await usePage(async (page) => {
      await page.goto(base + '/account/');
      await page.getByRole('heading', { name: 'Личный кабинет', exact: true }).waitFor();
      const overviewLinks = await page.locator('#overview-view a').evaluateAll((links) => links.map((link) => link.getAttribute('href')));
      for (const destination of ['/#market-catalog', '#purchases', '#listings', '#sales', '#wallet', '#profile']) {
        assert.ok(overviewLinks.includes(destination));
      }
      assert.equal(await page.locator('.sidebar a[href="#games"]').count(), 0);
      for (const [section, title] of Object.entries(sections)) {
        await go(page, section);
        await page.reload();
        await page.getByRole('heading', { level: 1, name: title, exact: true }).waitFor();
        assert.equal(await page.locator('main:visible').count(), 1);
        assert.equal(await page.locator('#wallet-analytics-period').isVisible(), section === 'wallet');
        assert.equal(await page.locator('#wallet-balance').isVisible(), section === 'wallet');
        assert.equal(await page.locator('#seller-orders-title').isVisible(), section === 'sales');
        assert.equal(await page.locator('#seller-listings').isVisible(), section === 'listings');
        assert.equal(await page.locator('.sidebar-link[aria-current="page"]').getAttribute('href'), '#' + section);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${section} overflow at ${width}px`);
      }
      await page.locator('.sidebar-link[href="#profile"]').click();
      await page.getByRole('heading', { name: 'Профиль', exact: true }).waitFor();
      assert.equal(await text(page, '[data-deal-count]'), '24/100');
      assert.equal(await text(page, '[data-deal-rate]'), '24%');
      await page.goBack();
      await page.getByRole('heading', { name: 'Поддержка', exact: true }).waitFor();
      await page.goForward();
      await page.getByRole('heading', { name: 'Профиль', exact: true }).waitFor();
      const accountMenu = page.locator('summary[aria-label="Аккаунт"]');
      await accountMenu.click();
      const menu = page.getByRole('navigation', { name: 'Разделы аккаунта' });
      const links = await menu.locator('a').evaluateAll((items) => items.map((link) => link.hash));
      assert.deepEqual(links, ['#overview', '#profile', '#purchases', '#wallet', '#settings', '#support']);
      await menu.getByRole('link', { name: 'Баланс' }).click();
      await page.getByRole('heading', { name: 'Баланс', exact: true }).waitFor();
      assert.ok(await active(accountMenu));
      if (width === 1280) {
        await page.evaluate(() => {
          window.scrollTo(0, 100);
          document.querySelector('.sidebar-link[href="#wallet"]').click();
        });
        assert.ok(await page.evaluate(() => scrollY > 0));
        const nav = page.getByRole('navigation', { name: 'Основная навигация' });
        await nav.getByRole('link', { name: 'Сообщения' }).click();
        await page.waitForURL('**/messages/');
        await page.locator('.conversation-link').first().waitFor();
        const messagesLinks = await page.locator('.account-menu a').evaluateAll((items) =>
          items.map((link) => new URL(link.href).hash || '#overview'));
        assert.deepEqual(messagesLinks, links);
        await page.getByRole('navigation', { name: 'Основная навигация' }).getByRole('link', { name: 'Кабинет' }).click();
        await page.waitForURL('**/account/');
        await page.getByRole('navigation', { name: 'Основная навигация' }).getByRole('link', { name: 'Покупки' }).click();
        await page.waitForURL('**/#market-catalog');
        await page.locator('#game-list').waitFor({ state: 'attached' });
      }
    }, { width });
  }
});

test('edits the profile and avatar, highlights contact rows once, and validates security dialogs', async () => {
  await usePage(async (page) => {
    await go(page, 'profile');
    assert.equal(await text(page, '#profile-view [aria-hidden=true]:text("********")'), '********');
    const edit = button(page, 'Редактировать профиль');
    await edit.click();
    assert.ok(await active(page.locator('#profile-name-input')));
    await page.locator('#avatar-file').setInputFiles(invalidImage);
    await page.getByText('Выберите изображение в формате JPG, PNG или WebP.').waitFor();
    await page.locator('#avatar-file').setInputFiles(image);
    await page.locator('#avatar-preview').waitFor();
    await page.locator('#profile-name-input').fill('Мария Ковалёва');
    await page.locator('#profile-handle-input').fill('@maria.demo');
    await button(page, 'Сохранить').click();
    await page.locator('[data-account-avatar]').waitFor();
    assert.equal(await text(page, '#profile-name'), 'Мария Ковалёва');
    assert.equal(await text(page, '#profile-view [data-profile-handle]'), '@maria.demo');
    assert.ok(await active(edit));
    await edit.click();
    await button(page, 'Удалить изображение').click();
    await page.keyboard.press('Escape');
    await page.locator('#profile-dialog').waitFor({ state: 'hidden' });
    await page.locator('[data-account-avatar]').waitFor();
    await edit.click();
    await button(page, 'Удалить изображение').click();
    await button(page, 'Сохранить').click();
    assert.equal(await page.locator('[data-account-avatar]').count(), 0);

    for (const [field, label] of [['email', 'Изменить почту'], ['password', 'Изменить пароль'], ['phone', 'Изменить телефон']]) {
      await page.getByRole('link', { name: label }).click();
      const row = page.locator(`.settings-row-highlight:has(#settings-${field})`);
      await row.waitFor();
      assert.equal(await page.locator('dialog[open]').count(), 0);
      await row.waitFor({ state: 'detached' });
      if (field !== 'phone') await page.locator('.sidebar-link[href="#profile"]').click();
    }
    await button(page, 'Изменить телефон').click();
    await page.locator('#contact-input').fill('+375 29 000-00-00');
    await button(page, 'Отмена').click();
    assert.equal(await text(page, '#settings-view [data-profile-phone]'), '+375 29 555-20-20');
    await button(page, 'Изменить почту').click();
    await page.locator('#contact-input').fill('demo@example.com');
    await button(page, 'Сохранить').click();
    assert.equal(await text(page, '#settings-view [data-profile-email]'), 'demo@example.com');
    const notification = page.locator('[data-preference="messageNotifications"]');
    await notification.click();
    assert.equal(await notification.getAttribute('aria-pressed'), 'false');

    await page.locator('#settings-password').click();
    await page.locator('#settings-password-new').fill('demo-pass-12');
    await page.locator('#settings-password-repeat').fill('demo-pass-34');
    await button(page, 'Проверить').click();
    assert.equal(await page.locator('#settings-password-repeat').evaluate((field) => field.validationMessage), 'Пароли не совпадают.');
    await page.locator('#settings-password-repeat').fill('demo-pass-12');
    await button(page, 'Проверить').click();
    await page.getByText('Проверка пароля в демо прошла.').waitFor();

    await page.locator('#settings-two-factor').click();
    await page.locator('#settings-two-factor-code').fill('123456');
    await button(page, 'Включить в демо').click();
    assert.equal(await page.locator('#settings-two-factor-code').evaluate((field) => field.validationMessage), 'Тестовый код не совпадает.');
    await page.locator('#settings-two-factor-code').fill('246810');
    await button(page, 'Включить в демо').click();
    assert.equal(await text(page, '#settings-two-factor-status'), 'Включена в демо');
    await page.locator('#settings-two-factor').click();
    assert.equal(await page.locator('#settings-two-factor-code').inputValue(), '');
    await page.keyboard.press('Escape');
    await page.locator('#settings-two-factor-dialog').waitFor({ state: 'hidden' });
  });
});

test('confirms a purchase and keeps purchase search in sync with wallet details and filtered CSV', async () => {
  await usePage(async (page) => {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await go(page, 'purchases');
    await page.locator('[data-purchase-filter="active"]').click();
    await page.locator('#purchases-search').fill('FP-1048');
    assert.equal(await page.locator('.purchase-row').count(), 1);
    await page.getByRole('button', { name: /Детали заказа FP-1048/ }).click();
    await page.locator('#copy-purchase-id').click();
    await page.getByText('Номер скопирован.', { exact: true }).waitFor();
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'FP-1048');
    await button(page, 'Подтвердить получение').click();
    assert.equal(await text(page, '#purchase-dialog-status'), 'Завершён');
    assert.ok(await active(page.locator('#purchase-dialog .close-button')));
    await page.keyboard.press('Escape');
    await page.locator('#purchase-dialog').waitFor({ state: 'hidden' });
    await page.waitForFunction(() => document.activeElement?.id === 'purchases-history-title');
    await page.getByText('Заказы не найдены', { exact: true }).waitFor();
    await page.locator('[data-purchase-filter="completed"]').click();
    await page.getByRole('button', { name: /Детали заказа FP-1048/ }).waitFor();

    await page.locator('.sidebar-link[href="#wallet"]').click();
    await page.locator('#wallet-privacy').click();
    assert.equal(await text(page, '#wallet-balance'), '•••• ₽');
    await page.locator('.sidebar-link[href="#settings"]').click();
    const privacy = page.locator('[data-preference="hideBalance"]');
    assert.equal(await privacy.getAttribute('aria-pressed'), 'true');
    await privacy.click();
    await page.locator('.sidebar-link[href="#wallet"]').click();
    assert.match(await text(page, '#wallet-balance'), /8\s460\s₽/);
    await page.locator('#wallet-period').selectOption('2026-12');
    await page.locator('[data-wallet-filter="purchase"]').click();
    await page.locator('#wallet-search').fill('FP-1048');
    assert.equal(await page.locator('.wallet-row').count(), 1);
    const downloadEvent = page.waitForEvent('download');
    await page.locator('#wallet-export').click();
    const download = await downloadEvent;
    assert.equal(download.suggestedFilename(), 'marketplace-2026-12-operations.csv');
    const csv = await readFile(await download.path(), 'utf8');
    assert.match(csv, /FP-1048/);
    assert.doesNotMatch(csv, /FP-1045/);
    await page.locator('[data-operation="W-2291"]').click();
    await page.locator('#wallet-copy').click();
    await page.getByText('Номер операции скопирован.', { exact: true }).waitFor();
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'W-2291');
    await page.locator('#wallet-order-link').click();
    await page.waitForURL('**/account/#purchases');
    assert.equal(await page.locator('#purchases-search').inputValue(), 'FP-1048');
    assert.equal(await text(page, '.purchase-row .purchase-status'), 'Завершён');
    await page.locator('.sidebar-link[href="#wallet"]').click();
    await page.locator('[data-wallet-filter="income"]').click();
    await page.locator('#wallet-search').clear();
    await page.locator('[data-operation="W-2288"]').click();
    assert.equal(await text(page, '#wallet-dialog-order'), 'FS-1023');
    await page.locator('#wallet-order-link').click();
    await page.waitForURL('**/account/#sales');
    await page.getByText('FS-1023', { exact: true }).waitFor();
  });
});

test('filters reviews, resumes a reply draft and saves an edited response', async () => {
  await usePage(async (page) => {
    await go(page, 'reviews');
    await page.locator('#reviews-distribution [data-rating="5"]').click();
    assert.equal(await page.locator('.review-card').count(), 3);
    await page.locator('#review-rating-chip').click();
    await page.locator('#reviews-sort').selectOption('lowest');
    assert.match(await page.locator('.review-card').first().innerText(), /Егор Платонов/);
    await page.locator('#reviews-search').fill('FP-1052');
    const card = page.locator('[data-review-id="RV-220"]');
    await card.getByRole('button', { name: 'Ответить', exact: true }).click();
    const field = card.locator('textarea');
    assert.ok(await active(field));
    await field.fill('   ');
    await button(page, 'Сохранить ответ').click();
    await card.locator('.review-error').waitFor();
    await field.fill('Спасибо за ваш отзыв!');
    await button(page, 'Свернуть').click();
    const resume = button(page, 'Продолжить ответ');
    assert.ok(await active(resume));
    await resume.click();
    assert.equal(await field.inputValue(), 'Спасибо за ваш отзыв!');
    assert.equal(await card.locator('.review-reply-count').innerText(), `${'Спасибо за ваш отзыв!'.length} / 600`);
    await button(page, 'Сохранить ответ').click();
    await card.locator('.review-reply').getByText('Спасибо за ваш отзыв!').waitFor();
    const change = button(page, 'Изменить ответ');
    assert.ok(await active(change));
    await change.click();
    await field.fill('Спасибо, что рассказали о покупке!');
    await button(page, 'Сохранить ответ').click();
    await card.locator('.review-reply').getByText('Спасибо, что рассказали о покупке!').waitFor();
    await page.locator('#reviews-search').fill('нет такого отзыва');
    await page.getByText('Отзывы не найдены', { exact: true }).waitFor();
    await page.locator('#reviews-reset').click();
    assert.equal(await page.locator('.review-card').count(), 6);
  });
});

test('sends support messages with and without a linked order, manages attachments and copies the ticket', async () => {
  await usePage(async (page) => {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await go(page, 'support');
    await page.locator('[data-support-topic="payment"]').click();
    assert.equal(await text(page, '#support-context-topic'), 'Тема: Платёж');
    const search = page.locator('#support-order-search');
    await search.fill('нет такого заказа');
    await page.getByText('Заказы не найдены. Проверьте номер, товар или продавца.').waitFor();
    await search.fill('FP-1048');
    await search.press('Enter');
    const select = page.locator('#support-order');
    assert.ok(await active(select));
    await select.selectOption('FP-1048');
    assert.match(await text(page, '#support-order-summary'), /FP-1048/);
    await search.fill('FP-1045');
    assert.equal(await select.inputValue(), 'FP-1048');
    await page.locator('#support-file').setInputFiles(invalidImage);
    await page.getByText('Поддерживаются JPG, PNG, WebP и PDF.').waitFor();
    await page.locator('#support-file').setInputFiles(image);
    assert.equal(await text(page, '#support-attachment-name'), 'cover.png');
    await button(page, 'Убрать файл').click();
    assert.ok(await active(button(page, 'Приложить файл')));
    await page.locator('#support-file').setInputFiles(image);
    const message = page.locator('#support-message');
    await message.fill('Помогите с заказом.');
    await message.press('Control+Enter');
    await page.getByText('Файл в демо: cover.png', { exact: true }).waitFor();
    await page.locator('#support-copy-ticket').click();
    await page.locator('#support-ticket-feedback').getByText('Номер скопирован.').waitFor();
    const ticket = await text(page, '#support-ticket-number');
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), ticket);
    await page.locator('#support-order-link').click();
    await page.waitForURL('**/account/#purchases');
    assert.equal(await page.locator('#purchases-search').inputValue(), 'FP-1048');
    await page.locator('.sidebar-link[href="#support"]').click();
    await select.selectOption('');
    await message.fill('Ещё один вопрос.');
    await button(page, 'Отправить').click();
    await page.getByText('Ещё один вопрос.', { exact: true }).waitFor();
    assert.equal(await text(page, '#support-ticket-number'), ticket);
    assert.equal(await page.locator('.support-message-user').count(), 2);
    assert.equal(await page.locator('.support-message-file').count(), 1);
  });
});

test('changes wallet analytics periods, renders chart tooltips and hides financial amounts', async () => {
  await usePage(async (page) => {
    await go(page, 'wallet');
    const period = page.locator('#wallet-analytics-period');
    const statementPeriod = page.locator('#wallet-period');
    const initialStatementPeriod = await statementPeriod.inputValue();
    assert.equal(await text(page, '#wallet-sales-orders'), '32');
    await period.selectOption('month');
    assert.equal(await statementPeriod.inputValue(), initialStatementPeriod);
    assert.equal(await text(page, '#wallet-sales-orders'), '119');
    assert.match(await text(page, '#wallet-sales-total'), /102\s900\s₽/);
    const bar = page.locator('button.wallet-bar-chart').nth(1);
    await bar.focus();
    await page.locator('#wallet-bar-chart-tooltip').getByText(/1\s640\s₽/).waitFor();
    const chart = page.locator('#earnings-chart');
    await chart.hover({ position: { x: 30, y: 30 } });
    await page.locator('#earnings-tooltip').waitFor();
    assert.ok(await chart.evaluate((canvas) => canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data.some(Boolean)));
    await period.selectOption('quarter');
    assert.equal(await text(page, '#wallet-sales-orders'), '304');
    await page.locator('#wallet-privacy').click();
    assert.equal(await text(page, '#wallet-sales-total'), '•••• ₽');
    assert.ok(!await chart.isVisible());
    assert.ok(!await bar.isVisible());
    await page.locator('#wallet-privacy').click();
    await chart.waitFor();
    assert.match(await text(page, '#wallet-sales-total'), /271\s400\s₽/);
    await page.locator('#withdraw').click();
    assert.match(await text(page, '#wallet-action-feedback'), /Заявка на выплату/);
    await page.locator('#add-funds').click();
    assert.match(await text(page, '#wallet-action-feedback'), /Пополнение доступно/);
  });
});

test('keeps listing filters above the results and applies them together', async () => {
  for (const width of [320, 390, 768, 1280, 1440]) {
    await usePage(async (page) => {
      await go(page, 'listings');
      const filters = page.getByRole('group', { name: 'Фильтры объявлений' });
      const results = page.getByRole('region', { name: 'МОИ ОБЪЯВЛЕНИЯ' });
      const filterBox = await filters.boundingBox();
      const resultBox = await results.boundingBox();
      assert.ok(filterBox && resultBox);
      assert.ok(filterBox.y + filterBox.height <= resultBox.y, `Filters should be above results at ${width}px`);
      assert.ok(Math.abs(filterBox.x - resultBox.x) < 1, `Left edges should align at ${width}px`);
      assert.ok(Math.abs(filterBox.width - resultBox.width) < 1, `Width should match at ${width}px`);

      await filters.getByRole('searchbox').fill('цифровой');
      await filters.getByRole('combobox', { name: 'Игра или категория' }).selectOption('Xbox');
      const status = filters.getByRole('combobox', { name: 'Статус объявления' });
      await status.selectOption('Активно');
      await results.getByRole('row', { name: /Цифровой код Xbox/ }).waitFor();
      assert.equal(await page.locator('#seller-listings tr').count(), 1);
      await status.selectOption('Продано');
      await results.getByText('Нет объявлений, которые подходят этому фильтру.').waitFor();
    }, { width });
  }
});

test('creates a listing with a live buyer card, manages photos, edits status and deletes the draft', async () => {
  for (const width of [1280, 390, 320]) {
    await usePage(async (page) => {
      await go(page, 'listings');
      const trigger = page.locator('#new-listing');
      assert.equal(await trigger.getAttribute('aria-haspopup'), 'dialog');
      const dialog = page.locator('#new-listing-dialog');
      await trigger.click();
      assert.ok(await active(dialog.locator('[name="title"]')));
      await dialog.locator('[name="title"]').fill('Черновик Steam');
      await button(page, 'Отмена').click();
      assert.ok(await active(trigger));
      await trigger.click();
      assert.equal(await dialog.locator('[name="title"]').inputValue(), '');
      await dialog.locator('[name="title"]').fill('Черновик Steam');
      await dialog.locator('[name="game"]').selectOption('Steam');
      await dialog.locator('[name="price"]').fill('499.50');
      await dialog.locator('[name="detail"]').fill('Регион Европа');
      const description = 'Длинное описание '.repeat(71).slice(0, 1200).trimEnd();
      await dialog.locator('[name="description"]').fill(description);
      for (const [field, limit] of [['title', 80], ['detail', 120], ['description', 1200]]) {
        const input = dialog.locator(`[name="${field}"]`);
        assert.equal(await input.getAttribute('maxlength'), String(limit));
        assert.equal(await input.getAttribute('aria-describedby'), `listing-${field}-count`);
        assert.equal(await text(page, `[data-listing-count="${field}"]`), `${(await input.inputValue()).length} / ${limit}`);
      }
      const preview = dialog.locator('.listing-compose-preview');
      assert.equal(await text(page, '[data-preview-title]'), 'Черновик Steam');
      assert.equal(await text(page, '[data-preview-game]'), 'STEAM');
      assert.match(await text(page, '[data-preview-price]'), /499,50\s₽/);
      assert.equal(await text(page, '[data-preview-detail]'), 'Регион Европа');
      assert.equal(await text(page, '[data-preview-description]'), description);
      assert.equal(await text(page, '[data-preview-seller]'), 'Алексей Шевцов');
      assert.equal(await preview.locator('article button, article a').count(), 0);
      if (width <= 390) {
        await dialog.locator('.listing-preview-jump').click();
        assert.ok(await active(preview));
      }
      const file = dialog.locator('[name="image"]');
      await file.setInputFiles(invalidImage);
      await page.getByText('Выберите изображение в формате JPG, PNG или WebP.').waitFor();
      await file.setInputFiles(image);
      const cover = preview.getByRole('img', { name: 'Предпросмотр изображения товара' });
      await cover.waitFor();
      assert.ok(await cover.evaluate((canvas) => canvas.getContext('2d').getImageData(0, 0, 1, 1).data[3] > 0));
      assert.ok(await cover.evaluate((img) => img.clientWidth === img.parentElement.clientWidth));
      await button(page, 'Удалить фото').click();
      assert.ok(await active(button(page, 'Загрузить фото')));
      await file.setInputFiles(image);
      await cover.waitFor();
      await button(page, 'Заменить фото').waitFor();
      await file.setInputFiles({ ...image, name: 'another-cover.png' });
      await dialog.locator('[type="submit"]:enabled').waitFor();
      await button(page, 'Сохранить черновик').click();
      const row = page.getByRole('row', { name: /Черновик Steam/ });
      await row.waitFor();
      assert.equal(await row.locator('canvas.listing-thumb').count(), 1);
      const edit = button(page, 'Редактировать: Черновик Steam');
      await edit.click();
      await page.locator('#listing-status-input').selectOption('Активно');
      await button(page, 'Сохранить').click();
      await row.getByText('Активно', { exact: true }).waitFor();
      assert.ok(await active(edit));
      await page.locator('.sidebar-link[href="#sales"]').click();
      await page.getByRole('heading', { name: 'Мои продажи', exact: true }).waitFor();
      await row.waitFor({ state: 'hidden' });
      await page.getByRole('heading', { name: 'Заказы покупателей' }).waitFor();
      await page.locator('.sidebar-link[href="#listings"]').click();
      await row.waitFor();
      await page.locator('#listing-search').fill('Черновик Steam');
      assert.equal(await page.locator('#seller-listings tr').count(), 1);
      page.once('dialog', (confirmation) => confirmation.accept());
      await button(page, 'Удалить: Черновик Steam').click();
      await page.getByText('Нет объявлений, которые подходят этому фильтру.').waitFor();
    }, { width });
  }
});

test('closes account dialogs on browser history navigation and leaves the destination usable', async () => {
  await usePage(async (page) => {
    await go(page, 'overview');
    const goTo = (section) => page.locator(`.sidebar-link[href="#${section}"]`).click();
    for (const [section, trigger, dialog] of [
      ['profile', '#edit-profile', '#profile-dialog'],
      ['purchases', '#review-purchase', '#purchase-dialog'],
      ['settings', '#settings-password', '#settings-password-dialog'],
      ['wallet', '.wallet-row', '#wallet-dialog'],
      ['listings', '#new-listing', '#new-listing-dialog'],
    ]) {
      await goTo(section);
      await page.locator(trigger).first().click();
      await page.locator(`${dialog}[open]`).waitFor();
      if (section === 'listings') await page.locator('#listing-title-input').fill('Незаконченный черновик');

      await page.goBack();
      await page.locator('#overview-view').waitFor();
      await page.locator('dialog[open]').waitFor({ state: 'detached' });
      await page.locator('.sidebar-link[href="#profile"]').click({ trial: true });

      await page.goForward();
      await page.locator(trigger).first().waitFor();
      assert.equal(await page.locator('dialog[open]').count(), 0);
      if (section === 'listings') {
        await page.locator(trigger).click();
        assert.equal(await page.locator('#listing-title-input').inputValue(), '');
        await page.keyboard.press('Escape');
        await page.locator('dialog[open]').waitFor({ state: 'detached' });
      }
      await page.goBack();
      await page.locator('#overview-view').waitFor();
    }
  });
});

test('rejects whitespace-only profile names and usernames and trims valid edits', async () => {
  await usePage(async (page) => {
    await go(page, 'profile');
    await button(page, 'Редактировать профиль').click();
    const name = page.locator('#profile-name-input');
    const handle = page.locator('#profile-handle-input');
    const save = button(page, 'Сохранить');

    await name.fill('   ');
    await save.click();
    assert.ok(await name.evaluate((field) => field.validity.patternMismatch));
    assert.equal(await text(page, '#profile-name'), 'Алексей Шевцов');

    await name.fill(' Мария Ковалёва ');
    await handle.fill('  ');
    await save.click();
    assert.ok(await handle.evaluate((field) => field.validity.patternMismatch));
    assert.equal(await text(page, '#profile-view [data-profile-handle]'), '@alexey.store');

    await handle.fill(' @maria.demo ');
    await save.click();
    await page.locator('#profile-dialog[open]').waitFor({ state: 'detached' });
    assert.equal(await text(page, '#profile-name'), 'Мария Ковалёва');
    assert.equal(await text(page, '#profile-view [data-profile-handle]'), '@maria.demo');
  });
});

test('opens full-page authentication and validates registration', async () => {
  for (const width of [320, 390, 768, 1280, 1440]) {
    await usePage(async (page) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(base + '/account/');
      await page.getByLabel('Аккаунт', { exact: true }).click();
      await page.getByRole('link', { name: 'Войти', exact: true }).click();
      await page.getByRole('heading', { name: 'С возвращением' }).waitFor();
      await page.getByRole('link', { name: 'Зарегистрироваться' }).click();
      await page.getByLabel('Имя', { exact: true }).fill('Покупатель');
      await page.getByLabel('Электронная почта').fill('buyer@example.test');
      await page.getByLabel('Пароль', { exact: true }).fill('password123');
      await page.getByLabel('Повторите пароль').fill('password456');
      await page.getByRole('button', { name: 'Зарегистрироваться', exact: true }).click();
      assert.match(await page.getByRole('status').innerText(), /Пароли не совпадают/);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      await page.reload();
      await page.getByRole('heading', { name: 'Создать аккаунт' }).waitFor();
    });
  }
});


test('registers, signs out and signs in through the site', async () => {
  await usePage(async (page) => {
    const email = `buyer-${Date.now()}@example.test`;
    const password = 'Cedar violet mountain 483!';
    await page.goto(base + '/auth/?mode=register');
    await page.getByLabel('Имя', { exact: true }).fill('Покупатель');
    await page.getByLabel('Электронная почта').fill(email);
    await page.getByLabel('Пароль', { exact: true }).fill(password);
    await page.getByLabel('Повторите пароль').fill(password);
    await page.getByRole('button', { name: 'Зарегистрироваться', exact: true }).click();
    await page.waitForURL(base + '/');
    await page.goto(base + '/account/');
    await page.getByLabel('Аккаунт', { exact: true }).click();
    await page.getByRole('button', { name: 'Выйти', exact: true }).click();
    await page.waitForURL(base + '/');
    await page.goto(base + '/auth/');
    await page.getByLabel('Электронная почта').fill(email);
    await page.getByLabel('Пароль', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Войти', exact: true }).click();
    await page.waitForURL(base + '/');
    await page.goto(base + '/account/');
    await page.getByLabel('Аккаунт', { exact: true }).click();
    await page.getByRole('button', { name: 'Выйти', exact: true }).waitFor();
  });
});
