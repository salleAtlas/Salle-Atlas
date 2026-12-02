const request = require('supertest');
const app = require('../src/app');
const Room = require('../src/models/room.model');
const OpenSpace = require('../src/models/open_space.model');
const Reservation = require('../src/models/reservation.model');

const at = (h) => new Date(`2030-01-02T${String(h).padStart(2, '0')}:00:00Z`); // Wednesday, inside 08:00-20:00

async function registerAndLogin(email) {
  await request(app).post('/api/auth/register').send({
    first_name: 'Reservation',
    last_name: 'Tester',
    email,
    password: 'password123',
  });
  const res = await request(app).post('/api/auth/login').send({ email, password: 'password123' });
  return res.body.token;
}

describe('C2 - People count & pending reservation creation', () => {
  let token;
  let room;

  beforeAll(async () => {
    token = await registerAndLogin('reservation.tester@example.com');
  });

  beforeEach(async () => {
    room = await Room.create({
      name: `Room ${Date.now()}-${Math.random()}`,
      description: 'Salle de test',
      capacity: 4,
      price_per_hour: 20,
      is_active: true,
    });
  });

  test('POST creates a PENDING reservation with a unique reference_code and 10-min expiry', async () => {
    const res = await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${token}`)
      .send({ space_id: room._id, space_type: 'room', start_time: at(9), end_time: at(11), number_of_people: 2 });

    expect(res.statusCode).toBe(201);
    expect(res.body.reservation).toMatchObject({
      status: 'PENDING',
      number_of_people: 2,
      unit_price_snapshot: 20,
      total_amount: 40,
    });
    expect(res.body.reservation.reference_code).toMatch(/^RES-/);

    const saved = await Reservation.findById(res.body.reservation._id);
    const expiresInMinutes = (saved.pending_expires_at - Date.now()) / 60000;
    expect(expiresInMinutes).toBeGreaterThan(9);
    expect(expiresInMinutes).toBeLessThanOrEqual(10);
  });

  test('POST rejects a room booking that exceeds room capacity', async () => {
    const res = await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${token}`)
      .send({ space_id: room._id, space_type: 'room', start_time: at(9), end_time: at(11), number_of_people: 99 });
    expect(res.statusCode).toBe(422);
  });

  test('POST rejects a second room booking that overlaps an existing active one', async () => {
    await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${token}`)
      .send({ space_id: room._id, space_type: 'room', start_time: at(9), end_time: at(11), number_of_people: 1 });

    const res = await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${token}`)
      .send({ space_id: room._id, space_type: 'room', start_time: at(10), end_time: at(12), number_of_people: 1 });
    expect(res.statusCode).toBe(409);
  });

  test('POST rejects a slot shorter than min_duration_hours or longer than max_duration_hours', async () => {
    const tooShort = await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${token}`)
      .send({ space_id: room._id, space_type: 'room', start_time: at(9), end_time: new Date(at(9).getTime() + 30 * 60000), number_of_people: 1 });
    expect(tooShort.statusCode).toBe(422);

    const tooLong = await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${token}`)
      .send({ space_id: room._id, space_type: 'room', start_time: at(8), end_time: new Date(at(8).getTime() + 9 * 3600000), number_of_people: 1 });
    expect(tooLong.statusCode).toBe(422);
  });

  test('POST rejects a slot outside opening hours or on a closed day', async () => {
    const beforeOpening = await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${token}`)
      .send({ space_id: room._id, space_type: 'room', start_time: at(6), end_time: at(8), number_of_people: 1 });
    expect(beforeOpening.statusCode).toBe(422);

    const sunday = new Date('2030-01-06T09:00:00Z'); // Sunday -> closed_days_of_week default [0]
    const closedDay = await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${token}`)
      .send({ space_id: room._id, space_type: 'room', start_time: sunday, end_time: new Date(sunday.getTime() + 2 * 3600000), number_of_people: 1 });
    expect(closedDay.statusCode).toBe(422);
  });

  test('POST rejects an open space booking that would exceed remaining seats', async () => {
    const openSpace = await OpenSpace.findOne();
    const res = await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${token}`)
      .send({ space_id: openSpace._id, space_type: 'open_space', start_time: at(9), end_time: at(11), number_of_people: openSpace.total_seats + 1 });
    expect(res.statusCode).toBe(422);
  });

  test('POST requires authentication', async () => {
    const res = await request(app)
      .post('/api/reservations')
      .send({ space_id: room._id, space_type: 'room', start_time: at(9), end_time: at(11), number_of_people: 1 });
    expect(res.statusCode).toBe(401);
  });
});
