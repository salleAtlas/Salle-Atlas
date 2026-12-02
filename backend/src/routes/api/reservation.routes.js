const express = require('express');
const { authClient } = require('../../middlewares/authClient.middleware');
const { validateCreateReservation } = require('../../middlewares/validators/reservation.validator');
const { createReservation } = require('../../controllers/api/reservation.controller');

const router = express.Router();

router.post('/', authClient, validateCreateReservation, createReservation);

module.exports = router;
