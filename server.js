const dotenv = require('dotenv');
dotenv.config();
const http = require('http');
const socketIo = require('socket.io');
const app = require('./src/app');
const socketHandler = require('./src/socket/socketHandler');
const socketAuth = require('./src/middleware/socketAuth');
const { initializeRedis } = require('./src/services/redisService');
const { connectDB } = require('./src/config/database');
const messageConsumer = require('./src/services/messageConsumer');
const logger = require('./src/utils/logger');

console.log('MONGODB_URI:', process.env.MONGODB_URI);

connectDB();

const PORT = process.env.PORT || 3000;

const server = http.createServer(app);

const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Use socket authentication middleware
io.use(socketAuth);

initializeRedis();
socketHandler(io);

// Start message consumer for Redis Pub/Sub and Streams
messageConsumer.start();


server.listen(PORT, () => {
  logger.info(`Server running on port ${PORT}`);
  logger.info(`Server running on port ${PORT}`);
});


process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  messageConsumer.stop();
  server.close(() => {
    logger.info('Process terminated');
  });
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  messageConsumer.stop();
  server.close(() => {
    logger.info('Process terminated');
  });
});

module.exports = { server, io };
