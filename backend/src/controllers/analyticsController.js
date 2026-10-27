const Prediction = require('../models/Prediction');
const Machine = require('../models/Machine');
const SensorData = require('../models/SensorData');
const mlService = require('../services/mlService');
const alertService = require('../services/alertService');

// @desc    Trigger instant ML diagnostic for a machine or custom sensor payload
// @route   POST /api/analytics/diagnose
// @access  Private
exports.triggerDiagnosis = async (req, res, next) => {
  try {
    const { machineId, sensorReading } = req.body;

    let telemetryToEvaluate = null;

    if (sensorReading && sensorReading.temperature !== undefined) {
      telemetryToEvaluate = {
        machineId: (machineId || sensorReading.machineId || 'CUSTOM-UNIT').toUpperCase(),
        ...sensorReading,
      };
    } else if (machineId) {
      const machine = await Machine.findOne({ machineId: machineId.toUpperCase() });
      if (!machine) {
        return res.status(404).json({
          success: false,
          message: `Machine ${machineId.toUpperCase()} not found.`,
        });
      }

      const latest = await SensorData.findOne({ machineId: machine.machineId }).sort({ timestamp: -1 });
      if (!latest) {
        return res.status(400).json({
          success: false,
          message: `No sensor telemetry found for machine ${machine.machineId}. Please record a reading first.`,
        });
      }
      telemetryToEvaluate = latest.toObject();
    } else {
      return res.status(400).json({
        success: false,
        message: 'Please provide either a machineId or a custom sensorReading object.',
      });
    }

    // Call ML Engine
    const predictionResult = await mlService.predictAll(telemetryToEvaluate);

    // Save Prediction in MongoDB
    const predictionDoc = await Prediction.create({
      machineId: telemetryToEvaluate.machineId,
      sensorDataId: telemetryToEvaluate._id || null,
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
      timestamp: new Date(),
    });

    // Check alert triggering and machine status update
    const triggeredAlert = await alertService.processPredictionAlerts(
      telemetryToEvaluate.machineId,
      telemetryToEvaluate,
      predictionResult,
      predictionDoc._id
    );

    res.status(200).json({
      success: true,
      message: 'Diagnostic completed successfully.',
      data: {
        prediction: predictionDoc,
        triggeredAlert,
        inputSnapshot: telemetryToEvaluate,
      },
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get prediction history for a machine
// @route   GET /api/analytics/predictions/:machineId
// @access  Private
exports.getMachinePredictions = async (req, res, next) => {
  try {
    const { machineId } = req.params;
    const { page = 1, limit = 20 } = req.query;

    const query = { machineId: machineId.toUpperCase() };
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const total = await Prediction.countDocuments(query);
    const predictions = await Prediction.find(query)
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    res.status(200).json({
      success: true,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: predictions,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get all recent predictions across plant
// @route   GET /api/analytics/predictions
// @access  Private
exports.getAllPredictions = async (req, res, next) => {
  try {
    const { status, isAnomaly, page = 1, limit = 30 } = req.query;
    const query = {};

    if (status) query.statusCategory = status;
    if (isAnomaly !== undefined) query.isAnomaly = isAnomaly === 'true';

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Prediction.countDocuments(query);
    const predictions = await Prediction.find(query)
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    res.status(200).json({
      success: true,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: predictions,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get ML model metadata and health
// @route   GET /api/analytics/model-info
// @access  Private
exports.getModelInfo = async (req, res, next) => {
  try {
    const info = await mlService.getModelInfo();
    const health = await mlService.checkHealth();
    res.status(200).json({
      success: true,
      serviceHealth: health,
      modelInfo: info,
    });
  } catch (err) {
    next(err);
  }
};
