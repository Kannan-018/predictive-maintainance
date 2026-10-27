const fs = require('fs');
const csv = require('csv-parser');
const SensorData = require('../models/SensorData');
const Machine = require('../models/Machine');
const Prediction = require('../models/Prediction');
const mlService = require('../services/mlService');
const alertService = require('../services/alertService');

// @desc    Add single sensor reading manually & evaluate ML
// @route   POST /api/sensor-data
// @access  Private
exports.addSensorReading = async (req, res, next) => {
  try {
    const {
      machineId,
      temperature,
      vibration,
      pressure,
      voltage,
      current,
      rotational_speed,
      operating_hours,
      timestamp,
    } = req.body;

    if (!machineId) {
      return res.status(400).json({ success: false, message: 'machineId is required.' });
    }

    const machine = await Machine.findOne({ machineId: machineId.toUpperCase() });
    if (!machine) {
      return res.status(404).json({
        success: false,
        message: `Machine with ID ${machineId.toUpperCase()} not found. Please register machine first.`,
      });
    }

    const sensorReading = await SensorData.create({
      machineId: machine.machineId,
      temperature: Number(temperature),
      vibration: Number(vibration),
      pressure: Number(pressure),
      voltage: Number(voltage),
      current: Number(current),
      rotational_speed: Number(rotational_speed),
      operating_hours: Number(operating_hours),
      source: 'manual',
      timestamp: timestamp ? new Date(timestamp) : new Date(),
    });

    // Run real-time ML diagnostic
    const predictionResult = await mlService.predictAll(sensorReading);

    // Save prediction record
    const predictionDoc = await Prediction.create({
      machineId: machine.machineId,
      sensorDataId: sensorReading._id,
      isAnomaly: predictionResult.is_anomaly,
      anomalyStatus: predictionResult.anomaly_status,
      anomalyScore: predictionResult.anomaly_score,
      rulHours: predictionResult.rul_hours,
      rulDays: predictionResult.rul_days,
      healthIndex: predictionResult.health_index,
      statusCategory: predictionResult.status_category,
      confidence: predictionResult.confidence,
      contributingFactors: predictionResult.contributing_factors || [],
      recommendedAction: predictionResult.recommended_action,
      modelInfo: predictionResult.model_info || {},
      timestamp: sensorReading.timestamp,
    });

    // Evaluate explainable alerts and sync machine status
    const triggeredAlert = await alertService.processPredictionAlerts(
      machine.machineId,
      sensorReading,
      predictionResult,
      predictionDoc._id
    );

    res.status(201).json({
      success: true,
      message: 'Sensor reading recorded and diagnostic computed.',
      data: {
        sensorReading,
        prediction: predictionDoc,
        triggeredAlert,
      },
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Upload CSV file containing batch sensor readings
// @route   POST /api/sensor-data/upload-csv
// @access  Private
exports.uploadSensorCSV = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please attach a CSV file.' });
    }

    const results = [];
    const filePath = req.file.path;

    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (row) => {
        // Normalize CSV header keys (trim and lowercase)
        const cleanRow = {};
        for (const key of Object.keys(row)) {
          cleanRow[key.trim().toLowerCase()] = row[key].trim();
        }

        const machineId = (cleanRow.machine_id || cleanRow.machineid || cleanRow.machine || '').toUpperCase();
        if (machineId) {
          results.push({
            machineId,
            temperature: parseFloat(cleanRow.temperature || cleanRow.temp || 58.0),
            vibration: parseFloat(cleanRow.vibration || cleanRow.vib || 2.1),
            pressure: parseFloat(cleanRow.pressure || cleanRow.press || 5.2),
            voltage: parseFloat(cleanRow.voltage || cleanRow.volt || 400.0),
            current: parseFloat(cleanRow.current || cleanRow.curr || 18.0),
            rotational_speed: parseFloat(cleanRow.rotational_speed || cleanRow.speed || cleanRow.rpm || 1500.0),
            operating_hours: parseFloat(cleanRow.operating_hours || cleanRow.hours || 1000.0),
            timestamp: cleanRow.timestamp ? new Date(cleanRow.timestamp) : new Date(),
            source: 'csv_upload',
          });
        }
      })
      .on('end', async () => {
        // Clean up temporary uploaded file
        try {
          fs.unlinkSync(filePath);
        } catch (e) {}

        if (results.length === 0) {
          return res.status(400).json({
            success: false,
            message: 'No valid sensor rows found in CSV. Please verify column headers: machine_id, temperature, vibration, pressure, voltage, current, rotational_speed, operating_hours.',
          });
        }

        // Insert batch sensor data
        await SensorData.insertMany(results);

        // Group by machineId and run ML prediction on the latest reading of each machine
        const machinesMap = {};
        for (const item of results) {
          if (!machinesMap[item.machineId] || item.timestamp > machinesMap[item.machineId].timestamp) {
            machinesMap[item.machineId] = item;
          }
        }

        const evaluatedMachines = [];
        for (const [mId, latestReading] of Object.entries(machinesMap)) {
          // Ensure machine exists
          let m = await Machine.findOne({ machineId: mId });
          if (!m) {
            m = await Machine.create({
              machineId: mId,
              name: `Imported Machine ${mId}`,
              type: 'Other',
              location: 'Factory Floor (Auto-Imported)',
            });
          }

          const pred = await mlService.predictAll(latestReading);
          const pDoc = await Prediction.create({
            machineId: mId,
            isAnomaly: pred.is_anomaly,
            anomalyStatus: pred.anomaly_status,
            anomalyScore: pred.anomaly_score,
            rulHours: pred.rul_hours,
            rulDays: pred.rul_days,
            healthIndex: pred.health_index,
            statusCategory: pred.status_category,
            confidence: pred.confidence,
            contributingFactors: pred.contributing_factors || [],
            recommendedAction: pred.recommended_action,
            timestamp: latestReading.timestamp,
          });

          await alertService.processPredictionAlerts(mId, latestReading, pred, pDoc._id);
          evaluatedMachines.push(mId);
        }

        res.status(201).json({
          success: true,
          message: `Successfully uploaded and processed ${results.length} sensor readings across ${evaluatedMachines.length} machines.`,
          recordsCount: results.length,
          machinesEvaluated: evaluatedMachines,
        });
      })
      .on('error', (err) => {
        try {
          fs.unlinkSync(filePath);
        } catch (e) {}
        next(err);
      });
  } catch (err) {
    next(err);
  }
};

// @desc    Get paginated sensor history
// @route   GET /api/sensor-data
// @access  Private
exports.getSensorHistory = async (req, res, next) => {
  try {
    const { machineId, startDate, endDate, page = 1, limit = 50 } = req.query;
    const query = {};

    if (machineId) {
      query.machineId = machineId.toUpperCase();
    }

    if (startDate || endDate) {
      query.timestamp = {};
      if (startDate) query.timestamp.$gte = new Date(startDate);
      if (endDate) query.timestamp.$lte = new Date(endDate);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await SensorData.countDocuments(query);
    const readings = await SensorData.find(query)
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    res.status(200).json({
      success: true,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      count: readings.length,
      data: readings,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get latest reading for each machine
// @route   GET /api/sensor-data/latest
// @access  Private
exports.getLatestReadings = async (req, res, next) => {
  try {
    const latest = await SensorData.aggregate([
      { $sort: { timestamp: -1 } },
      {
        $group: {
          _id: '$machineId',
          latestReading: { $first: '$$ROOT' },
        },
      },
      {
        $project: {
          _id: 0,
          machineId: '$_id',
          reading: '$latestReading',
        },
      },
      { $sort: { machineId: 1 } },
    ]);

    res.status(200).json({
      success: true,
      data: latest,
    });
  } catch (err) {
    next(err);
  }
};
