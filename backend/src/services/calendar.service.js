const reservationRepository = require('../repositories/reservation.repository');
const roomRepository = require('../repositories/room.repository');
const openSpaceRepository = require('../repositories/openSpace.repository');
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

// G3 — one day's open-space reservations plus a sweep-line peak-occupancy figure
async function getOpenSpaceDayOverview(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr || '')) throw badRequest('Le parametre date doit etre au format YYYY-MM-DD');

  const openSpace = await openSpaceRepository.findSingleton();
  if (!openSpace) throw notFound('Open space introuvable');

  const dayStart = new Date(`${dateStr}T00:00:00.000Z`);
  const dayEnd = new Date(`${dateStr}T23:59:59.999Z`);
  const reservations = await reservationRepository.findActiveBySpaceAndRange(openSpace._id, 'open_space', dayStart, dayEnd);

  const points = reservations
    .flatMap((r) => [
      { time: r.start_time.getTime(), delta: r.number_of_people },
      { time: r.end_time.getTime(), delta: -r.number_of_people },
    ])
    .sort((a, b) => a.time - b.time);
  let running = 0;
  let peak = 0;
  for (const p of points) {
    running += p.delta;
    if (running > peak) peak = running;
  }

  return {
    date: dateStr,
    total_seats: openSpace.total_seats,
    peak_occupancy: peak,
    reservations: reservations.map(toCalendarEventDto),
  };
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
  getOpenSpaceDayOverview,
  getReservationDetail,
};
