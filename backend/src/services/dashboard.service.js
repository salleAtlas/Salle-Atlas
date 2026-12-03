const reservationRepo = require('../repositories/reservation.repository');
const paymentRepo = require('../repositories/payment.repository');

function getDefaultWeekRange() {
  const now = new Date();
  const day = now.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const start = new Date(now);
  start.setDate(now.getDate() + diffToMonday);
  start.setHours(0, 0, 0, 0);

  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);

  return { start, end };
}

async function getRevenueStats(from, to) {
  const range = getDefaultWeekRange();
  const fromDate = from ? new Date(from) : range.start;
  const toDate = to ? new Date(to) : range.end;

  const paymentRows = await paymentRepo.getPaidRevenueBetween(fromDate, toDate);

  let totalRevenue = 0;
  for (let i = 0; i < paymentRows.length; i++) {
    totalRevenue += paymentRows[i].total;
  }

  const labels = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
  const dailyTotals = [0, 0, 0, 0, 0, 0, 0];

  for (let i = 0; i < paymentRows.length; i++) {
    const row = paymentRows[i];
    const d = new Date(row._id);
    if (!isNaN(d.getTime())) {
      const jsDay = d.getDay();
      const idx = jsDay === 0 ? 6 : jsDay - 1;
      dailyTotals[idx] += row.total;
    }
  }

  return {
    totalRevenue,
    labels,
    dailyTotals,
    rows: paymentRows,
  };
}

async function getOccupancyStats(roomId) {
  const spaces = await reservationRepo.getSpaces(roomId);
  const range = getDefaultWeekRange();

  const reservations = await reservationRepo.getConfirmedInRange(range.start, range.end, roomId);
  const totalReservations = reservations.length;

  const hoursPerWeek = 7 * 10;
  const bySpace = [];
  let sumRates = 0;

  for (let i = 0; i < spaces.length; i++) {
    const space = spaces[i];
    let bookedHours = 0;

    for (let j = 0; j < reservations.length; j++) {
      const r = reservations[j];
      if (String(r.space_id) === String(space._id)) {
        const diffMs = new Date(r.end_time) - new Date(r.start_time);
        bookedHours += Math.max(0, diffMs / (1000 * 60 * 60));
      }
    }

    const rate = Math.min(100, Math.round((bookedHours / hoursPerWeek) * 100));
    sumRates += rate;
    bySpace.push({
      space_id: space._id,
      name: space.name || (space.space_type === 'open_space' ? 'Open space' : 'Salle'),
      rate,
    });
  }

  const averageOccupancy = spaces.length > 0 ? Math.round(sumRates / spaces.length) : 0;

  return {
    averageOccupancy,
    totalReservations,
    bySpace,
  };
}

async function getDashboardData() {
  const revenue = await getRevenueStats();
  const occupancy = await getOccupancyStats();

  return {
    totalRevenue: revenue.totalRevenue,
    averageOccupancy: occupancy.averageOccupancy,
    totalReservations: occupancy.totalReservations,
    revenueLabels: revenue.labels,
    revenueValues: revenue.dailyTotals,
    occupancyBySpace: occupancy.bySpace,
  };
}

module.exports = {
  getRevenueStats,
  getOccupancyStats,
  getDashboardData,
};
