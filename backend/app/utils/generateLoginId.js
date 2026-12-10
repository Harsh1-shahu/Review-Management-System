const crypto = require('crypto');

// Turns "Rahul Sharma" into "rahulsharma". Falls back to "emp" if the
// name has no usable characters (e.g. entirely non-latin / punctuation).
const slugify = (value = '') => {
  const slug = value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 14);

  return slug || 'emp';
};

// Generates a unique employee loginId, e.g. "rahulsharma4f2a".
// Retries with a fresh random suffix on the rare collision, same
// approach as qrService.generateUniqueQrCode.
const generateUniqueEmployeeLoginId = async (EmployeeModel, name) => {
  const base = slugify(name);
  let loginId;
  let exists = true;

  while (exists) {
    const suffix = crypto.randomBytes(2).toString('hex'); // 4 chars
    loginId = `${base}${suffix}`;
    // eslint-disable-next-line no-await-in-loop
    exists = await EmployeeModel.exists({ loginId });
  }

  return loginId;
};

module.exports = { generateUniqueEmployeeLoginId, slugify };
