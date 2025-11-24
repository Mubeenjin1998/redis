const Message = require('../models/Message');
const Chat = require('../models/Chat');
const mongoose = require('mongoose');
const redisService = require('../services/redisService');

const messageEvents = (socket, io) => {
  socket.on('message:send', async (data) => {
    try {
      const chatId = mongoose.Types.ObjectId.isValid(data.chatId)
        ? data.chatId
        : mongoose.Types.ObjectId(data.chatId);
        const messageData = {
        chatId: chatId,
        senderId: data.senderId,
        content: data.content,
        type: data.type || 'text',
        createdAt: new Date()
      };

      await redisService.publishMessage('messages', {
        type: 'new_message',
        chatId: data.chatId,
        message: messageData
      });

      await redisService.addToStream('message_stream', '*', {
        chatId: data.chatId,
        senderId: data.senderId,
        content: data.content,
        type: data.type || 'text'
      });

      const tempMessageId = `temp_${Date.now()}_${Math.random()}`;
      await redisService.cacheMessage(tempMessageId, messageData, 300); 

      socket.emit('message:sent', {
        ...messageData,
        _id: tempMessageId,
        readBy: []
      });

      socket.to(data.chatId).emit('message:receive', {
        ...messageData,
        _id: tempMessageId,
        readBy: []
      });

    } catch (error) {
      console.error('Error sending message:', error);
      socket.emit('message:error', { error: 'Failed to send message' });
    }
  });

  socket.on('message:read', async (data) => {
    try {
      await redisService.publishMessage('messages', {
        type: 'message_read',
        messageId: data.messageId,
        userId: data.userId,
        chatId: data.chatId
      });

      socket.to(data.chatId).emit('message:read', data);
    } catch (error) {
      console.error('Error updating message read status:', error);
    }
  });
};

module.exports = messageEvents;
