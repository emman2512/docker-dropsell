const db = require('../database/NoSqlDB')
const log = require('../logger');
const config = require('../config');
const encryptionUtils = require('../utils/EncryptionUtils');
const {client } = require('../database/NoSqlDB');


 async function getImageId(fileId) {
    let result = {success: false, message: "Failed to retrieve product image"}
    if (!fileId) {
        result.message = "file ID is required"
        return result
    }
  
    await client.connect();
    const db = client.db(config.mongoDBConfig.database);
    const uploadFileCollection = db.collection("uploads.files");
  
    const imageFile = await uploadFileCollection.findOne({
      'metadata.fileId': fileId
      })
  
    if (!imageFile) {
      result.message = "Image not found"
      return result
    }
  
    result.success = true
    result.message = "Image Found"
    result.imageId = imageFile._id.toHexString()
  
    return result
  }

module.exports = {getImageId}