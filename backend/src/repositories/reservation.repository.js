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

// G2/G3 — every active reservation for one space within [from, to), oldest first, for calendar rendering
async function findActiveBySpaceAndRange(spaceId, spaceType, from, to, now = new Date()) {
  return Reservation.find({
    space_id: spaceId,
    space_type: spaceType,
    ...activeOverlapFilter(from, to, now),
  }).sort({ start_time: 1 });
}

// G2 — single reservation with its client populated, for the manager calendar's detail popup
async function findDetailById(id) {
  return Reservation.findById(id).populate('client_id', 'first_name last_name email phone');
}

module.exports = {
  sumOverlappingActivePeople,
  consumeQr,
  findById,
  findBookedRoomIdsInSlot,
  findSpaceById,
  existsByReferenceCode,
  createPending,
  findActiveBySpaceAndRange,
  findDetailById,
};