import assert from 'node:assert/strict';
import test from 'node:test';

import { demoPurchases } from '../../src/account/scripts/purchases/demo-data.mjs';
import { attachmentError, createDemoSupportChat } from '../../src/account/scripts/support/chat.mjs';

test('adds follow-up messages to one support ticket while preserving each message context', async () => {
  const now = new Date('2026-12-03T11:00:00Z');
  const chat = createDemoSupportChat(demoPurchases, { makeTicketId: () => 'SUP-DEMO', now: () => now });
  const first = await chat.send({
    text: '  Код не активируется.  ', topic: 'order', orderId: 'FP-1048',
    attachment: { name: 'screen.png', size: 125, type: 'image/png' },
  });
  const followUp = await chat.send({ text: 'Пробую снова.', topic: 'other', orderId: '' });

  assert.deepEqual(first, {
    ticketId: 'SUP-DEMO', text: 'Код не активируется.', topic: 'order',
    order: { id: 'FP-1048', title: 'Прайм-статус для CS2' },
    attachment: { name: 'screen.png', size: 125 }, createdAt: now.toISOString(),
  });
  assert.equal(followUp.ticketId, first.ticketId);
  assert.equal(followUp.order, null);
  assert.equal(followUp.attachment, null);
});

test('rejects invalid drafts and order identifiers before creating a ticket', async () => {
  let ticketCount = 0;
  const chat = createDemoSupportChat(demoPurchases, { makeTicketId: () => String(++ticketCount) });
  const draft = { text: 'Сообщение', topic: 'order', orderId: '' };

  await assert.rejects(chat.send({ ...draft, text: '   ' }), /2 000/);
  await assert.rejects(chat.send({ ...draft, text: 'а'.repeat(2001) }), /2 000/);
  await assert.rejects(chat.send({ ...draft, topic: 'toString' }), /тему/);
  await assert.rejects(chat.send({ ...draft, orderId: 'FP-CHUJOJ' }), /своих покупок/);
  await assert.rejects(chat.send({ ...draft, attachment: { name: 'page.html', size: 5, type: 'text/html' } }), /PDF/);
  assert.equal(ticketCount, 0);
});

test('accepts supported attachments within the upload size boundary', () => {
  const limit = 5 * 1024 * 1024;
  assert.equal(attachmentError({ type: 'application/pdf', size: limit }), '');
  assert.match(attachmentError({ type: 'image/png', size: limit + 1 }), /5 МБ/);
  assert.match(attachmentError({ type: 'image/webp', size: 0 }), /непустой/);
});
