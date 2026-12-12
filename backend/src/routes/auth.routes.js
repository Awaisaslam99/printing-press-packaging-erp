import express from 'express';
import rateLimit from 'express-rate-limit';
import * as authController from '../controllers/auth.controller.js';
import { authenticateToken } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validation.js';
import { authSchemas } from '../validators/schemas.js';

const router = express.Router();

// Separate from the app-wide API rate limiter (app.js) - that one is sized
// for general traffic, not for a security-sensitive endpoint. This one
// exists specifically to slow down password-guessing attempts without
// being so strict that a few real mistyped passwords lock someone out.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: 'Too many login attempts. Please wait a few minutes and try again.',
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true
});

router.post('/register', validateRequest(authSchemas.register), authController.register);
router.post('/login', loginLimiter, validateRequest(authSchemas.login), authController.login);
router.post('/refresh', validateRequest(authSchemas.refreshToken), authController.refreshToken);
router.get('/profile', authenticateToken, authController.getProfile);
router.post('/change-password', authenticateToken, authController.changePassword);
router.post('/logout', authenticateToken, authController.logout);

export default router;
