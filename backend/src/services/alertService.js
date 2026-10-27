const Alert = require('../models/Alert');
const Machine = require('../models/Machine');

class AlertService {
  async processPredictionAlerts(machineId, sensorData, predictionResult, predictionDocId = null) {
    const {
      is_anomaly,
      anomaly_score,
      rul_hours,
      status_category,
      contributing_factors = [],
    } = predictionResult;

    let alertCreated = null;

    // Check if machine requires an alert
    const needsAlert = is_anomaly || anomaly_score >= 0.55 || rul_hours < 1000;

    if (needsAlert) {
      // Determine severity
      let severity = 'Low';
      if (anomaly_score >= 0.80 || rul_hours < 300 || sensorData.vibration >= 7.0 || sensorData.temperature >= 90) {
        severity = 'Critical';
      } else if (anomaly_score >= 0.68 || rul_hours < 600 || sensorData.vibration >= 5.0 || sensorData.temperature >= 80) {
        severity = 'High';
      } else if (anomaly_score >= 0.55 || rul_hours < 1000) {
        severity = 'Medium';
      }

      // Generate explainable title and reason
      const highDevFactors = contributing_factors.filter(
        (f) => f.severity === 'Critical' || f.severity === 'Moderate'
      );

      let title = `Anomaly Detected on ${machineId}`;
      let reason = `Machine entered ${status_category} state with estimated RUL of ${rul_hours} hrs (Anomaly score: ${(anomaly_score * 100).toFixed(1)}%).`;

      if (highDevFactors.length > 0) {
        const factorNames = highDevFactors.map((f) => f.feature).join(', ');
        title = `Abnormal ${factorNames.toUpperCase()} Detected`;
        reason = highDevFactors.map((f) => f.explanation).join(' ');
      } else if (rul_hours < 300) {
        title = `Critical Low RUL Alert (${rul_hours}h Remaining)`;
        reason = `Predicted Remaining Useful Life has fallen below critical threshold (300 hrs). High probability of failure without immediate service.`;
      }

      // Avoid creating spam duplicates if an identical Open alert was created recently (within last 30 minutes)
      const thirtyMinsAgo = new Date(Date.now() - 30 * 60 * 1000);
      const existingAlert = await Alert.findOne({
        machineId,
        status: { $in: ['Open', 'Acknowledged'] },
        severity,
        createdAt: { $gte: thirtyMinsAgo },
      });

      if (!existingAlert) {
        alertCreated = await Alert.create({
          machineId,
          title,
          severity,
          status: 'Open',
          reason,
          contributingFactors: contributing_factors.map((f) => ({
            feature: f.feature,
            value: f.value,
            explanation: f.explanation,
            severity: f.severity,
          })),
          metricsSnapshot: {
            temperature: sensorData.temperature,
            vibration: sensorData.vibration,
            pressure: sensorData.pressure,
            voltage: sensorData.voltage,
            current: sensorData.current,
            rotational_speed: sensorData.rotational_speed,
            operating_hours: sensorData.operating_hours,
            rulHours: rul_hours,
            anomalyScore: anomaly_score,
          },
          predictionId: predictionDocId,
          timestamp: new Date(),
        });
      }
    }

    // Synchronize Machine status
    let machineStatus = 'healthy';
    if (status_category === 'Critical' || rul_hours < 300 || anomaly_score >= 0.80) {
      machineStatus = 'critical';
    } else if (status_category === 'Warning' || rul_hours < 1000 || anomaly_score >= 0.55) {
      machineStatus = 'warning';
    }

    await Machine.findOneAndUpdate(
      { machineId },
      {
        status: machineStatus,
        healthIndex: predictionResult.health_index || (machineStatus === 'critical' ? 25 : machineStatus === 'warning' ? 60 : 95),
        currentRulHours: rul_hours,
        lastSensorUpdate: new Date(),
      },
      { new: true }
    );

    return alertCreated;
  }
}

module.exports = new AlertService();
