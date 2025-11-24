const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const redis = require('redis-mock');
const { Server } = require('socket.io');
const { createServer } = require('http');
const socketHandler = require('../src/socket/socketHandler');

let mongoServer;
let redisClient;
let io;
let httpServer;

beforeAll(async () => {
  // Start in-memory MongoDB
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  await mongoose.connect(mongoUri);

  // Use Redis mock
  redisClient = redis.createClient();

  // Create HTTP server for Socket.IO
  httpServer = createServer();
  io = new Server(httpServer);

  // Initialize socket handler
  socketHandler(io);

  // Start server on a test port
  httpServer.listen(3001);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
  redisClient.quit();
  httpServer.close();
});

module.exports = { io, redisClient };
