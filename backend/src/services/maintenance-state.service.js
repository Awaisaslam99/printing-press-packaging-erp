const state = {
  locked: false,
  message: null,
  lockedAt: null,
  lockedByUserId: null,
  lockedByUserEmail: null
};

export function getMaintenanceState() {
  return { ...state };
}

export function lockMaintenance({ message, userId, userEmail } = {}) {
  state.locked = true;
  state.message = message || 'System is in maintenance mode.';
  state.lockedAt = new Date().toISOString();
  state.lockedByUserId = userId ?? null;
  state.lockedByUserEmail = userEmail ?? null;
}

export function unlockMaintenance() {
  state.locked = false;
  state.message = null;
  state.lockedAt = null;
  state.lockedByUserId = null;
  state.lockedByUserEmail = null;
}
