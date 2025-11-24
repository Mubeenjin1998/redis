const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const chatController = require('../controllers/chatController');

// Get user's chats
router.get('/', auth, chatController.getChats);

// Create new chat
router.post('/', auth, chatController.createChat);

// Get chat details
router.get('/:id', auth, chatController.getChat);

// Add participant to chat
router.post('/:id/participants', auth, chatController.addParticipant);

// Remove participant from chat
router.delete('/:id/participants/:userId', auth, chatController.removeParticipant);

module.exports = router;
