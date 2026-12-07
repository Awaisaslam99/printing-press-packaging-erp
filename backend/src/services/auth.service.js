import { UserRepository } from '../repositories/user.repository.js';
import { hashPassword, comparePassword } from '../utils/password.js';
import { generateAccessToken, generateRefreshToken, verifyToken } from '../utils/jwt.js';
import { AuthenticationError, ConflictError, NotFoundError } from '../utils/errors.js';
import logger from '../config/logger.js';

export class AuthService {
  constructor() {
    this.userRepository = new UserRepository();
  }

  async register(email, password, firstName, lastName, phone) {
    try {
      const existingUser = await this.userRepository.findByEmail(email);
      if (existingUser) {
        throw new ConflictError('Email already registered');
      }

      const passwordHash = await hashPassword(password);

      const user = await this.userRepository.create({
        email,
        password_hash: passwordHash,
        first_name: firstName,
        last_name: lastName,
        phone: phone || null,
        role: 'viewer',
        status: 'active'
      });

      logger.info(`User registered: ${email}`);

      return {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        role: user.role
      };
    } catch (error) {
      logger.error('Registration failed:', error);
      throw error;
    }
  }

  async login(email, password) {
    try {
      const user = await this.userRepository.findByEmail(email);
      if (!user) {
        throw new AuthenticationError('Invalid email or password');
      }

      if (user.status !== 'active') {
        throw new AuthenticationError('Account is not active');
      }

      const isPasswordValid = await comparePassword(password, user.password_hash);
      if (!isPasswordValid) {
        throw new AuthenticationError('Invalid email or password');
      }

      this.userRepository.updateLastLogin(user.id);

      const accessToken = generateAccessToken(user.id, user.email, user.role);
      const refreshToken = generateRefreshToken(user.id);

      logger.info(`User logged in: ${email}`);

      return {
        user: {
          id: user.id,
          email: user.email,
          firstName: user.first_name,
          lastName: user.last_name,
          role: user.role
        },
        accessToken,
        refreshToken
      };
    } catch (error) {
      logger.error('Login failed:', error);
      throw error;
    }
  }

  refreshAccessToken(refreshToken) {
    try {
      const decoded = verifyToken(refreshToken);
      const user = this.userRepository.findById(decoded.userId);

      if (!user || user.status !== 'active') {
        throw new AuthenticationError('Invalid refresh token');
      }

      const accessToken = generateAccessToken(user.id, user.email, user.role);
      return { accessToken };
    } catch (error) {
      logger.error('Token refresh failed:', error);
      throw new AuthenticationError('Invalid refresh token');
    }
  }

  changePassword(userId, oldPassword, newPassword) {
    try {
      const user = this.userRepository.findById(userId);
      if (!user) {
        throw new NotFoundError('User');
      }

      const isPasswordValid = comparePassword(oldPassword, user.password_hash);
      if (!isPasswordValid) {
        throw new AuthenticationError('Current password is incorrect');
      }

      const newPasswordHash = hashPassword(newPassword);
      this.userRepository.update(userId, { password_hash: newPasswordHash });

      logger.info(`Password changed for user: ${user.email}`);
      return true;
    } catch (error) {
      logger.error('Password change failed:', error);
      throw error;
    }
  }

  getUserProfile(userId) {
    try {
      const user = this.userRepository.findById(userId);
      if (!user) {
        throw new NotFoundError('User');
      }

      return {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        phone: user.phone,
        role: user.role,
        status: user.status,
        lastLogin: user.last_login,
        createdAt: user.created_at
      };
    } catch (error) {
      logger.error('Failed to get user profile:', error);
      throw error;
    }
  }
}

export default AuthService;
