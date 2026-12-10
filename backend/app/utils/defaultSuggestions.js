// Starter suggestion templates so a brand-new company's review flow is
// immediately usable without the company having to write suggestions
// for all 5 ratings by hand first. {{employeeName}} is substituted with
// the actual employee's name when served on the public review page.
const DEFAULT_SUGGESTIONS = {
  5: [
    'Excellent experience! {{employeeName}} was extremely professional, friendly, and helpful throughout.',
    'Outstanding service from {{employeeName}}. Highly recommend this place to everyone!',
    '{{employeeName}} went above and beyond to make sure everything was perfect. Five stars!',
  ],
  4: [
    'Very good experience overall. {{employeeName}} was courteous and handled everything smoothly.',
    'Great service from {{employeeName}}, just a couple of small things could be improved.',
    'Happy with the service provided by {{employeeName}}. Would recommend to others.',
  ],
  3: [
    'The service from {{employeeName}} was okay, but there is definitely room for improvement.',
    'An average experience overall. {{employeeName}} was polite, though a few things could be better.',
    'Decent service, nothing exceptional. {{employeeName}} handled the basics well.',
  ],
  2: [
    'The experience with {{employeeName}} was below expectations and some issues were not resolved.',
    'Not fully satisfied with the service from {{employeeName}}. There is a lot of room for improvement.',
    'Service could have been better. I faced a few difficulties during my visit.',
  ],
  1: [
    'Disappointed with the service from {{employeeName}}. Several issues were not addressed properly.',
    'My experience did not meet expectations at all. Needs significant improvement.',
    'Unsatisfactory service. Hoping this can be improved for future customers.',
  ],
};

const buildDefaultSuggestionDocs = (companyId) => {
  const docs = [];
  Object.entries(DEFAULT_SUGGESTIONS).forEach(([rating, texts]) => {
    texts.forEach((text) => docs.push({ company: companyId, rating: Number(rating), text }));
  });
  return docs;
};

module.exports = { DEFAULT_SUGGESTIONS, buildDefaultSuggestionDocs };
