const express = require('express');
const { authClient } = require('../../middlewares/authClient.middleware');
const {
  validateCreateReservation,
  validateReservationId,
} = require('../../middlewares/validators/reservation.validator');
const {
  createReservation,
  getQr,
  getQrPng,
  getQrPdf,
} = require('../../controllers/api/reservation.controller');

const router = express.Router();

router.post('/', authClient, validateCreateReservation, createReservation);
router.get('/:id/qr', authClient, validateReservationId, getQr);
router.get('/:id/qr.png', authClient, validateReservationId, getQrPng);
router.get('/:id/qr.pdf', authClient, validateReservationId, getQrPdf);

module.exports = router;
