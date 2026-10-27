require('dotenv').config();
const app = require('./app');
const { connectDB } = require('./config/db');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // Connect to MongoDB (with zero-config in-memory fallback if needed)
    await connectDB();

    const server = app.listen(PORT, () => {
      console.log(`=======================================================`);
      console.log(`🚀 Predictive Maintenance Backend is running on port ${PORT}`);
      console.log(`📡 REST API Base: http://localhost:${PORT}/api`);
      console.log(`🏥 Health Check:  http://localhost:${PORT}/api/health`);
      console.log(`=======================================================`);
    });

    // Graceful shutdown handling
    const shutdown = () => {
      console.log('\n[Server] Shutting down gracefully...');
      server.close(() => {
        console.log('[Server] HTTP server closed.');
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('[Server] Critical failure starting server:', err);
    process.exit(1);
  }
};

startServer();
