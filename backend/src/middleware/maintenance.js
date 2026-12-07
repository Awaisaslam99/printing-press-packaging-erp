import { getMaintenanceState } from '../services/maintenance-state.service.js';

export function maintenanceGuard(req, res, next) {
  const state = getMaintenanceState();

  if (!state.locked) {
    return next();
  }

  if (req.path.startsWith('/auth')) {
    return next();
  }

  if (req.path.startsWith('/settings/db')) {
    return next();
  }

  return res.status(503).json({
    success: false,
    message: state.message || 'System is temporarily in maintenance mode. Please try again in a moment.',
    maintenance: state
  });
}
