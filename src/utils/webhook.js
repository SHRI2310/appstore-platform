const crypto = require('crypto');
const axios = require('axios');
const logger = require('./logger');

/**
 * Generates an HMAC-SHA256 signature for webhook payloads.
 */
const generateWebhookSignature = (payload) => {
  const secret = process.env.WEBHOOK_SECRET;
  return crypto
    .createHmac('sha256', secret)
    .update(typeof payload === 'string' ? payload : JSON.stringify(payload))
    .digest('hex');
};

/**
 * Verifies an incoming webhook's HMAC signature.
 */
const verifyWebhookSignature = (payload, signature) => {
  const expectedSignature = generateWebhookSignature(payload);
  const expectedBuffer = Buffer.from(`sha256=${expectedSignature}`);
  const receivedBuffer = Buffer.from(signature);
  // Constant-time comparison to prevent timing attacks
  return expectedBuffer.length === receivedBuffer.length
    && crypto.timingSafeEqual(expectedBuffer, receivedBuffer);
};

/**
 * Dispatches a webhook to the app's configured URL.
 * Returns the HTTP status code and response.
 */
const dispatchWebhook = async (webhookUrl, event, data) => {
  const payload = { event, ...data, timestamp: new Date().toISOString() };
  const signature = generateWebhookSignature(payload);

  try {
    const response = await axios.post(webhookUrl, payload, {
      headers: {
        'Content-Type': 'application/json',
        'X-AppStore-Signature': `sha256=${signature}`,
        'X-AppStore-Event': event,
      },
      timeout: 10000, // 10 second timeout
    });
    return { statusCode: response.status, responseBody: JSON.stringify(response.data) };
  } catch (error) {
    const statusCode = error.response?.status || 0;
    const errorMessage = error.message;
    logger.warn(`Webhook dispatch failed for ${event} to ${webhookUrl}:`, errorMessage);
    return { statusCode, errorMessage };
  }
};

module.exports = { generateWebhookSignature, verifyWebhookSignature, dispatchWebhook };
