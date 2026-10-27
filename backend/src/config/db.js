const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');

let mongod = null;

const connectDB = async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/predictive_maintenance';

  try {
    // Attempt connecting to the configured MongoDB URI (local or Atlas)
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 2500, // Quick timeout to check availability
    });
    console.log(`[Database] Successfully connected to MongoDB at ${uri}`);
  } catch (err) {
    console.warn(`[Database] Could not connect to primary MongoDB at ${uri}: ${err.message}`);
    console.log('[Database] Initializing embedded in-memory MongoDB instance (zero-config fallback)...');

    try {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      const dbPath = path.resolve(__dirname, '../../data/mongodb');
      fs.mkdirSync(dbPath, { recursive: true });
      mongod = await MongoMemoryServer.create({
        instance: {
          dbPath,
          storageEngine: 'wiredTiger',
          launchTimeout: 60000,
        },
      });
      const memoryUri = mongod.getUri();
      await mongoose.connect(memoryUri);
      console.log(`[Database] Connected to persistent local MongoDB at ${memoryUri}`);
    } catch (memErr) {
      console.error('[Database] Critical: Failed to start embedded MongoDB:', memErr.message);
      process.exit(1);
    }
  }

  mongoose.connection.on('error', (err) => {
    console.error('[Database] MongoDB connection error:', err);
  });

  mongoose.connection.on('disconnected', () => {
    console.log('[Database] MongoDB disconnected');
  });
};

const disconnectDB = async () => {
  try {
    await mongoose.disconnect();
    if (mongod) {
      await mongod.stop();
    }
    console.log('[Database] MongoDB disconnected gracefully');
  } catch (err) {
    console.error('[Database] Error disconnecting DB:', err);
  }
};

module.exports = { connectDB, disconnectDB };
