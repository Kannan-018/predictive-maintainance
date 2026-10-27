const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const {
  addSensorReading,
  uploadSensorCSV,
  getSensorHistory,
  getLatestReadings,
} = require('../controllers/sensorDataController');
const { protect } = require('../middleware/auth');

// Multer storage config
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../../uploads'));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `${file.fieldname}-${uniqueSuffix}${path.extname(file.originalname)}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only .csv files are supported.'));
    }
  },
});

router.use(protect);

router.route('/')
  .get(getSensorHistory)
  .post(addSensorReading);

router.get('/latest', getLatestReadings);
router.post('/upload-csv', upload.single('file'), uploadSensorCSV);

module.exports = router;
