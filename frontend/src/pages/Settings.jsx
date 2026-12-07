import { useEffect, useMemo, useState } from 'react';
import { 
  Settings as SettingsIcon, 
  Database, 
  Download, 
  Upload, 
  AlertTriangle, 
  Shield, 
  RefreshCw, 
  Clock, 
  Activity, 
  Wrench,
  HardDrive,
  Server,
  History,
  Zap,
  FileText,
  CheckCircle,
  XCircle,
  AlertCircle,
  Trash2,
  Settings2,
  BarChart3,
  Calendar,
  Layers,
  RotateCcw
} from 'lucide-react';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import { useAuthStore } from '../store/authStore';
import Modal from '../components/ui/Modal';

const RESET_CONFIRM_TEXT = 'RESET DATABASE';
const RESTORE_CONFIRM_TEXT = 'RESTORE DATABASE';

function formatBytes(bytes) {
  if (bytes === null || bytes === undefined) return '-';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let v = bytes;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

const Settings = () => {
  const { user, getAuthHeader } = useAuthStore();
  const isAdmin = user?.role === 'admin';

  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('info');
  const [activeTab, setActiveTab] = useState('overview');

  const [backups, setBackups] = useState([]);
  const [resetLogs, setResetLogs] = useState([]);
  const [restoreLogs, setRestoreLogs] = useState([]);
  const [backupSettings, setBackupSettings] = useState(null);

  const [dbHealth, setDbHealth] = useState(null);
  const [optimizationLogs, setOptimizationLogs] = useState([]);
  const [optIncludeAnalyze, setOptIncludeAnalyze] = useState(true);

  const [modalStates, setModalStates] = useState({
    isResetModalOpen: false,
    isRestoreModalOpen: false,
    isOptimizeModalOpen: false,
  });

  const [resetStates, setResetStates] = useState({
    resetMode: 'factory',
    resetConfirmText: '',
    resetPassword: '',
  });

  const [restoreStates, setRestoreStates] = useState({
    restoreConfirmText: '',
    restorePassword: '',
    restoreBackupId: '',
    restoreFile: null,
  });

  const canReset = useMemo(() => {
    return (
      isAdmin &&
      resetStates.resetConfirmText === RESET_CONFIRM_TEXT &&
      !!resetStates.resetPassword &&
      (resetStates.resetMode === 'factory' || resetStates.resetMode === 'full')
    );
  }, [isAdmin, resetStates.resetConfirmText, resetStates.resetPassword, resetStates.resetMode]);

  const canRestore = useMemo(() => {
    const hasSource = !!restoreStates.restoreBackupId || !!restoreStates.restoreFile;
    return isAdmin && restoreStates.restoreConfirmText === RESTORE_CONFIRM_TEXT && !!restoreStates.restorePassword && hasSource;
  }, [isAdmin, restoreStates.restoreConfirmText, restoreStates.restorePassword, restoreStates.restoreBackupId, restoreStates.restoreFile]);


  const setApiMessageFromResponse = async (response) => {
    try {
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = await response.json();
        setMessageType('error');
        setMessage(data?.message || 'Request failed');
        return data?.message || 'Request failed';
      }

      const text = await response.text();
      setMessageType('error');
      setMessage(text || 'Request failed');
      return text || 'Request failed';
    } catch (_) {
      setMessageType('error');
      setMessage('Request failed');
      return 'Request failed';
    }
  };

  const loadBackups = async () => {
    const response = await fetch('/api/settings/db/backups?limit=50&offset=0', {
      headers: { ...getAuthHeader() }
    });
    const result = await response.json();
    if (result.success) setBackups(result.data || []);
  };

  const loadResetLogs = async () => {
    const response = await fetch('/api/settings/db/reset/logs?limit=20&offset=0', {
      headers: { ...getAuthHeader() }
    });
    const result = await response.json();
    if (result.success) setResetLogs(result.data || []);
  };

  const loadRestoreLogs = async () => {
    const response = await fetch('/api/settings/db/restore/logs?limit=20&offset=0', {
      headers: { ...getAuthHeader() }
    });
    const result = await response.json();
    if (result.success) setRestoreLogs(result.data || []);
  };

  const loadBackupSettings = async () => {
    const response = await fetch('/api/settings/db/backup-settings', {
      headers: { ...getAuthHeader() }
    });
    const result = await response.json();
    if (result.success) setBackupSettings(result.data);
  };

  const loadDbHealth = async () => {
    const response = await fetch('/api/settings/db/health', {
      headers: { ...getAuthHeader() }
    });
    const result = await response.json();
    if (result.success) setDbHealth(result.data);
  };

  const loadOptimizationLogs = async () => {
    const response = await fetch('/api/settings/db/optimize/logs?limit=20&offset=0', {
      headers: { ...getAuthHeader() }
    });
    const result = await response.json();
    if (result.success) setOptimizationLogs(result.data || []);
  };


  const reloadAll = async () => {
    if (!isAdmin) return;
    await Promise.all([
      loadBackups(),
      loadResetLogs(),
      loadRestoreLogs(),
      loadBackupSettings(),
      loadDbHealth(),
      loadOptimizationLogs()
    ]);
  };

  useEffect(() => {
    reloadAll().catch(() => {});
  }, [isAdmin]);


  const createBackup = async () => {
    setIsLoading(true);
    setMessageType('info');
    setMessage('Creating backup...');

    try {
      const response = await fetch('/api/settings/db/backups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() }
      });

      if (!response.ok) {
        await setApiMessageFromResponse(response);
        return;
      }

      const result = await response.json();
      setMessageType('success');
      setMessage(`Backup created: ${result?.data?.filename || ''}`);
      await loadBackups();
    } catch (error) {
      setMessageType('error');
      setMessage(error.message || 'Failed to create backup');
    } finally {
      setIsLoading(false);
    }
  };

  const downloadBackup = async (backup) => {
    if (!backup?.id) return;
    setIsLoading(true);
    setMessageType('info');
    setMessage('Downloading backup...');

    try {
      const response = await fetch(`/api/settings/db/backups/${backup.id}/download`, {
        headers: { ...getAuthHeader() }
      });

      if (!response.ok) {
        await setApiMessageFromResponse(response);
        return;
      }

      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        await setApiMessageFromResponse(response);
        return;
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = backup.filename || `backup-${backup.id}.db`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);

      setMessageType('success');
      setMessage('Backup download started');
    } catch (error) {
      setMessageType('error');
      setMessage(error.message || 'Download failed (network error)');
    } finally {
      setIsLoading(false);
    }
  };

  const resetDatabase = async () => {
    if (!canReset) return;
    setModalStates(prev => ({ ...prev, isResetModalOpen: true }));
  };

  const performResetDatabase = async () => {
    if (!canReset) return;

    setIsLoading(true);
    setMessageType('info');
    setMessage('Resetting database...');

    try {
      const response = await fetch('/api/settings/db/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify({
          mode: resetStates.resetMode,
          confirmationText: resetStates.resetConfirmText,
          password: resetStates.resetPassword
        })
      });

      if (!response.ok) {
        await setApiMessageFromResponse(response);
        return;
      }

      const result = await response.json();
      setMessageType('success');
      setMessage(`Database reset completed (pre-reset backup id: ${result?.data?.preResetBackupId || '-'})`);

      setResetStates({
        resetMode: 'factory',
        resetConfirmText: '',
        resetPassword: '',
      });
      await reloadAll();
    } catch (error) {
      setMessageType('error');
      setMessage(error.message || 'Reset failed (network error)');
    } finally {
      setIsLoading(false);
    }
  };

  const saveBackupSchedule = async () => {
    if (!backupSettings) return;

    setIsLoading(true);
    setMessageType('info');
    setMessage('Updating schedule...');

    try {
      const response = await fetch('/api/settings/db/backup-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify(backupSettings)
      });

      if (!response.ok) {
        await setApiMessageFromResponse(response);
        return;
      }

      const result = await response.json();
      setBackupSettings(result.data);
      setMessageType('success');
      setMessage('Schedule updated');
    } catch (error) {
      setMessageType('error');
      setMessage(error.message || 'Schedule update failed');
    } finally {
      setIsLoading(false);
    }
  };

  const restoreDatabase = async () => {
    if (!canRestore) return;
    setModalStates(prev => ({ ...prev, isRestoreModalOpen: true }));
  };

  const performRestoreDatabase = async () => {
    if (!canRestore) return;

    setIsLoading(true);
    setMessageType('info');
    setMessage('Restoring database...');

    try {
      const form = new FormData();
      form.append('confirmationText', restoreStates.restoreConfirmText);
      form.append('password', restoreStates.restorePassword);

      if (restoreStates.restoreBackupId) {
        form.append('backupId', restoreStates.restoreBackupId);
      } else if (restoreStates.restoreFile) {
        form.append('file', restoreStates.restoreFile);
      }

      const response = await fetch('/api/settings/db/restore', {
        method: 'POST',
        headers: { ...getAuthHeader() },
        body: form
      });

      if (!response.ok) {
        await setApiMessageFromResponse(response);
        return;
      }

      await response.json();

      setMessageType('success');
      setMessage('Database restored successfully');

      setRestoreStates({
        restoreConfirmText: '',
        restorePassword: '',
        restoreBackupId: '',
        restoreFile: null,
      });
      await reloadAll();
    } catch (error) {
      setMessageType('error');
      setMessage(error.message || 'Restore failed (network error)');
    } finally {
      setIsLoading(false);
    }
  };

  const optimizeDatabase = async () => {
    if (!isAdmin) return;
    setModalStates(prev => ({ ...prev, isOptimizeModalOpen: true }));
  };


  const performOptimizeDatabase = async () => {
    if (!isAdmin) return;

    setIsLoading(true);
    setMessageType('info');
    setMessage('Optimizing database...');

    try {
      const response = await fetch('/api/settings/db/optimize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify({ includeAnalyze: optIncludeAnalyze })
      });

      if (!response.ok) {
        await setApiMessageFromResponse(response);
        return;
      }

      const result = await response.json();
      const before = result?.data?.sizeBeforeBytes;
      const after = result?.data?.sizeAfterBytes;
      const saved = typeof before === 'number' && typeof after === 'number' ? before - after : null;

      setMessageType('success');
      setMessage(`Optimization completed${saved !== null ? ` (saved ${formatBytes(saved)})` : ''}`);
      await Promise.all([loadDbHealth(), loadOptimizationLogs()]);
    } catch (error) {
      setMessageType('error');
      setMessage(error.message || 'Optimization failed (network error)');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      {/* Header */}
      <div className="bg-white dark:bg-slate-800 shadow-sm border-b border-slate-200 dark:border-slate-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-blue-600 rounded-xl shadow-lg">
                <Settings2 className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Settings</h1>
                <p className="text-sm text-slate-600 dark:text-slate-400">System Configuration & Management</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className={`px-3 py-1 rounded-full text-xs font-medium ${
                isAdmin 
                  ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' 
                  : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400'
              }`}>
                {isAdmin ? 'Administrator' : 'User'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Alert Messages */}
      {message && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
          <div className={`p-4 rounded-xl border shadow-sm ${
            messageType === 'success'
              ? 'bg-green-50 border-green-200 text-green-800 dark:bg-green-900/20 dark:border-green-800/30 dark:text-green-400'
              : messageType === 'error'
                ? 'bg-red-50 border-red-200 text-red-800 dark:bg-red-900/20 dark:border-red-800/30 dark:text-red-400'
                : 'bg-blue-50 border-blue-200 text-blue-800 dark:bg-blue-900/20 dark:border-blue-800/30 dark:text-blue-400'
          }`}>
            <div className="flex items-center gap-3">
              {messageType === 'success' && <CheckCircle className="w-5 h-5" />}
              {messageType === 'error' && <XCircle className="w-5 h-5" />}
              {messageType === 'info' && <AlertCircle className="w-5 h-5" />}
              <span className="font-medium">{message}</span>
            </div>
          </div>
        </div>
      )}

      {!isAdmin && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
          <div className="p-6 rounded-xl border bg-amber-50 border-amber-200 text-amber-900 dark:bg-amber-900/20 dark:border-amber-800/30 dark:text-amber-100">
            <div className="flex items-center gap-3">
              <Shield className="w-6 h-6" />
              <div>
                <h3 className="font-semibold">Administrator Access Required</h3>
                <p className="text-sm mt-1 opacity-80">You need administrator privileges to access these settings.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {isAdmin && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
          {/* Tab Navigation */}
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-1">
            <nav className="flex space-x-1">
              {[
                { id: 'overview', label: 'Overview', icon: BarChart3 },
                { id: 'backups', label: 'Backups', icon: HardDrive },
                { id: 'database', label: 'Database', icon: Database },
                { id: 'optimization', label: 'Optimization', icon: Zap },
                { id: 'logs', label: 'Logs', icon: History }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium text-sm transition-all duration-200 ${
                    activeTab === tab.id
                      ? 'bg-blue-600 text-white shadow-md'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  <tab.icon className="w-4 h-4" />
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>

          {/* Tab Content */}
          <div className="mt-8">
            {/* Overview Tab */}
            {activeTab === 'overview' && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                      <Database className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                    </div>
                    <span className="text-2xl font-bold text-slate-900 dark:text-white">{backups.length}</span>
                  </div>
                  <h3 className="font-semibold text-slate-900 dark:text-white">Total Backups</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">Database backup files</p>
                </div>

                <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-lg">
                      <Server className="w-6 h-6 text-green-600 dark:text-green-400" />
                    </div>
                    <span className="text-2xl font-bold text-slate-900 dark:text-white">
                      {dbHealth ? formatBytes(dbHealth?.sizes?.totalBytes) : '-'}
                    </span>
                  </div>
                  <h3 className="font-semibold text-slate-900 dark:text-white">Database Size</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">Current storage usage</p>
                </div>

                <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-3 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
                      <Activity className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                    </div>
                    <span className="text-2xl font-bold text-slate-900 dark:text-white">
                      {dbHealth?.tables?.length || 0}
                    </span>
                  </div>
                  <h3 className="font-semibold text-slate-900 dark:text-white">Active Tables</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">Database tables</p>
                </div>

                <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-3 bg-orange-100 dark:bg-orange-900/30 rounded-lg">
                      <Zap className="w-6 h-6 text-orange-600 dark:text-orange-400" />
                    </div>
                    <span className="text-2xl font-bold text-slate-900 dark:text-white">
                      {optimizationLogs.length}
                    </span>
                  </div>
                  <h3 className="font-semibold text-slate-900 dark:text-white">Optimizations</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">Performance runs</p>
                </div>
              </div>
            )}

            {/* Backups Tab */}
            {activeTab === 'backups' && (
              <div className="space-y-6">
                <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                      <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                        <HardDrive className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                      </div>
                      <div>
                        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Database Backups</h2>
                        <p className="text-sm text-slate-600 dark:text-slate-400">Manage your database backups</p>
                      </div>
                    </div>
                    <Button onClick={createBackup} disabled={isLoading} className="bg-blue-600 hover:bg-blue-700">
                      <Upload className="w-4 h-4 mr-2" />
                      Create Backup
                    </Button>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="min-w-full">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-700">
                          <th className="text-left py-3 px-4 font-medium text-slate-700 dark:text-slate-300">Created</th>
                          <th className="text-left py-3 px-4 font-medium text-slate-700 dark:text-slate-300">Filename</th>
                          <th className="text-left py-3 px-4 font-medium text-slate-700 dark:text-slate-300">Type</th>
                          <th className="text-left py-3 px-4 font-medium text-slate-700 dark:text-slate-300">Size</th>
                          <th className="text-left py-3 px-4 font-medium text-slate-700 dark:text-slate-300">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                        {backups.map((backup) => (
                          <tr key={backup.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50">
                            <td className="py-3 px-4 text-sm text-slate-900 dark:text-slate-100">{backup.created_at}</td>
                            <td className="py-3 px-4 text-sm font-medium text-slate-900 dark:text-slate-100">{backup.filename}</td>
                            <td className="py-3 px-4 text-sm text-slate-600 dark:text-slate-400">{backup.kind}</td>
                            <td className="py-3 px-4 text-sm text-slate-600 dark:text-slate-400">{formatBytes(backup.size_bytes)}</td>
                            <td className="py-3 px-4">
                              <div className="flex gap-2">
                                <Button onClick={() => downloadBackup(backup)} size="sm" variant="secondary">
                                  <Download className="w-4 h-4 mr-1" />
                                  Download
                                </Button>
                                <Button 
                                  onClick={() => {
                                    setRestoreStates(prev => ({ ...prev, restoreBackupId: backup.id, restoreFile: null }));
                                    setModalStates(prev => ({ ...prev, isRestoreModalOpen: true }));
                                  }} 
                                  size="sm" 
                                  variant="primary"
                                  disabled={isLoading}
                                >
                                  <RotateCcw className="w-4 h-4 mr-1" />
                                  Restore
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                        {backups.length === 0 && (
                          <tr>
                            <td colSpan={5} className="py-8 text-center text-slate-500 dark:text-slate-400">
                              No backups found. Create your first backup to get started.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Restore from File Section */}
                <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 border-l-4 border-l-orange-500">
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                      <div className="p-3 bg-orange-100 dark:bg-orange-900/30 rounded-lg">
                        <RotateCcw className="w-6 h-6 text-orange-600 dark:text-orange-400" />
                      </div>
                      <div>
                        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Restore from File</h2>
                        <p className="text-sm text-slate-600 dark:text-slate-400">Upload a backup file to restore your database</p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                        Upload Backup File (.db)
                      </label>
                      <input
                        type="file"
                        accept=".db"
                        className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 dark:file:bg-blue-900/30 dark:file:text-blue-400"
                        disabled={isLoading || !!restoreStates.restoreBackupId}
                        onChange={(e) => {
                          const file = e.target.files?.[0] || null;
                          setRestoreStates(prev => ({ ...prev, restoreFile: file, restoreBackupId: '' }));
                        }}
                      />
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        Select a .db backup file to restore from. This will replace your current database.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                          Confirmation Text
                        </label>
                        <input
                          type="text"
                          className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                          value={restoreStates.restoreConfirmText}
                          onChange={(e) => setRestoreStates(prev => ({ ...prev, restoreConfirmText: e.target.value }))}
                          placeholder={`Type: ${RESTORE_CONFIRM_TEXT}`}
                          disabled={isLoading}
                        />
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          Type exactly: <code className="bg-slate-100 dark:bg-slate-700 px-1 rounded">{RESTORE_CONFIRM_TEXT}</code>
                        </p>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                          Admin Password
                        </label>
                        <input
                          type="password"
                          className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                          value={restoreStates.restorePassword}
                          onChange={(e) => setRestoreStates(prev => ({ ...prev, restorePassword: e.target.value }))}
                          placeholder="Enter your admin password"
                          disabled={isLoading}
                        />
                      </div>
                    </div>

                    <Button
                      onClick={() => setModalStates(prev => ({ ...prev, isRestoreModalOpen: true }))}
                      variant="danger"
                      disabled={!canRestore || isLoading}
                      className="w-full"
                    >
                      <RotateCcw className="w-4 h-4 mr-2" />
                      {isLoading ? 'Restoring...' : 'Restore Database from File'}
                    </Button>

                    <div className="p-4 bg-orange-50 dark:bg-orange-900/20 rounded-lg border border-orange-200 dark:border-orange-800">
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="w-5 h-5 text-orange-600 dark:text-orange-400 mt-0.5 flex-shrink-0" />
                        <div className="text-sm text-orange-800 dark:text-orange-200">
                          <p className="font-semibold mb-1">⚠️ Warning: This action is irreversible!</p>
                          <p>Restoring from a file will completely replace your current database. Make sure you have a backup of your current data before proceeding.</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Database Tab */}
            {activeTab === 'database' && (
              <div className="space-y-6">
                {/* Database Health */}
                <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                      <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-lg">
                        <Database className="w-6 h-6 text-green-600 dark:text-green-400" />
                      </div>
                      <div>
                        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Database Health</h2>
                        <p className="text-sm text-slate-600 dark:text-slate-400">System status and performance metrics</p>
                      </div>
                    </div>
                    <Button onClick={loadDbHealth} variant="secondary" size="sm">
                      <RefreshCw className="w-4 h-4 mr-2" />
                      Refresh
                    </Button>
                  </div>

                  {dbHealth && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
                        <h4 className="font-medium text-slate-900 dark:text-white mb-3">Storage Information</h4>
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="text-slate-600 dark:text-slate-400">Total Size</span>
                            <span className="font-medium text-slate-900 dark:text-white">{formatBytes(dbHealth?.sizes?.totalBytes)}</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span className="text-slate-600 dark:text-slate-400">Database</span>
                            <span className="font-medium text-slate-900 dark:text-white">{formatBytes(dbHealth?.sizes?.databaseBytes)}</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span className="text-slate-600 dark:text-slate-400">WAL File</span>
                            <span className="font-medium text-slate-900 dark:text-white">{formatBytes(dbHealth?.sizes?.walBytes)}</span>
                          </div>
                        </div>
                      </div>

                      <div className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
                        <h4 className="font-medium text-slate-900 dark:text-white mb-3">Table Statistics</h4>
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="text-slate-600 dark:text-slate-400">Total Tables</span>
                            <span className="font-medium text-slate-900 dark:text-white">{dbHealth?.tables?.length || 0}</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span className="text-slate-600 dark:text-slate-400">Empty Tables</span>
                            <span className="font-medium text-slate-900 dark:text-white">{dbHealth?.emptyTables?.length || 0}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Database Reset */}
                <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-red-200 dark:border-red-900 p-6">
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                      <div className="p-3 bg-red-100 dark:bg-red-900/30 rounded-lg">
                        <Trash2 className="w-6 h-6 text-red-600 dark:text-red-400" />
                      </div>
                      <div>
                        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Database Reset</h2>
                        <p className="text-sm text-slate-600 dark:text-slate-400">⚠️ Destructive action - requires confirmation</p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Reset Mode</label>
                      <select
                        className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                        value={resetStates.resetMode}
                        onChange={(e) => setResetStates(prev => ({ ...prev, resetMode: e.target.value }))}
                        disabled={isLoading}
                      >
                        <option value="factory">Factory Reset (preserves core data)</option>
                        <option value="full">Full Reset (complete wipe)</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Input
                        label="Confirmation Text"
                        value={resetStates.resetConfirmText}
                        onChange={(e) => setResetStates(prev => ({ ...prev, resetConfirmText: e.target.value }))}
                        placeholder={`Type: ${RESET_CONFIRM_TEXT}`}
                        helperText={`Type exactly: ${RESET_CONFIRM_TEXT}`}
                        disabled={isLoading}
                      />
                      <Input
                        label="Admin Password"
                        type="password"
                        value={resetStates.resetPassword}
                        onChange={(e) => setResetStates(prev => ({ ...prev, resetPassword: e.target.value }))}
                        placeholder="Enter your password"
                        disabled={isLoading}
                      />
                    </div>

                    <Button 
                      variant="danger" 
                      disabled={!canReset || isLoading} 
                      onClick={resetDatabase} 
                      className="w-full"
                    >
                      {isLoading ? 'Processing...' : 'Reset Database'}
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* Optimization Tab */}
            {activeTab === 'optimization' && (
              <div className="space-y-6">
                <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                      <div className="p-3 bg-orange-100 dark:bg-orange-900/30 rounded-lg">
                        <Zap className="w-6 h-6 text-orange-600 dark:text-orange-400" />
                      </div>
                      <div>
                        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Database Optimization</h2>
                        <p className="text-sm text-slate-600 dark:text-slate-400">Improve database performance and storage efficiency</p>
                      </div>
                    </div>
                    <Button onClick={optimizeDatabase} className="bg-orange-600 hover:bg-orange-700">
                      <Zap className="w-4 h-4 mr-2" />
                      Optimize Database
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
                      <h4 className="font-medium text-slate-900 dark:text-white mb-2">Last Optimization</h4>
                      <p className="text-sm text-slate-600 dark:text-slate-400">
                        {optimizationLogs?.[0]?.completed_at || optimizationLogs?.[0]?.started_at || 'No optimizations yet'}
                      </p>
                    </div>

                    <div className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
                      <h4 className="font-medium text-slate-900 dark:text-white mb-2">Status</h4>
                      <p className="text-sm text-slate-600 dark:text-slate-400">
                        {optimizationLogs?.[0]?.success === 1 ? 'Success' : 
                         optimizationLogs?.[0]?.success === 0 ? 'Failed' : 
                         optimizationLogs?.[0] ? 'Pending' : 'No data'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Logs Tab */}
            {activeTab === 'logs' && (
              <div className="space-y-6">
                {/* Reset Logs */}
                <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                      <div className="p-3 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
                        <History className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                      </div>
                      <div>
                        <h2 className="text-xl font-bold text-slate-900 dark:text-white">System Logs</h2>
                        <p className="text-sm text-slate-600 dark:text-slate-400">Database operations history</p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white mb-4">Database Resets</h3>
                      <div className="overflow-x-auto">
                        <table className="min-w-full">
                          <thead>
                            <tr className="border-b border-slate-200 dark:border-slate-700">
                              <th className="text-left py-2 px-4 text-sm font-medium text-slate-700 dark:text-slate-300">Date</th>
                              <th className="text-left py-2 px-4 text-sm font-medium text-slate-700 dark:text-slate-300">Mode</th>
                              <th className="text-left py-2 px-4 text-sm font-medium text-slate-700 dark:text-slate-300">Admin</th>
                              <th className="text-left py-2 px-4 text-sm font-medium text-slate-700 dark:text-slate-300">Result</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                            {resetLogs.slice(0, 5).map((log) => (
                              <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50">
                                <td className="py-2 px-4 text-sm text-slate-900 dark:text-slate-100">{log.started_at}</td>
                                <td className="py-2 px-4 text-sm text-slate-600 dark:text-slate-400">{log.mode}</td>
                                <td className="py-2 px-4 text-sm text-slate-600 dark:text-slate-400">{log.initiated_by_user_email || '-'}</td>
                                <td className="py-2 px-4">
                                  <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                                    log.success === 1 
                                      ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                                      : log.success === 0
                                        ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                                        : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400'
                                  }`}>
                                    {log.success === 1 ? 'Success' : log.success === 0 ? 'Failed' : 'Pending'}
                                  </span>
                                </td>
                              </tr>
                            ))}
                            {resetLogs.length === 0 && (
                              <tr>
                                <td colSpan={4} className="py-4 text-center text-sm text-slate-500 dark:text-slate-400">
                                  No reset logs found
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white mb-4">Database Restores</h3>
                      <div className="overflow-x-auto">
                        <table className="min-w-full">
                          <thead>
                            <tr className="border-b border-slate-200 dark:border-slate-700">
                              <th className="text-left py-2 px-4 text-sm font-medium text-slate-700 dark:text-slate-300">Date</th>
                              <th className="text-left py-2 px-4 text-sm font-medium text-slate-700 dark:text-slate-300">Backup</th>
                              <th className="text-left py-2 px-4 text-sm font-medium text-slate-700 dark:text-slate-300">Admin</th>
                              <th className="text-left py-2 px-4 text-sm font-medium text-slate-700 dark:text-slate-300">Result</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                            {restoreLogs.slice(0, 5).map((log) => (
                              <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50">
                                <td className="py-2 px-4 text-sm text-slate-900 dark:text-slate-100">{log.started_at}</td>
                                <td className="py-2 px-4 text-sm text-slate-600 dark:text-slate-400">{log.source_filename || log.backup_id || '-'}</td>
                                <td className="py-2 px-4 text-sm text-slate-600 dark:text-slate-400">{log.initiated_by_user_email || '-'}</td>
                                <td className="py-2 px-4">
                                  <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                                    log.success === 1 
                                      ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                                      : log.success === 0
                                        ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                                        : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400'
                                  }`}>
                                    {log.success === 1 ? 'Success' : log.success === 0 ? 'Failed' : 'Pending'}
                                  </span>
                                </td>
                              </tr>
                            ))}
                            {restoreLogs.length === 0 && (
                              <tr>
                                <td colSpan={4} className="py-4 text-center text-sm text-slate-500 dark:text-slate-400">
                                  No restore logs found
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modals */}
      <Modal
        isOpen={modalStates.isResetModalOpen}
        onClose={() => setModalStates(prev => ({ ...prev, isResetModalOpen: false }))}
        title="Confirm Database Reset"
      >
        <div className="space-y-4">
          <div className="text-sm text-slate-700 dark:text-slate-300">
            This will delete data and reset tables. An automatic backup will be created.
          </div>
          <div className="flex gap-3 justify-end">
            <Button variant="secondary" disabled={isLoading} onClick={() => setModalStates(prev => ({ ...prev, isResetModalOpen: false }))}>
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={isLoading || !canReset}
              onClick={performResetDatabase}
            >
              {isLoading ? 'Resetting...' : 'Confirm Reset'}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={modalStates.isRestoreModalOpen}
        onClose={() => setModalStates(prev => ({ ...prev, isRestoreModalOpen: false }))}
        title="Confirm Database Restore"
      >
        <div className="space-y-4">
          <div className="text-sm text-slate-700 dark:text-slate-300">
            This will replace the current database with the selected backup.
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Confirm Text"
              value={restoreStates.restoreConfirmText}
              onChange={(e) => setRestoreStates(prev => ({ ...prev, restoreConfirmText: e.target.value }))}
              placeholder={`Type: ${RESTORE_CONFIRM_TEXT}`}
              helperText={`Type exactly: ${RESTORE_CONFIRM_TEXT}`}
              disabled={isLoading}
            />
            <Input
              label="Admin Password"
              type="password"
              value={restoreStates.restorePassword}
              onChange={(e) => setRestoreStates(prev => ({ ...prev, restorePassword: e.target.value }))}
              placeholder="Enter your password"
              disabled={isLoading}
            />
          </div>
          <div className="flex gap-3 justify-end">
            <Button variant="secondary" disabled={isLoading} onClick={() => setModalStates(prev => ({ ...prev, isRestoreModalOpen: false }))}>
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={isLoading || !canRestore}
              onClick={performRestoreDatabase}
            >
              {isLoading ? 'Restoring...' : 'Confirm Restore'}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={modalStates.isOptimizeModalOpen}
        onClose={() => setModalStates(prev => ({ ...prev, isOptimizeModalOpen: false }))}
        title="Confirm Database Optimization"
      >
        <div className="space-y-4">
          <div className="text-sm text-slate-700 dark:text-slate-300">
            This will optimize the database for better performance and storage efficiency.
          </div>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="includeAnalyze"
              checked={optIncludeAnalyze}
              onChange={(e) => setOptIncludeAnalyze(e.target.checked)}
              className="rounded border-slate-300 dark:border-slate-600"
            />
            <label htmlFor="includeAnalyze" className="text-sm text-slate-700 dark:text-slate-300">
              Include table analysis (slower but more thorough)
            </label>
          </div>
          <div className="flex gap-3 justify-end">
            <Button variant="secondary" disabled={isLoading} onClick={() => setModalStates(prev => ({ ...prev, isOptimizeModalOpen: false }))}>
              Cancel
            </Button>
            <Button
              variant="primary"
              disabled={isLoading}
              onClick={performOptimizeDatabase}
            >
              {isLoading ? 'Optimizing...' : 'Optimize Database'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Settings;
