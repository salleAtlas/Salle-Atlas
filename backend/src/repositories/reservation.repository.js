const Reservation = require('../models/reservation.model');
const Space = require('../models/space.model');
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
  getConfirmedInRange,
  getSpaces,
  findBookedRoomIdsInSlot,
};
