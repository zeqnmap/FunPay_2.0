import assert from 'node:assert/strict';
import test from 'node:test';

import { demoReviews } from '../../src/account/scripts/reviews/demo-data.mjs';
import { createDemoReviewRepository } from '../../src/account/scripts/reviews/repository.mjs';
import { filterReviews, replyLimit, reviewSummary } from '../../src/account/scripts/reviews/reviews.mjs';

test('combines review filters with search by product, buyer, or order and sorts by score', () => {
  const criteria = { query: '', state: 'all', rating: 0, sort: 'recent' };
  const ids = (filters) => filterReviews(demoReviews, { ...criteria, ...filters }).map(({ id }) => id);
  assert.deepEqual(ids({ query: '№ FP–1046' }), ['RV-219']);
  assert.deepEqual(ids({ query: 'ковалева steam', rating: 5, state: 'unanswered' }), ['RV-220']);
  assert.deepEqual(ids({ rating: 5, state: 'answered' }), ['RV-218']);
  assert.deepEqual(ids({ state: 'unanswered', sort: 'lowest' }), ['RV-219', 'RV-217', 'RV-220', 'RV-215']);
  assert.deepEqual(reviewSummary(demoReviews), { ratings: [0, 1, 1, 1, 3], average: 4, unanswered: 4 });
});

test('saves and updates a reply per review with a timestamp and leaves other reviews unchanged', async () => {
  const now = new Date('2026-12-03T10:00:00Z');
  const repository = createDemoReviewRepository(demoReviews, () => now);
  const updated = await repository.saveReply('RV-220', ' Спасибо за отзыв! ');
  assert.deepEqual(updated.reply, { text: 'Спасибо за отзыв!', updatedAt: now.toISOString() });
  assert.equal(demoReviews[0].reply, null);
  const stored = await repository.list();
  assert.equal(stored[1].reply, null);
  assert.equal(reviewSummary(stored).unanswered, 3);
  assert.equal((await repository.saveReply('RV-220', 'Спасибо, что сообщили!')).reply.text, 'Спасибо, что сообщили!');
  stored[0].reply.text = 'Внешняя правка';
  assert.equal((await repository.list())[0].reply.text, 'Спасибо, что сообщили!');
});

test('rejects unknown or restricted reviews and invalid replies without changing the stored review', async () => {
  const restricted = { ...demoReviews[0], canReply: false };
  const repository = createDemoReviewRepository([restricted, demoReviews[1]]);
  await assert.rejects(repository.saveReply('unknown', 'Ответ'), /нельзя/);
  await assert.rejects(repository.saveReply(restricted.id, 'Ответ'), /нельзя/);
  await assert.rejects(repository.saveReply('RV-219', '    '), /Напишите ответ/);
  await assert.rejects(repository.saveReply('RV-219', 'а'.repeat(replyLimit + 1)), /600/);
  assert.deepEqual(await repository.list(), [restricted, demoReviews[1]]);
});
