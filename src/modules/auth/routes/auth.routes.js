const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const { validate } = require('../../../middleware/validate');
const { authenticate } = require('../../../middleware/authenticate');
const { loginSchema, registerSchema, refreshTokenSchema } = require('../validators/auth.validators');

router.post('/register', validate(registerSchema), authController.register);
router.post('/login', validate(loginSchema), authController.login);
router.post('/refresh', validate(refreshTokenSchema), authController.refreshToken);
router.get('/me', authenticate, authController.getMe);

module.exports = router;
