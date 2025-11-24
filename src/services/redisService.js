const redisClient = require('../config/redis');

const initializeRedis = async () => {
  try {
    await redisClient.ping();
    console.log('Redis initialized successfully');
  } catch (error) {
    console.error('Redis initialization failed:', error);
  }
};

const setUserOnline = async (userId) => {
  try {
    await redisClient.set(`user:online:${userId}`, 'true', 'EX', 3600); // 1 hour
  } catch (error) {
    console.error('Error setting user online:', error);
  }
};

const setUserOffline = async (userId) => {
  try {
    await redisClient.del(`user:online:${userId}`);
  } catch (error) {
    console.error('Error setting user offline:', error);
  }
};

const isUserOnline = async (userId) => {
  try {
    const result = await redisClient.get(`user:online:${userId}`);
    return result === 'true';
  } catch (error) {
    console.error('Error checking user online status:', error);
    return false;
  }
};

const getAllOnlineUsers = async () => {
  try {
    const keys = await redisClient.keys('user:online:*');
    const userIds = keys.map(key => key.replace('user:online:', ''));
    return userIds;
  } catch (error) {
    console.error('Error getting all online users:', error);
    return [];
  }
};

const setTypingStatus = async (userId, chatId, isTyping) => {
  const key = `typing:${chatId}:${userId}`;
  console.log('Setting typing status in Redis: =================================', { userId, chatId, isTyping });

  try {
    if (isTyping) {
      await redisClient.set(key, 'true', 'EX', 10);

      const value = await redisClient.get(key);
      console.log(`✅ Redis SET success: ${key} = ${value}`);

    } else {
      await redisClient.del(key);

      const exists = await redisClient.exists(key);
      console.log(`🗑️ Redis DEL ${key} | Exists after delete: ${exists === 1 ? 'Yes' : 'No'}`);
    }
  } catch (error) {
    console.error('❌ Error setting typing status in Redis:', error);
  }
};


const getTypingUsers = async (chatId) => {
  try {
    const keys = await redisClient.keys(`typing:${chatId}:*`);
    const userIds = keys.map(key => key.replace(`typing:${chatId}:`, ''));
    return userIds;
  } catch (error) {
    console.error('Error getting typing users:', error);
    return [];
  }
};

// Redis Pub/Sub functions
const publishMessage = async (channel, message) => {
  try {
    await redisClient.publish(channel, JSON.stringify(message));
  } catch (error) {
    console.error('Error publishing message:', error);
  }
};

const subscribeToChannel = (channel, callback) => {
  const subscriber = redisClient.duplicate();
  subscriber.connect();

  subscriber.subscribe(channel, (message) => {
    try {
      const parsedMessage = JSON.parse(message);
      callback(parsedMessage);
    } catch (error) {
      console.error('Error parsing message:', error);
    }
  });

  return subscriber;
};

// Redis Streams functions
const addToStream = async (streamKey, messageId, message) => {
  try {
    await redisClient.xAdd(streamKey, messageId, message);
  } catch (error) {
    console.error('Error adding to stream:', error);
  }
};

const readFromStream = async (streamKey, consumerGroup, consumerName, count = 10) => {
  try {
    // Create consumer group if it doesn't exist
    try {
      await redisClient.xGroupCreate(streamKey, consumerGroup, '0', { MKSTREAM: true });
    } catch (error) {
      // Consumer group already exists
    }

    const result = await redisClient.xReadGroup(
      consumerGroup,
      consumerName,
      { [streamKey]: '>' },
      { COUNT: count }
    );

    return result;
  } catch (error) {
    console.error('Error reading from stream:', error);
    return null;
  }
};

const acknowledgeMessage = async (streamKey, consumerGroup, messageIds) => {
  try {
    await redisClient.xAck(streamKey, consumerGroup, messageIds);
  } catch (error) {
    console.error('Error acknowledging message:', error);
  }
};

// Message caching functions
const cacheMessage = async (messageId, message, ttl = 3600) => {
  try {
    await redisClient.set(`message:${messageId}`, JSON.stringify(message), { EX: ttl });
  } catch (error) {
    console.error('Error caching message:', error);
  }
};

const getCachedMessage = async (messageId) => {
  try {
    const cached = await redisClient.get(`message:${messageId}`);
    return cached ? JSON.parse(cached) : null;
  } catch (error) {
    console.error('Error getting cached message:', error);
    return null;
  }
};

const cacheChatMessages = async (chatId, messages, ttl = 1800) => {
  try {
    await redisClient.set(`chat:messages:${chatId}`, JSON.stringify(messages), { EX: ttl });
  } catch (error) {
    console.error('Error caching chat messages:', error);
  }
};

const getCachedChatMessages = async (chatId) => {
  try {
    const cached = await redisClient.get(`chat:messages:${chatId}`);
    return cached ? JSON.parse(cached) : null;
  } catch (error) {
    console.error('Error getting cached chat messages:', error);
    return null;
  }
};

module.exports = {
  initializeRedis,
  setUserOnline,
  setUserOffline,
  isUserOnline,
  getAllOnlineUsers,
  setTypingStatus,
  getTypingUsers,
  publishMessage,
  subscribeToChannel,
  addToStream,
  readFromStream,
  acknowledgeMessage,
  cacheMessage,
  getCachedMessage,
  cacheChatMessages,
  getCachedChatMessages
};
