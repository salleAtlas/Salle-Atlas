const Reservation = require('../models/reservation.model');
const Space = require('../models/space.model');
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

async function getConfirmedInRange(start, end, roomId) {
  const match = {
    status: ReservationStatus.CONFIRMED,
    start_time: { $gte: start, $lte: end },
  };
  if (roomId) {
    match.space_id = roomId;
  }
  return Reservation.find(match).lean();
}

async function getSpaces(roomId) {
  return Space.find(roomId ? { _id: roomId } : {}).lean();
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

async function countFutureActiveBySpace(spaceId, now = new Date()) {
  return Reservation.countDocuments({
    space_id: spaceId,
    end_time: { $gt: now },
    $or: [
      { status: ReservationStatus.CONFIRMED },
      { status: ReservationStatus.PENDING, pending_expires_at: { $gt: now } },
    ],
  });
}

async function hasOverlappingActive(spaceId, start, end, now = new Date()) {
  return Boolean(
    await Reservation.exists({
      space_id: spaceId,
      ...activeOverlapFilter(start, end, now),
    })
  );
}

async function saveQrToken(id, token) {
  return Reservation.findByIdAndUpdate(id, { $set: { qr_token: token } }, { returnDocument: 'after' });
}

async function consumeQrAtomically(id, ref, now = new Date()) {
  return Reservation.findOneAndUpdate(
    {
      _id: id,
      reference_code: ref,
      status: ReservationStatus.CONFIRMED,
      qr_used: false,
    },
    { $set: { qr_used: true, qr_used_at: now } },
    { returnDocument: 'after' }
  )
    .populate('client_id', 'first_name last_name email')
    .populate('space_id', 'name space_type');
}

async function findByIdPopulated(id) {
  return Reservation.findById(id)
    .populate('client_id', 'first_name last_name email')
    .populate('space_id', 'name space_type');
}

async function findClientConfirmedByTab(clientId, tab = 'upcoming', now = new Date()) {
  const isPast = tab === 'past';
  const filter = {
    client_id: clientId,
    status: ReservationStatus.CONFIRMED,
    end_time: isPast ? { $lt: now } : { $gte: now },
  };
  const sortOrder = isPast ? -1 : 1;

  return Reservation.find(filter)
    .populate('space_id', 'name space_type')
    .sort({ start_time: sortOrder });
}

async function findClientConfirmedByRange(clientId, from, to) {
  return Reservation.find({
    client_id: clientId,
    status: ReservationStatus.CONFIRMED,
    start_time: { $lte: new Date(to) },
    end_time: { $gte: new Date(from) },
  })
    .populate('space_id', 'name space_type')
    .sort({ start_time: 1 });
}

module.exports = {
  sumOverlappingActivePeople,
  getConfirmedInRange,
  getSpaces,
  findById,
  findByIdPopulated,
  findClientConfirmedByTab,
  findClientConfirmedByRange,
  confirmReservation,
  expireReservation,
  expirePendingReservations,
  countFutureActiveBySpace,
  hasOverlappingActive,
  findBookedRoomIdsInSlot,
  findSpaceById,
  existsByReferenceCode,
  createPending,
  findActiveBySpaceAndRange,
  findDetailById,
  saveQrToken,
  consumeQrAtomically,
};