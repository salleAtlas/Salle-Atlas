const { CreateReservationDto } = require('../../dtos/reservation.dto');
const reservationService = require('../../services/reservation.service');

async function createReservation(req, res, next) {
  try {
    const dto = new CreateReservationDto(req.body);
    const reservation = await reservationService.createPendingReservation({
      ...dto,
      client_id: req.user.id,
    });
    return res.status(201).json({ reservation });
  } catch (err) {
    return next(err);
  }
}

module.exports = { createReservation };
