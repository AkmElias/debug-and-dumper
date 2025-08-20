const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // File operations
  selectLogFile: () => ipcRenderer.invoke('select-log-file'),
  readLogFile: (filePath) => ipcRenderer.invoke('read-log-file', filePath),
  
  // File watching
  watchLogFile: (filePath) => {
    return new Promise((resolve) => {
      ipcRenderer.invoke('watch-log-file', filePath).then(watcherId => {
        // Set up listener for file changes
        const changeListener = (event, data) => {
          if (data.watcherId === watcherId) {
            // Return the content when file changes
            resolve(data.content);
          }
        };
        
        ipcRenderer.on('log-file-changed', changeListener);
        resolve(watcherId);
      });
    });
  },
  stopWatchingLogFile: (watcherId) => ipcRenderer.invoke('stop-watching-log-file', watcherId),
  
  // App info
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
  
  // Log events
  onLogUpdate: (callback) => {
    ipcRenderer.on('log-update', callback);
    return () => ipcRenderer.removeListener('log-update', callback);
  },
  
  // File watching events
  onLogFileChanged: (callback) => {
    ipcRenderer.on('log-file-changed', callback);
    return () => ipcRenderer.removeListener('log-file-changed', callback);
  },
  
  onLogFileError: (callback) => {
    ipcRenderer.on('log-file-error', callback);
    return () => ipcRenderer.removeListener('log-file-error', callback);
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
