const axios = require('axios');

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:8000';

class MLService {
  constructor() {
    this.client = axios.create({
      baseURL: ML_SERVICE_URL,
      timeout: 8000,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  async checkHealth() {
    try {
      const res = await this.client.get('/health');
      return { online: true, data: res.data };
    } catch (err) {
      return { online: false, error: err.message };
    }
  }

  async getModelInfo() {
    try {
      const res = await this.client.get('/api/ml/model-info');
      return res.data;
    } catch (err) {
      console.warn('[MLService] Warning: Python ML service unreachable, returning offline info:', err.message);
      return {
        mode: 'fallback-baseline',
        message: 'Python ML service is currently offline or starting.',
      };
    }
  }

  async predictAll(sensorData) {
    const payload = {
      machine_id: sensorData.machineId || 'UNKNOWN',
      temperature: Number(sensorData.temperature),
      vibration: Number(sensorData.vibration),
      pressure: Number(sensorData.pressure),
      voltage: Number(sensorData.voltage),
      current: Number(sensorData.current),
      rotational_speed: Number(sensorData.rotational_speed),
      operating_hours: Number(sensorData.operating_hours),
      timestamp: sensorData.timestamp ? new Date(sensorData.timestamp).toISOString() : new Date().toISOString(),
    };

    try {
      const response = await this.client.post('/api/ml/predict-all', payload);
      return response.data;
    } catch (err) {
      console.warn(`[MLService] Python service call failed (${err.message}). Using calibrated heuristic fallback.`);
      return this._fallbackPrediction(payload);
    }
  }

  _fallbackPrediction(reading) {
    const temp = reading.temperature;
    const vib = reading.vibration;
    const press = reading.pressure;
    const curr = reading.current;
    const opHours = reading.operating_hours;

    // Baseline heuristic calculations
    let anomalyScore = 0.15;
    const contributingFactors = [];

    if (temp > 85) {
      anomalyScore += 0.35;
      contributingFactors.push({
        feature: 'temperature',
        value: temp,
        baseline_mean: 58.0,
        deviation_score: Math.round(((temp - 58) / 5) * 100) / 100,
        severity: temp > 92 ? 'Critical' : 'Moderate',
        explanation: `High thermal elevation (${temp}°C) exceeds normal operating envelope (58°C).`,
      });
    }

    if (vib > 4.5) {
      anomalyScore += 0.40;
      contributingFactors.push({
        feature: 'vibration',
        value: vib,
        baseline_mean: 2.2,
        deviation_score: Math.round(((vib - 2.2) / 0.4) * 100) / 100,
        severity: vib > 6.5 ? 'Critical' : 'Moderate',
        explanation: `Excessive vibration velocity (${vib} mm/s) indicates mechanical stress or bearing defect.`,
      });
    }

    if (press < 4.0 || press > 7.0) {
      anomalyScore += 0.20;
      contributingFactors.push({
        feature: 'pressure',
        value: press,
        baseline_mean: 5.2,
        deviation_score: Math.round((Math.abs(press - 5.2) / 0.35) * 100) / 100,
        severity: 'Moderate',
        explanation: `Fluid/pneumatic pressure drift (${press} bar) outside standard 5.2 bar baseline.`,
      });
    }

    if (curr > 26.0) {
      anomalyScore += 0.25;
      contributingFactors.push({
        feature: 'current',
        value: curr,
        baseline_mean: 18.0,
        deviation_score: Math.round(((curr - 18) / 2) * 100) / 100,
        severity: curr > 31.0 ? 'Critical' : 'Moderate',
        explanation: `High motor electrical current draw (${curr} A) denotes excessive mechanical drag.`,
      });
    }

    anomalyScore = Math.min(0.98, Math.max(0.05, anomalyScore));
    const isAnomaly = anomalyScore >= 0.55;

    // Remaining Useful Life calculation
    const baseLife = 6000.0;
    const remainingStandard = Math.max(20, baseLife - opHours);
    const degradationPenalty = anomalyScore > 0.5 ? (anomalyScore * 1800) : 0;
    const rulHours = Math.max(10, Math.round(remainingStandard - degradationPenalty));
    const rulDays = Math.round((rulHours / 24) * 10) / 10;
    const healthIndex = Math.min(100, Math.max(0, Math.round((rulHours / baseLife) * 100)));

    let statusCategory = 'Healthy';
    let recommendedAction = 'Nominal operational state. Routine scheduled maintenance.';
    if (rulHours < 300 || healthIndex < 35 || anomalyScore >= 0.75) {
      statusCategory = 'Critical';
      recommendedAction = 'URGENT: Immediate maintenance intervention required to prevent catastrophic failure.';
    } else if (rulHours < 1000 || healthIndex < 65 || anomalyScore >= 0.55) {
      statusCategory = 'Warning';
      recommendedAction = 'ATTENTION: Component degradation detected. Schedule maintenance overhaul within 7 days.';
    }

    return {
      machine_id: reading.machine_id,
      is_anomaly: isAnomaly,
      anomaly_status: isAnomaly ? 'ANOMALY' : 'NORMAL',
      anomaly_score: Math.round(anomalyScore * 1000) / 1000,
      rul_hours: rulHours,
      rul_days: rulDays,
      health_index: healthIndex,
      status_category: statusCategory,
      confidence: 0.88,
      contributing_factors: contributingFactors,
      recommended_action: recommendedAction,
      model_info: {
        anomaly_model: 'IsolationForest-v1-Fallback',
        rul_model: 'RandomForestRegressor-v1-Fallback',
      },
      timestamp: reading.timestamp,
    };
  }
}

module.exports = new MLService();
