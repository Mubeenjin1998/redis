import React, { useState, useEffect, useContext, useRef } from 'react';
import axios from 'axios';
import SocketContext from '../contexts/SocketContext';
import AuthContext from '../contexts/AuthContext';

const ChatWindow = ({ chat }) => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [showParticipants, setShowParticipants] = useState(false);
  const [isTyping, setIsTyping] = useState(false);

  const { socket, isUserOnline, getTypingUsers } = useContext(SocketContext);
  const { user } = useContext(AuthContext);
  const typingTimeoutRef = useRef(null);


//============================================


        // socket.on('user:online', (data) => {
        //   console.log('User online======================================');
        //   // setOnlineUsers(prev => new Set([...prev, data.userId]));
        // });

        // socket.on('user:offline', (data) => {
        //   console.log('User offline======================================');
        //   // setOnlineUsers(prev => {
        //   //   const newSet = new Set(prev);
        //   //   newSet.delete(data.userId);
        //   //   return newSet;
        //   // });
        // });

        // socket.on('typing:start', (data) => {
        //   console.log('Typing start event received in ChatWindow=========================', data);
        //   // setTypingUsers(prev => {
        //   //   const newMap = new Map(prev);
        //   //   if (!newMap.has(data.chatId)) {
        //   //     newMap.set(data.chatId, new Set());
        //   //   }
        //   //   newMap.get(data.chatId).add(data.userId);
        //   //   return newMap;
        //   // });
        // });



//============================================

  const getSenderName = (msg) => {
    if (typeof msg.senderId === 'object' && msg.senderId.username) {
      return msg.senderId.username;
    } else {
      const participant = chat?.participants?.find(p => p._id === msg.senderId);
      return participant ? participant.username : 'Unknown';
    }
  };

  const isAdmin = user._id === chat?.createdBy?._id;

  const addParticipant = async (userId) => {
    try {
      const res = await axios.post(`http://localhost:3000/api/chats/${chat._id}/participants`, { userId }, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });
      console.log('Participant added successfully');
      setShowAddModal(false);
      setAddSearchQuery('');
      setAddSearchResults([]);
    } catch (err) {
      console.error('Add participant error:', err);
    }
  };

  const removeParticipant = async (userId) => {
    if (userId === user._id) return; 
    try {
      const res = await axios.delete(`http://localhost:3000/api/chats/${chat._id}/participants/${userId}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });
      console.log('Participant removed successfully');
    } catch (err) {
      console.error('Remove participant error:', err);
    }
  };

  const [addSearchQuery, setAddSearchQuery] = useState('');
  const [addSearchResults, setAddSearchResults] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);

  const handleAddSearch = async (e) => {
    e.preventDefault();
    if (!addSearchQuery.trim()) return;
    try {
      const res = await axios.get(`http://localhost:3000/api/users/search?query=${addSearchQuery}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });
      setAddSearchResults(res.data.data || []);
    } catch (err) {
      console.error('Search error:', err);
    }
  };

  useEffect(() => {
    console.log('ChatWindow props:', chat);
    if (chat && socket) {
      socket.emit('chat:join', { chatId: chat._id });

      fetch(`http://localhost:3000/api/message/${chat._id}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      })
        .then(res => res.json())
        .then(data => setMessages(data))
        .catch(err => console.error('Error fetching messages:', err));

      socket.on('message:receive', (message) => {
        setMessages(prev => [...prev, message]);
      });

      socket.on('message:sent', (message) => {
        setMessages(prev => [...prev, message]);
      });

      return () => {
        socket.off('message:receive');
        socket.off('message:sent');
      };
    }
  }, [chat, socket]);

  const handleInputChange = (e) => {
    setNewMessage(e.target.value);

    if (!isTyping && socket) {
      setIsTyping(true);
      socket.emit('typing:start', { chatId: chat._id, userId: user._id });
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      if (socket) {
        socket.emit('typing:stop', { chatId: chat._id, userId: user._id });
      }
    }, 1000);
  };

  const sendMessage = () => {
    if (newMessage.trim() && socket) {
      const message = {
        chatId: chat._id,
        senderId: user._id,
        content: newMessage,
        timestamp: new Date()
      };
      socket.emit('message:send', message);
      setNewMessage('');
      setIsTyping(false);
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      socket.emit('typing:stop', { chatId: chat._id, userId: user._id });
    }
  };

  return (
    <div className="chat-window">
      <div className="chat-header">
        <h3>{chat?.name || 'Chat'}</h3>
        {chat?.type === 'group' && (
          <button onClick={() => setShowParticipants(!showParticipants)}>
            {showParticipants ? 'Hide' : 'Show'} Participants ({chat.participants.length})
          </button>
        )}
      </div>

      {showParticipants && chat?.type === 'group' && (
        <div className="participants-list">
          <h4>Participants</h4>
          {isAdmin && (
            <button onClick={() => setShowAddModal(true)}>Add Participant</button>
          )}
          <ul>
            {chat.participants.map(participant => (
              <li key={participant._id}>
                {participant.username} {participant._id === chat.createdBy._id && '(Admin)'}
                {isAdmin && participant._id !== user._id && (
                  <button onClick={() => removeParticipant(participant._id)}>Remove</button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {showAddModal && (
        <div className="add-participant-modal">
          <h4>Add Participant</h4>
          <form onSubmit={handleAddSearch}>
            <input
              type="text"
              placeholder="Search users..."
              value={addSearchQuery}
              onChange={(e) => setAddSearchQuery(e.target.value)}
            />
            <button type="submit">Search</button>
          </form>
          {addSearchResults.length > 0 && (
            <ul className="user-list">
              {addSearchResults.map(u => (
                <li key={u._id}>
                  {u.username}
                  <button onClick={() => addParticipant(u._id)}>Add</button>
                </li>
              ))}
            </ul>
          )}
          <button onClick={() => setShowAddModal(false)}>Close</button>
        </div>
      )}

      <div className="messages">
        {messages.map((msg, index) => {
          const isMine = (typeof msg.senderId === 'object' ? msg.senderId._id : msg.senderId) === user._id;
          const senderName = isMine ? 'You' : getSenderName(msg);
          return (
            <div key={msg._id || index} className={isMine ? 'my-message' : 'other-message'}>
              <small>{senderName}</small>
              <p>{msg.content}</p>
            </div>
          );
        })}
        {getTypingUsers(chat._id).length > 0 && (
          <div className="typing-indicator">
            {getTypingUsers(chat._id).map(userId => {
              const participant = chat?.participants?.find(p => p._id === userId);
              return participant ? participant.username : 'Someone';
            }).join(', ')} is typing...
          </div>
        )}
      </div>
      <div className="message-input">
        <input
          type="text"
          value={newMessage}
          onChange={handleInputChange}
          onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
          placeholder="Type a message..."
        />
        <button onClick={sendMessage}>Send</button>
      </div>
    </div>
  );
};

export default ChatWindow;
