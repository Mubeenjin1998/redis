const io = require('socket.io-client');
const Message = require('../../src/models/Message');
const Chat = require('../../src/models/Chat');
const User = require('../../src/models/User');

describe('Chat Message Tests', () => {
  let clientSocket1;
  let clientSocket2;
  let testChatId;
  let testUser1;
  let testUser2;

  beforeAll(async () => {
    testUser1 = await User.create({
      username: 'testuser1',
      email: 'test1@example.com',
      password: 'password123'
    });

    testUser2 = await User.create({
      username: 'testuser2',
      email: 'test2@example.com',
      password: 'password123'
    });

    const chat = await Chat.create({
      participants: [testUser1._id, testUser2._id],
      type: 'private',
      createdBy: testUser1._id
    });

    testChatId = chat._id.toString();
  });

  beforeEach((done) => {
    clientSocket1 = io('http://localhost:3001');
    clientSocket2 = io('http://localhost:3001');

    let connected = 0;
    const onConnect = () => {
      connected++;
      if (connected === 2) {
        // Join chat rooms
        clientSocket1.emit('chat:join', { chatId: testChatId });
        clientSocket2.emit('chat:join', { chatId: testChatId });
        done();
      }
    };

    clientSocket1.on('connect', onConnect);
    clientSocket2.on('connect', onConnect);
  });

  afterEach(() => {
    if (clientSocket1.connected) {
      clientSocket1.disconnect();
    }
    if (clientSocket2.connected) {
      clientSocket2.disconnect();
    }
  });

  afterAll(async () => {
    await Message.deleteMany({});
    await Chat.deleteMany({});
    await User.deleteMany({});
  });

  test('should send and receive message between users', (done) => {
    const testMessage = 'Hello from user 1!';

    // Listen for message on client 2
    clientSocket2.on('message:receive', async (data) => {
      expect(data.content).toBe(testMessage);
      expect(data.senderId).toBe(testUser1._id.toString());
      expect(data.chatId).toBe(testChatId);

      // Check if message was saved to database
      const messages = await Message.find({ chatId: testChatId });
      expect(messages.length).toBe(1);
      expect(messages[0].content).toBe(testMessage);

      // Check if chat lastMessage was updated
      const chat = await Chat.findById(testChatId);
      expect(chat.lastMessage.toString()).toBe(messages[0]._id.toString());

      done();
    });

    // Send message from client 1
    clientSocket1.emit('message:send', {
      chatId: testChatId,
      senderId: testUser1._id.toString(),
      content: testMessage
    });
  });

  test('should handle message read status', (done) => {
    const testMessage = 'Message to mark as read';

    // First send a message
    clientSocket1.emit('message:send', {
      chatId: testChatId,
      senderId: testUser1._id.toString(),
      content: testMessage
    });

    clientSocket2.on('message:receive', async (receivedData) => {
      // Mark message as read
      clientSocket2.emit('message:read', {
        messageId: receivedData._id,
        chatId: testChatId,
        userId: testUser2._id.toString()
      });

      // Wait a bit for read update
      setTimeout(async () => {
        const message = await Message.findById(receivedData._id);
        expect(message.readBy.length).toBe(1);
        expect(message.readBy[0].userId.toString()).toBe(testUser2._id.toString());
        done();
      }, 100);
    });
  });

  test('should handle group chat with multiple users', (done) => {
    const testMessage = 'Group message!';

    let receivedCount = 0;

    const checkDone = () => {
      receivedCount++;
      if (receivedCount === 2) { 
        done();
      }
    };

    clientSocket1.on('message:receive', (data) => {
      expect(data.content).toBe(testMessage);
      checkDone();
    });

    clientSocket2.on('message:receive', (data) => {
      expect(data.content).toBe(testMessage);
      checkDone();
    });

    clientSocket1.emit('message:send', {
      chatId: testChatId,
      senderId: testUser1._id.toString(),
      content: testMessage
    });
  });
});
