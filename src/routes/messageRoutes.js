const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const messageController = require('../controllers/messageController');

// Get messages for a chat
router.get('/:chatId', auth, messageController.getMessages);

// Send message (HTTP fallback, primary via socket)
router.post('/', auth, messageController.sendMessage);

// Mark messages as read
router.put('/read', auth, messageController.markAsRead);

// Delete message
router.delete('/:id', auth, messageController.deleteMessage);

module.exports = router;
