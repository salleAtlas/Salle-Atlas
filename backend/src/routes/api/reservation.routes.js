const express = require('express');
const { authClient } = require('../../middlewares/authClient.middleware');
const {
  validateCreateReservation,
  validateReservationId,
  validateListMyReservations,
} = require('../../middlewares/validators/reservation.validator');
const {
  createReservation,
  getMyReservations,
  getQr,
  getQrPng,
  getQrPdf,
} = require('../../controllers/api/reservation.controller');

const router = express.Router();

router.get('/me', authClient, validateListMyReservations, getMyReservations);
router.post('/', authClient, validateCreateReservation, createReservation);
router.get('/:id/qr', authClient, validateReservationId, getQr);
router.get('/:id/qr.png', authClient, validateReservationId, getQrPng);
router.get('/:id/qr.pdf', authClient, validateReservationId, getQrPdf);

module.exports = router;
