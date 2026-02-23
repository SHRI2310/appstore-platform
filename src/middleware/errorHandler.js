'use strict';

const logger = require('../utils/logger');

/**
 * Centralized error handling middleware.
 * Catches all errors passed via next(err) and returns consistent JSON responses.
 */
const errorHandler = (err, req, res, next) => {
  // Log error details (stack only in development)
  logger.error('Unhandled error', {
    message: err.message,
    statusCode: err.statusCode,
    path: req.path,
    method: req.method,
    userId: req.user?.id,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
  });

  // ── Sequelize ORM Errors ──────────────────────────────────────────────────
  if (err.name === 'SequelizeValidationError') {
    return res.status(400).json({
      success: false,
      message: 'Validation error',
      errors: err.errors?.map((e) => ({ field: e.path, message: e.message })),
    });
  }

  if (err.name === 'SequelizeUniqueConstraintError') {
    const field = err.errors?.[0]?.path || 'field';
    return res.status(409).json({
      success: false,
      message: `A record with this ${field} already exists`,
    });
  }

  if (err.name === 'SequelizeForeignKeyConstraintError') {
    return res.status(400).json({
      success: false,
      message: 'Referenced resource does not exist',
    });
  }

  if (err.name === 'SequelizeDatabaseError') {
    logger.error('Database error', { detail: err.parent?.detail });
    return res.status(500).json({
      success: false,
      message: 'A database error occurred',
    });
  }

  if (err.name === 'SequelizeConnectionError') {
    return res.status(503).json({
      success: false,
      message: 'Database connection error. Please try again.',
    });
  }

  // ── JWT Errors (should be caught in authenticate, but just in case) ───────
  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({ success: false, message: 'Token has expired' });
  }

  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({ success: false, message: 'Invalid token' });
  }

  // ── Multer File Upload Errors ─────────────────────────────────────────────
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      success: false,
      message: `File too large. Maximum size is ${process.env.MAX_FILE_SIZE / (1024 * 1024) || 5}MB`,
    });
  }

  // ── Application / Business Logic Errors ──────────────────────────────────
  const statusCode = err.statusCode || 500;
  return res.status(statusCode).json({
    success: false,
    message: statusCode === 500 ? 'Internal server error' : err.message,
    ...(process.env.NODE_ENV === 'development' && statusCode === 500 && { stack: err.stack }),
  });
};

module.exports = { errorHandler };
