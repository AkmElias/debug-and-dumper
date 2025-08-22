const { app, BrowserWindow, ipcMain, dialog } = require('electron');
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

// Handle app updates and other main process tasks
console.log('🚀 WP Debug & Dumper - Main process started');
