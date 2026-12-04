import { demoReviews } from './demo-data.mjs';
import { validateReply } from './reviews.mjs';

export function createDemoReviewRepository(initialReviews, now = () => new Date()) {
  const reviews = new Map(initialReviews.map((review) => [review.id, structuredClone(review)]));
  return {
    async list() {
      return Array.from(reviews.values(), (review) => structuredClone(review));
    },
    async saveReply(reviewId, value) {
      const review = reviews.get(reviewId);
      if (!review?.canReply) throw new Error('Ответить на этот отзыв сейчас нельзя.');
      const text = validateReply(value);
      const updated = { ...review, reply: { text, updatedAt: now().toISOString() } };
      reviews.set(reviewId, updated);
      return structuredClone(updated);
    },
  };
}

export const reviewRepository = createDemoReviewRepository(demoReviews);
