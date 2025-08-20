const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // File operations
  selectLogFile: () => ipcRenderer.invoke('select-log-file'),
  
  // App info
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
  
  // File watching (will be implemented later)
  startFileWatcher: (filePath) => ipcRenderer.invoke('start-file-watcher', filePath),
  stopFileWatcher: (filePath) => ipcRenderer.invoke('stop-file-watcher', filePath),
  
  // Log events
  onLogUpdate: (callback) => {
    ipcRenderer.on('log-update', callback);
    return () => ipcRenderer.removeListener('log-update', callback);
  },
  
  // Dump events (for Phase 3)
  onDumpReceived: (callback) => {
    ipcRenderer.on('dump-received', callback);
    return () => ipcRenderer.removeListener('dump-received', callback);
  },
  
  // Notifications
  showNotification: (title, message, type) => 
    ipcRenderer.invoke('show-notification', title, message, type),
  
  // Settings
  getSettings: () => ipcRenderer.invoke('get-settings'),
  saveSettings: (settings) => ipcRenderer.invoke('save-settings', settings)
});

console.log('🔗 Preload script loaded - Context bridge established');
