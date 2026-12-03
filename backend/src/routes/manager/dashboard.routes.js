const router = require('express').Router();
const managerDashboardController = require('../../controllers/manager/managerDashboard.controller');

router.get('/dashboard', managerDashboardController.showDashboard);
router.get('/stats/revenue', managerDashboardController.getRevenueStats);
router.get('/stats/occupancy', managerDashboardController.getOccupancyStats);

module.exports = router;
