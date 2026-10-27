const express = require('express');
const router = express.Router();
const {
  getAlerts,
  getAlertById,
  updateAlertStatus,
  deleteAlert,
} = require('../controllers/alertController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.route('/')
  .get(getAlerts);

router.route('/:id')
  .get(getAlertById)
  .delete(authorize('admin'), deleteAlert);

router.put('/:id/status', updateAlertStatus);

module.exports = router;
