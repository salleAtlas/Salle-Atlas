const express = require('express');
const { validateSearchQuery } = require('../../middlewares/validators/search.validator');
const {
  getAvailableSpaces,
  getRoomDetails,
  getPublicSettings,
} = require('../../controllers/api/space.controller');

const router = express.Router();

router.get('/spaces/settings', getPublicSettings);
router.get('/spaces/available', validateSearchQuery, getAvailableSpaces);
router.get('/rooms/:id', getRoomDetails);

module.exports = router;
