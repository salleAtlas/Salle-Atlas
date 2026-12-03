const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('../src/app');
const env = require('../src/config/env.config');
const Client = require('../src/models/client.model');
const Space = require('../src/models/space.model');
const Reservation = require('../src/models/reservation.model');
const { ReservationStatus } = require('../src/models/enums');

describe('Manager QR Scanner & Atomic Entry (Track 3.2 - F1 + F2)', () => {
  let agent;
  let client;
  let space;

  async function createReservation({ ref, status, qr_used = false }) {
    const start = new Date(Date.now() + 60 * 60 * 1000);
    const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);

    return Reservation.create({
      client_id: client._id,
      space_id: space._id,
      reference_code: ref,
      space_type: 'open_space',
      date: '2026-12-10',
      start_time: start,
      end_time: end,
      number_of_people: 2,
      unit_price_snapshot: 10,
      total_amount: 40,
      status,
      pending_expires_at: new Date(Date.now() + 10 * 60 * 1000),
      qr_used,
    });
  }

  function signQr(resId, ref) {
    return jwt.sign({ res_id: resId.toString(), ref }, env.QR_JWT_SECRET, { expiresIn: '24h' });
  }

  beforeAll(async () => {
    client = await Client.create({
      first_name: 'Alice',
      last_name: 'Atlas',
      email: 'alice.qr@example.com',
      password_hash: 'hashed-password',
    });

    space = await Space.findOne();

    agent = request.agent(app);
    await agent
      .post('/manager/login')
      .send({ email: env.MANAGER_EMAIL, password: env.MANAGER_PASSWORD })
      .expect(302);
  });

  test('GET /manager/scanner requires manager session', async () => {
    await request(app).get('/manager/scanner').expect(302);

    const res = await agent.get('/manager/scanner').expect(200);
    expect(res.text).toContain("Scanner QR d'entree");
  });

  test('POST /manager/qr/verify rejects missing or invalid QR token', async () => {
    const missing = await agent
      .post('/manager/qr/verify')
      .set('Accept', 'application/json')
      .send({})
      .expect(400);
    expect(missing.body.valid).toBe(false);

    const invalid = await agent
      .post('/manager/qr/verify')
      .set('Accept', 'application/json')
      .send({ qr_token: 'invalid.jwt.token' })
      .expect(400);
    expect(invalid.body.valid).toBe(false);
  });

  test('POST /manager/qr/verify validates entry once and blocks double scan', async () => {
    const reservation = await createReservation({
      ref: 'SA-QR-001',
      status: ReservationStatus.CONFIRMED,
    });
    const qrToken = signQr(reservation._id, reservation.reference_code);

    // First scan succeeds
    const first = await agent
      .post('/manager/qr/verify')
      .set('Accept', 'application/json')
      .send({ qr_token: qrToken })
      .expect(200);

    expect(first.body.valid).toBe(true);
    expect(first.body.message).toBe('Entree validee.');

    const updated = await Reservation.findById(reservation._id);
    expect(updated.qr_used).toBe(true);
    expect(updated.qr_used_at).toBeInstanceOf(Date);

    // Second scan is rejected
    const second = await agent
      .post('/manager/qr/verify')
      .set('Accept', 'application/json')
      .send({ qr_token: qrToken })
      .expect(400);

    expect(second.body.valid).toBe(false);
    expect(second.body.message).toBe('QR deja utilise.');
  });

  test('POST /manager/qr/verify prevents race-condition concurrent double scans', async () => {
    const reservation = await createReservation({
      ref: 'SA-QR-RACE',
      status: ReservationStatus.CONFIRMED,
    });
    const qrToken = signQr(reservation._id, reservation.reference_code);

    const [resA, resB] = await Promise.all([
      agent.post('/manager/qr/verify').set('Accept', 'application/json').send({ qr_token: qrToken }),
      agent.post('/manager/qr/verify').set('Accept', 'application/json').send({ qr_token: qrToken }),
    ]);

    const statuses = [resA.statusCode, resB.statusCode].sort();
    expect(statuses).toEqual([200, 400]);
  });

  test('POST /manager/qr/verify rejects non-confirmed reservations and renders HTML partial', async () => {
    const pending = await createReservation({
      ref: 'SA-QR-PENDING',
      status: ReservationStatus.PENDING,
    });
    const qrToken = signQr(pending._id, pending.reference_code);

    const htmlRes = await agent
      .post('/manager/qr/verify')
      .set('Accept', 'text/html')
      .send({ qr_token: qrToken })
      .expect(400);

    expect(htmlRes.text).toContain('Statut invalide (PENDING).');
    expect(htmlRes.text).toContain('SA-QR-PENDING');
  });
});
