const mongoose = require('mongoose');

const machineSchema = new mongoose.Schema(
  {
    machineId: {
      type: String,
      required: [true, 'Machine ID is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    name: {
      type: String,
      required: [true, 'Machine name is required'],
      trim: true,
    },
    type: {
      type: String,
      required: [true, 'Machine type is required'],
      enum: [
        'CNC Milling',
        'Turbine Generator',
        'Hydraulic Pump',
        'Robotic Arm',
        'Air Compressor',
        'Centrifugal Fan',
        'Conveyor Drive',
        'Other'
      ],
      default: 'CNC Milling',
    },
    location: {
      type: String,
      required: [true, 'Physical location/bay is required'],
      trim: true,
    },
    installationDate: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ['healthy', 'warning', 'critical'],
      default: 'healthy',
    },
    healthIndex: {
      type: Number,
      default: 100.0,
      min: 0,
      max: 100,
    },
    currentRulHours: {
      type: Number,
      default: 6000.0,
    },
    manufacturer: {
      type: String,
      default: 'Industrial Dynamics Inc.',
    },
    modelNumber: {
      type: String,
      default: 'IND-2024-X',
    },
    specifications: {
      ratedRPM: { type: Number, default: 1500 },
      ratedVoltage: { type: Number, default: 400 },
      maxSafeTemp: { type: Number, default: 90 },
      maxVibration: { type: Number, default: 7.0 },
    },
    lastSensorUpdate: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

machineSchema.index({ status: 1 });

module.exports = mongoose.model('Machine', machineSchema);
