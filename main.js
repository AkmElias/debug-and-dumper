const { app, BrowserWindow, ipcMain, dialog, Notification, shell } = require('electron');
const path = require('path');
const isDev = process.env.NODE_ENV === 'development';

// Keep a global reference of the window object
let mainWindow;

function createWindow() {
  // Create the browser window
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 600,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
      preload: path.join(__dirname, 'preload.js')
    },
    titleBarStyle: 'hiddenInset',
    show: false // Don't show until ready
  });

  // Load the app
  if (isDev) {
    mainWindow.loadURL('http://localhost:3001');
    // Open DevTools in development
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, 'build/index.html'));
  }

  // Show window when ready to prevent visual flash
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  // Handle window closed
  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// This method will be called when Electron has finished initialization
app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// Quit when all windows are closed, except on macOS
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// Security: Prevent new window creation
app.on('web-contents-created', (event, contents) => {
  contents.on('new-window', (event, navigationUrl) => {
    event.preventDefault();
  });
});

// IPC Handlers for file operations
ipcMain.handle('select-log-file', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [
      { name: 'Log Files', extensions: ['log'] },
      { name: 'Text Files', extensions: ['txt'] },
      { name: 'All Files', extensions: ['*'] }
    ],
    title: 'Select WordPress Debug Log File'
  });
  
  return result.canceled ? null : result.filePaths[0];
});

ipcMain.handle('get-app-version', () => {
  return app.getVersion();
});

// Settings management
ipcMain.handle('get-settings', async () => {
  const { app } = require('electron');
  const fs = require('fs').promises;
  const path = require('path');
  
  try {
    const userDataPath = app.getPath('userData');
    const settingsPath = path.join(userDataPath, 'settings.json');
    const data = await fs.readFile(settingsPath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    // Return default settings if file doesn't exist
    return {
      sites: [],
      theme: 'system',
      autoScroll: true,
      maxLines: 1000
    };
  }
});

ipcMain.handle('save-settings', async (event, settings) => {
  const { app } = require('electron');
  const fs = require('fs').promises;
  const path = require('path');
  
  try {
    const userDataPath = app.getPath('userData');
    const settingsPath = path.join(userDataPath, 'settings.json');
    await fs.writeFile(settingsPath, JSON.stringify(settings, null, 2));
    return true;
  } catch (error) {
    console.error('Failed to save settings:', error);
    return false;
  }
});

// File operations for log watching
ipcMain.handle('read-log-file', async (event, filePath) => {
  const fs = require('fs').promises;
  
  try {
    const content = await fs.readFile(filePath, 'utf8');
    return content;
  } catch (error) {
    console.error('Failed to read log file:', error);
    throw error;
  }
});

// Clear (truncate) log file
ipcMain.handle('clear-log-file', async (event, filePath) => {
  const fs = require('fs').promises;
  
  try {
    await fs.writeFile(filePath, '', 'utf8');
    console.log('Log file cleared:', filePath);
    return true;
  } catch (error) {
    console.error('Failed to clear log file:', error);
    throw error;
  }
});

// File watching with chokidar
const chokidar = require('chokidar');
const activeWatchers = new Map();

ipcMain.handle('watch-log-file', async (event, filePath) => {
  try {
    const watcher = chokidar.watch(filePath, {
      persistent: true,
      usePolling: true,
      interval: 1000
    });

    const watcherId = `${filePath}-${Date.now()}`;
    activeWatchers.set(watcherId, watcher);

    watcher.on('change', async () => {
      try {
        const fs = require('fs').promises;
        const content = await fs.readFile(filePath, 'utf8');
        event.sender.send('log-file-changed', { watcherId, content });
      } catch (error) {
        console.error('Error reading changed file:', error);
      }
    });

    watcher.on('error', (error) => {
      console.error('File watcher error:', error);
      event.sender.send('log-file-error', { watcherId, error: error.message });
    });

    return watcherId;
  } catch (error) {
    console.error('Failed to start watching file:', error);
    throw error;
  }
});

ipcMain.handle('stop-watching-log-file', async (event, watcherId) => {
  try {
    const watcher = activeWatchers.get(watcherId);
    if (watcher) {
      await watcher.close();
      activeWatchers.delete(watcherId);
      return true;
    }
    return false;
  } catch (error) {
    console.error('Failed to stop watching file:', error);
    return false;
  }
});

// Notification system
ipcMain.handle('show-notification', async (event, { title, body, level, silent }) => {
  try {
    // Check if notifications are supported and enabled
    if (!Notification.isSupported()) {
      console.warn('System notifications are not supported');
      return false;
    }

    // Create notification options
    const options = {
      title: title || 'WP Debug & Dumper',
      body: body || 'New log entry detected',
      icon: path.join(__dirname, 'assets', 'icon.png'), // Add app icon if available
      silent: silent || false,
      urgency: getNotificationUrgency(level),
      timeoutType: getNotificationTimeout(level)
    };

    // Show system notification
    const notification = new Notification(options);
    
    // Play system sound based on error level
    if (!silent) {
      playNotificationSound(level);
    }

    // Handle notification click - bring app to focus
    notification.on('click', () => {
      if (mainWindow) {
        if (mainWindow.isMinimized()) {
          mainWindow.restore();
        }
        mainWindow.focus();
        mainWindow.show();
      }
    });

    notification.show();
    return true;
  } catch (error) {
    console.error('Failed to show notification:', error);
    return false;
  }
});

// Get notification urgency based on log level
function getNotificationUrgency(level) {
  switch (level?.toUpperCase()) {
    case 'ERROR':
    case 'FATAL':
      return 'critical';
    case 'WARNING':
      return 'normal';
    default:
      return 'low';
  }
}

// Get notification timeout based on log level
function getNotificationTimeout(level) {
  switch (level?.toUpperCase()) {
    case 'ERROR':
    case 'FATAL':
      return 'never'; // Critical errors stay visible
    case 'WARNING':
      return 'default';
    default:
      return 'default';
  }
}

// Play system sound based on error level
function playNotificationSound(level) {
  if (process.platform === 'darwin') {
    // macOS system sounds
    const { exec } = require('child_process');
    switch (level?.toUpperCase()) {
      case 'ERROR':
      case 'FATAL':
        exec('afplay /System/Library/Sounds/Basso.aiff');
        break;
      case 'WARNING':
        exec('afplay /System/Library/Sounds/Ping.aiff');
        break;
      default:
        exec('afplay /System/Library/Sounds/Purr.aiff');
    }
  } else if (process.platform === 'win32') {
    // Windows system sounds
    const { exec } = require('child_process');
    switch (level?.toUpperCase()) {
      case 'ERROR':
      case 'FATAL':
        exec('powershell -c (New-Object Media.SoundPlayer "C:\\Windows\\Media\\Windows Critical Stop.wav").PlaySync();');
        break;
      case 'WARNING':
        exec('powershell -c (New-Object Media.SoundPlayer "C:\\Windows\\Media\\Windows Notify System Generic.wav").PlaySync();');
        break;
      default:
        exec('powershell -c (New-Object Media.SoundPlayer "C:\\Windows\\Media\\Windows Notify Messaging.wav").PlaySync();');
    }
  } else {
    // Linux - use paplay if available
    const { exec } = require('child_process');
    switch (level?.toUpperCase()) {
      case 'ERROR':
      case 'FATAL':
        exec('paplay /usr/share/sounds/alsa/Front_Left.wav 2>/dev/null || echo "No sound system available"');
        break;
      default:
        exec('paplay /usr/share/sounds/alsa/Side_Left.wav 2>/dev/null || echo "No sound system available"');
    }
  }
}

// Handle app updates and other main process tasks
console.log('🚀 WP Debug & Dumper - Main process started');
