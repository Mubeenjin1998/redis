const chatEvents = (socket, io) => {
  socket.on('chat:join', (data) => {
    socket.join(data.chatId);
    console.log(`User joined chat ${data.chatId}`);
  });

  socket.on('chat:leave', (data) => {
    socket.leave(data.chatId);
    console.log(`User left chat ${data.chatId}`);
  });
};

module.exports = chatEvents;
