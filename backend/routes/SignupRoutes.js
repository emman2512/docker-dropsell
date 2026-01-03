const express = require('express');
const router = express.Router();
const encryptionUtils = require('../utils/EncryptionUtils')
const userUtils = require('../utils/UserUtils')

// router.post('/signup', async (req, res) => {
//     const { username, password } = req.body
//     const encryptedPassword = encryptionUtils.encryptPassword(password)
//     const user = await userUtils.createUser(username, encryptedPassword)
//     res.send(user)
// });

module.exports = router