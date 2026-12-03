const Reservation = require('../models/reservation.model');
const { ReservationStatus } = require('../models/enums');

async function sumOverlappingActivePeople(spaceId, start, end, now = new Date()) {
  const [{ taken = 0 } = {}] = await Reservation.aggregate([
    {
      $match: {
        space_id: spaceId,
        start_time: { $lt: new Date(end) },
        end_time: { $gt: new Date(start) },
        $or: [
          { status: ReservationStatus.CONFIRMED },
          { status: ReservationStatus.PENDING, pending_expires_at: { $gt: now } },
        ],
      },
    },
    { $group: { _id: null, taken: { $sum: '$number_of_people' } } },
  ]);
  return taken;
}

async function consumeQr(id, ref) {
  return Reservation.findOneAndUpdate(
    {
      _id: id,
      reference_code: ref,
      status: ReservationStatus.CONFIRMED,
      qr_used: false,
    },
    {
      qr_used: true,
      qr_used_at: new Date(),
    },
    { returnDocument: 'after' }
  ).populate('client_id space_id');
}

async function findById(id) {
  return Reservation.findById(id).populate('client_id space_id');
}

async function findBookedRoomIdsInSlot(start, end, now = new Date()) {
  return Reservation.distinct('space_id', {
    space_type: 'room',
    start_time: { $lt: new Date(end) },
    end_time: { $gt: new Date(start) },
    $or: [
      { status: ReservationStatus.CONFIRMED },
      { status: ReservationStatus.PENDING, pending_expires_at: { $gt: now } },
    ],
  });
}

module.exports = {
  sumOverlappingActivePeople,
  consumeQr,
  findById,
  findBookedRoomIdsInSlot,
};
