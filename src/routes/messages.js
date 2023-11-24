const { Router } = require('express');
const {MessageController} = require('../controllers/MessagesController');
const { verifyToken } = require('../middlewares/Auth');

const router = Router();

router.post('/send-message', verifyToken, MessageController.sendMessage);
router.post('/send-message-template', verifyToken, MessageController.sendMessageTemplate);

module.exports= {router};