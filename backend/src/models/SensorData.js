const mongoose = require('mongoose');

const sensorDataSchema = new mongoose.Schema(
  {
    machineId: {
      type: String,
      required: [true, 'Machine ID is required'],
      trim: true,
      uppercase: true,
      index: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
    temperature: {
      type: Number,
      required: [true, 'Temperature is required'],
    },
    vibration: {
      type: Number,
      required: [true, 'Vibration is required'],
    },
    pressure: {
      type: Number,
      required: [true, 'Pressure is required'],
    },
    voltage: {
      type: Number,
      required: [true, 'Voltage is required'],
    },
    current: {
      type: Number,
      required: [true, 'Current is required'],
    },
    rotational_speed: {
      type: Number,
      required: [true, 'Rotational speed is required'],
    },
    operating_hours: {
      type: Number,
      required: [true, 'Operating hours is required'],
    },
    source: {
      type: String,
      enum: ['manual', 'csv_upload', 'simulated_telemetry', 'automated_seed'],
      default: 'manual',
    },
  },
  {
    timestamps: true,
  }
);

sensorDataSchema.index({ machineId: 1, timestamp: -1 });

module.exports = mongoose.model('SensorData', sensorDataSchema);
