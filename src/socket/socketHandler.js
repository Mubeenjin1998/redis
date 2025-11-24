const userEvents = require('./userEvents');
const chatEvents = require('./chatEvents');
const messageEvents = require('./messageEvents');
const typingEvents = require('./typingEvents');
const redisService = require('../services/redisService');

const socketHandler = (io) => {
  io.on('connection', (socket) => {

    const userId = socket.user._id.toString();
    redisService.setUserOnline(userId);

    io.emit('user:online', { userId });
    userEvents(socket, io);
    chatEvents(socket, io);
    messageEvents(socket, io);
    typingEvents(socket, io);

    socket.on('disconnect', () => {
  
      redisService.setUserOffline(userId);

      io.emit('user:offline', { userId });
    });
  });
};

module.exports = socketHandler;
