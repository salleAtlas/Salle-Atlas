const { param, validationResult } = require('express-validator');

const validateReservationId = [
  param('id').isMongoId().withMessage('Identifiant de reservation invalide'),
  (req, res, next) => {
    const errors = validationResult(req);
    if (errors.isEmpty()) return next();
    res.status(400).json({ error: errors.array()[0].msg });
  },
];

module.exports = { validateReservationId };
