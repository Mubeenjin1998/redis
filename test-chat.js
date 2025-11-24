const io = require('socket.io-client');

// Test configuration
const SERVER_URL = 'http://localhost:3000'; // Adjust if different port
const TEST_USERS = [
  { id: 'user1', name: 'Alice' },
  { id: 'user2', name: 'Bob' },
  { id: 'user3', name: 'Charlie' }
];

// Mock chat IDs (you need to create these first via API or manually)
const PRIVATE_CHAT_ID = '507f1f77bcf86cd799439011'; // Replace with actual chat ID
const GROUP_CHAT_ID = '507f1f77bcf86cd799439012'; // Replace with actual chat ID

function createSocketClient(user) {
  const socket = io(SERVER_URL, {
    query: { userId: user.id }
  });

  socket.on('connect', () => {
    console.log(`${user.name} connected with socket ID: ${socket.id}`);
  });

  socket.on('disconnect', () => {
    console.log(`${user.name} disconnected`);
  });

  socket.on('message:receive', (data) => {
    console.log(`${user.name} received message:`, data);
  });

  socket.on('message:sent', (data) => {
    console.log(`${user.name} sent message:`, data);
  });

  socket.on('message:error', (error) => {
    console.error(`${user.name} message error:`, error);
  });

  return socket;
}

async function testPrivateChat() {
  console.log('\n=== Testing Private Chat ===');

  const alice = createSocketClient(TEST_USERS[0]);
  const bob = createSocketClient(TEST_USERS[1]);

  // Wait for connections
  await new Promise(resolve => setTimeout(resolve, 1000));

  // Join chat room
  alice.emit('chat:join', { chatId: PRIVATE_CHAT_ID });
  bob.emit('chat:join', { chatId: PRIVATE_CHAT_ID });

  // Send messages
  alice.emit('message:send', {
    chatId: PRIVATE_CHAT_ID,
    senderId: TEST_USERS[0].id,
    content: 'Hello Bob from Alice!'
  });

  setTimeout(() => {
    bob.emit('message:send', {
      chatId: PRIVATE_CHAT_ID,
      senderId: TEST_USERS[1].id,
      content: 'Hi Alice! How are you?'
    });
  }, 500);

  // Wait for messages
  await new Promise(resolve => setTimeout(resolve, 2000));

  alice.disconnect();
  bob.disconnect();
}

async function testGroupChat() {
  console.log('\n=== Testing Group Chat ===');

  const alice = createSocketClient(TEST_USERS[0]);
  const bob = createSocketClient(TEST_USERS[1]);
  const charlie = createSocketClient(TEST_USERS[2]);

  // Wait for connections
  await new Promise(resolve => setTimeout(resolve, 1000));

  // Join group chat
  alice.emit('chat:join', { chatId: GROUP_CHAT_ID });
  bob.emit('chat:join', { chatId: GROUP_CHAT_ID });
  charlie.emit('chat:join', { chatId: GROUP_CHAT_ID });

  // Send messages
  alice.emit('message:send', {
    chatId: GROUP_CHAT_ID,
    senderId: TEST_USERS[0].id,
    content: 'Hello everyone in the group!'
  });

  setTimeout(() => {
    bob.emit('message:send', {
      chatId: GROUP_CHAT_ID,
      senderId: TEST_USERS[1].id,
      content: 'Hi Alice! Nice to meet you all.'
    });
  }, 500);

  setTimeout(() => {
    charlie.emit('message:send', {
      chatId: GROUP_CHAT_ID,
      senderId: TEST_USERS[2].id,
      content: 'Welcome to the group chat!'
    });
  }, 1000);

  // Wait for messages
  await new Promise(resolve => setTimeout(resolve, 3000));

  alice.disconnect();
  bob.disconnect();
  charlie.disconnect();
}

async function runTests() {
  console.log('Starting chat testing...');

  // Make sure to start your server first with: npm run dev

  try {
    await testPrivateChat();
    await testGroupChat();
    console.log('\n=== All tests completed ===');
  } catch (error) {
    console.error('Test error:', error);
  }
}

// Run tests
runTests();
