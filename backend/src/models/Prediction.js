const mongoose = require('mongoose');

const contributingFactorSchema = new mongoose.Schema(
  {
    feature: { type: String, required: true },
    value: { type: Number, required: true },
    baseline_mean: { type: Number },
    deviation_score: { type: Number, required: true },
    severity: {
      type: String,
      enum: ['Normal', 'Minor', 'Moderate', 'Critical'],
      default: 'Normal',
    },
    explanation: { type: String, required: true },
  },
  { _id: false }
);

const predictionSchema = new mongoose.Schema(
  {
    machineId: {
      type: String,
      required: [true, 'Machine ID is required'],
      trim: true,
      uppercase: true,
      index: true,
    },
    sensorDataId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SensorData',
      default: null,
    },
    isAnomaly: {
      type: Boolean,
      required: true,
      default: false,
    },
    anomalyStatus: {
      type: String,
      enum: ['NORMAL', 'ANOMALY'],
      required: true,
      default: 'NORMAL',
    },
    anomalyScore: {
      type: Number,
      required: true,
      min: 0,
      max: 1,
    },
    rulHours: {
      type: Number,
      required: true,
    },
    rulDays: {
      type: Number,
      required: true,
    },
    healthIndex: {
      type: Number,
      default: 100.0,
      min: 0,
      max: 100,
    },
    statusCategory: {
      type: String,
      enum: ['Healthy', 'Warning', 'Critical'],
      required: true,
      default: 'Healthy',
    },
    confidence: {
      type: Number,
      required: true,
      min: 0,
      max: 1,
    },
    contributingFactors: [contributingFactorSchema],
    recommendedAction: {
      type: String,
      default: 'Nominal operational status.',
    },
    modelInfo: {
      anomalyModel: { type: String, default: 'IsolationForest-v1' },
      rulModel: { type: String, default: 'RandomForestRegressor-v1' },
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

predictionSchema.index({ machineId: 1, timestamp: -1 });

module.exports = mongoose.model('Prediction', predictionSchema);
