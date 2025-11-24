import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import SocketContext from '../contexts/SocketContext';
import AuthContext from '../contexts/AuthContext';

const ChatList = ({ onSelectChat }) => {
  const [chats, setChats] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showSearch, setShowSearch] = useState(false);
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [showOnlineUsers, setShowOnlineUsers] = useState(false);
  const { user } = useContext(AuthContext);
  const { isUserOnline, allOnlineUsers } = useContext(SocketContext);

  useEffect(() => {
    fetchChats();
  }, []);

  const fetchChats = () => {
    axios.get('http://localhost:3000/api/chats', {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`
      }
    })
      .then(res => setChats(res.data))
      .catch(err => console.error(err));
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    try {
      const res = await axios.get(`http://localhost:3000/api/users/search?query=${searchQuery}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });
      setSearchResults(res.data.data || []);
    } catch (err) {
      console.error('Search error:', err);
    }
  };

  const createChat = async (userId) => {
    try {
      const res = await axios.post('http://localhost:3000/api/chats', {
        participants: [userId],
        type: 'private'
      }, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });

      // Add new chat to list and select it
      setChats(prev => [res.data, ...prev]);
      onSelectChat(res.data);
      setShowSearch(false);
      setSearchQuery('');
      setSearchResults([]);
    } catch (err) {
      console.error('Create chat error:', err);
    }
  };

  const createGroup = async () => {
    if (!groupName.trim() || selectedUsers.length === 0) return;

    try {
      const res = await axios.post('http://localhost:3000/api/chats', {
        participants: selectedUsers,
        type: 'group',
        name: groupName
      }, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });

      // Add new group to list and select it
      setChats(prev => [res.data, ...prev]);
      onSelectChat(res.data);
      setShowGroupModal(false);
      setGroupName('');
      setSelectedUsers([]);
      setSearchQuery('');
      setSearchResults([]);
    } catch (err) {
      console.error('Create group error:', err);
    }
  };

  return (
    <div className="chat-list">
      <h3>Welcome, {user?.username || 'User'}</h3>

      {!showSearch && !showGroupModal && (
        <div className="chat-options">
          <button onClick={() => setShowSearch(true)} className="new-chat-btn">
            Start New Chat
          </button>
          <button onClick={() => setShowGroupModal(true)} className="new-group-btn">
            Create Group
          </button>
          <button onClick={() => setShowOnlineUsers(!showOnlineUsers)} className="online-users-btn">
            {showOnlineUsers ? 'Hide Online Users' : 'Show Online Users'}
          </button>
        </div>
      )}

      {showOnlineUsers && (
        <div className="online-users-section">
          <h4>Online Users ({allOnlineUsers.length})</h4>
          <ul className="online-users-list">
            {allOnlineUsers.map(onlineUser => (
              <li key={onlineUser._id} onClick={() => createChat(onlineUser._id)}>
                <div className="online-user-item">
                  <strong>{onlineUser.username}</strong>
                  <span className="online-indicator">●</span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {showSearch && (
        <div className="search-section">
          <form onSubmit={handleSearch}>
            <input
              type="text"
              placeholder="Search users..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <button type="submit">Search</button>
            <button type="button" onClick={() => setShowSearch(false)}>Cancel</button>
          </form>

          {searchResults.length > 0 && (
            <ul className="search-results">
              {searchResults.map(user => (
                <li key={user._id} onClick={() => createChat(user._id)}>
                  {user.username}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {showGroupModal && (
        <div className="group-modal">
          <h4>Create New Group</h4>
          <input
            type="text"
            placeholder="Group name"
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
          />
          <div className="user-selection">
            <input
              type="text"
              placeholder="Search users to add..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch(e)}
            />
            {searchResults.length > 0 && (
              <ul className="user-list">
                {searchResults.map(u => (
                  <li key={u._id}>
                    <label>
                      <input
                        type="checkbox"
                        checked={selectedUsers.includes(u._id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedUsers(prev => [...prev, u._id]);
                          } else {
                            setSelectedUsers(prev => prev.filter(id => id !== u._id));
                          }
                        }}
                      />
                      {u.username}
                    </label>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="modal-buttons">
            <button onClick={createGroup} disabled={!groupName.trim() || selectedUsers.length === 0}>
              Create Group
            </button>
            <button onClick={() => {
              setShowGroupModal(false);
              setGroupName('');
              setSelectedUsers([]);
              setSearchQuery('');
              setSearchResults([]);
            }}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {chats.length === 0 && !showSearch && !showGroupModal && (
        <p className="empty-chat-message">You have no chats yet. Click 'Start New Chat' to begin messaging with someone!</p>
      )}

      <ul>
        {chats.map(chat => {
          let displayName;
          let subtitle = '';
          let otherParticipant;
          if (chat.type === 'private') {
            otherParticipant = chat.participants.find(p => p._id !== user._id);
            displayName = otherParticipant ? otherParticipant.username : 'Unknown';
          } else {
            displayName = chat.name || 'Group Chat';
            subtitle = `${chat.participants.length} members`;
          }
          return (
            <li key={chat._id} onClick={() => onSelectChat(chat)}>
              <div className="chat-item">
                <strong>{displayName}</strong>
                {chat.type === 'private' && otherParticipant && isUserOnline(otherParticipant._id) && (
                  <span className="online-indicator">●</span>
                )}
                {subtitle && <small>{subtitle}</small>}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default ChatList;
