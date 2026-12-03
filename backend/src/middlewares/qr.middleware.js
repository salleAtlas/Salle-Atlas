const jwt = require('jsonwebtoken');
const env = require('../config/env.config');

function verifyQrToken(req, res, next) {
  const token = req.body?.qr_token;
  if (!token || typeof token !== 'string') {
    return res.status(400).json({ valid: false, message: 'QR manquant.' });
  }

  try {
    const decoded = jwt.verify(token.trim(), env.QR_JWT_SECRET);
    if (!decoded?.res_id || !decoded?.ref) {
      return res.status(400).json({ valid: false, message: 'QR invalide.' });
    }
    req.qrPayload = { res_id: decoded.res_id, ref: decoded.ref };
    return next();
  } catch {
    return res.status(400).json({ valid: false, message: 'QR invalide ou expire.' });
  }
}

module.exports = { verifyQrToken };
