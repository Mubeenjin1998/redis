import React, { createContext, useState, useEffect, useContext } from 'react';
import { io } from 'socket.io-client';
import axios from 'axios';
import AuthContext from './AuthContext';

const SocketContext = createContext();

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState(new Set());
  const [typingUsers, setTypingUsers] = useState(new Map());
  const [allOnlineUsers, setAllOnlineUsers] = useState([]);
  const { token, user } = useContext(AuthContext);

    useEffect(() => {
      if (token && user) {
        const newSocket = io('http://localhost:3000', {
          auth: { token }
        });
        setSocket(newSocket);

        newSocket.on('user:online', (data) => {
          setOnlineUsers(prev => new Set([...prev, data.userId]));
        });

        newSocket.on('user:offline', (data) => {
          setOnlineUsers(prev => {
            const newSet = new Set(prev);
            newSet.delete(data.userId);
            return newSet;
          });
        });

        newSocket.on('typing:start', (data) => {
          setTypingUsers(prev => {
            const newMap = new Map(prev);
            if (!newMap.has(data.chatId)) {
              newMap.set(data.chatId, new Set());
            }
            newMap.get(data.chatId).add(data.userId);
            return newMap;
          });
        });

        newSocket.on('typing:stop', (data) => {
          setTypingUsers(prev => {
            const newMap = new Map(prev);
            if (newMap.has(data.chatId)) {
              newMap.get(data.chatId).delete(data.userId);
              if (newMap.get(data.chatId).size === 0) {
                newMap.delete(data.chatId);
              }
            }
            return newMap;
          });
        });

        // Fetch all online users on connection
        fetchAllOnlineUsers();

        return () => {
          newSocket.disconnect();
        };
      } else {
        if (socket) {
          socket.disconnect();
          setSocket(null);
        }
      }
    }, [token, user]);

    const fetchAllOnlineUsers = async () => {
      try {
        const res = await axios.get('http://localhost:3000/api/users/online', {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });
        setAllOnlineUsers(res.data.data || []);
      } catch (error) {
        console.error('Error fetching all online users:', error);
      }
    };

    const isUserOnline = (userId) => onlineUsers.has(userId);



    const getTypingUsers = (chatId) => {
      const users = typingUsers.get(chatId);
      return users ? Array.from(users) : [];
    };

    return (
      <SocketContext.Provider value={{
        socket,
        isUserOnline,
        getTypingUsers,
        onlineUsers: Array.from(onlineUsers),
        allOnlineUsers,
        fetchAllOnlineUsers
      }}>
        {children}
      </SocketContext.Provider>
    );
  };

  export default SocketContext;
