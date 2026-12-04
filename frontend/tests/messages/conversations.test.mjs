import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import { createOutgoingMessage, filterConversations, groupMessagesByDay, messagePreview } from '../../src/messages/scripts/conversations.mjs';
import { demoConversations } from '../../src/messages/scripts/demo-data.mjs';

test('finds conversations by participant, username, and purchase', () => {
  const matchIds = (query) => filterConversations(demoConversations, query).map(({ id }) => id);
  assert.deepEqual(matchIds('PIXEL CS2'), ['pixelmarket']);
  assert.deepEqual(matchIds('@luna_store'), ['lunastore']);
  assert.deepEqual(matchIds('ИРИНА'), ['irina-builds']);
  assert.deepEqual(matchIds('нет такого чата'), []);
  assert.equal(matchIds(' ').length, demoConversations.length);
});

test('groups incoming and outgoing messages chronologically by their displayed day', () => {
  const [chat] = demoConversations;
  const groups = groupMessagesByDay(chat.messages);
  assert.deepEqual([...groups.keys()], ['2026-12-03', '2026-12-04']);
  assert.equal(groups.get('2026-12-04')[1], chat.messages[3]);
  assert.equal(groups.get('2026-12-03')[0].author, 'buyer');
  assert.equal(groups.get('2026-12-03')[1].author, 'person');
  assert.equal(groupMessagesByDay([]).size, 0);
});

test('creates an outgoing message and uses the displayed time zone for its day', () => {
  const timestamp = new Date('2026-12-04T22:30:00Z');
  const message = createOutgoingMessage(' Привет\nСпасибо! ', undefined, timestamp);
  assert.deepEqual(message, { author: 'buyer', timestamp: timestamp.toISOString(), text: 'Привет\nСпасибо!' });
  assert.equal(groupMessagesByDay([message]).get('2026-12-05')[0], message);
  assert.equal(createOutgoingMessage(' \t\n '), undefined);
});

test('sends an attachment with or without a caption and preserves the file for download', async () => {
  const file = new File(['<p>test</p>'], 'пример.html', { type: 'text/html' });
  const attachmentOnly = createOutgoingMessage(' ', file);
  const withCaption = createOutgoingMessage('Пример', file);
  try {
    assert.equal(messagePreview(attachmentOnly), 'Вы: пример.html');
    assert.equal(messagePreview(withCaption), 'Вы: Пример');
    const response = await fetch(attachmentOnly.attachment.url);
    assert.equal(response.headers.get('content-type'), 'application/octet-stream');
    assert.equal(await response.text(), '<p>test</p>');
  } finally {
    URL.revokeObjectURL(attachmentOnly.attachment.url);
    URL.revokeObjectURL(withCaption.attachment.url);
  }
});

test('links the marketplace and account to the conversations page', async () => {
  const [marketplace, account, messages] = await Promise.all(['marketplace', 'account', 'messages']
    .map((page) => readFile(new URL(`../../src/${page}/index.html`, import.meta.url), 'utf8')));
  for (const html of [marketplace, account]) {
    assert.match(html, /href="\/messages\/">Сообщения<\/a>/);
  }
  assert.match(messages, /href="\/messages\/" aria-current="page">Сообщения<\/a>/);
  assert.match(messages, /<dialog id="conversation-profile"/);
});

test('uses the same top bar layout and account menu on the conversations page', async () => {
  const [marketplace, account, messages] = await Promise.all(['marketplace', 'account', 'messages']
    .map((page) => readFile(new URL(`../../src/${page}/index.html`, import.meta.url), 'utf8')));
  for (const html of [marketplace, account, messages]) {
    assert.match(html, /<header class="topbar">\s*<div class="topbar-inner">/);
  }
  const accountMenu = (html) => html.match(/<nav class="account-menu"[^>]*>[\s\S]*?<\/nav>/)?.[0];
  assert.ok(accountMenu(marketplace));
  assert.equal(accountMenu(messages), accountMenu(marketplace));
});
