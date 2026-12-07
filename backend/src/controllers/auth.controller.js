import { AuthService } from '../services/auth.service.js';
import { handleError } from '../utils/errors.js';
import logger from '../config/logger.js';

let authService = null;

function getAuthService() {
  if (!authService) {
    authService = new AuthService();
  }
  return authService;
}

export async function register(req, res) {
  try {
    const { email, password, first_name, last_name, phone } = req.validatedData;

    const user = await getAuthService().register(email, password, first_name, last_name, phone);

    return res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: user
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function login(req, res) {
  try {
    const { email, password } = req.validatedData;

    const result = await getAuthService().login(email, password);

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      data: result
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export function refreshToken(req, res) {
  try {
    const { refreshToken } = req.validatedData;

    const result = getAuthService().refreshAccessToken(refreshToken);

    return res.status(200).json({
      success: true,
      message: 'Token refreshed successfully',
      data: result
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export function getProfile(req, res) {
  try {
    const userId = req.user.userId;

    const profile = getAuthService().getUserProfile(userId);

    return res.status(200).json({
      success: true,
      message: 'Profile retrieved successfully',
      data: profile
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function changePassword(req, res) {
  try {
    const userId = req.user.userId;
    const { old_password, new_password } = req.validatedData;

    await getAuthService().changePassword(userId, old_password, new_password);

    return res.status(200).json({
      success: true,
      message: 'Password changed successfully'
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export function logout(req, res) {
  try {
    logger.info(`User logged out: ${req.user.email}`);

    return res.status(200).json({
      success: true,
      message: 'Logout successful'
    });
  } catch (error) {
    return handleError(error, res);
  }
}
