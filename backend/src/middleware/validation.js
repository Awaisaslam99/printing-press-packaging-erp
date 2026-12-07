import { ValidationError } from '../utils/errors.js';
import logger from '../config/logger.js';

export function validateRequest(schema) {
  return (req, res, next) => {
    try {
      logger.info('Validating request body:', JSON.stringify(req.body, null, 2));
      const { error, value } = schema.validate(req.body, {
        abortEarly: false,
        stripUnknown: true
      });

      if (error) {
        logger.error('Validation details:', JSON.stringify(error.details, null, 2));
        const errors = error.details.map(detail => ({
          field: detail.path.join('.'),
          message: detail.message
        }));
        throw new ValidationError('Validation failed', errors);
      }

      req.validatedData = value;
      next();
    } catch (err) {
      logger.warn('Validation error:', err.message);
      logger.warn('Validation errors:', err.errors);
      return res.status(err.statusCode || 400).json({
        success: false,
        message: err.message,
        errors: err.errors
      });
    }
  };
}

export function validateParams(schema) {
  return (req, res, next) => {
    try {
      const { error, value } = schema.validate(req.params, {
        abortEarly: false,
        stripUnknown: true
      });

      if (error) {
        const errors = error.details.map(detail => ({
          field: detail.path.join('.'),
          message: detail.message
        }));
        throw new ValidationError('Validation failed', errors);
      }

      req.validatedParams = value;
      next();
    } catch (err) {
      logger.warn('Params validation error:', err.message);
      return res.status(err.statusCode || 400).json({
        success: false,
        message: err.message,
        errors: err.errors
      });
    }
  };
}

export function validateQuery(schema) {
  return (req, res, next) => {
    try {
      const { error, value } = schema.validate(req.query, {
        abortEarly: false,
        stripUnknown: true
      });

      if (error) {
        const errors = error.details.map(detail => ({
          field: detail.path.join('.'),
          message: detail.message
        }));
        throw new ValidationError('Validation failed', errors);
      }

      req.validatedQuery = value;
      next();
    } catch (err) {
      logger.warn('Query validation error:', err.message);
      return res.status(err.statusCode || 400).json({
        success: false,
        message: err.message,
        errors: err.errors
      });
    }
  };
}
