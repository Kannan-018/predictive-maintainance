require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');

const User = require('../models/User');
const Machine = require('../models/Machine');
const SensorData = require('../models/SensorData');
const Prediction = require('../models/Prediction');
const Alert = require('../models/Alert');

const seedDatabase = async () => {
  try {
    console.log('[Seed] Connecting to database...');
    await connectDB();

    console.log('[Seed] Clearing existing collections...');
    await User.deleteMany({});
    await Machine.deleteMany({});
    await SensorData.deleteMany({});
    await Prediction.deleteMany({});
    await Alert.deleteMany({});

    // 1. Create Demo Users
    console.log('[Seed] Creating demo users...');
    const adminUser = await User.create({
      name: 'Dr. Sarah Connor (Plant Director)',
      email: 'admin@factory.com',
      password: 'Admin@123',
      role: 'admin',
      department: 'Reliability Engineering & Operations',
    });

    const techUser = await User.create({
      name: 'Alex Rivera (Chief Maintenance Specialist)',
      email: 'tech@factory.com',
      password: 'Tech@123',
      role: 'maintenance',
      department: 'Predictive Maintenance Team B',
    });

    console.log('[Seed] Created users:');
    console.log('   Admin: admin@factory.com / Admin@123');
    console.log('   Maintenance: tech@factory.com / Tech@123');

    // 2. Create 5 Realistic Machines
    console.log('[Seed] Creating 5 industrial machines...');
    const machinesData = [
      {
        machineId: 'CNC-MILL-01',
        name: 'Haas VF-4SS 5-Axis High-Speed CNC Machining Center',
        type: 'CNC Milling',
        location: 'Bay 3 - Precision Machining Cell',
        status: 'healthy',
        healthIndex: 96.5,
        currentRulHours: 5200.0,
        manufacturer: 'Haas Automation',
        modelNumber: 'VF-4SS',
        specifications: { ratedRPM: 12000, ratedVoltage: 400, maxSafeTemp: 85, maxVibration: 4.5 },
      },
      {
        machineId: 'TURB-GEN-04',
        name: 'Siemens SGT-400 Industrial Gas Turbine Generator',
        type: 'Turbine Generator',
        location: 'Power Generation Building - Hall 1',
        status: 'warning',
        healthIndex: 58.0,
        currentRulHours: 420.0,
        manufacturer: 'Siemens Energy',
        modelNumber: 'SGT-400',
        specifications: { ratedRPM: 9500, ratedVoltage: 415, maxSafeTemp: 105, maxVibration: 6.0 },
      },
      {
        machineId: 'HYDR-PUMP-02',
        name: 'Bosch Rexroth A4VSO High-Pressure Hydraulic Axial Piston Pump',
        type: 'Hydraulic Pump',
        location: 'Heavy Stamping Press Line #2',
        status: 'critical',
        healthIndex: 22.0,
        currentRulHours: 48.0,
        manufacturer: 'Bosch Rexroth',
        modelNumber: 'A4VSO-250',
        specifications: { ratedRPM: 1800, ratedVoltage: 380, maxSafeTemp: 85, maxVibration: 5.5 },
      },
      {
        machineId: 'ROBOT-ARM-03',
        name: 'KUKA KR QUANTEC 6-Axis Robotic Spot Welding Unit',
        type: 'Robotic Arm',
        location: 'Automated Body Assembly Bay A',
        status: 'healthy',
        healthIndex: 91.5,
        currentRulHours: 4850.0,
        manufacturer: 'KUKA Robotics',
        modelNumber: 'KR-210-R2700',
        specifications: { ratedRPM: 3000, ratedVoltage: 400, maxSafeTemp: 75, maxVibration: 3.5 },
      },
      {
        machineId: 'COMPR-IND-05',
        name: 'Atlas Copco GA 75+ VSD Rotary Screw Air Compressor',
        type: 'Air Compressor',
        location: 'Utility Plant Basement - Compressor Station',
        status: 'warning',
        healthIndex: 52.0,
        currentRulHours: 310.0,
        manufacturer: 'Atlas Copco',
        modelNumber: 'GA-75-PLUS-VSD',
        specifications: { ratedRPM: 3600, ratedVoltage: 400, maxSafeTemp: 95, maxVibration: 6.5 },
      },
    ];

    const machines = await Machine.insertMany(machinesData);
    console.log(`[Seed] Inserted ${machines.length} machines.`);

    // 3. Generate Historical Sensor Data & Predictions
    console.log('[Seed] Generating sensor telemetry time-series and predictions...');
    const now = Date.now();
    const oneHour = 60 * 60 * 1000;

    for (const machine of machines) {
      const readings = [];
      const predictions = [];

      // Generate 24 hourly readings backwards
      for (let i = 24; i >= 0; i--) {
        const pointTime = new Date(now - i * oneHour);
        let temp, vib, press, volt, curr, rpm, opHours;
        let isAnomaly = false;
        let anomalyScore = 0.12;
        let rulHours = machine.currentRulHours + i * 1.5;
        let statusCategory = machine.status.charAt(0).toUpperCase() + machine.status.slice(1);
        let factors = [];
        let recommendedAction = 'Nominal operation.';

        if (machine.machineId === 'CNC-MILL-01') {
          // Healthy: steady nominal readings
          temp = 56.5 + Math.sin(i) * 2.5;
          vib = 1.9 + Math.cos(i) * 0.3;
          press = 5.2 + Math.sin(i * 0.5) * 0.2;
          volt = 401.0 + (Math.random() - 0.5) * 4;
          curr = 17.5 + (Math.random() - 0.5) * 2;
          rpm = 1500 + Math.round((Math.random() - 0.5) * 20);
          opHours = 1200 + (24 - i);
          anomalyScore = 0.11;
          recommendedAction = 'System operating nominally within tight tolerance.';
        } else if (machine.machineId === 'ROBOT-ARM-03') {
          // Healthy: steady nominal readings
          temp = 54.0 + Math.sin(i) * 3;
          vib = 1.6 + Math.cos(i) * 0.2;
          press = 5.0 + (Math.random() - 0.5) * 0.2;
          volt = 399.0 + (Math.random() - 0.5) * 3;
          curr = 16.0 + (Math.random() - 0.5) * 1.5;
          rpm = 1485 + Math.round((Math.random() - 0.5) * 15);
          opHours = 1450 + (24 - i);
          anomalyScore = 0.09;
          recommendedAction = 'All axes kinematic calibration verified.';
        } else if (machine.machineId === 'TURB-GEN-04') {
          // Warning: elevated vibration and temperature
          temp = 78.5 + Math.sin(i) * 3.5;
          vib = 5.1 + Math.cos(i) * 0.6;
          press = 4.6 + (Math.random() - 0.5) * 0.3;
          volt = 393.0 + (Math.random() - 0.5) * 6;
          curr = 24.5 + (Math.random() - 0.5) * 2.5;
          rpm = 1440 + Math.round((Math.random() - 0.5) * 30);
          opHours = 4600 + (24 - i);
          isAnomaly = true;
          anomalyScore = 0.64;
          statusCategory = 'Warning';
          recommendedAction = 'Bearing vibration warning: Inspect turbine shaft alignment and balance.';
          factors = [
            {
              feature: 'vibration',
              value: round(vib),
              baseline_mean: 2.2,
              deviation_score: 3.25,
              severity: 'Moderate',
              explanation: `Vibration amplitude ${round(vib)} mm/s is 3.2x above nominal baseline (2.2 mm/s), indicating mechanical resonance.`,
            },
            {
              feature: 'temperature',
              value: round(temp),
              baseline_mean: 58.0,
              deviation_score: 2.9,
              severity: 'Moderate',
              explanation: `Casing temperature ${round(temp)}°C exceeds warning threshold (75°C).`,
            },
          ];
        } else if (machine.machineId === 'HYDR-PUMP-02') {
          // Critical: severe pressure loss, overheating, huge vibration
          temp = 93.5 + Math.sin(i) * 2.5;
          vib = 7.9 + Math.cos(i) * 0.5;
          press = 3.1 + (Math.random() - 0.5) * 0.3;
          volt = 374.0 + (Math.random() - 0.5) * 5;
          curr = 33.5 + (Math.random() - 0.5) * 3;
          rpm = 1310 + Math.round((Math.random() - 0.5) * 40);
          opHours = 5650 + (24 - i);
          isAnomaly = true;
          anomalyScore = 0.89;
          rulHours = Math.max(10, 48 - (24 - i));
          statusCategory = 'Critical';
          recommendedAction = 'URGENT: Imminent hydraulic cylinder rupture. Isolate power and trigger shutdown.';
          factors = [
            {
              feature: 'vibration',
              value: round(vib),
              baseline_mean: 2.2,
              deviation_score: 5.7,
              severity: 'Critical',
              explanation: `Dangerous vibration level ${round(vib)} mm/s indicates internal piston shoe detachment.`,
            },
            {
              feature: 'temperature',
              value: round(temp),
              baseline_mean: 58.0,
              deviation_score: 4.8,
              severity: 'Critical',
              explanation: `Oil temperature ${round(temp)}°C breached critical safety limit (90°C).`,
            },
            {
              feature: 'pressure',
              value: round(press),
              baseline_mean: 5.2,
              deviation_score: 4.1,
              severity: 'Critical',
              explanation: `Hydraulic discharge pressure dropped to ${round(press)} bar (Standard: 5.2 bar).`,
            },
          ];
        } else if (machine.machineId === 'COMPR-IND-05') {
          // Warning: motor overcurrent and moderate vibration
          temp = 73.0 + Math.sin(i) * 3;
          vib = 4.4 + Math.cos(i) * 0.5;
          press = 4.2 + (Math.random() - 0.5) * 0.4;
          volt = 388.0 + (Math.random() - 0.5) * 4;
          curr = 28.5 + (Math.random() - 0.5) * 2;
          rpm = 1435 + Math.round((Math.random() - 0.5) * 35);
          opHours = 4900 + (24 - i);
          isAnomaly = true;
          anomalyScore = 0.59;
          statusCategory = 'Warning';
          recommendedAction = 'Compressor motor overload: Check inlet air filter and cooling jacket.';
          factors = [
            {
              feature: 'current',
              value: round(curr),
              baseline_mean: 18.0,
              deviation_score: 3.5,
              severity: 'Moderate',
              explanation: `Motor drawing ${round(curr)} A (Nominal: 18.0 A) denoting high mechanical resistance.`,
            },
            {
              feature: 'pressure',
              value: round(press),
              baseline_mean: 5.2,
              deviation_score: 2.5,
              severity: 'Minor',
              explanation: `Pneumatic tank pressure fluctuating at ${round(press)} bar.`,
            },
          ];
        }

        readings.push({
          machineId: machine.machineId,
          temperature: round(temp),
          vibration: round(vib),
          pressure: round(press),
          voltage: round(volt),
          current: round(curr),
          rotational_speed: rpm,
          operating_hours: opHours,
          source: 'automated_seed',
          timestamp: pointTime,
        });

        predictions.push({
          machineId: machine.machineId,
          isAnomaly,
          anomalyStatus: isAnomaly ? 'ANOMALY' : 'NORMAL',
          anomalyScore: round(anomalyScore, 3),
          rulHours: Math.round(rulHours),
          rulDays: round(rulHours / 24, 1),
          healthIndex: machine.healthIndex,
          statusCategory,
          confidence: round(0.89 + (Math.random() * 0.08), 2),
          contributingFactors: factors,
          recommendedAction,
          timestamp: pointTime,
        });
      }

      await SensorData.insertMany(readings);
      await Prediction.insertMany(predictions);
    }

    console.log('[Seed] Inserted 125 sensor time-series records and predictions.');

    // 4. Create Realistic Explainable Alerts
    console.log('[Seed] Generating explainable alerts...');
    const alertsData = [
      {
        machineId: 'HYDR-PUMP-02',
        title: 'Critical Hydraulic Pressure Failure & Extreme Vibration',
        severity: 'Critical',
        status: 'Open',
        reason: 'Hydraulic line pressure dropped to 3.1 bar combined with destructive vibration of 7.9 mm/s. Severe cavitation detected.',
        contributingFactors: [
          { feature: 'vibration', value: 7.9, explanation: 'Destructive mechanical vibration (7.9 mm/s) - bearing failure imminent', severity: 'Critical' },
          { feature: 'temperature', value: 93.5, explanation: 'Oil temperature reached 93.5°C, degrading hydraulic fluid viscosity', severity: 'Critical' },
          { feature: 'pressure', value: 3.1, explanation: 'Hydraulic discharge pressure loss to 3.1 bar (Standard: 5.2 bar)', severity: 'Critical' },
        ],
        metricsSnapshot: {
          temperature: 93.5,
          vibration: 7.9,
          pressure: 3.1,
          voltage: 374,
          current: 33.5,
          rotational_speed: 1310,
          operating_hours: 5650,
          rulHours: 48,
          anomalyScore: 0.89,
        },
        timestamp: new Date(now - 25 * 60 * 1000), // 25 mins ago
      },
      {
        machineId: 'TURB-GEN-04',
        title: 'Elevated Shaft Vibration on Turbine Generator',
        severity: 'High',
        status: 'Acknowledged',
        reason: 'Vibration velocity rose to 5.1 mm/s at 1440 RPM. Maintenance team has scheduled non-destructive acoustic check.',
        contributingFactors: [
          { feature: 'vibration', value: 5.1, explanation: 'Vibration exceeds ISO Class II limit (4.5 mm/s)', severity: 'Moderate' },
          { feature: 'temperature', value: 78.5, explanation: 'Bearing temperature elevated to 78.5°C', severity: 'Moderate' },
        ],
        metricsSnapshot: {
          temperature: 78.5,
          vibration: 5.1,
          pressure: 4.6,
          voltage: 393,
          current: 24.5,
          rotational_speed: 1440,
          operating_hours: 4600,
          rulHours: 420,
          anomalyScore: 0.64,
        },
        timestamp: new Date(now - 140 * 60 * 1000), // 2.3 hrs ago
      },
      {
        machineId: 'COMPR-IND-05',
        title: 'Motor Overcurrent Spike & Pressure Drift',
        severity: 'Medium',
        status: 'Open',
        reason: 'Compressor motor drew 28.5 A under continuous load. Differential pressure filter warning flagged.',
        contributingFactors: [
          { feature: 'current', value: 28.5, explanation: 'Current draw 28.5 A exceeds 26.0 A threshold', severity: 'Moderate' },
          { feature: 'pressure', value: 4.2, explanation: 'Discharge pressure drift down to 4.2 bar', severity: 'Minor' },
        ],
        metricsSnapshot: {
          temperature: 73.0,
          vibration: 4.4,
          pressure: 4.2,
          voltage: 388,
          current: 28.5,
          rotational_speed: 1435,
          operating_hours: 4900,
          rulHours: 310,
          anomalyScore: 0.59,
        },
        timestamp: new Date(now - 320 * 60 * 1000), // 5.3 hrs ago
      },
      {
        machineId: 'CNC-MILL-01',
        title: 'Historical Minor Spindle Thermal Fluctuation (Resolved)',
        severity: 'Low',
        status: 'Resolved',
        reason: 'Spindle cooling coolant flow was temporarily restricted during tool swap. Coolant reservoir refilled by operator.',
        contributingFactors: [
          { feature: 'temperature', value: 71.0, explanation: 'Temporary thermal excursion to 71.0°C resolved', severity: 'Minor' },
        ],
        metricsSnapshot: {
          temperature: 71.0,
          vibration: 2.2,
          pressure: 5.1,
          voltage: 402,
          current: 18.0,
          rotational_speed: 1500,
          operating_hours: 1150,
          rulHours: 5250,
          anomalyScore: 0.28,
        },
        resolvedAt: new Date(now - 18 * 60 * 60 * 1000),
        resolvedBy: techUser._id,
        resolutionNotes: 'Coolant tank replenished and filter flushed. Spindle thermal readings restored to 56°C.',
        timestamp: new Date(now - 22 * 60 * 60 * 1000),
      },
    ];

    await Alert.insertMany(alertsData);
    console.log('[Seed] Inserted realistic explainable alerts.');

    console.log('\n======================================================');
    console.log('✅ DATABASE SEEDING COMPLETED SUCCESSFULLY!');
    console.log('======================================================');
    console.log('Demo Login Credentials:');
    console.log('  Admin User:       admin@factory.com / Admin@123');
    console.log('  Maintenance Tech: tech@factory.com  / Tech@123');
    console.log('======================================================\n');

    process.exit(0);
  } catch (err) {
    console.error('[Seed] Error seeding database:', err);
    process.exit(1);
  }
};

function round(val, decimals = 2) {
  return Number(Math.round(val + 'e' + decimals) + 'e-' + decimals);
}

seedDatabase();
