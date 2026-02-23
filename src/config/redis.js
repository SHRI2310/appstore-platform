const { createClient } = require('redis');
const logger = require('../utils/logger');

let redisClient = null;
let redisAvailable = false;

const initRedis = async () => {
  if (redisClient) return;

  redisClient = createClient({ url: process.env.REDIS_URL || 'redis://localhost:6379' });

  redisClient.on('error', () => { redisAvailable = false; });
  redisClient.on('connect', () => {
    redisAvailable = true;
    logger.info('Redis connected');
  });

  try {
    await redisClient.connect();
    redisAvailable = true;
  } catch {
    redisAvailable = false;
    logger.warn('Redis unavailable — running without cache. App works normally.');
  }
};

initRedis();

const cacheGet = async (key) => {
  if (!redisAvailable || !redisClient?.isOpen) return null;
  try {
    const data = await redisClient.get(key);
    return data ? JSON.parse(data) : null;
  } catch { return null; }
};

const cacheSet = async (key, value, ttlSeconds = 300) => {
  if (!redisAvailable || !redisClient?.isOpen) return;
  try {
    await redisClient.setEx(key, ttlSeconds, JSON.stringify(value));
  } catch {}
};

const cacheDel = async (key) => {
  if (!redisAvailable || !redisClient?.isOpen) return;
  try { await redisClient.del(key); } catch {}
};

const cacheDelPattern = async (pattern) => {
  if (!redisAvailable || !redisClient?.isOpen) return;
  try {
    const keys = await redisClient.keys(pattern);
    if (keys.length > 0) await redisClient.del(keys);
  } catch {}
};

module.exports = { cacheGet, cacheSet, cacheDel, cacheDelPattern };