const crypto = require('crypto');
const jwt = require('jsonwebtoken')
const config = require("../config")
const { v4: uuidv4 } = require('uuid');

function generateUuid(){
    return uuidv4();
}

function getSha1(text) {
    const sha1Hasher = crypto.createHash('sha1');
    sha1Hasher.update(text);
    return sha1Hasher.digest('hex');
}

function getUserToken(userData) {
    const secretKey = config.tokenKey
    const authToken = jwt.sign(userData, secretKey, { expiresIn: config.tokenDuration });

    return authToken
}

async function verifyToken(token) {

    let decodedData = undefined
    try {
        jwt.verify(token, config.tokenKey, (err, decoded) => {
            if (err) {
                throw new Error("Token Expired")
            } else {
                decodedData = decoded
            }
        })
    } catch (ignored) {
        
    }

    return decodedData
}

async function getTokenValue(token) {
    return await verifyToken(token)
}

module.exports = {getSha1, getUserToken, verifyToken, getTokenValue, generateUuid};
