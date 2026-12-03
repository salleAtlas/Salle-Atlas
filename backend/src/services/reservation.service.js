const crypto = require('crypto');
const { ReservationStatus } = require('../models/enums');
const reservationRepository = require('../repositories/reservation.repository');
const settingService = require('./setting.service');
const { toReservationDto, toClientReservationListDto } = require('../mappers/reservation.mapper');

const PENDING_TTL_MS = 10 * 60 * 1000; // B7/D1 contract: a PENDING reservation holds the slot for 10 minutes
const MS_PER_HOUR = 60 * 60 * 1000;

const toYMD = (date) => date.toISOString().slice(0, 10);

function badRequest(message, status = 422) {
  return Object.assign(new Error(message), { status });
}

async function generateUniqueReferenceCode() {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = `RES-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    // eslint-disable-next-line no-await-in-loop
    if (!(await reservationRepository.existsByReferenceCode(code))) return code;
  }
  throw Object.assign(new Error('Impossible de generer un code de reservation unique'), { status: 500 });
}

async function createPendingReservation({ client_id, space_id, space_type, start_time, end_time, number_of_people }) {
  const start = new Date(start_time);
  const end = new Date(end_time);
  const durationHours = (end - start) / MS_PER_HOUR;

  // B7 — min/max duration guardrail
  const settings = await settingService.getSettings();
  if (!settings) throw Object.assign(new Error('Parametres introuvables'), { status: 500 });
  if (durationHours < settings.min_duration_hours || durationHours > settings.max_duration_hours) {
    throw badRequest(`La duree doit etre comprise entre ${settings.min_duration_hours}h et ${settings.max_duration_hours}h`);
  }

  // B6 — operating hours / closed days guardrail
  if (!settingService.isWithinOperatingHours(settings, start, end)) {
    throw badRequest("Le creneau est en dehors des horaires d'ouverture");
  }

  const space = await reservationRepository.findSpaceById(space_id, space_type);
  if (!space || !space.is_active) {
    throw Object.assign(new Error('Espace introuvable ou inactif'), { status: 404 });
  }

  let unit_price_snapshot;
  let total_amount;

  if (space_type === 'open_space') {
    if (number_of_people > space.total_seats) {
      throw badRequest(`La capacite maximale de l'open space est de ${space.total_seats} personnes`);
    }
    const taken = await reservationRepository.sumOverlappingActivePeople(space._id, start, end);
    if (taken + number_of_people > space.total_seats) {
      throw Object.assign(
        new Error(`Il ne reste que ${Math.max(space.total_seats - taken, 0)} place(s) sur ce creneau`),
        { status: 409 }
      );
    }
    unit_price_snapshot = space.price_per_hour_per_seat;
    total_amount = unit_price_snapshot * durationHours * number_of_people;
  } else {
    if (number_of_people > space.capacity) {
      throw badRequest(`La capacite maximale de cette salle est de ${space.capacity} personnes`);
    }
    const alreadyBooked = await reservationRepository.hasOverlappingActive(space._id, start, end);
    if (alreadyBooked) {
      throw Object.assign(new Error('Cette salle est deja reservee sur ce creneau'), { status: 409 });
    }
    unit_price_snapshot = space.price_per_hour;
    total_amount = unit_price_snapshot * durationHours;
  }

  const reference_code = await generateUniqueReferenceCode();

  const created = await reservationRepository.createPending({
    client_id,
    space_id: space._id,
    space_type,
    reference_code,
    date: toYMD(start),
    start_time: start,
    end_time: end,
    number_of_people,
    unit_price_snapshot,
    total_amount: Number(total_amount.toFixed(2)),
    status: ReservationStatus.PENDING,
    pending_expires_at: new Date(Date.now() + PENDING_TTL_MS),
  });

  return toReservationDto(created);
}

async function listClientReservations(clientId, dto, now = new Date()) {
  if (dto?.from || dto?.to) {
    if (!dto.from || !dto.to || Number.isNaN(dto.from.getTime()) || Number.isNaN(dto.to.getTime())) {
      throw Object.assign(new Error('Both "from" and "to" must be valid ISO8601 dates'), { status: 400 });
    }
    if (dto.from.getTime() > dto.to.getTime()) {
      throw Object.assign(new Error('"from" must be before or equal to "to"'), { status: 400 });
    }
    const docs = await reservationRepository.findClientConfirmedByRange(clientId, dto.from, dto.to);
    return {
      from: dto.from.toISOString(),
      to: dto.to.toISOString(),
      reservations: toClientReservationListDto(docs, now),
    };
  }

  const tab = dto?.status || 'upcoming';
  if (tab !== 'upcoming' && tab !== 'past') {
    throw Object.assign(new Error('status must be "upcoming" or "past"'), { status: 400 });
  }

  const docs = await reservationRepository.findClientConfirmedByTab(clientId, tab, now);
  return {
    status: tab,
    reservations: toClientReservationListDto(docs, now),
  };
}

module.exports = {
  createPendingReservation,
  listClientReservations,
};
