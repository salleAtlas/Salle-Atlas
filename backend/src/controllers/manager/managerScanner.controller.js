const qrService = require('../../services/qr.service');

function showScanner(req, res) {
  return res.render('manager/scanner', {
    pageTitle: 'Scanner QR — Salle Atlas',
    currentPath: '/manager/scanner',
  });
}

async function verifyQr(req, res, next) {
  try {
    const result = await qrService.validateEntry(req.qrPayload.res_id, req.qrPayload.ref);

    if (req.accepts(['html', 'json']) === 'json') {
      return res.status(result.valid ? 200 : 400).json(result);
    }

    return res.status(result.valid ? 200 : 400).render('partials/scan-result', {
      layout: false,
      result,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  showScanner,
  verifyQr,
};
