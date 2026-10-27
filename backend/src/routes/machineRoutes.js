const express = require('express');
const router = express.Router();
const {
  getMachines,
  getMachineById,
  createMachine,
  updateMachine,
  deleteMachine,
} = require('../controllers/machineController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect); // All machine routes require authentication

router.route('/')
  .get(getMachines)
  .post(createMachine);

router.route('/:machineId')
  .get(getMachineById)
  .put(updateMachine)
  .delete(authorize('admin'), deleteMachine);

module.exports = router;
