const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../src/app');
const Equipment = require('../src/models/equipment.model');
const Room = require('../src/models/room.model');
const OpenSpace = require('../src/models/open_space.model');
const Reservation = require('../src/models/reservation.model');
const { ReservationStatus } = require('../src/models/enums');
const settingService = require('../src/services/setting.service');
const { UpdateOperatingHoursDto } = require('../src/dtos/setting.dto');

const at = (date, time) => new Date(`${date}T${time}:00.000Z`);

describe('C1 - Search Available Spaces', () => {
  afterEach(async () => {
    await Promise.all([
      Reservation.deleteMany({}),
      Room.deleteMany({ space_type: 'room' }),
      Equipment.deleteMany({}),
    ]);
    await settingService.updateOperatingHours(
      new UpdateOperatingHoursDto({
        opening_time: '08:00',
        closing_time: '20:00',
        closed_days_of_week: [0],
        specific_closed_dates: [],
      })
    );
  });

  test('GET /api/spaces/settings returns 200 with singleton operating hours and duration limits', async () => {
    const res = await request(app).get('/api/spaces/settings');

    expect(res.statusCode).toBe(200);
    expect(res.body.settings).toMatchObject({
      min_duration_hours: 1,
      max_duration_hours: 8,
      opening_time: '08:00',
      closing_time: '20:00',
      closed_days_of_week: [0],
      specific_closed_dates: [],
    });
  });

  describe('GET /api/spaces/available validation and domain rules (400)', () => {
    test('rejects missing or malformed query parameters including impossible calendar dates', async () => {
      const cases = [
        '/api/spaces/available',
        '/api/spaces/available?date=2030-05-15&start=10:00',
        '/api/spaces/available?date=15-05-2030&start=10:00&duration=2',
        '/api/spaces/available?date=2030-02-30&start=10:00&duration=2',
        '/api/spaces/available?date=2030-05-15&start=25:00&duration=2',
        '/api/spaces/available?date=2030-05-15&start=10:00&duration=0',
        '/api/spaces/available?date=2030-05-15&start=10:00&duration=1.5',
      ];

      for (const url of cases) {
        const res = await request(app).get(url);
        expect(res.statusCode).toBe(400);
        expect(typeof res.body.error).toBe('string');
      }
    });

    test('rejects past date/time', async () => {
      const res = await request(app).get(
        '/api/spaces/available?date=2020-01-01&start=10:00&duration=2'
      );

      expect(res.statusCode).toBe(400);
      expect(res.body.error).toMatch(/future/i);
    });

    test('rejects duration outside GlobalSetting bounds', async () => {
      const res = await request(app).get(
        '/api/spaces/available?date=2030-05-15&start=10:00&duration=10'
      );

      expect(res.statusCode).toBe(400);
      expect(res.body.error).toMatch(/duration/i);
    });

    test('rejects closed weekday (Sunday 2030-01-06)', async () => {
      const res = await request(app).get(
        '/api/spaces/available?date=2030-01-06&start=10:00&duration=2'
      );

      expect(res.statusCode).toBe(400);
      expect(res.body.error).toMatch(/operating hours|closed/i);
    });

    test('rejects specific closed date seeded via settingService', async () => {
      await settingService.updateOperatingHours(
        new UpdateOperatingHoursDto({
          opening_time: '08:00',
          closing_time: '20:00',
          closed_days_of_week: [0],
          specific_closed_dates: ['2030-06-15'],
        })
      );

      const res = await request(app).get(
        '/api/spaces/available?date=2030-06-15&start=10:00&duration=2'
      );

      expect(res.statusCode).toBe(400);
      expect(res.body.error).toMatch(/operating hours|closed/i);
    });

    test('rejects slots starting before opening_time, ending after closing_time, or crossing midnight', async () => {
      const beforeOpening = await request(app).get(
        '/api/spaces/available?date=2030-05-15&start=07:00&duration=2'
      );
      expect(beforeOpening.statusCode).toBe(400);

      const afterClosing = await request(app).get(
        '/api/spaces/available?date=2030-05-15&start=19:00&duration=2'
      );
      expect(afterClosing.statusCode).toBe(400);

      const crossMidnight = await request(app).get(
        '/api/spaces/available?date=2030-05-15&start=23:00&duration=2'
      );
      expect(crossMidnight.statusCode).toBe(400);
    });
  });

  describe('GET /api/spaces/available availability filtering (200)', () => {
    let equipment;
    let roomA;
    let roomB;
    let inactiveRoom;
    let openSpace;

    beforeEach(async () => {
      equipment = await Equipment.create({
        name: 'Ecran 4K',
        icon: 'bi-tv',
        description: 'Grand ecran UHD',
        is_active: true,
      });

      [roomA, roomB, inactiveRoom] = await Room.create([
        {
          name: 'Room A',
          description: 'Premium conference room',
          is_active: true,
          capacity: 12,
          price_per_hour: 15,
          photos: [],
          equipments: [equipment._id],
        },
        {
          name: 'Room B',
          description: 'Cozy meeting room',
          is_active: true,
          capacity: 6,
          price_per_hour: 10,
          photos: [],
          equipments: [equipment._id],
        },
        {
          name: 'Room Inactive',
          description: 'Under maintenance',
          is_active: false,
          capacity: 8,
          price_per_hour: 12,
          photos: [],
          equipments: [],
        },
      ]);

      openSpace = await OpenSpace.findOne();
      const dummyClientId = new mongoose.Types.ObjectId();

      await Reservation.create([
        // Room A: CONFIRMED 10:00-12:00 (blocks 10:00-12:00)
        {
          client_id: dummyClientId,
          space_id: roomA._id,
          reference_code: 'REF-RA-CONF',
          space_type: 'room',
          date: '2030-05-15',
          start_time: at('2030-05-15', '10:00'),
          end_time: at('2030-05-15', '12:00'),
          number_of_people: 12,
          unit_price_snapshot: 15,
          total_amount: 30,
          status: ReservationStatus.CONFIRMED,
          pending_expires_at: new Date(Date.now() - 60000),
        },
        // Room B: EXPIRED 10:00-12:00 (does not block)
        {
          client_id: dummyClientId,
          space_id: roomB._id,
          reference_code: 'REF-RB-EXP',
          space_type: 'room',
          date: '2030-05-15',
          start_time: at('2030-05-15', '10:00'),
          end_time: at('2030-05-15', '12:00'),
          number_of_people: 6,
          unit_price_snapshot: 10,
          total_amount: 20,
          status: ReservationStatus.EXPIRED,
          pending_expires_at: new Date(Date.now() - 60000),
        },
        // Room B: stale PENDING 10:00-12:00 (pending_expires_at in past -> does not block)
        {
          client_id: dummyClientId,
          space_id: roomB._id,
          reference_code: 'REF-RB-STALE',
          space_type: 'room',
          date: '2030-05-15',
          start_time: at('2030-05-15', '10:00'),
          end_time: at('2030-05-15', '12:00'),
          number_of_people: 6,
          unit_price_snapshot: 10,
          total_amount: 20,
          status: ReservationStatus.PENDING,
          pending_expires_at: new Date(Date.now() - 60000),
        },
        // Room B: adjacent CONFIRMED 12:00-14:00 (does not overlap 10:00-12:00)
        {
          client_id: dummyClientId,
          space_id: roomB._id,
          reference_code: 'REF-RB-ADJ',
          space_type: 'room',
          date: '2030-05-15',
          start_time: at('2030-05-15', '12:00'),
          end_time: at('2030-05-15', '14:00'),
          number_of_people: 6,
          unit_price_snapshot: 10,
          total_amount: 20,
          status: ReservationStatus.CONFIRMED,
          pending_expires_at: new Date(Date.now() - 60000),
        },
        // OpenSpace: CONFIRMED (10 people) 09:00-11:00
        {
          client_id: dummyClientId,
          space_id: openSpace._id,
          reference_code: 'REF-OS-CONF',
          space_type: 'open_space',
          date: '2030-05-15',
          start_time: at('2030-05-15', '09:00'),
          end_time: at('2030-05-15', '11:00'),
          number_of_people: 10,
          unit_price_snapshot: 5,
          total_amount: 100,
          status: ReservationStatus.CONFIRMED,
          pending_expires_at: new Date(Date.now() - 60000),
        },
        // OpenSpace: active PENDING (5 people) 10:00-12:00
        {
          client_id: dummyClientId,
          space_id: openSpace._id,
          reference_code: 'REF-OS-PEND',
          space_type: 'open_space',
          date: '2030-05-15',
          start_time: at('2030-05-15', '10:00'),
          end_time: at('2030-05-15', '12:00'),
          number_of_people: 5,
          unit_price_snapshot: 5,
          total_amount: 50,
          status: ReservationStatus.PENDING,
          pending_expires_at: new Date(Date.now() + 600000),
        },
        // OpenSpace: EXPIRED (8 people) 10:00-12:00 (ignored)
        {
          client_id: dummyClientId,
          space_id: openSpace._id,
          reference_code: 'REF-OS-EXP',
          space_type: 'open_space',
          date: '2030-05-15',
          start_time: at('2030-05-15', '10:00'),
          end_time: at('2030-05-15', '12:00'),
          number_of_people: 8,
          unit_price_snapshot: 5,
          total_amount: 80,
          status: ReservationStatus.EXPIRED,
          pending_expires_at: new Date(Date.now() - 60000),
        },
      ]);
    });

    test('filters out booked/inactive rooms, computes remaining open_space seats, and populates equipments', async () => {
      const res = await request(app).get(
        '/api/spaces/available?date=2030-05-15&start=10:00&duration=2'
      );

      expect(res.statusCode).toBe(200);
      expect(res.body.slot).toMatchObject({
        date: '2030-05-15',
        start: '10:00',
        end: '12:00',
        duration: 2,
        start_time: '2030-05-15T10:00:00.000Z',
        end_time: '2030-05-15T12:00:00.000Z',
      });

      expect(res.body.rooms).toHaveLength(1);
      expect(res.body.rooms[0]).toMatchObject({
        _id: String(roomB._id),
        space_type: 'room',
        name: 'Room B',
        capacity: 6,
        price_per_hour: 10,
      });
      expect(res.body.rooms[0].equipments).toHaveLength(1);
      expect(res.body.rooms[0].equipments[0]).toMatchObject({
        name: 'Ecran 4K',
        icon: 'bi-tv',
      });

      expect(res.body.open_space).toMatchObject({
        _id: String(openSpace._id),
        space_type: 'open_space',
        total_seats: openSpace.total_seats,
        remaining_seats: openSpace.total_seats - 15,
      });
    });

    test('returns open_space: null when all remaining seats are consumed', async () => {
      await Reservation.create({
        client_id: new mongoose.Types.ObjectId(),
        space_id: openSpace._id,
        reference_code: 'REF-OS-FULL',
        space_type: 'open_space',
        date: '2030-05-15',
        start_time: at('2030-05-15', '10:00'),
        end_time: at('2030-05-15', '12:00'),
        number_of_people: openSpace.total_seats - 15,
        unit_price_snapshot: 5,
        total_amount: 75,
        status: ReservationStatus.CONFIRMED,
        pending_expires_at: new Date(Date.now() - 60000),
      });

      const res = await request(app).get(
        '/api/spaces/available?date=2030-05-15&start=10:00&duration=2'
      );

      expect(res.statusCode).toBe(200);
      expect(res.body.open_space).toBeNull();
    });

    test('returns both active rooms sorted ascending by price_per_hour on free slot 14:00-16:00', async () => {
      const res = await request(app).get(
        '/api/spaces/available?date=2030-05-15&start=14:00&duration=2'
      );

      expect(res.statusCode).toBe(200);
      expect(res.body.rooms.map((r) => r.name)).toEqual(['Room B', 'Room A']);
      expect(res.body.rooms.map((r) => r.price_per_hour)).toEqual([10, 15]);
      expect(res.body.open_space.remaining_seats).toBe(openSpace.total_seats);
    });

    test('GET /api/rooms/:id returns 200 for active room and 404 for invalid, missing, or inactive rooms', async () => {
      const okRes = await request(app).get(`/api/rooms/${roomA._id}`);
      expect(okRes.statusCode).toBe(200);
      expect(okRes.body.room).toMatchObject({
        _id: String(roomA._id),
        name: 'Room A',
        capacity: 12,
        price_per_hour: 15,
      });
      expect(okRes.body.room.equipments[0]).toMatchObject({ name: 'Ecran 4K' });

      const invalidIdRes = await request(app).get('/api/rooms/not-an-id');
      expect(invalidIdRes.statusCode).toBe(404);
      expect(invalidIdRes.body.error).toBe('Room not found');

      const missingIdRes = await request(app).get(`/api/rooms/${new mongoose.Types.ObjectId()}`);
      expect(missingIdRes.statusCode).toBe(404);
      expect(missingIdRes.body.error).toBe('Room not found');

      const inactiveRes = await request(app).get(`/api/rooms/${inactiveRoom._id}`);
      expect(inactiveRes.statusCode).toBe(404);
      expect(inactiveRes.body.error).toBe('Room not found');
    });
  });
});
