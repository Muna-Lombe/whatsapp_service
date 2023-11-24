const { Router } = require('express');
const {Messages} = require('./messages');

const router = Router();

// routes
router.use('/messages', Messages);

module.exports = {router};