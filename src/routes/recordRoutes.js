const express = require('express');
const { body, query } = require('express-validator');
const { getRecords, getRecordById, createRecord, updateRecord, deleteRecord } = require('../controllers/recordController');
const { authenticate, authorize } = require('../middleware/auth');
const { handleValidationErrors } = require('../middleware/errorHandler');
const { CATEGORIES } = require('../models/FinancialRecord');

const router = express.Router();

const recordBodyValidators = [
  body('amount').isFloat({ min: 0.01 }).withMessage('Amount must be a positive number'),
  body('type').isIn(['income', 'expense']).withMessage('Type must be income or expense'),
  body('category').isIn(CATEGORIES).withMessage(`Category must be one of: ${CATEGORIES.join(', ')}`),
  body('date').optional().isISO8601().withMessage('Date must be a valid ISO date'),
  body('notes').optional().trim().isLength({ max: 500 }),
];

// All routes require authentication
router.use(authenticate);

// Viewers , analysts and admins can read
router.get(
  '/',
  authorize('viewer', 'analyst', 'admin'),
  [
    query('type').optional().isIn(['income', 'expense']),
    query('category').optional().isIn(CATEGORIES),
    query('startDate').optional().isISO8601(),
    query('endDate').optional().isISO8601(),
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
  ],
  handleValidationErrors,
  getRecords
);

router.get('/:id', authorize('viewer', 'analyst', 'admin'), getRecordById);

// Only admins can create / update / delete
router.post('/', authorize('admin'), recordBodyValidators, handleValidationErrors, createRecord);

router.put('/:id', authorize('admin'), recordBodyValidators, handleValidationErrors, updateRecord);

router.delete('/:id', authorize('admin'), deleteRecord);

module.exports = router;
