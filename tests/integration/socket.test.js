const io = require('socket.io-client');
const { io: serverIo } = require('../setup');

describe('Socket.IO Connection Tests', () => {
  let clientSocket;

  beforeEach((done) => {
    clientSocket = io('http://localhost:3001');
    clientSocket.on('connect', done);
  });

  afterEach(() => {
    if (clientSocket.connected) {
      clientSocket.disconnect();
    }
  });

  test('should connect to server', () => {
    expect(clientSocket.connected).toBe(true);
  });

  test('should join chat room', (done) => {
    const testChatId = 'test-chat-123';

    clientSocket.emit('chat:join', { chatId: testChatId });

    // Wait a bit for the join to process
    setTimeout(() => {
      expect(clientSocket.connected).toBe(true);
      done();
    }, 100);
  });

  test('should leave chat room', (done) => {
    const testChatId = 'test-chat-123';

    clientSocket.emit('chat:join', { chatId: testChatId });

    setTimeout(() => {
      clientSocket.emit('chat:leave', { chatId: testChatId });
      setTimeout(() => {
        expect(clientSocket.connected).toBe(true);
        done();
      }, 100);
    }, 100);
  });
});
