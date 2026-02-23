const jwt = require('jsonwebtoken');

const generateAccessToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    issuer: 'appstore-platform',
  });
};

const generateRefreshToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
    issuer: 'appstore-platform',
  });
};

/**
 * Generates a signed launch token for app iframe integration.
 * The external app validates this token to identify the user and their context.
 */
const generateAppLaunchToken = ({ userId, instituteId, organizationId, permissions, appId, settings }) => {
  return jwt.sign(
    { userId, instituteId, organizationId, permissions, appId, settings },
    process.env.JWT_SECRET,
    {
      expiresIn: '1h', // Short-lived for security
      issuer: 'appstore-platform',
      audience: `app:${appId}`,
    }
  );
};

const verifyAccessToken = (token) => {
  return jwt.verify(token, process.env.JWT_SECRET, { issuer: 'appstore-platform' });
};

const verifyRefreshToken = (token) => {
  return jwt.verify(token, process.env.JWT_REFRESH_SECRET, { issuer: 'appstore-platform' });
};

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  generateAppLaunchToken,
  verifyAccessToken,
  verifyRefreshToken,
};
