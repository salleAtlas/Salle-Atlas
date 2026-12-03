const express = require('express');
const authRoutes = require('./auth.routes');
const paymentRoutes = require('./payment.routes');
const { authClient } = require('../../middlewares/authClient.middleware');
const paymentController = require('../../controllers/api/payment.controller');
const reservationRoutes = require('./reservation.routes');
const spaceRoutes = require('./space.routes');

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/payments', paymentRoutes);

router.get('/reservations/:id', authClient, paymentController.getReservationStatus);
router.use('/reservations', reservationRoutes);
router.use('/', spaceRoutes);

module.exports = router;
