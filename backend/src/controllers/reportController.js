const Machine = require('../models/Machine');
const SensorData = require('../models/SensorData');
const Prediction = require('../models/Prediction');
const Alert = require('../models/Alert');

// @desc    Get aggregated maintenance report data
// @route   GET /api/reports/summary
// @access  Private
exports.getReportSummary = async (req, res, next) => {
  try {
    const { machineId, startDate, endDate } = req.query;
    const filter = {};

    if (machineId) filter.machineId = machineId.toUpperCase();
    if (startDate || endDate) {
      filter.timestamp = {};
      if (startDate) filter.timestamp.$gte = new Date(startDate);
      if (endDate) filter.timestamp.$lte = new Date(endDate);
    }

    const totalReadings = await SensorData.countDocuments(filter);
    const totalPredictions = await Prediction.countDocuments(filter);
    const totalAlerts = await Alert.countDocuments(filter);
    const anomalyPredictions = await Prediction.countDocuments({ ...filter, isAnomaly: true });

    // Machine health breakdown
    const machines = await Machine.find(machineId ? { machineId: machineId.toUpperCase() } : {});

    // Recent alerts in window
    const alerts = await Alert.find(filter).sort({ timestamp: -1 }).limit(10);

    // Latest predictions in window
    const predictions = await Prediction.find(filter).sort({ timestamp: -1 }).limit(10);

    res.status(200).json({
      success: true,
      data: {
        summary: {
          totalMachines: machines.length,
          totalReadings,
          totalPredictions,
          anomalyPredictions,
          anomalyRate: totalPredictions > 0 ? Math.round((anomalyPredictions / totalPredictions) * 100) : 0,
          totalAlerts,
        },
        machines,
        recentAlerts: alerts,
        recentPredictions: predictions,
      },
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Export data to CSV (sensor-data, alerts, or predictions)
// @route   GET /api/reports/export-csv
// @access  Private
exports.exportCSV = async (req, res, next) => {
  try {
    const { type = 'sensor-data', machineId, startDate, endDate } = req.query;
    const filter = {};

    if (machineId) filter.machineId = machineId.toUpperCase();
    if (startDate || endDate) {
      filter.timestamp = {};
      if (startDate) filter.timestamp.$gte = new Date(startDate);
      if (endDate) filter.timestamp.$lte = new Date(endDate);
    }

    let csvContent = '';
    const filename = `${type}_export_${Date.now()}.csv`;

    if (type === 'sensor-data') {
      const records = await SensorData.find(filter).sort({ timestamp: -1 }).limit(500);
      csvContent = 'Machine ID,Timestamp,Temperature (°C),Vibration (mm/s),Pressure (bar),Voltage (V),Current (A),RPM,Operating Hours,Source\n';
      records.forEach((r) => {
        csvContent += `"${r.machineId}","${r.timestamp.toISOString()}",${r.temperature},${r.vibration},${r.pressure},${r.voltage},${r.current},${r.rotational_speed},${r.operating_hours},"${r.source}"\n`;
      });
    } else if (type === 'alerts') {
      const records = await Alert.find(filter).sort({ timestamp: -1 }).limit(500);
      csvContent = 'Machine ID,Timestamp,Severity,Status,Title,Reason\n';
      records.forEach((a) => {
        csvContent += `"${a.machineId}","${a.timestamp.toISOString()}","${a.severity}","${a.status}","${(a.title || '').replace(/"/g, '""')}","${(a.reason || '').replace(/"/g, '""')}"\n`;
      });
    } else if (type === 'predictions') {
      const records = await Prediction.find(filter).sort({ timestamp: -1 }).limit(500);
      csvContent = 'Machine ID,Timestamp,Anomaly Status,Anomaly Score,RUL Hours,RUL Days,Health Index %,Confidence,Recommendation\n';
      records.forEach((p) => {
        csvContent += `"${p.machineId}","${p.timestamp.toISOString()}","${p.anomalyStatus}",${p.anomalyScore},${p.rulHours},${p.rulDays},${p.healthIndex},${p.confidence},"${(p.recommendedAction || '').replace(/"/g, '""')}"\n`;
      });
    } else {
      return res.status(400).json({ success: false, message: 'Invalid export type. Must be sensor-data, alerts, or predictions.' });
    }

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.status(200).send(csvContent);
  } catch (err) {
    next(err);
  }
};
