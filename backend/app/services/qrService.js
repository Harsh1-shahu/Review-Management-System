const crypto = require('crypto');
const QRCode = require('qrcode');

// Generates a random QR token and guarantees uniqueness
// against the provided QR model's qrToken field.
const generateUniqueQrCode = async (
  QRModel,
  length = 12
) => {
  let code;
  let exists = true;

  while (exists) {
    code = crypto
      .randomBytes(length)
      .toString('hex')
      .slice(0, length);

    // eslint-disable-next-line no-await-in-loop
    exists = await QRModel.exists({
      qrToken: code,
    });
  }

  return code;
};

// Public URL a customer lands on after scanning
// an employee's QR.
const buildReviewUrl = (qrToken) => {
  const base = (
    process.env.CLIENT_URL ||
    'http://localhost:5173'
  ).replace(/\/$/, '');

  return `${base}/review/${qrToken}`;
};

const generateQrDataUrl = async (targetUrl) => {
  return QRCode.toDataURL(targetUrl, {
    errorCorrectionLevel: 'M',
    margin: 2,
    width: 400,
  });
};

const generateQrPngBuffer = async (targetUrl) => {
  return QRCode.toBuffer(targetUrl, {
    errorCorrectionLevel: 'M',
    margin: 2,
    width: 400,
    type: 'png',
  });
};

module.exports = {
  generateUniqueQrCode,
  buildReviewUrl,
  generateQrDataUrl,
  generateQrPngBuffer,
};