import jwt from 'jsonwebtoken';
import { config } from '../config/environment.js';
import logger from '../config/logger.js';

export function generateAccessToken(userId, email, role) {
  try {
    return jwt.sign(
      { userId, email, role },
      config.jwt.secret,
      { expiresIn: config.jwt.expiresIn }
    );
  } catch (error) {
    logger.error('Error generating access token:', error);
    throw error;
  }
}

export function generateRefreshToken(userId) {
  try {
    return jwt.sign(
      { userId },
      config.jwt.secret,
      { expiresIn: config.jwt.refreshExpiresIn }
    );
  } catch (error) {
    logger.error('Error generating refresh token:', error);
    throw error;
  }
}

export function verifyToken(token) {
  try {
    return jwt.verify(token, config.jwt.secret);
  } catch (error) {
    logger.error('Token verification failed:', error.message);
    throw new Error('Invalid or expired token');
  }
}

export function decodeToken(token) {
  try {
    return jwt.decode(token);
  } catch (error) {
    logger.error('Token decode failed:', error);
    return null;
  }
}

export function extractTokenFromHeader(authHeader) {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.substring(7);
}
