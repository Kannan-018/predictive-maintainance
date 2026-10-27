const express = require('express');
const router = express.Router();
const { getReportSummary, exportCSV } = require('../controllers/reportController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/summary', getReportSummary);
router.get('/export-csv', exportCSV);

module.exports = router;
