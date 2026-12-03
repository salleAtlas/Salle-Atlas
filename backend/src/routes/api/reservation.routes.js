const express = require('express');
const { authClient } = require('../../middlewares/authClient.middleware');
const { validateCreateReservation } = require('../../middlewares/validators/reservation.validator');
const { createReservation } = require('../../controllers/api/reservation.controller');

const router = express.Router();

router.post('/', authClient, validateCreateReservation, createReservation);
const router = require('express').Router();
const { authClient } = require('../../middlewares/authClient.middleware');
const { validateReservationId } = require('../../middlewares/validators/reservation.validator');
const { getQr, getQrPng, getQrPdf } = require('../../controllers/api/reservation.controller');

router.get('/:id/qr', authClient, validateReservationId, getQr);
router.get('/:id/qr.png', authClient, validateReservationId, getQrPng);
router.get('/:id/qr.pdf', authClient, validateReservationId, getQrPdf);

module.exports = router;
