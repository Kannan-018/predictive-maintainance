const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema(
  {
    machineId: {
      type: String,
      required: [true, 'Machine ID is required'],
      trim: true,
      uppercase: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Alert title is required'],
    },
    severity: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Critical'],
      required: true,
      default: 'Medium',
      index: true,
    },
    status: {
      type: String,
      enum: ['Open', 'Acknowledged', 'Resolved'],
      default: 'Open',
      index: true,
    },
    reason: {
      type: String,
      required: [true, 'Alert reason/root cause is required'],
    },
    contributingFactors: [
      {
        feature: String,
        value: Number,
        explanation: String,
        severity: String,
      },
    ],
    metricsSnapshot: {
      temperature: Number,
      vibration: Number,
      pressure: Number,
      voltage: Number,
      current: Number,
      rotational_speed: Number,
      operating_hours: Number,
      rulHours: Number,
      anomalyScore: Number,
    },
    predictionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Prediction',
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    resolutionNotes: {
      type: String,
      default: '',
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

alertSchema.index({ machineId: 1, status: 1, timestamp: -1 });

module.exports = mongoose.model('Alert', alertSchema);
