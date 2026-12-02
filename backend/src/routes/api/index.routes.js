const express = require('express');
const authRoutes = require('./auth.routes');
const spaceRoutes = require('./space.routes');

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/', spaceRoutes);

module.exports = router;
