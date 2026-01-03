const log = require('../logger');
const config = require('../config');
const { connect } = require('../database/NoSqlDB');

// Helper to get the database instance
async function getDb() {
    const client = await connect(); // Reuse the single connection
    return client.db(config.mongoDBConfig.database);
}

// Insert a document
async function insertQuery(collectionName, queryObject) {
    let result = { success: false, message: "Error encountered while inserting the document." };

    try {
        const db = await getDb();
        const dbCollection = db.collection(collectionName);

        const insertResult = await dbCollection.insertOne(queryObject);

        if (insertResult.acknowledged) {
            result = {
                success: true,
                message: "Document inserted successfully.",
                insertedId: insertResult.insertedId
            };
        }
    } catch (error) {
        log.error(`InsertQuery Error: ${error.message}`);
        result.message = error.message;
    }

    return result;
}

// Select documents
async function selectQuery(collectionName, filter = {}, options = {}) {
    let result = { success: false, message: "Error encountered while retrieving documents.", data: [] };

    try {
        const db = await getDb();
        const dbCollection = db.collection(collectionName);

        const documents = await dbCollection.find(filter, options).toArray();

        result = {
            success: true,
            message: "Documents retrieved successfully.",
            data: documents
        };
    } catch (error) {
        log.error(`SelectQuery Error: ${error.message}`);
        result.message = error.message;
    }

    return result;
}

// Update documents
async function updateQuery(collectionName, filter, updateObject, options = {}) {
    let result = { success: false, message: "Error encountered while updating the document." };

    try {
        const db = await getDb();
        const dbCollection = db.collection(collectionName);

        const updateResult = await dbCollection.updateMany(filter, { $set: updateObject }, options);

        result = {
            success: true,
            message: `${updateResult.modifiedCount} document(s) updated successfully.`,
            modifiedCount: updateResult.modifiedCount
        };
    } catch (error) {
        log.error(`UpdateQuery Error: ${error.message}`);
        result.message = error.message;
    }

    return result;
}

// Delete documents
async function deleteQuery(collectionName, filter) {
    let result = { success: false, message: "Error encountered while deleting the document(s)." };

    try {
        const db = await getDb();
        const dbCollection = db.collection(collectionName);

        const deleteResult = await dbCollection.deleteMany(filter);

        result = {
            success: true,
            message: `${deleteResult.deletedCount} document(s) deleted successfully.`,
            deletedCount: deleteResult.deletedCount
        };
    } catch (error) {
        log.error(`DeleteQuery Error: ${error.message}`);
        result.message = error.message;
    }

    return result;
}

module.exports = { insertQuery, selectQuery, updateQuery, deleteQuery };
