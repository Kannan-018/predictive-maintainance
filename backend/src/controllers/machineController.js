const Machine = require('../models/Machine');
const SensorData = require('../models/SensorData');
const Prediction = require('../models/Prediction');
const Alert = require('../models/Alert');

// @desc    Get all machines with filters & search
// @route   GET /api/machines
// @access  Private
exports.getMachines = async (req, res, next) => {
  try {
    const { status, type, search } = req.query;
    const query = {};

    if (status && ['healthy', 'warning', 'critical'].includes(status.toLowerCase())) {
      query.status = status.toLowerCase();
    }

    if (type) {
      query.type = type;
    }

    if (search) {
      query.$or = [
        { machineId: { $regex: search, $options: 'i' } },
        { name: { $regex: search, $options: 'i' } },
        { location: { $regex: search, $options: 'i' } },
      ];
    }

    const machines = await Machine.find(query).sort({ machineId: 1 });

    // Attach active alert counts
    const machineSummaries = await Promise.all(
      machines.map(async (m) => {
        const activeAlertCount = await Alert.countDocuments({
          machineId: m.machineId,
          status: { $in: ['Open', 'Acknowledged'] },
        });
        const latestReading = await SensorData.findOne({ machineId: m.machineId })
          .sort({ timestamp: -1 })
          .select('temperature vibration pressure current operating_hours timestamp');

        return {
          ...m.toObject(),
          activeAlertCount,
          latestReading,
        };
      })
    );

    res.status(200).json({
      success: true,
      count: machineSummaries.length,
      data: machineSummaries,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get single machine with deep metrics
// @route   GET /api/machines/:machineId
// @access  Private
exports.getMachineById = async (req, res, next) => {
  try {
    const { machineId } = req.params;
    const machine = await Machine.findOne({ machineId: machineId.toUpperCase() });

    if (!machine) {
      return res.status(404).json({
        success: false,
        message: `Machine with ID ${machineId.toUpperCase()} not found.`,
      });
    }

    // Latest sensor reading
    const latestSensorData = await SensorData.findOne({ machineId: machine.machineId })
      .sort({ timestamp: -1 });

    // Latest prediction
    const latestPrediction = await Prediction.findOne({ machineId: machine.machineId })
      .sort({ timestamp: -1 });

    // Active alerts for this machine
    const activeAlerts = await Alert.find({
      machineId: machine.machineId,
      status: { $in: ['Open', 'Acknowledged'] },
    }).sort({ timestamp: -1 });

    // Recent 24 readings for sparklines/trends
    const recentReadings = await SensorData.find({ machineId: machine.machineId })
      .sort({ timestamp: -1 })
      .limit(24);

    res.status(200).json({
      success: true,
      data: {
        machine,
        latestSensorData,
        latestPrediction,
        activeAlerts,
        recentReadings: recentReadings.reverse(),
      },
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Create new machine
// @route   POST /api/machines
// @access  Private
exports.createMachine = async (req, res, next) => {
  try {
    const {
      machineId,
      name,
      type,
      location,
      installationDate,
      manufacturer,
      modelNumber,
      specifications,
    } = req.body;

    if (!machineId || !name || !type || !location) {
      return res.status(400).json({
        success: false,
        message: 'Please provide machineId, name, type, and location.',
      });
    }

    const existing = await Machine.findOne({ machineId: machineId.toUpperCase() });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: `A machine with ID '${machineId.toUpperCase()}' already exists.`,
      });
    }

    const machine = await Machine.create({
      machineId: machineId.toUpperCase(),
      name,
      type,
      location,
      installationDate: installationDate || new Date(),
      manufacturer: manufacturer || 'Industrial Dynamics Inc.',
      modelNumber: modelNumber || 'IND-GEN-2024',
      specifications: specifications || {
        ratedRPM: 1500,
        ratedVoltage: 400,
        maxSafeTemp: 90,
        maxVibration: 7.0,
      },
      status: 'healthy',
      healthIndex: 100.0,
      currentRulHours: 6000.0,
    });

    res.status(201).json({
      success: true,
      message: 'Machine registered successfully.',
      data: machine,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Update machine details
// @route   PUT /api/machines/:machineId
// @access  Private
exports.updateMachine = async (req, res, next) => {
  try {
    const { machineId } = req.params;
    let machine = await Machine.findOne({ machineId: machineId.toUpperCase() });

    if (!machine) {
      return res.status(404).json({
        success: false,
        message: `Machine with ID ${machineId.toUpperCase()} not found.`,
      });
    }

    const updates = { ...req.body };
    // Prevent overriding unique machineId
    delete updates.machineId;

    machine = await Machine.findOneAndUpdate(
      { machineId: machineId.toUpperCase() },
      updates,
      { new: true, runValidators: true }
    );

    res.status(200).json({
      success: true,
      message: 'Machine updated successfully.',
      data: machine,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Delete machine and cascade related data
// @route   DELETE /api/machines/:machineId
// @access  Private (Admin role)
exports.deleteMachine = async (req, res, next) => {
  try {
    const { machineId } = req.params;
    const machine = await Machine.findOne({ machineId: machineId.toUpperCase() });

    if (!machine) {
      return res.status(404).json({
        success: false,
        message: `Machine with ID ${machineId.toUpperCase()} not found.`,
      });
    }

    await Machine.deleteOne({ machineId: machine.machineId });
    await SensorData.deleteMany({ machineId: machine.machineId });
    await Prediction.deleteMany({ machineId: machine.machineId });
    await Alert.deleteMany({ machineId: machine.machineId });

    res.status(200).json({
      success: true,
      message: `Machine ${machine.machineId} and all associated telemetry records have been deleted.`,
    });
  } catch (err) {
    next(err);
  }
};
