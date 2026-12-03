const { body, param, query, validationResult } = require('express-validator');

const validateCreateReservation = [
  body('space_id')
    .matches(/^[0-9a-fA-F]{24}$/)
    .withMessage('space_id doit etre un identifiant valide'),
  body('space_type')
    .isIn(['room', 'open_space'])
    .withMessage('space_type doit etre "room" ou "open_space"'),
  body('start_time')
    .isISO8601().withMessage('start_time doit etre une date ISO8601')
    .toDate(),
  body('end_time')
    .isISO8601().withMessage('end_time doit etre une date ISO8601')
    .bail()
    .toDate()
    .custom((value, { req }) => value > req.body.start_time)
    .withMessage('end_time doit etre apres start_time'),
  body('number_of_people')
    .isInt({ min: 1 }).withMessage('number_of_people doit etre un entier >= 1')
    .toInt(),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: 'Validation Error', errors: errors.array() });
    }
    next();
  },
];

const validateReservationId = [
  param('id').isMongoId().withMessage('Identifiant de reservation invalide'),
  (req, res, next) => {
    const errors = validationResult(req);
    if (errors.isEmpty()) return next();
    res.status(400).json({ error: errors.array()[0].msg });
  },
];

const validateListMyReservations = [
  query('status')
    .optional({ values: 'falsy' })
    .trim()
    .isIn(['upcoming', 'past'])
    .withMessage('status must be "upcoming" or "past"'),
  (req, res, next) => {
    const errors = validationResult(req);
    if (errors.isEmpty()) return next();
    return res.status(400).json({
      error: errors.array().map((e) => e.msg).join(', '),
      errors: errors.array(),
    });
  },
];

module.exports = { validateCreateReservation, validateReservationId, validateListMyReservations };
