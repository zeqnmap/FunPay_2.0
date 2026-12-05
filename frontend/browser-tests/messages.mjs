import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { base, usePage } from './browser.mjs';

const messagesUrl = base + '/messages/';
const attachment = { name: 'инструкция.txt', mimeType: 'text/plain', buffer: Buffer.from('Демо-вложение') };
const search = (page) => page.getByRole('searchbox', { name: 'Поиск чатов' });
const editor = (page) => page.getByRole('textbox', { name: 'Текст сообщения' });
const chat = (page, id) => page.locator(`#conversation-list a[href="#${id}"]`);
const person = (page) => page.locator('#conversation-person');
const profile = (page) => page.locator('#conversation-profile');
const send = (page) => page.getByRole('button', { name: 'Отправить сообщение' });

async function openChat(page, id, name) {
  await chat(page, id).click();
  await page.waitForURL(`**/#${id}`);
  await page.getByRole('button', { name: `Профиль: ${name}` }).waitFor();
}

test('preserves direct chat URLs, shared navigation, profile information and keyboard focus', async () => {
  for (const width of [320, 390, 768, 1280, 1440]) {
    await usePage(async (page) => {
      await page.goto(messagesUrl + '#lunastore');
      await page.reload();
      await page.getByRole('button', { name: 'Профиль: LunaStore' }).waitFor();
      assert.equal(await chat(page, 'lunastore').getAttribute('aria-current'), 'location');
      assert.equal(await page.locator('#messages-workspace').getAttribute('data-chat-open'), 'true');
      assert.equal(await page.locator('#conversation-context').textContent(), 'Благословение полой луны');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

      await person(page).locator('.message-avatar').click();
      await profile(page).waitFor();
      assert.equal(await profile(page).getByRole('heading').textContent(), 'LunaStore');
      assert.equal(await profile(page).locator('.message-avatar').getAttribute('data-tone'), 'rose');
      assert.equal(await profile(page).locator('#conversation-profile-handle').textContent(), '@luna_store');
      assert.match(await profile(page).locator('#conversation-profile-bio').textContent(), /Genshin Impact/);
      assert.equal(await page.evaluate(() => document.activeElement?.classList.contains('profile-close')), true);
      await page.keyboard.press('Escape');
      await profile(page).waitFor({ state: 'hidden' });
      await page.waitForFunction(() => document.activeElement?.id === 'conversation-person');

      await person(page).locator('#conversation-person-name').click();
      await profile(page).waitFor();
      await page.evaluate(() => { location.hash = 'crafthub'; });
      await profile(page).waitFor({ state: 'hidden' });
      await page.getByRole('button', { name: 'Профиль: CraftHub' }).waitFor();

      const nav = page.getByRole('navigation', { name: 'Основная навигация' });
      assert.equal(await nav.getByRole('link', { name: 'Сообщения' }).getAttribute('aria-current'), 'page');
      assert.equal(await nav.getByRole('link', { name: 'Покупки' }).getAttribute('href'), '/#market-catalog');
      assert.equal(await nav.getByRole('link', { name: 'Кабинет' }).getAttribute('href'), '/account/');
      const menu = page.locator('summary[aria-label="Аккаунт"]');
      await menu.click();
      const links = await page.getByRole('navigation', { name: 'Разделы аккаунта' }).locator('a').evaluateAll(
        (items) => items.map((link) => link.getAttribute('href')),
      );
      assert.deepEqual(links, ['/account/', '/account/#profile', '/account/#purchases', '/account/#wallet', '/account/#settings', '/account/#support']);
      await page.keyboard.press('Escape');
      assert.equal(await menu.evaluate((node) => !node.parentElement.open && document.activeElement === node), true);
    }, { width });
  }
});

test('shares the skyline and sidebar frame with the account', async () => {
  await usePage(async (page) => {
    const skyline = () => page.locator('body').evaluate((body) => getComputedStyle(body, '::before').backgroundImage);
    const frame = (sidebar) => sidebar.evaluate((element) => {
      const style = getComputedStyle(element);
      return [style.backgroundColor, style.border, style.borderRadius];
    });

    await page.goto(base + '/account/');
    const accountSidebar = page.getByRole('complementary', { name: 'Разделы кабинета' });
    const accountFrame = await frame(accountSidebar);
    const accountSkyline = await skyline();
    assert.match(accountSkyline, /marketplace-skyline/);

    await page.goto(messagesUrl);
    const sidebar = page.locator('.conversation-sidebar');
    const thread = page.getByRole('region', { name: 'Переписка' });
    await sidebar.waitFor();
    assert.equal(await skyline(), accountSkyline);
    assert.deepEqual(await frame(sidebar), accountFrame);

    const listBox = await sidebar.boundingBox();
    const threadBox = await thread.boundingBox();
    assert.ok(listBox && threadBox);
    assert.ok(listBox.x + listBox.width < threadBox.x);
    assert.equal(listBox.y + listBox.height, threadBox.y + threadBox.height);
  });
});

test('filters by name, username and product and retains chronological incoming and outgoing history', async () => {
  await usePage(async (page) => {
    await page.goto(messagesUrl);
    const list = page.locator('#conversation-list a');
    const sidebar = page.locator('.conversation-sidebar');
    const thread = page.locator('#conversation-panel');
    const bottom = (panel) => panel.evaluate((node) => node.getBoundingClientRect().bottom);
    const panelBottom = await bottom(thread);
    assert.equal(await bottom(sidebar), panelBottom);
    for (const [query, expected] of [['ИРИНА', 'irina-builds'], ['@luna_store', 'lunastore'], ['minecraft bedrock', 'crafthub']]) {
      await search(page).fill(query);
      assert.equal(await list.count(), 1);
      assert.equal(await list.first().getAttribute('href'), '#' + expected);
      assert.equal(await page.locator('#conversation-count').textContent(), '1');
      assert.equal(await bottom(sidebar), panelBottom);
    }
    await search(page).fill('нет такого чата');
    await page.getByText('Чаты не найдены.', { exact: true }).waitFor();
    assert.equal(await list.count(), 0);
    assert.equal(await bottom(sidebar), panelBottom);
    await search(page).fill('');
    assert.equal(await list.count(), 6);
    await page.getByRole('button', { name: 'Профиль: PixelMarket' }).waitFor();
    const history = page.locator('#conversation-history');
    assert.deepEqual(await history.getByRole('heading').allTextContents(), ['3 декабря 2026 г.', '4 декабря 2026 г.']);
    assert.deepEqual(await history.locator('time').allTextContents(), ['19:24', '19:29', '10:12', '10:18']);
    assert.deepEqual(await history.locator('.conversation-bubble').evaluateAll(
      (items) => items.map((item) => item.dataset.author),
    ), ['buyer', 'person', 'buyer', 'person']);
    await page.goto(messagesUrl + '#no-such-chat');
    await page.getByRole('button', { name: 'Профиль: PixelMarket' }).waitFor();
  });
});

test('keeps text and attachment drafts per chat and sends multiline, file-only, and captioned messages', async () => {
  await usePage(async (page) => {
    await page.goto(messagesUrl + '#pixelmarket');
    const picker = page.locator('input[name="attachment"]');
    const filePreview = page.locator('.composer-filename');
    const attach = page.getByRole('button', { name: 'Прикрепить файл' });
    const remove = page.getByRole('button', { name: 'Удалить вложение' });
    await editor(page).fill('  ');
    assert.ok(await send(page).isDisabled());
    await editor(page).press('Enter');
    assert.equal(await page.locator('.conversation-bubble').count(), 4);
    await editor(page).fill('Первая строка');
    await editor(page).press('End');
    await editor(page).press('Shift+Enter');
    await editor(page).press('End');
    await page.keyboard.insertText('В');
    assert.equal(await editor(page).inputValue(), 'Первая строка\nВ');
    await picker.setInputFiles(attachment);
    await picker.dispatchEvent('cancel');
    assert.equal(await filePreview.textContent(), attachment.name);
    await openChat(page, 'lunastore', 'LunaStore');
    assert.equal(await editor(page).inputValue(), '');
    assert.ok(await remove.isHidden());
    await editor(page).fill('Черновик для LunaStore');
    await openChat(page, 'pixelmarket', 'PixelMarket');
    assert.equal(await editor(page).inputValue(), 'Первая строка\nВ');
    assert.equal(await filePreview.textContent(), attachment.name);
    await remove.click();
    assert.equal(await attach.evaluate((node) => node === document.activeElement), true);
    assert.ok(await filePreview.isHidden());
    await editor(page).press('Enter');
    const history = page.locator('#conversation-history');
    const last = history.locator('.conversation-bubble').last();
    assert.equal(await last.locator('p').textContent(), 'Первая строка\nВ');
    assert.equal(await last.getAttribute('data-author'), 'buyer');
    assert.match(await chat(page, 'pixelmarket').locator('small').textContent(), /^Вы: Первая строка/);
    assert.ok(await send(page).isDisabled());

    await picker.setInputFiles(attachment);
    await send(page).click();
    const file = last.getByRole('link', { name: attachment.name });
    await file.waitFor();
    assert.ok(await last.locator('p').isHidden());
    assert.match(await chat(page, 'pixelmarket').locator('small').textContent(), /^Вы: инструкция\.txt$/);
    const downloading = page.waitForEvent('download');
    await file.click();
    const download = await downloading;
    assert.equal(download.suggestedFilename(), attachment.name);
    assert.deepEqual(await readFile(await download.path()), attachment.buffer);

    await editor(page).fill('Файл с подписью');
    await picker.setInputFiles(attachment);
    await send(page).click();
    assert.equal(await last.locator('p').textContent(), 'Файл с подписью');
    assert.equal(await last.getByRole('link').textContent(), attachment.name);
    await openChat(page, 'lunastore', 'LunaStore');
    assert.equal(await editor(page).inputValue(), 'Черновик для LunaStore');
    await openChat(page, 'pixelmarket', 'PixelMarket');
    assert.equal(await last.locator('p').textContent(), 'Файл с подписью');
    await page.reload();
    await page.getByRole('button', { name: 'Профиль: PixelMarket' }).waitFor();
    assert.equal(await history.locator('.conversation-bubble').count(), 4);
    assert.equal(await history.getByRole('link', { name: attachment.name }).count(), 0);
  });
});

test('switches between mobile list and thread and preserves separate scrolling and the composer layout', async () => {
  await usePage(async (page) => {
    await page.setViewportSize({ width: 320, height: 560 });
    await page.goto(messagesUrl);
    await search(page).waitFor();
    assert.ok(await editor(page).isHidden());
    const listBottom = await page.locator('.conversation-sidebar').evaluate((node) => node.getBoundingClientRect().bottom);
    await chat(page, 'pixelmarket').click();
    const back = page.getByRole('link', { name: 'Чаты' });
    await back.waitFor();
    await page.waitForFunction(() => document.activeElement?.id === 'conversation-person');
    assert.ok(await search(page).isHidden());
    const rect = await editor(page).boundingBox();
    const frame = await page.locator('#conversation-panel').boundingBox();
    assert.ok(rect.height >= 44 && rect.y + rect.height < frame.y + frame.height);
    assert.ok(rect.x > frame.x && rect.x + rect.width < frame.x + frame.width);
    assert.ok(frame.x > 0 && frame.x + frame.width < 320 && frame.y + frame.height < 560);
    assert.equal(listBottom, frame.y + frame.height);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await editor(page).fill('Мобильный черновик');
    await back.click();
    await search(page).waitFor();
    await page.waitForFunction(() => document.activeElement?.getAttribute('href') === '#pixelmarket');
    assert.ok(await editor(page).isHidden());
    await page.goBack();
    await editor(page).waitFor();
    assert.equal(await editor(page).inputValue(), 'Мобильный черновик');
    await page.goForward();
    await search(page).waitFor();

    await page.setViewportSize({ width: 1280, height: 440 });
    await editor(page).waitFor();
    const history = page.locator('#conversation-history');
    const list = page.locator('.conversation-nav');
    await editor(page).fill('ДлинноеНеразрывноеСообщение'.repeat(60));
    await send(page).click();
    assert.ok(await history.evaluate((node) => node.scrollHeight - node.clientHeight - node.scrollTop <= 2));
    assert.ok(await history.evaluate((node) => node.scrollWidth <= node.clientWidth));
    await list.evaluate((node) => { node.scrollTop = node.scrollHeight; });
    const listScroll = await list.evaluate((node) => node.scrollTop);
    assert.ok(listScroll > 0);
    await history.evaluate((node) => { node.scrollTop = 0; });
    assert.equal(await list.evaluate((node) => node.scrollTop), listScroll);
  }, { width: 320 });
});
