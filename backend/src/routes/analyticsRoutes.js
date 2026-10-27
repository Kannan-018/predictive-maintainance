const express = require('express');
const router = express.Router();
const {
  triggerDiagnosis,
  getMachinePredictions,
  getAllPredictions,
  getModelInfo,
} = require('../controllers/analyticsController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.post('/diagnose', triggerDiagnosis);
router.get('/predictions', getAllPredictions);
router.get('/predictions/:machineId', getMachinePredictions);
router.get('/model-info', getModelInfo);

module.exports = router;
