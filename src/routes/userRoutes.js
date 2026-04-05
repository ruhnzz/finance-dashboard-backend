const express = require('express');
const { body, query } = require('express-validator');
const { getAllUsers, getUserById, updateUser, deleteUser } = require('../controllers/userController');
const { authenticate, authorize } = require('../middleware/auth');
const { handleValidationErrors } = require('../middleware/errorHandler');

const router = express.Router();

// All user management routes are only for admin
router.use(authenticate, authorize('admin'));

router.get(
  '/',
  [
    query('status').optional().isIn(['active', 'inactive']),
    query('role').optional().isIn(['viewer', 'analyst', 'admin']),
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
  ],
  handleValidationErrors,
  getAllUsers
);

router.get('/:id', getUserById);

router.patch(
  '/:id',
  [
    body('name').optional().trim().isLength({ min: 2, max: 50 }),
    body('role').optional().isIn(['viewer', 'analyst', 'admin']).withMessage('Invalid role'),
    body('status').optional().isIn(['active', 'inactive']).withMessage('Invalid status'),
  ],
  handleValidationErrors,
  updateUser
);

router.delete('/:id', deleteUser);

module.exports = router;
