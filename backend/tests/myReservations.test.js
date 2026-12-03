const request = require('supertest');
const app = require('../src/app');
const Room = require('../src/models/room.model');
const OpenSpace = require('../src/models/open_space.model');
const Reservation = require('../src/models/reservation.model');
const { ReservationStatus } = require('../src/models/enums');

async function registerAndLogin(firstName, lastName, email) {
  const regRes = await request(app)
    .post('/api/auth/register')
    .send({
      first_name: firstName,
      last_name: lastName,
      email,
      password: 'password123',
    })
    .expect(201);

  const loginRes = await request(app)
    .post('/api/auth/login')
    .send({ email, password: 'password123' })
    .expect(200);

  return {
    id: regRes.body.client._id,
    token: loginRes.body.token,
  };
}

function addDays(baseMs, days, extraHours = 0) {
  return new Date(baseMs + days * 24 * 3600 * 1000 + extraHours * 3600 * 1000);
}

describe('G1 - Client My Reservations (GET /api/reservations/me)', () => {
  let clientA;
  let clientB;
  let room;
  let openSpace;
  let upcomingSoonest;
  let upcomingLater;
  let pastRecentUsed;
  let pastOlderExpired;

  beforeAll(async () => {
    clientA = await registerAndLogin('Alice', 'Client', 'alice.myres@example.com');
    clientB = await registerAndLogin('Bob', 'Client', 'bob.myres@example.com');

    room = await Room.create({
      name: 'Salle Atlas G1',
      description: 'Meeting room for G1 test',
      capacity: 8,
      price_per_hour: 25,
      is_active: true,
    });

    openSpace =
      (await OpenSpace.findOne()) ||
      (await OpenSpace.create({
        name: 'Open Space Atlas G1',
        description: 'Open space for G1 test',
        total_seats: 20,
        price_per_hour_per_seat: 10,
        is_active: true,
      }));

    const nowMs = Date.now();

    // clientA upcoming confirmed #1 (+2 days)
    const up1Start = addDays(nowMs, 2);
    const up1End = addDays(nowMs, 2, 2);
    upcomingLater = await Reservation.create({
      client_id: clientA.id,
      space_id: room._id,
      space_type: 'room',
      reference_code: 'RES-G1-UP-2',
      date: up1Start.toISOString().slice(0, 10),
      start_time: up1Start,
      end_time: up1End,
      number_of_people: 4,
      unit_price_snapshot: 25,
      total_amount: 50,
      status: ReservationStatus.CONFIRMED,
      pending_expires_at: addDays(nowMs, 1),
      qr_used: false,
    });

    // clientA upcoming confirmed #2 (+1 day -> soonest)
    const up2Start = addDays(nowMs, 1);
    const up2End = addDays(nowMs, 1, 2);
    upcomingSoonest = await Reservation.create({
      client_id: clientA.id,
      space_id: openSpace._id,
      space_type: 'open_space',
      reference_code: 'RES-G1-UP-1',
      date: up2Start.toISOString().slice(0, 10),
      start_time: up2Start,
      end_time: up2End,
      number_of_people: 2,
      unit_price_snapshot: 10,
      total_amount: 40,
      status: ReservationStatus.CONFIRMED,
      pending_expires_at: addDays(nowMs, 0, 1),
      qr_used: false,
    });

    // clientA upcoming PENDING (+3 days -> must NOT be returned)
    const pendingStart = addDays(nowMs, 3);
    const pendingEnd = addDays(nowMs, 3, 2);
    await Reservation.create({
      client_id: clientA.id,
      space_id: room._id,
      space_type: 'room',
      reference_code: 'RES-G1-PENDING',
      date: pendingStart.toISOString().slice(0, 10),
      start_time: pendingStart,
      end_time: pendingEnd,
      number_of_people: 3,
      unit_price_snapshot: 25,
      total_amount: 50,
      status: ReservationStatus.PENDING,
      pending_expires_at: addDays(nowMs, 0, 1),
      qr_used: false,
    });

    // clientA past confirmed #1 (-5 days, qr_used: false -> EXPIRED)
    const past1Start = addDays(nowMs, -5);
    const past1End = addDays(nowMs, -5, 2);
    pastOlderExpired = await Reservation.create({
      client_id: clientA.id,
      space_id: room._id,
      space_type: 'room',
      reference_code: 'RES-G1-PAST-OLD',
      date: past1Start.toISOString().slice(0, 10),
      start_time: past1Start,
      end_time: past1End,
      number_of_people: 5,
      unit_price_snapshot: 25,
      total_amount: 50,
      status: ReservationStatus.CONFIRMED,
      pending_expires_at: addDays(nowMs, -5),
      qr_used: false,
    });

    // clientA past confirmed #2 (-1 day, qr_used: true -> USED)
    const past2Start = addDays(nowMs, -1);
    const past2End = addDays(nowMs, -1, 2);
    pastRecentUsed = await Reservation.create({
      client_id: clientA.id,
      space_id: openSpace._id,
      space_type: 'open_space',
      reference_code: 'RES-G1-PAST-RECENT',
      date: past2Start.toISOString().slice(0, 10),
      start_time: past2Start,
      end_time: past2End,
      number_of_people: 1,
      unit_price_snapshot: 10,
      total_amount: 20,
      status: ReservationStatus.CONFIRMED,
      pending_expires_at: addDays(nowMs, -1),
      qr_used: true,
      qr_used_at: past2Start,
    });

    // clientB upcoming & past confirmed (must NOT leak to clientA)
    await Reservation.create({
      client_id: clientB.id,
      space_id: room._id,
      space_type: 'room',
      reference_code: 'RES-G1-OTHER-UP',
      date: up1Start.toISOString().slice(0, 10),
      start_time: up1Start,
      end_time: up1End,
      number_of_people: 2,
      unit_price_snapshot: 25,
      total_amount: 50,
      status: ReservationStatus.CONFIRMED,
      pending_expires_at: addDays(nowMs, 1),
      qr_used: false,
    });

    await Reservation.create({
      client_id: clientB.id,
      space_id: openSpace._id,
      space_type: 'open_space',
      reference_code: 'RES-G1-OTHER-PAST',
      date: past2Start.toISOString().slice(0, 10),
      start_time: past2Start,
      end_time: past2End,
      number_of_people: 2,
      unit_price_snapshot: 10,
      total_amount: 40,
      status: ReservationStatus.CONFIRMED,
      pending_expires_at: addDays(nowMs, -1),
      qr_used: false,
    });
  });

  test('returns 401 when Authorization header is missing', async () => {
    const res = await request(app).get('/api/reservations/me');
    expect(res.statusCode).toBe(401);
  });

  test('returns 400 when status query param is invalid', async () => {
    const res = await request(app)
      .get('/api/reservations/me?status=invalid')
      .set('Authorization', `Bearer ${clientA.token}`);

    expect(res.statusCode).toBe(400);
    expect(res.body.error).toContain('status must be "upcoming" or "past"');
  });

  test('defaults to upcoming and returns only clientA CONFIRMED upcoming bookings sorted ascending', async () => {
    const defaultRes = await request(app)
      .get('/api/reservations/me')
      .set('Authorization', `Bearer ${clientA.token}`)
      .expect(200);

    expect(defaultRes.body.status).toBe('upcoming');
    expect(defaultRes.body.reservations).toHaveLength(2);
    expect(defaultRes.body.reservations.map((r) => r._id)).toEqual([
      String(upcomingSoonest._id),
      String(upcomingLater._id),
    ]);
    expect(defaultRes.body.reservations[0].space_id.name).toBe(openSpace.name);
    expect(defaultRes.body.reservations[1].space_id.name).toBe('Salle Atlas G1');
    expect(defaultRes.body.reservations.every((r) => r.qr_status === 'VALID')).toBe(true);

    const explicitRes = await request(app)
      .get('/api/reservations/me?status=upcoming')
      .set('Authorization', `Bearer ${clientA.token}`)
      .expect(200);

    expect(explicitRes.body.status).toBe('upcoming');
    expect(explicitRes.body.reservations.map((r) => r._id)).toEqual([
      String(upcomingSoonest._id),
      String(upcomingLater._id),
    ]);
  });

  test('returns only clientA CONFIRMED past bookings sorted descending with accurate qr_status', async () => {
    const res = await request(app)
      .get('/api/reservations/me?status=past')
      .set('Authorization', `Bearer ${clientA.token}`)
      .expect(200);

    expect(res.body.status).toBe('past');
    expect(res.body.reservations).toHaveLength(2);
    expect(res.body.reservations.map((r) => r._id)).toEqual([
      String(pastRecentUsed._id),
      String(pastOlderExpired._id),
    ]);
    expect(res.body.reservations[0].qr_status).toBe('USED');
    expect(res.body.reservations[1].qr_status).toBe('EXPIRED');
    expect(res.body.reservations[0].space_id.name).toBe(openSpace.name);
    expect(res.body.reservations[1].space_id.name).toBe('Salle Atlas G1');
  });

  test('GET /api/reservations/:id still returns reservation status after route reordering', async () => {
    const res = await request(app)
      .get(`/api/reservations/${upcomingLater._id}`)
      .set('Authorization', `Bearer ${clientA.token}`)
      .expect(200);

    expect(res.body.reservation._id).toBe(String(upcomingLater._id));
    expect(res.body.reservation.status).toBe(ReservationStatus.CONFIRMED);
  });
});

describe('C4 - Client Reservations Calendar Range Query', () => {
  let clientA;
  let clientB;
  let room;
  let openSpace;
  let inRangeFirst;
  let inRangeSecond;

  const windowFrom = '2030-05-01T00:00:00.000Z';
  const windowTo = '2030-05-31T23:59:59.999Z';

  beforeAll(async () => {
    clientA = await registerAndLogin('Alice', 'Calendar', 'alice.calendar@example.com');
    clientB = await registerAndLogin('Bob', 'Calendar', 'bob.calendar@example.com');

    room = await Room.create({
      name: 'Salle Atlas C4',
      description: 'Meeting room for C4 calendar test',
      capacity: 10,
      price_per_hour: 30,
      is_active: true,
    });

    openSpace =
      (await OpenSpace.findOne()) ||
      (await OpenSpace.create({
        name: 'Open Space Atlas C4',
        description: 'Open space for C4 calendar test',
        total_seats: 20,
        price_per_hour_per_seat: 12,
        is_active: true,
      }));

    // clientA CONFIRMED inside range #2 (later in May 2030)
    inRangeSecond = await Reservation.create({
      client_id: clientA.id,
      space_id: room._id,
      space_type: 'room',
      reference_code: 'RES-C4-IN-2',
      date: '2030-05-20',
      start_time: new Date('2030-05-20T14:00:00.000Z'),
      end_time: new Date('2030-05-20T16:00:00.000Z'),
      number_of_people: 4,
      unit_price_snapshot: 30,
      total_amount: 60,
      status: ReservationStatus.CONFIRMED,
      pending_expires_at: new Date('2030-05-20T13:10:00.000Z'),
      qr_used: false,
    });

    // clientA CONFIRMED inside range #1 (earlier in May 2030, overlapping start boundary)
    inRangeFirst = await Reservation.create({
      client_id: clientA.id,
      space_id: openSpace._id,
      space_type: 'open_space',
      reference_code: 'RES-C4-IN-1',
      date: '2030-05-01',
      start_time: new Date('2030-05-01T08:00:00.000Z'),
      end_time: new Date('2030-05-01T10:00:00.000Z'),
      number_of_people: 2,
      unit_price_snapshot: 12,
      total_amount: 48,
      status: ReservationStatus.CONFIRMED,
      pending_expires_at: new Date('2030-05-01T07:10:00.000Z'),
      qr_used: false,
    });

    // clientA PENDING inside range (must NOT be returned)
    await Reservation.create({
      client_id: clientA.id,
      space_id: room._id,
      space_type: 'room',
      reference_code: 'RES-C4-PENDING',
      date: '2030-05-15',
      start_time: new Date('2030-05-15T10:00:00.000Z'),
      end_time: new Date('2030-05-15T12:00:00.000Z'),
      number_of_people: 3,
      unit_price_snapshot: 30,
      total_amount: 60,
      status: ReservationStatus.PENDING,
      pending_expires_at: new Date('2030-05-15T09:10:00.000Z'),
      qr_used: false,
    });

    // clientA CONFIRMED outside range (June 2030 - must NOT be returned)
    await Reservation.create({
      client_id: clientA.id,
      space_id: room._id,
      space_type: 'room',
      reference_code: 'RES-C4-OUT-RANGE',
      date: '2030-06-05',
      start_time: new Date('2030-06-05T10:00:00.000Z'),
      end_time: new Date('2030-06-05T12:00:00.000Z'),
      number_of_people: 2,
      unit_price_snapshot: 30,
      total_amount: 60,
      status: ReservationStatus.CONFIRMED,
      pending_expires_at: new Date('2030-06-05T09:10:00.000Z'),
      qr_used: false,
    });

    // clientB CONFIRMED inside range (must NOT leak to clientA)
    await Reservation.create({
      client_id: clientB.id,
      space_id: room._id,
      space_type: 'room',
      reference_code: 'RES-C4-OTHER-CLIENT',
      date: '2030-05-18',
      start_time: new Date('2030-05-18T11:00:00.000Z'),
      end_time: new Date('2030-05-18T13:00:00.000Z'),
      number_of_people: 5,
      unit_price_snapshot: 30,
      total_amount: 60,
      status: ReservationStatus.CONFIRMED,
      pending_expires_at: new Date('2030-05-18T10:10:00.000Z'),
      qr_used: false,
    });
  });

  test('returns 400 when from is provided without to', async () => {
    const res = await request(app)
      .get('/api/reservations/me?from=2030-05-01T00:00:00.000Z')
      .set('Authorization', `Bearer ${clientA.token}`);

    expect(res.statusCode).toBe(400);
    expect(res.body.error).toContain('Both "from" and "to" query parameters are required together');
  });

  test('returns 400 when from or to is not a valid ISO8601 date', async () => {
    const res = await request(app)
      .get('/api/reservations/me?from=not-a-date&to=2030-05-31')
      .set('Authorization', `Bearer ${clientA.token}`);

    expect(res.statusCode).toBe(400);
    expect(res.body.error).toContain('"from" must be a valid ISO8601 date');
  });

  test('returns 400 when from is after to', async () => {
    const res = await request(app)
      .get('/api/reservations/me?from=2030-06-01T00:00:00.000Z&to=2030-05-01T00:00:00.000Z')
      .set('Authorization', `Bearer ${clientA.token}`);

    expect(res.statusCode).toBe(400);
    expect(res.body.error).toContain('"from" must be before or equal to "to"');
  });

  test('returns 200 with only clientA CONFIRMED reservations overlapping range sorted ascending', async () => {
    const res = await request(app)
      .get(`/api/reservations/me?from=${encodeURIComponent(windowFrom)}&to=${encodeURIComponent(windowTo)}`)
      .set('Authorization', `Bearer ${clientA.token}`)
      .expect(200);

    expect(res.body.from).toBe(windowFrom);
    expect(res.body.to).toBe(windowTo);
    expect(res.body.reservations).toHaveLength(2);
    expect(res.body.reservations.map((r) => r._id)).toEqual([
      String(inRangeFirst._id),
      String(inRangeSecond._id),
    ]);
    expect(res.body.reservations[0].space_id.name).toBe(openSpace.name);
    expect(res.body.reservations[1].space_id.name).toBe('Salle Atlas C4');
    expect(res.body.reservations.every((r) => r.qr_status === 'VALID')).toBe(true);
  });
});
