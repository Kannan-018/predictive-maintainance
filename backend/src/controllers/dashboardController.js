const Machine = require('../models/Machine');
const Alert = require('../models/Alert');
const Prediction = require('../models/Prediction');
const SensorData = require('../models/SensorData');

// @desc    Get consolidated dashboard metrics
// @route   GET /api/dashboard/stats
// @access  Private
exports.getDashboardStats = async (req, res, next) => {
  try {
    // Machine status counts
    const totalMachines = await Machine.countDocuments();
    const healthyMachines = await Machine.countDocuments({ status: 'healthy' });
    const warningMachines = await Machine.countDocuments({ status: 'warning' });
    const criticalMachines = await Machine.countDocuments({ status: 'critical' });

    // Alerts
    const openAlerts = await Alert.countDocuments({ status: 'Open' });
    const acknowledgedAlerts = await Alert.countDocuments({ status: 'Acknowledged' });
    const activeAlerts = openAlerts + acknowledgedAlerts;
    const criticalAlerts = await Alert.countDocuments({
      severity: 'Critical',
      status: { $in: ['Open', 'Acknowledged'] },
    });

    // Average RUL & Health Index across machines
    const machines = await Machine.find().select('currentRulHours healthIndex status machineId name type');
    let avgRulHours = 0;
    let avgHealthIndex = 0;
    if (machines.length > 0) {
      const sumRul = machines.reduce((acc, m) => acc + (m.currentRulHours || 0), 0);
      const sumHealth = machines.reduce((acc, m) => acc + (m.healthIndex || 0), 0);
      avgRulHours = Math.round(sumRul / machines.length);
      avgHealthIndex = Math.round(sumHealth / machines.length);
    }

    // Recent 6 predictions across machines
    const recentPredictions = await Prediction.find()
      .sort({ timestamp: -1 })
      .limit(6);

    // Latest active alerts (top 5)
    const recentAlerts = await Alert.find({ status: { $in: ['Open', 'Acknowledged'] } })
      .sort({ timestamp: -1 })
      .limit(5);

    // Anomaly score trend (last 15 predictions)
    const anomalyTrend = await Prediction.find()
      .sort({ timestamp: -1 })
      .limit(15)
      .select('machineId anomalyScore rulHours statusCategory timestamp');

    // Aggregate sensor averages for trend chart (last 24 hours of data points)
    const sensorTrendPoints = await SensorData.aggregate([
      { $sort: { timestamp: -1 } },
      { $limit: 30 },
      {
        $project: {
          machineId: 1,
          temperature: 1,
          vibration: 1,
          pressure: 1,
          current: 1,
          timestamp: 1,
        },
      },
    ]);

    res.status(200).json({
      success: true,
      data: {
        summary: {
          totalMachines,
          healthyMachines,
          warningMachines,
          criticalMachines,
          activeAlerts,
          openAlerts,
          criticalAlerts,
          avgRulHours,
          avgRulDays: Math.round((avgRulHours / 24) * 10) / 10,
          avgHealthIndex,
        },
        distribution: [
          { name: 'Healthy', count: healthyMachines, color: '#10B981' },
          { name: 'Warning', count: warningMachines, color: '#F59E0B' },
          { name: 'Critical', count: criticalMachines, color: '#EF4444' },
        ],
        machines,
        recentPredictions,
        recentAlerts,
        anomalyTrend: anomalyTrend.reverse(),
        sensorTrend: sensorTrendPoints.reverse(),
      },
    });
  } catch (err) {
    next(err);
  }
};
