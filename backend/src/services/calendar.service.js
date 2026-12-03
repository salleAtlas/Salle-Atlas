const reservationRepository = require('../repositories/reservation.repository');
const roomRepository = require('../repositories/room.repository');
const { toCalendarEventDto, toReservationDetailDto } = require('../mappers/reservation.mapper');

const notFound = (message) => Object.assign(new Error(message), { status: 404 });
const badRequest = (message) => Object.assign(new Error(message), { status: 400 });

// G2 — lightweight room lookup for the calendar page header (name/capacity only)
async function getRoomSummary(roomId) {
  const room = await roomRepository.findActiveByIdWithEquipments(roomId);
  if (!room) throw notFound('Salle introuvable');
  return { _id: room._id, name: room.name, capacity: room.capacity };
}

// G2 — events for FullCalendar's fetch-on-navigate callback
async function getRoomCalendarEvents(roomId, from, to) {
  if (!from || !to) throw badRequest('Les parametres from et to sont requis');
  const room = await roomRepository.findActiveByIdWithEquipments(roomId);
  if (!room) throw notFound('Salle introuvable');

  const reservations = await reservationRepository.findActiveBySpaceAndRange(roomId, 'room', from, to);
  return { room: { _id: room._id, name: room.name, capacity: room.capacity }, events: reservations.map(toCalendarEventDto) };
}

// G2 — single reservation detail, used by the calendar's event-click popup
async function getReservationDetail(id) {
  const reservation = await reservationRepository.findDetailById(id);
  if (!reservation) throw notFound('Reservation introuvable');
  return toReservationDetailDto(reservation);
}

module.exports = {
  getRoomSummary,
  getRoomCalendarEvents,
  getReservationDetail,
};
