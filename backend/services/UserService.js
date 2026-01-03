const db = require('../database/NoSqlDB')
const log = require('../logger');
const config = require('../config');
const encryptionUtils = require('../utils/EncryptionUtils');
const {client } = require('../database/NoSqlDB');
const { postEndpoint, getEndpoint } = require('../utils/ApiUtils');



async function getUserData(user_id) {
    let result = { success: false, message: "Error encountered while retrieving user data." };

}

async function getUserAddress(user_id) {
  let result = { success: false, message: "Error encountered while retrieving user address." };
  const userDataResult = await getEndpoint('dropsell_app.api.user.get_user_address', "user_id=" + user_id)

  if(userDataResult.success){
    result.success = true
    result.message = "User Address Found"
    result.address = userDataResult.address
  }

  return result

}


async function getClientParent(user_id) {
  let result = { success: false, message: "Error encountered while retrieving user parent." };
  await client.connect();

  const db = client.db(config.mongoDBConfig.database);
  const userDataCollection = db.collection("dropsell_clients");
  try {
    const userData = await userDataCollection.findOne({client_id: user_id});
    if (userData) {
      result.success = true
      result.message = "User Parent Found"
      result.parent = userData.parent
    }
  } catch (error) {
    log.error(`Error in getting products: ${error.message}`);
    result.success = false
    result.message = "Error encountered while retrieving products."
  } finally {
    return result
  }
}

module.exports = {getUserAddress, getClientParent, getUserData}