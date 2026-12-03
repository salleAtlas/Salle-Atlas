const calendarService = require('../../services/calendar.service');

async function showRoomCalendar(req, res, next) {
  try {
    const room = await calendarService.getRoomSummary(req.params.roomId);
    res.render('manager/calendar/room', { room });
  } catch (err) {
    next(err);
  }
}

async function getRoomReservationsJson(req, res, next) {
  try {
    const { from, to } = req.query;
    const data = await calendarService.getRoomCalendarEvents(req.params.roomId, from, to);
    res.json(data);
  } catch (err) {
    next(err);
  }
}

async function showOpenSpaceCalendar(req, res, next) {
  try {
    const dateStr = req.query.date || new Date().toISOString().slice(0, 10);
    const overview = await calendarService.getOpenSpaceDayOverview(dateStr);
    res.render('manager/calendar/open-space', { overview });
  } catch (err) {
    next(err);
  }
}

async function getReservationDetail(req, res, next) {
  try {
    const reservation = await calendarService.getReservationDetail(req.params.id);
    res.json({ reservation });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  showRoomCalendar,
  getRoomReservationsJson,
  showOpenSpaceCalendar,
  getReservationDetail,
};
