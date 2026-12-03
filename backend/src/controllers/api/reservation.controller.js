const { CreateReservationDto } = require('../../dtos/reservation.dto');
const reservationService = require('../../services/reservation.service');

async function createReservation(req, res, next) {
  try {
    const dto = new CreateReservationDto(req.body);
    const reservation = await reservationService.createPendingReservation({
      ...dto,
      client_id: req.user.id,
    });
    return res.status(201).json({ reservation });
  } catch (err) {
    return next(err);
  }
}

module.exports = { createReservation };
const qrService = require('../../services/qr.service');

function handleError(res, next, err) {
  if (!err.status) return next(err);
  res.status(err.status).json({ error: err.message });
}

async function getQr(req, res, next) {
  try {
    const qr = await qrService.generateQr(req.params.id, req.user.id);
    res.json({ qr });
  } catch (err) {
    handleError(res, next, err);
  }
}

async function getQrPng(req, res, next) {
  try {
    const { png, reference } = await qrService.getQrPng(req.params.id, req.user.id);
    res.set('Content-Type', 'image/png');
    res.set('Content-Disposition', 'attachment; filename="qr-' + reference + '.png"');
    res.send(png);
  } catch (err) {
    handleError(res, next, err);
  }
}

async function getQrPdf(req, res, next) {
  try {
    const { pdf, reference } = await qrService.getQrPdf(req.params.id, req.user.id);
    res.set('Content-Type', 'application/pdf');
    res.set('Content-Disposition', 'attachment; filename="qr-' + reference + '.pdf"');
    res.send(pdf);
  } catch (err) {
    handleError(res, next, err);
  }
}

module.exports = {
  getQr,
  getQrPng,
  getQrPdf,
};
