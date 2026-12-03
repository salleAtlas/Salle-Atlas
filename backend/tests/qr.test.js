const express = require('express');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const Reservation = require('../src/models/reservation.model');
const reservationRoutes = require('../src/routes/api/reservation.routes');

const app = express().use(express.json()).use('/api/reservations', reservationRoutes);

const clientId = new mongoose.Types.ObjectId();
const token = jwt.sign({ id: String(clientId) }, process.env.JWT_SECRET);
const otherToken = jwt.sign({ id: String(new mongoose.Types.ObjectId()) }, process.env.JWT_SECRET);

function makeReservation(data) {
  const later = new Date(Date.now() + 24 * 3600 * 1000);
  return Reservation.create({
    client_id: clientId, space_id: clientId, space_type: 'room', reference_code: 'REF-' + Math.random(),
    date: '2030-01-01', start_time: later, end_time: later, number_of_people: 2,
    unit_price_snapshot: 10, total_amount: 10, status: 'CONFIRMED', pending_expires_at: later,
    ...data,
  });
}

function get(url, auth) {
  return request(app).get(url).set('Authorization', 'Bearer ' + (auth || token));
}

describe('E1 E2 E4 - Reservation QR code', () => {
  test('E1 generates a signed QR with only res_id and ref', async () => {
    const reservation = await makeReservation({ reference_code: 'SA-001' });
    const res = await get('/api/reservations/' + reservation._id + '/qr');
    expect(res.statusCode).toBe(200);
    expect(res.body.qr.qr_status).toBe('VALID');
    expect(res.body.qr.image.startsWith('data:image/png')).toBe(true);

    const saved = await Reservation.findById(reservation._id);
    const payload = jwt.verify(saved.qr_token, process.env.QR_JWT_SECRET);
    expect(payload.res_id).toBe(String(reservation._id));
    expect(payload.ref).toBe('SA-001');
    expect(Object.keys(payload).sort()).toEqual(['iat', 'ref', 'res_id']);
  });

  test('E1 refuses pending reservations, other clients and missing token', async () => {
    const pending = await makeReservation({ status: 'PENDING' });
    expect((await get('/api/reservations/' + pending._id + '/qr')).statusCode).toBe(400);

    const confirmed = await makeReservation();
    expect((await get('/api/reservations/' + confirmed._id + '/qr', otherToken)).statusCode).toBe(404);
    expect((await request(app).get('/api/reservations/' + confirmed._id + '/qr')).statusCode).toBe(401);
    expect((await get('/api/reservations/abc/qr')).statusCode).toBe(400);
  });

  test('E2 downloads the QR as PNG and PDF', async () => {
    const reservation = await makeReservation({ reference_code: 'SA-002' });
    const png = await get('/api/reservations/' + reservation._id + '/qr.png');
    expect(png.statusCode).toBe(200);
    expect(png.headers['content-type']).toBe('image/png');
    expect(png.headers['content-disposition']).toContain('qr-SA-002.png');

    const pdf = await get('/api/reservations/' + reservation._id + '/qr.pdf');
    expect(pdf.statusCode).toBe(200);
    expect(pdf.headers['content-type']).toBe('application/pdf');
  });

  test('E4 shows USED and EXPIRED status', async () => {
    const used = await makeReservation({ qr_used: true, qr_used_at: new Date() });
    expect((await get('/api/reservations/' + used._id + '/qr')).body.qr.qr_status).toBe('USED');

    const past = new Date(Date.now() - 3600 * 1000);
    const expired = await makeReservation({ start_time: past, end_time: past });
    expect((await get('/api/reservations/' + expired._id + '/qr')).body.qr.qr_status).toBe('EXPIRED');
  });
});
