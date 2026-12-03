const router = require('express').Router();
const {
  showRoomCalendar,
  getRoomReservationsJson,
  getReservationDetail,
} = require('../../controllers/manager/managerCalendar.controller');

// Mounted at '/' (not '/calendar') in routes/manager/index.routes.js, because the
// task plan's routes for this track deliberately span three different prefixes:
//   /manager/calendar/...        (pages)
//   /manager/api/rooms/:id/...   (JSON feed for FullCalendar)
//   /manager/reservations/:id    (JSON detail popup)
// G3 (open-space availability) adds its own /manager/calendar/open-space route here.
router.get('/calendar/rooms/:roomId', showRoomCalendar);
router.get('/api/rooms/:roomId/reservations', getRoomReservationsJson);
router.get('/reservations/:id', getReservationDetail);

module.exports = router;
