const express = require('express');
const router = express.Router();
const encryptionUtils = require('../utils/EncryptionUtils')
const clientUtils = require('../utils/ClientUtils')


router.post('/', async (req, res) => {
    const {username, password} = req.body
    let userValidation = await clientUtils.validateUser(username, password)

    if (!userValidation.success) {
        res.status(401).json(userValidation)
        return
    }

    try {
        // Create a JWT token
        const message = "Welcome back " + userValidation.user.full_name
        const token = encryptionUtils.getUserToken(userValidation.user)
        userValidation.message = message
        userValidation.token = token
        delete userValidation.user
        
        res.status(200).json(userValidation)
    } catch (err) {
        res.status(401).send("Error encountered while login. Please contact support")
    }


})

module.exports = router