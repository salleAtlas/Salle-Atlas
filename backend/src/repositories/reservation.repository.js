const Reservation = require('../models/reservation.model');
const Room = require('../models/room.model');
const OpenSpace = require('../models/open_space.model');
const { ReservationStatus } = require('../models/enums');

const SPACE_MODELS_BY_TYPE = { room: Room, open_space: OpenSpace };

function activeOverlapFilter(start, end, now = new Date()) {
  return {
    start_time: { $lt: new Date(end) },
    end_time: { $gt: new Date(start) },
    $or: [
      { status: ReservationStatus.CONFIRMED },
      { status: ReservationStatus.PENDING, pending_expires_at: { $gt: now } },
    ],
  };
}

async function sumOverlappingActivePeople(spaceId, start, end, now = new Date()) {
  const [{ taken = 0 } = {}] = await Reservation.aggregate([
    {
      $match: {
        space_id: spaceId,
        ...activeOverlapFilter(start, end, now),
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
    ...activeOverlapFilter(start, end, now),
  });
}

// C2 helper: looks the booked space up through the right discriminator model so
// room.capacity / price_per_hour or open_space.total_seats / price_per_hour_per_seat
// come back populated.
async function findSpaceById(spaceId, spaceType) {
  const Model = SPACE_MODELS_BY_TYPE[spaceType];
  if (!Model) return null;
  return Model.findById(spaceId);
}

async function existsByReferenceCode(reference_code) {
  return Boolean(await Reservation.exists({ reference_code }));
}

async function createPending(data) {
  return Reservation.create(data);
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
  findSpaceById,
  existsByReferenceCode,
  createPending,
};