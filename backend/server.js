const http = require('http');
const express = require('express');
const app = express();
const socketIO = require('socket.io');
const path = require('path');
const bodyParser = require('body-parser');
const cors = require('cors');
const log = require('./logger');
const config = require('./config');

const {getKey, setKey} = require('./database/Redis');

// Routes
const realTimeRoutes = require('./routes/RealTimeRoutes');
const signUpRoutes = require('./routes/SignupRoutes');
const loginRoutes = require('./routes/LoginRoutes');
const apiRoutes = require('./routes/ApiRoutes');

// 🔴 Redis + Socket.IO Adapter
const Redis = require("ioredis");
const { createAdapter } = require("@socket.io/redis-adapter");

//DB
const { insertQuery } = require('./database/Query');

let pubClient, subClient;

if (config.redisSetup === 'single') {
   pubClient = new Redis(config.redisHost);
   subClient = pubClient.duplicate();
} else if (config.redisSetup === 'cluster') {
   const redisClusterNodes = config.redisClusters;
   pubClient = new Redis.Cluster(redisClusterNodes);
   subClient = pubClient.duplicate();
}

// Optional logging
pubClient.on("ready", () => log.info("Redis Cluster ready (pub)"));
subClient.on("ready", () => log.info("Redis Cluster ready (sub)"));
pubClient.on("error", err => log.error("Redis pub error", err));
subClient.on("error", err => log.error("Redis sub error", err));

// ---------------- Simple Pub/Sub Test ----------------
// const TEST_CHANNEL = "test-channel";

// // Subscriber
// subClient.subscribe(TEST_CHANNEL, (err, count) => {
//   if (err) {
//     log.error("Failed to subscribe:", err);
//     return;
//   }
//   log.info(`✅ Subscribed to ${count} channel(s)`);
// });

// subClient.on("message", (channel, message) => {
//   log.info(`📩 Received message on ${channel}: ${message}`);
// });

// // Publisher: send a test message every 3 seconds
// setInterval(() => {
//   const msg = `Hello at ${new Date().toLocaleTimeString()}`;
//   pubClient.publish(TEST_CHANNEL, msg)
//     .then(() => log.info(`📤 Published message: ${msg}`))
//     .catch(err => log.error("Publish failed:", err));
// }, 3000);


// =========================
// Error Handling
// =========================
process.on('unhandledRejection', (reason, promise) => {
  log.error('Unhandled Promise Rejection:', reason);
  promise.catch(err => log.error(err.stack));
});

// =========================
// Express Middleware
// =========================
app.use(express.static(path.join(__dirname, 'public')));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));


// =========================
// HTTP + Socket.IO
// =========================
const server = http.createServer(app);

const io = socketIO(server, {
});

// 🔥 Attach Redis Adapter
io.adapter(createAdapter(pubClient, subClient));

// =========================
// Socket Routes
// =========================
const clientIO = realTimeRoutes(server, io);

// =========================
// API Routes
// =========================
app.use('/api/login', loginRoutes);
app.use('/api', apiRoutes(clientIO));

// =========================
// Frontend (React build)
// =========================
// app.use(express.static(path.join(__dirname, 'dist/build')));

// app.get('*', (req, res) => {
//   res.sendFile(path.join(__dirname, 'dist/build/index.html'));
// });

// =========================
// Start Server
// =========================
server.listen(3000, "0.0.0.0", () => {
  log.info(`Server listening on port 3000`);
});

// =========================
// Graceful Shutdown
// =========================
process.on("SIGTERM", async () => {
  log.info("🛑 Shutting down...");
  await pubClient.quit();
  await subClient.quit();
  process.exit(0);
});

process.on("SIGINT", async () => {
  log.info("🛑 Shutting down...");
  await pubClient.quit();
  await subClient.quit();
  process.exit(0);
});

// async function runExample() {
//     const collectionName = "products";

//     const newProduct = {
//         name: "Wireless Mouse",
//         price: 599,
//         stock: 150,
//         category: "Electronics",
//         createdAt: new Date()
//     };

//     const result = await insertQuery(collectionName, newProduct);

//     if (result.success) {
//         console.log(`Insert successful! New document ID: ${result.insertedId}`);
//     } else {
//         console.error(`Insert failed: ${result.message}`);
//     }
// }

// // Run the example
// runExample();
// runExample();

// runExample();

// setKey("Tester", {name: "John Does", age: 30}, 10).then(() => log.info("Value set in Redis"));
// getKey("Tester").then(data => log.info(`Retrieved from Redis: ${JSON.stringify(data)}`));

module.exports = { app, server, clientIO };
