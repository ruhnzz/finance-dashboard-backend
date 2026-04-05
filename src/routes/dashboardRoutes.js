const express = require('express');
const { query } = require('express-validator');
const {
  getSummary,
  getCategoryBreakdown,
  getMonthlyTrends,
  getWeeklyTrends,
  getRecentActivity,
} = require('../controllers/dashboardController');
const { authenticate, authorize } = require('../middleware/auth');
const { handleValidationErrors } = require('../middleware/errorHandler');

const router = express.Router();

// Analysts and admins can access dashboard data but viewers cannot acces it
router.use(authenticate, authorize('analyst', 'admin'));

const dateQueryValidators = [
  query('startDate').optional().isISO8601().withMessage('startDate must be a valid ISO date'),
  query('endDate').optional().isISO8601().withMessage('endDate must be a valid ISO date'),
];

router.get('/summary', dateQueryValidators, handleValidationErrors, getSummary);

router.get(
  '/category-breakdown',
  [
    ...dateQueryValidators,
    query('type').optional().isIn(['income', 'expense']),
  ],
  handleValidationErrors,
  getCategoryBreakdown
);

router.get(
  '/monthly-trends',
  [query('year').optional().isInt({ min: 2000, max: 2100 })],
  handleValidationErrors,
  getMonthlyTrends
);

router.get('/weekly-trends', getWeeklyTrends);

router.get(
  '/recent-activity',
  [query('limit').optional().isInt({ min: 1, max: 50 })],
  handleValidationErrors,
  getRecentActivity
);

module.exports = router;
