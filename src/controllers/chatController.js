const Chat = require('../models/Chat');
const User = require('../models/User');
const Message = require('../models/Message');

const getChats = async (req, res) => {
  try {
    const userId = req.user.id;

    const chats = await Chat.find({
      participants: userId,
      isActive: true
    })
    .populate('participants', 'username profilePicture')
    .populate('lastMessage')
    .populate('createdBy', 'username')
    .sort({ updatedAt: -1 });

    res.json(chats);
  } catch (error) {
    console.error('Error getting chats:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const createChat = async (req, res) => {
  try {
    const { participants, type, name } = req.body;
    const userId = req.user.id;

    const allParticipants = [...new Set([...participants, userId])];

    const users = await User.find({ _id: { $in: allParticipants } });
    if (users.length !== allParticipants.length) {
      return res.status(400).json({ message: 'Invalid participants' });
    }

    if (type === 'private' && allParticipants.length === 2) {
      const existingChat = await Chat.findOne({
        participants: { $all: allParticipants, $size: 2 },
        type: 'private'
      });

      if (existingChat) {
        return res.json(existingChat);
      }
    }

    const chat = new Chat({
      participants: allParticipants,
      type,
      name: type === 'group' ? name : null,
      createdBy: userId
    });

    await chat.save();

    const populatedChat = await Chat.findById(chat._id)
      .populate('participants', 'username profilePicture')
      .populate('createdBy', 'username');

    res.status(201).json(populatedChat);
  } catch (error) {
    console.error('Error creating chat:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getChat = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const chat = await Chat.findOne({
      _id: id,
      participants: userId,
      isActive: true
    })
    .populate('participants', 'username profilePicture status isOnline lastSeen')
    .populate('lastMessage')
    .populate('createdBy', 'username');

    if (!chat) {
      return res.status(404).json({ message: 'Chat not found' });
    }

    res.json(chat);
  } catch (error) {
    console.error('Error getting chat:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const addParticipant = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.body;
    const currentUserId = req.user.id;

    const chat = await Chat.findOne({
      _id: id,
      participants: currentUserId,
      type: 'group'
    });

    if (!chat) {
      return res.status(404).json({ message: 'Chat not found or not authorized' });
    }

    if (chat.participants.includes(userId)) {
      return res.status(400).json({ message: 'User already in chat' });
    }

    chat.participants.push(userId);
    await chat.save();

    const updatedChat = await Chat.findById(id)
      .populate('participants', 'username profilePicture');

    res.json(updatedChat);
  } catch (error) {
    console.error('Error adding participant:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const removeParticipant = async (req, res) => {
  try {
    const { id, userId } = req.params;
    const currentUserId = req.user.id;

    const chat = await Chat.findOne({
      _id: id,
      participants: currentUserId,
      type: 'group'
    });

    if (!chat) {
      return res.status(404).json({ message: 'Chat not found or not authorized' });
    }

    if (!chat.participants.includes(userId)) {
      return res.status(400).json({ message: 'User not in chat' });
    }

    chat.participants = chat.participants.filter(p => p.toString() !== userId);
    await chat.save();

    const updatedChat = await Chat.findById(id)
      .populate('participants', 'username profilePicture');

    res.json(updatedChat);
  } catch (error) {
    console.error('Error removing participant:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  getChats,
  createChat,
  getChat,
  addParticipant,
  removeParticipant
};
