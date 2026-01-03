const {client } = require('../database/NoSqlDB');
const encryptionUtils = require('./EncryptionUtils')
const log = require('../logger');
const config = require('../config');

async function getUserID(username) {

    await client.connect();
    const db = client.db(config.mongoDBConfig.database);
    const userDataCollection = db.collection("distributor_users");
    try {
        const userData = await userDataCollection.findOne({username: username});
        if (userData) {
            return userData.user_id;
        }
        log.error(`Failed to get User ID for username: ${username}`)
        return null
    } catch (error) {
        log.error(`Error encountered while getting username for: ${username}`)
        return null
    } 

}


async function checkAuthentication(req) {
    let response = {success:false, message:"Not authenticated"}
    const token = req.header('Authorization');

    if (!token || !token.startsWith('Bearer ')) {
        response.message = "Invalid token format"
        return response
    }

    const tokenValue = token.split(' ')[1];

    let verified = false;
    let tokenData
    try {
        tokenData = await encryptionUtils.verifyToken(tokenValue)
        if (tokenData) {
            verified = true;
        }
    } catch (err) {
        response.message = err.message
        verified = false;
    }

    if (verified) {
        response.success = true
        response.message = "Authenticated"
        return response
    } else {
        return response
    }
}

async function isAuthenticated(req) {
    let authenticated
    try {
        authenticated = checkAuthentication(req)
    } catch (err) {
        return {success:false, message: err.message}
    }

    return authenticated
}

async function getTokenFromRequest(req) {
    const token = req.header('Authorization');

    return token.split(' ')[1];
}

module.exports = {getUserID, checkAuthentication, isAuthenticated, getTokenFromRequest}