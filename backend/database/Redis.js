// database/Redis.js
const Redis = require('ioredis'); // or require('redis') for node-redis
const config = require('../config');

// Initialize Redis client
const redis = new Redis(config.redisHost);

// Handle connection errors
redis.on('error', (err) => {
  console.error('Redis error:', err);
});

// ------------------- Helper Functions -------------------

/**
 * Get a value by key
 * @param {string} key
 * @returns {Promise<any>} parsed JSON or string
 */
async function getKey(key) {
  const data = await redis.get(key);
  try {
    return JSON.parse(data);
  } catch (err) {
    return data; // return as-is if not JSON
  }
}

/**
 * Set a value by key with optional TTL (seconds)
 * @param {string} key
 * @param {any} value
 * @param {number} ttl Optional, in seconds
 */
async function setKey(key, value, ttl=null) {
  const data = typeof value === 'string' ? value : JSON.stringify(value);
  if (ttl) {
    await redis.set(key, data, 'EX', ttl);
  } else {
    await redis.set(key, data);
  }
}

/**
 * Delete a key
 * @param {string} key
 */
async function deleteKey(key) {
  await redis.del(key);
}

/**
 * Get a hash
 * @param {string} key
 * @returns {Promise<Object>}
 */
async function getHash(key) {
  return await redis.hgetall(key);
}

/**
 * Set a hash field
 * @param {string} key
 * @param {string} field
 * @param {any} value
 */
async function setHashField(key, field, value) {
  const data = typeof value === 'string' ? value : JSON.stringify(value);
  await redis.hset(key, field, data);
}

/**
 * Delete a hash field
 * @param {string} key
 * @param {string} field
 */
async function deleteHashField(key, field) {
  await redis.hdel(key, field);
}

// ------------------- Export -------------------
module.exports = {
  redis,
  getKey,
  setKey,
  deleteKey,
  getHash,
  setHashField,
  deleteHashField,
};
