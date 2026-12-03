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

async function findById(id) {
  return Reservation.findById(id);
}

async function confirmReservation(id) {
  return Reservation.findByIdAndUpdate(
    id,
    { $set: { status: ReservationStatus.CONFIRMED } },
    { new: true }
  );
}

async function expireReservation(id) {
  return Reservation.findOneAndUpdate(
    { _id: id, status: ReservationStatus.PENDING },
    { $set: { status: ReservationStatus.EXPIRED } },
    { new: true }
  );
}

async function expirePendingReservations(now = new Date()) {
  return Reservation.updateMany(
    {
      status: ReservationStatus.PENDING,
      pending_expires_at: { $lte: now },
    },
    { $set: { status: ReservationStatus.EXPIRED } }
  );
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

async function findById(id) {
  return Reservation.findById(id);
}

async function saveQrToken(id, token) {
  return Reservation.findByIdAndUpdate(id, { $set: { qr_token: token } }, { returnDocument: 'after' });
}

module.exports = {
  sumOverlappingActivePeople,
  countFutureActiveBySpace,
  findById,
  saveQrToken,
module.exports = {
  sumOverlappingActivePeople,
  findById,
  confirmReservation,
  expireReservation,
  expirePendingReservations,
  countFutureActiveBySpace,
  findBookedRoomIdsInSlot,
};
