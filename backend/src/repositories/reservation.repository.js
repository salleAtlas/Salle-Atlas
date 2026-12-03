const Reservation = require('../models/reservation.model');
const Room = require('../models/room.model');
const OpenSpace = require('../models/open_space.model');
const { ReservationStatus } = require('../models/enums');

const SPACE_MODELS_BY_TYPE = { room: Room, open_space: OpenSpace };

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

// C2 helper: rooms are booked whole (one party at a time), unlike the open space's
// shared seat pool, so this returns a boolean rather than a summed people count.
async function hasOverlappingActive(spaceId, start, end, now = new Date()) {
  const existing = await Reservation.exists({
    space_id: spaceId,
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
  return Boolean(existing);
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

module.exports = {
  sumOverlappingActivePeople,
  hasOverlappingActive,
  findSpaceById,
  existsByReferenceCode,
  createPending,
  findBookedRoomIdsInSlot,
};
