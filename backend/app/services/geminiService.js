// services/geminiService.js
// Gemini integration (backend only).
// API key is read from process.env.GEMINI_API_KEY
// and is never logged or returned.

const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const MAX_SUGGESTIONS = 5;
const MIN_LENGTH = 15;
const MAX_LENGTH = 500;

class AiError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.name = 'AiError';
    this.status = status;
  }
}

const RATING_GUIDE = {
  1: 'very dissatisfied: a polite but honest complaint about a poor experience',
  2: 'disappointed: mostly negative with mild, constructive criticism',
  3: 'average: mixed, some things fine and some that could be better',
  4: 'happy: positive with a small suggestion or minor reservation',
  5: 'delighted: enthusiastic and warmly positive',
};

const buildPrompt = ({
  companyName,
  businessType,
  category,
  rating,
}) => {
  const business = [
    `Business name: ${companyName}`,
    businessType ? `Business type: ${businessType}` : null,
    category ? `Category: ${category}` : null,
  ]
    .filter(Boolean)
    .join('\n');

  return [
    'You write short, natural customer review suggestions for Google Reviews.',
    business,
    `Star rating chosen by the customer: ${rating} out of 5 (${RATING_GUIDE[rating]}).`,
    '',
    'Write 4 different review texts that match this rating exactly.',
    '',
    'Rules:',
    '- 1 to 3 sentences each.',
    '- Under 300 characters each.',
    '- First person and conversational.',
    '- Do not invent specific facts such as names, prices, dates, dishes, or staff names.',
    '- No hashtags.',
    '- No emojis.',
    '- No quotation marks around the review text.',
    '- No placeholders.',
    '- Each review must read differently.',
    '',
    'Respond ONLY with valid JSON in this exact shape:',
    '{"reviews":["review 1","review 2","review 3","review 4"]}',
  ].join('\n');
};

const parseReviews = (raw) => {
  if (typeof raw !== 'string' || !raw.trim()) {
    throw new AiError(
      'AI returned an empty response.',
      502
    );
  }

  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '');

  let parsed;

  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new AiError(
      'AI returned an unreadable response.',
      502
    );
  }

  const list = Array.isArray(parsed)
    ? parsed
    : parsed && parsed.reviews;

  if (!Array.isArray(list)) {
    throw new AiError(
      'AI returned an unexpected response.',
      502
    );
  }

  const seen = new Set();
  const reviews = [];

  for (const item of list) {
    if (typeof item !== 'string') {
      continue;
    }

    const text = item
      .trim()
      .replace(/\s+/g, ' ');

    if (
      text.length < MIN_LENGTH ||
      text.length > MAX_LENGTH
    ) {
      continue;
    }

    const key = text.toLowerCase();

    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    reviews.push(text);

    if (reviews.length === MAX_SUGGESTIONS) {
      break;
    }
  }

  if (reviews.length === 0) {
    throw new AiError(
      'AI did not return any usable suggestions.',
      502
    );
  }

  return reviews;
};

// Ek helper function delay (wait) karne ke liye
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const generateReviews = async (context) => {
  const apiKey = process.env.GEMINI_API_KEY;

  if (
    !apiKey ||
    !apiKey.trim() ||
    /^YOUR_.*_KEY\$/i.test(apiKey.trim())
  ) {
    throw new AiError(
      'AI suggestions are not available right now.',
      503
    );
  }

  let GoogleGenAI;

  try {
    ({ GoogleGenAI } = require('@google/genai'));
  } catch (error) {
    console.error(
      '[AI] @google/genai package could not be loaded:',
      error
    );

    throw new AiError(
      'AI suggestions are not available right now.',
      503
    );
  }

  const MAX_RETRIES = 3; // Max 3 baar retry karega
  let attempt = 0;

  while (attempt < MAX_RETRIES) {
    try {
      const ai = new GoogleGenAI({
        apiKey: apiKey.trim(),
      });

      const model =
        process.env.GEMINI_MODEL?.trim() ||
        DEFAULT_MODEL;

      console.log(`[AI] Generating reviews (Attempt ${attempt + 1}/${MAX_RETRIES}) with model:`, model);

      const response = await ai.models.generateContent({
        model,
        contents: buildPrompt(context),
        config: {
          responseMimeType: 'application/json',
          temperature: 0.9,
          maxOutputTokens: 800,
        },
      });

      const text = response?.text;

      if (!text) {
        throw new AiError(
          'AI returned an empty response.',
          502
        );
      }

      return parseReviews(text);
    } catch (error) {
      attempt++;
      
      // Agar 503 (UNAVAILABLE) error hai aur retries bache hain, toh wait karke retry karo
      const isRateLimitOrRetryable = 
        error?.status === 503 || 
        error?.message?.includes('503') || 
        error?.message?.includes('UNAVAILABLE') ||
        error?.status === 429; // 429 = Too Many Requests

      if (isRateLimitOrRetryable && attempt < MAX_RETRIES) {
        const waitTime = attempt * 2000; // Pehle 2s, fir 4s wait karega
        console.warn(`[AI] Gemini busy (503/429). Retrying in ${waitTime}ms...`);
        await delay(waitTime);
        continue; // Agli loop/attempt par jao
      }

      // Agar koi dusra bad error hai ya saare retries khatam ho gaye hain:
      if (error instanceof AiError) {
        throw error;
      }

      console.error('[AI] Gemini request failed after all attempts:', error);
      throw error;
    }
  }
};

module.exports = {
  generateReviews,
  parseReviews,
  buildPrompt,
  AiError,
};