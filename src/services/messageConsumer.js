const redisService = require('./redisService');
const Message = require('../models/Message');
const Chat = require('../models/Chat');

class MessageConsumer {
  constructor() {
    this.isRunning = false;
  }

  start() {
    if (this.isRunning) return;

    this.isRunning = true;
    console.log('Starting message consumer...');

    
    this.subscriber = redisService.subscribeToChannel('messages', (message) => {
      this.handleMessage(message);
    });

    
    this.processStreamMessages();

    console.log('Message consumer started');
  }

  stop() {
    if (this.subscriber) {
      this.subscriber.disconnect();
    }
    this.isRunning = false;
    console.log('Message consumer stopped');
  }

  async handleMessage(message) {
    try {
      switch (message.type) {
        case 'new_message':
          await this.processNewMessage(message);
          break;
        case 'message_read':
          await this.processMessageRead(message);
          break;
        default:
          console.log('Unknown message type:', message.type);
      }
    } catch (error) {
      console.error('Error handling message:', error);
    }
  }

  async processNewMessage(messageData) {
    try {
      const { message } = messageData;

      const newMessage = new Message({
        chatId: message.chatId,
        senderId: message.senderId,
        content: message.content,
        type: message.type
      });

      const savedMessage = await newMessage.save();

      
      await Chat.findByIdAndUpdate(message.chatId, { lastMessage: savedMessage._id });

      await redisService.cacheMessage(savedMessage._id.toString(), {
        ...savedMessage.toObject(),
        senderId: savedMessage.senderId 
      });

      console.log('Message saved to database:', savedMessage._id);
    } catch (error) {
      console.error('Error processing new message:', error);
    }
  }

  async processMessageRead(messageData) {
    try {
      const { messageId, userId } = messageData;

      await Message.findByIdAndUpdate(messageId, {
        $push: {
          readBy: {
            userId,
            readAt: new Date()
          }
        }
      });

      console.log('Message read status updated:', messageId);
    } catch (error) {
      console.error('Error processing message read:', error);
    }
  }

  async processStreamMessages() {
   
    console.log('Stream processing disabled - using Pub/Sub only');
  }
}

module.exports = new MessageConsumer();
