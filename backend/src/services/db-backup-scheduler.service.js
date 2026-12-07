import fs from 'fs';
import DbBackupService from './db-backup.service.js';
import logger from '../config/logger.js';

let scheduledTimeout = null;

function clearScheduled() {
  if (scheduledTimeout) {
    clearTimeout(scheduledTimeout);
    scheduledTimeout = null;
  }
}

function computeNextRun({ frequency, hour, minute, day_of_week }) {
  const now = new Date();
  const next = new Date(now);
  next.setSeconds(0, 0);
  next.setHours(hour || 0, minute || 0, 0, 0);

  if (frequency === 'weekly') {
    const targetDow = Number.isFinite(day_of_week) ? day_of_week : 0;
    const currentDow = next.getDay();
    let delta = targetDow - currentDow;
    if (delta < 0) delta += 7;
    if (delta === 0 && next <= now) delta = 7;
    next.setDate(next.getDate() + delta);
  } else {
    if (next <= now) {
      next.setDate(next.getDate() + 1);
    }
  }

  return next;
}

async function applyRetention(db, retentionCount) {
  if (!retentionCount || retentionCount <= 0) return;

  const keep = await db.prepare(
    `SELECT id, file_path FROM db_backups WHERE status = 'available' AND kind = 'scheduled' ORDER BY created_at DESC LIMIT ?`
  ).all(retentionCount);

  const keepIds = new Set((keep || []).map((r) => r.id));

  const candidates = await db.prepare(
    `SELECT id, file_path FROM db_backups WHERE status = 'available' AND kind = 'scheduled' ORDER BY created_at DESC`
  ).all();

  for (const row of candidates || []) {
    if (keepIds.has(row.id)) continue;

    try {
      if (row.file_path && fs.existsSync(row.file_path)) {
        fs.rmSync(row.file_path, { force: true });
      }

      await db.prepare(`UPDATE db_backups SET status = 'deleted' WHERE id = ?`).run(row.id);
    } catch (error) {
      logger.warn(`Failed to delete old backup id=${row.id}: ${error.message}`);
    }
  }
}

async function scheduleNext() {
  const service = new DbBackupService();
  const settings = await service.getBackupSettings();

  clearScheduled();

  if (!settings || settings.enabled !== 1) {
    return;
  }

  const nextRun = computeNextRun({
    frequency: settings.frequency,
    hour: settings.hour,
    minute: settings.minute,
    day_of_week: settings.day_of_week
  });

  const delayMs = Math.max(1000, nextRun.getTime() - Date.now());

  await service.db
    .prepare('UPDATE db_backup_settings SET next_run_at = ? WHERE id = 1')
    .run(nextRun.toISOString());

  scheduledTimeout = setTimeout(async () => {
    try {
      const backup = await service.createBackup({ kind: 'scheduled', notes: 'Scheduled backup' });

      await service.db
        .prepare('UPDATE db_backup_settings SET last_run_at = ?, updated_at = CURRENT_TIMESTAMP WHERE id = 1')
        .run(new Date().toISOString());

      await applyRetention(service.db, settings.retention_count);

      logger.info(`Scheduled backup completed: id=${backup?.id}`);
    } catch (error) {
      logger.error('Scheduled backup failed:', error);
    } finally {
      try {
        await scheduleNext();
      } catch (error) {
        logger.error('Failed to reschedule backups:', error);
      }
    }
  }, delayMs);
}

export async function startBackupScheduler() {
  try {
    await scheduleNext();
  } catch (error) {
    logger.error('Backup scheduler failed to start:', error);
  }
}

export async function refreshBackupScheduler() {
  await startBackupScheduler();
}

export function stopBackupScheduler() {
  clearScheduled();
}
