const { query, validationResult } = require('express-validator');
const { SearchSpacesDto } = require('../../dtos/search.dto');
const availabilityService = require('../../services/availability.service');

const validateSearchQuery = [
  query('date')
    .trim()
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage('Date must be in YYYY-MM-DD format')
    .bail()
    .custom((value) => {
      const parsed = new Date(`${value}T00:00:00.000Z`);
      return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
    })
    .withMessage('Date must be a valid calendar date'),
  query('start')
    .trim()
    .matches(/^([01]\d|2[0-3]):[0-5]\d$/)
    .withMessage('Start time must be in 24h HH:MM format'),
  query('duration')
    .isInt({ min: 1 })
    .withMessage('Duration must be a positive integer')
    .toInt(),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: errors.array().map((e) => e.msg).join(', '),
        errors: errors.array(),
      });
    }
    return next();
  },
  async (req, res, next) => {
    try {
      const dto = new SearchSpacesDto(req.query);
      await availabilityService.validateSearchSlot(dto);
      req.searchDto = dto;
      return next();
    } catch (err) {
      return res.status(err.status || 400).json({ error: err.message });
    }
  },
];

module.exports = {
  validateSearchQuery,
};
