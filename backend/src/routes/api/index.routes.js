const express = require('express');
const authRoutes = require('./auth.routes');
const reservationRoutes = require('./reservation.routes');
const spaceRoutes = require('./space.routes');

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/reservations', reservationRoutes);
router.use('/', spaceRoutes);

module.exports = router;
