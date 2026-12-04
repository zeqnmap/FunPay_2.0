export const replyLimit = 600;

export function reviewSummary(reviews) {
  const ratings = [0, 0, 0, 0, 0];
  let total = 0;
  let unanswered = 0;
  for (const review of reviews) {
    ratings[review.rating - 1]++;
    total += review.rating;
    if (!review.reply) unanswered++;
  }
  return { ratings, average: reviews.length ? total / reviews.length : 0, unanswered };
}

function normalize(text) {
  return text.toLowerCase().replaceAll('ё', 'е').replace(/[#№\u2010-\u2015-]+/g, ' ').trim();
}

export function filterReviews(reviews, { query, state, rating, sort }) {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  return reviews.filter((review) => {
    if (rating && review.rating !== rating) return false;
    if (state === 'unanswered' && review.reply) return false;
    if (state === 'answered' && !review.reply) return false;
    const fields = [review.product.title, review.product.category, review.author.name, review.author.handle,
      review.orderId, review.orderId.replaceAll('-', '')];
    const searchText = normalize(fields.join(' '));
    return terms.every((term) => searchText.includes(term));
  }).sort((a, b) => {
    const byDate = Date.parse(b.createdAt) - Date.parse(a.createdAt);
    if (sort === 'lowest') return a.rating - b.rating || byDate;
    if (sort === 'highest') return b.rating - a.rating || byDate;
    return byDate;
  });
}

export function validateReply(value) {
  const text = value.trim();
  if (!text) throw new Error('Напишите ответ перед сохранением.');
  if (text.length > replyLimit) throw new Error(`Ответ должен быть не длиннее ${replyLimit} символов.`);
  return text;
}
