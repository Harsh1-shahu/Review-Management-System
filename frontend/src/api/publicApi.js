import api, { unwrap } from './axios';

// Public customer flow – no auth header is ever attached (paths start with /public).
const inflight = new Map();

// Loading the review page "logs a scan" on the backend. React StrictMode runs
// effects twice in development, so identical in-flight requests are shared to
// avoid counting one scan twice.
export function getReviewPage(qrToken) {
  if (!inflight.has(qrToken)) {
    const p = api.get(`/public/review/${qrToken}`).then(unwrap);
    inflight.set(qrToken, p);
    const clear = () => setTimeout(() => inflight.delete(qrToken), 4000);
    p.then(clear, clear);
  }
  return inflight.get(qrToken);
}

export const startSession = (qrToken) => api.post(`/public/review/${qrToken}/session`).then(unwrap);
export const selectRating = (sessionToken, rating) =>
  api.post(`/public/review/session/${sessionToken}/rating`, { rating }).then(unwrap);
export const selectSuggestion = (sessionToken, suggestionId) =>
  api.post(`/public/review/session/${sessionToken}/suggestion`, { suggestionId }).then(unwrap);
export const markCopied = (sessionToken) =>
  api.post(`/public/review/session/${sessionToken}/copied`).then(unwrap);
export const markGoogleRedirect = (sessionToken) =>
  api.post(`/public/review/session/${sessionToken}/google-redirect`).then(unwrap);
export const completeSession = (sessionToken) =>
  api.post(`/public/review/session/${sessionToken}/complete`).then(unwrap);

/**
 * AI-generated review ideas for the rating the customer picked.
 * REQUIRES BACKEND: POST /public/review/session/:sessionToken/ai-suggestions
 *   body     { rating: 1-5 }
 *   response { success, data: { suggestions: [{ text: string }, ...] } }   (3-5 items)
 * The Groq key stays on the server; the browser only talks to this endpoint.
 */
export const generateAiSuggestions = (sessionToken, rating) =>
  api.post(`/public/review/session/${sessionToken}/ai-suggestions`, { rating }, { timeout: 30000 }).then(unwrap);
export const generateAiReviews = (qrToken, rating) =>
  api
    .post(`/public/review/${qrToken}/ai-suggestions`, {
      rating,
    })
    .then(unwrap);