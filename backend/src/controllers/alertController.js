const Alert = require('../models/Alert');
const Machine = require('../models/Machine');

// @desc    Get alerts with filtering & pagination
// @route   GET /api/alerts
// @access  Private
exports.getAlerts = async (req, res, next) => {
  try {
    const { machineId, severity, status, startDate, endDate, page = 1, limit = 50 } = req.query;
    const query = {};

    if (machineId) query.machineId = machineId.toUpperCase();
    if (severity) query.severity = severity;
    if (status) query.status = status;

    if (startDate || endDate) {
      query.timestamp = {};
      if (startDate) query.timestamp.$gte = new Date(startDate);
      if (endDate) query.timestamp.$lte = new Date(endDate);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Alert.countDocuments(query);
    const alerts = await Alert.find(query)
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate('resolvedBy', 'name email');

    // Counts by severity for dashboard badges
    const openCount = await Alert.countDocuments({ status: 'Open' });
    const criticalCount = await Alert.countDocuments({ severity: 'Critical', status: { $ne: 'Resolved' } });
    const highCount = await Alert.countDocuments({ severity: 'High', status: { $ne: 'Resolved' } });

    res.status(200).json({
      success: true,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      stats: { openCount, criticalCount, highCount },
      data: alerts,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get alert by ID
// @route   GET /api/alerts/:id
// @access  Private
exports.getAlertById = async (req, res, next) => {
  try {
    const alert = await Alert.findById(req.params.id)
      .populate('resolvedBy', 'name email')
      .populate('predictionId');

    if (!alert) {
      return res.status(404).json({ success: false, message: 'Alert not found.' });
    }

    res.status(200).json({ success: true, data: alert });
  } catch (err) {
    next(err);
  }
};

// @desc    Update alert status (Open -> Acknowledged -> Resolved)
// @route   PUT /api/alerts/:id/status
// @access  Private
exports.updateAlertStatus = async (req, res, next) => {
  try {
    const { status, resolutionNotes } = req.body;

    if (!status || !['Open', 'Acknowledged', 'Resolved'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be one of: Open, Acknowledged, Resolved.',
      });
    }

    const alert = await Alert.findById(req.params.id);
    if (!alert) {
      return res.status(404).json({ success: false, message: 'Alert not found.' });
    }

    alert.status = status;
    if (resolutionNotes) alert.resolutionNotes = resolutionNotes;

    if (status === 'Resolved') {
      alert.resolvedAt = new Date();
      alert.resolvedBy = req.user ? req.user._id : null;
    } else {
      alert.resolvedAt = null;
      alert.resolvedBy = null;
    }

    await alert.save();

    // Check if machine has any other active alerts; if none, recover status
    const remainingCritical = await Alert.countDocuments({
      machineId: alert.machineId,
      severity: 'Critical',
      status: { $in: ['Open', 'Acknowledged'] },
    });
    const remainingWarning = await Alert.countDocuments({
      machineId: alert.machineId,
      severity: { $in: ['High', 'Medium'] },
      status: { $in: ['Open', 'Acknowledged'] },
    });

    let newMachineStatus = 'healthy';
    if (remainingCritical > 0) {
      newMachineStatus = 'critical';
    } else if (remainingWarning > 0) {
      newMachineStatus = 'warning';
    }

    await Machine.findOneAndUpdate(
      { machineId: alert.machineId },
      { status: newMachineStatus }
    );

    res.status(200).json({
      success: true,
      message: `Alert marked as ${status}. Machine status updated to ${newMachineStatus}.`,
      data: alert,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Delete alert
// @route   DELETE /api/alerts/:id
// @access  Private (Admin role)
exports.deleteAlert = async (req, res, next) => {
  try {
    const alert = await Alert.findById(req.params.id);
    if (!alert) {
      return res.status(404).json({ success: false, message: 'Alert not found.' });
    }

    await Alert.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Alert deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
};
