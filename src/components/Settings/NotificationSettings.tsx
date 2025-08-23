import React, { useState, useEffect } from 'react';
import { LogFileService } from '../../services/LogFileService';

interface NotificationSettingsProps {
  className?: string;
}

interface NotificationSettings {
  enabled: boolean;
  soundEnabled: boolean;
  levels: string[];
  cooldownMs: number;
}

const NotificationSettings: React.FC<NotificationSettingsProps> = ({ className = '' }) => {
  const [settings, setSettings] = useState<NotificationSettings>({
    enabled: true,
    soundEnabled: true,
    levels: ['ERROR', 'WARNING'],
    cooldownMs: 5000
  });
  const [isLoading, setIsLoading] = useState(true);
  const logFileService = LogFileService.getInstance();

  // Load current settings
  useEffect(() => {
    try {
      const currentSettings = logFileService.getNotificationSettings();
      setSettings(currentSettings);
    } catch (error) {
      console.error('Failed to load notification settings:', error);
    } finally {
      setIsLoading(false);
    }
  }, [logFileService]);

  // Save settings when they change
  const handleSettingChange = (newSettings: Partial<NotificationSettings>) => {
    const updatedSettings = { ...settings, ...newSettings };
    setSettings(updatedSettings);
    logFileService.updateNotificationSettings(updatedSettings);
  };

  // Toggle notification level
  const toggleLevel = (level: string) => {
    const newLevels = settings.levels.includes(level)
      ? settings.levels.filter(l => l !== level)
      : [...settings.levels, level];
    
    handleSettingChange({ levels: newLevels });
  };

  // Test notification
  const testNotification = async () => {
    try {
      const success = await (window as any).electronAPI?.showNotification({
        title: '🧪 Test Notification',
        body: 'This is a test notification from WP Debug & Dumper. If you can see this, notifications are working properly!',
        level: 'WARNING',
        silent: !settings.soundEnabled
      });

      if (!success) {
        alert('Failed to send test notification. Please check your system notification settings.');
      }
    } catch (error) {
      console.error('Test notification failed:', error);
      alert('Failed to send test notification: ' + (error instanceof Error ? error.message : 'Unknown error'));
    }
  };

  if (isLoading) {
    return (
      <div className={`bg-white dark:bg-dark-surface border border-gray-200 dark:border-dark-border rounded-lg p-4 ${className}`}>
        <div className="flex items-center space-x-2">
          <svg className="w-4 h-4 animate-spin text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          <span className="text-sm text-gray-600 dark:text-gray-400">Loading notification settings...</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-white dark:bg-dark-surface border border-gray-200 dark:border-dark-border rounded-lg ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-dark-border">
        <div className="flex items-center space-x-2">
          <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-5 5v-5zM9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100">
            Error Notifications
          </h3>
        </div>
        
        <button
          onClick={testNotification}
          className="btn-secondary text-xs"
          title="Send a test notification"
        >
          🧪 Test
        </button>
      </div>

      {/* Settings */}
      <div className="p-4 space-y-4">
        {/* Enable Notifications */}
        <div className="flex items-center justify-between">
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Enable Notifications
            </label>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Show system notifications when new errors are logged
            </p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={settings.enabled}
              onChange={(e) => handleSettingChange({ enabled: e.target.checked })}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
          </label>
        </div>

        {settings.enabled && (
          <>
            {/* Sound Notifications */}
            <div className="flex items-center justify-between">
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Sound Alerts
                </label>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Play system sounds with notifications
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.soundEnabled}
                  onChange={(e) => handleSettingChange({ soundEnabled: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
              </label>
            </div>

            {/* Notification Levels */}
            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Notification Levels
              </label>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 mb-3">
                Choose which error levels should trigger notifications
              </p>
              <div className="space-y-2">
                {[
                  { level: 'ERROR', label: 'Errors', description: 'PHP errors, fatal errors, etc.', color: 'text-red-600' },
                  { level: 'WARNING', label: 'Warnings', description: 'Deprecated functions, notices', color: 'text-yellow-600' },
                  { level: 'INFO', label: 'Info', description: 'General information messages', color: 'text-blue-600' },
                  { level: 'DEBUG', label: 'Debug', description: 'Debug and development messages', color: 'text-gray-600' }
                ].map(({ level, label, description, color }) => (
                  <div key={level} className="flex items-center space-x-3">
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.levels.includes(level)}
                        onChange={() => toggleLevel(level)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                    </label>
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <span className={`text-sm font-medium ${color} dark:${color.replace('text-', 'text-')}`}>
                          {label}
                        </span>
                        <span className={`px-2 py-1 text-xs font-medium rounded ${
                          level === 'ERROR' ? 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-200' :
                          level === 'WARNING' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-200' :
                          level === 'INFO' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-200' :
                          'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-200'
                        }`}>
                          {level}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Cooldown Setting */}
            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Notification Cooldown
              </label>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 mb-3">
                Minimum time between notifications (to prevent spam)
              </p>
              <select
                value={settings.cooldownMs}
                onChange={(e) => handleSettingChange({ cooldownMs: parseInt(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-dark-bg text-gray-900 dark:text-white"
              >
                <option value={1000}>1 second</option>
                <option value={2000}>2 seconds</option>
                <option value={5000}>5 seconds</option>
                <option value={10000}>10 seconds</option>
                <option value={30000}>30 seconds</option>
                <option value={60000}>1 minute</option>
                <option value={300000}>5 minutes</option>
              </select>
            </div>
          </>
        )}

        {/* Status Info */}
        <div className="bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800 rounded-md p-3">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-blue-800 dark:text-blue-200">
                How Error Notifications Work
              </h3>
              <div className="mt-2 text-sm text-blue-700 dark:text-blue-300">
                <ul className="list-disc list-inside space-y-1 text-xs">
                  <li>Notifications are sent when new errors are detected in watched log files</li>
                  <li>Only the most recent errors trigger notifications to avoid spam</li>
                  <li>Clicking a notification brings the app to focus</li>
                  <li>Different sounds play based on error severity</li>
                  <li>Notifications respect your system's "Do Not Disturb" settings</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotificationSettings;
