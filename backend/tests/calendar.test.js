const request = require('supertest');
const app = require('../src/app');
const Room = require('../src/models/room.model');
const Client = require('../src/models/client.model');
const Reservation = require('../src/models/reservation.model');

const MANAGER_CREDENTIALS = { email: process.env.MANAGER_EMAIL, password: process.env.MANAGER_PASSWORD };

async function loginAsManager() {
  const agent = request.agent(app);
  await agent.post('/manager/login').set('Accept', 'application/json').send(MANAGER_CREDENTIALS);
  return agent;
}

async function makeReservation({ space_id, space_type, start, end, number_of_people, status = 'CONFIRMED' }) {
  const client = await Client.create({
    first_name: 'Cal',
    last_name: 'Tester',
    email: `cal.tester.${Date.now()}.${Math.random()}@example.com`,
    password_hash: 'x',
  });
  return Reservation.create({
    client_id: client._id,
    space_id,
    space_type,
    reference_code: `RES-TEST-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    date: start.toISOString().slice(0, 10),
    start_time: start,
    end_time: end,
    number_of_people,
    unit_price_snapshot: 10,
    total_amount: 20,
    status,
    pending_expires_at: new Date(Date.now() + 10 * 60000),
  });
}

describe('G2 - Manager per-room calendar', () => {
  let agent;
  let room;

  beforeAll(async () => {
    agent = await loginAsManager();
  });

  beforeEach(async () => {
    room = await Room.create({
      name: `Calendar Room ${Date.now()}-${Math.random()}`,
      description: 'Salle de test calendrier',
      capacity: 6,
      price_per_hour: 15,
      is_active: true,
    });
  });

  test('page requires manager auth', async () => {
    const res = await request(app).get(`/manager/calendar/rooms/${room._id}`);
    expect(res.statusCode).toBe(302);
    expect(res.headers.location).toBe('/manager/login');
  });

  test('page renders 200 and shows the room name for a logged-in manager', async () => {
    const res = await agent.get(`/manager/calendar/rooms/${room._id}`);
    expect(res.statusCode).toBe(200);
    expect(res.text).toContain(room.name);
  });

  test('JSON feed is empty with no reservations, then includes a created one', async () => {
    const from = '2030-02-01T00:00:00.000Z';
    const to = '2030-02-08T00:00:00.000Z';

    const empty = await agent.get(`/manager/api/rooms/${room._id}/reservations?from=${from}&to=${to}`);
    expect(empty.statusCode).toBe(200);
    expect(empty.body.events).toEqual([]);
    expect(empty.body.room).toMatchObject({ name: room.name, capacity: room.capacity });

    const start = new Date('2030-02-03T09:00:00.000Z');
    const end = new Date('2030-02-03T11:00:00.000Z');
    const reservation = await makeReservation({ space_id: room._id, space_type: 'room', start, end, number_of_people: 2 });

    const withOne = await agent.get(`/manager/api/rooms/${room._id}/reservations?from=${from}&to=${to}`);
    expect(withOne.body.events).toHaveLength(1);
    expect(withOne.body.events[0]).toMatchObject({
      id: String(reservation._id),
      extendedProps: { number_of_people: 2, status: 'CONFIRMED' },
    });
  });

  test('JSON feed 404s for an unknown room', async () => {
    const res = await agent.get('/manager/api/rooms/000000000000000000000000/reservations?from=2030-01-01&to=2030-01-02');
    expect(res.statusCode).toBe(404);
  });

  test('reservation detail popup returns the populated client', async () => {
    const start = new Date('2030-02-04T09:00:00.000Z');
    const end = new Date('2030-02-04T10:00:00.000Z');
    const reservation = await makeReservation({ space_id: room._id, space_type: 'room', start, end, number_of_people: 1 });

    const res = await agent.get(`/manager/reservations/${reservation._id}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.reservation.reference_code).toBe(reservation.reference_code);
    expect(res.body.reservation.client).toMatchObject({ first_name: 'Cal', last_name: 'Tester' });
  });

  test('reservation detail 404s for an unknown id', async () => {
    const res = await agent.get('/manager/reservations/000000000000000000000000');
    expect(res.statusCode).toBe(404);
  });
});
