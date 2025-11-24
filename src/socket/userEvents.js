const userEvents = (socket, io) => {
  socket.on('user:join', (data) => {
    socket.join(data.userId);
    console.log(`User ${data.userId} joined`);
  });

  socket.on('user:status', (data) => {
    socket.to(data.userId).emit('user:status', data);
  });
};

module.exports = userEvents;
