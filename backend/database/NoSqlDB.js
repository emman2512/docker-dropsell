const { MongoClient } = require('mongodb');
const config = require('../config');
const log = require('../logger');

const url = config.mongoDBConfig.url;

const client = new MongoClient(url, { useUnifiedTopology: true });
let connected = false; // Track connection status

async function connect() {
    if (!connected) {
        await client.connect();
        connected = true;
        console.log("MongoDB connected");
    }
    return client;
}

// Graceful shutdown
process.on('SIGINT', async () => {
    if (connected) {
        await client.close();
        console.log("MongoDB connection closed");
    }
    process.exit(0);
});

module.exports = { client, connect };
