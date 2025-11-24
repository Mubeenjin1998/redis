import React, { useState } from 'react';
import ChatList from './ChatList';
import ChatWindow from './ChatWindow';

const Chat = () => {
  const [selectedChat, setSelectedChat] = useState(null);

  return (
    <div className="chat-container">
      <ChatList onSelectChat={setSelectedChat} />
      {selectedChat && <ChatWindow chat={selectedChat} />}
    </div>
  );
};

export default Chat;
