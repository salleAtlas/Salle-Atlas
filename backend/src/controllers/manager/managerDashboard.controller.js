const dashboardService = require('../../services/dashboard.service');

async function showDashboard(req, res, next) {
  try {
    const stats = await dashboardService.getDashboardData();
    res.render('manager/dashboard', {
      title: 'Tableau de bord',
      activeMenu: 'dashboard',
      stats,
    });
  } catch (err) {
    next(err);
  }
}

async function getRevenueStats(req, res, next) {
  try {
    const { from, to } = req.query;
    const data = await dashboardService.getRevenueStats(from, to);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getOccupancyStats(req, res, next) {
  try {
    const { roomId } = req.query;
    const data = await dashboardService.getOccupancyStats(roomId);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  showDashboard,
  getRevenueStats,
  getOccupancyStats,
};
