const redisService = require('../services/redisService');

const typingEvents = (socket, io) => {
  socket.on('typing:start', async (data) => {
    console.log("Typing start event received===================", data);
    await redisService.setTypingStatus(data.userId, data.chatId, true);
    socket.to(data.chatId).emit('typing:start', data);
  });

  socket.on('typing:stop', async (data) => {
    await redisService.setTypingStatus(data.userId, data.chatId, false);
    socket.to(data.chatId).emit('typing:stop', data);
  });
};

module.exports = typingEvents;
