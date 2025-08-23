// Type definitions for Electron API exposed to renderer process
interface ElectronAPI {
  // File operations
  selectLogFile: () => Promise<string | null>;
  readLogFile: (filePath: string) => Promise<string>;
  clearLogFile: (filePath: string) => Promise<boolean>;
  
  // File watching
  watchLogFile: (filePath: string) => Promise<string>;
  stopWatchingLogFile: (watcherId: string) => Promise<boolean>;
  
  // App info
  getAppVersion: () => Promise<string>;
  
  // Event listeners
  onLogUpdate: (callback: (event: any, data: any) => void) => () => void;
  onLogFileChanged: (callback: (event: any, data: { watcherId: string; content: string }) => void) => () => void;
  onLogFileError: (callback: (event: any, data: { watcherId: string; error: string }) => void) => () => void;
  onDumpReceived: (callback: (event: any, data: any) => void) => () => void;
  
  // Notifications
  showNotification: (options: { 
    title: string; 
    body: string; 
    level?: string; 
    silent?: boolean 
  }) => Promise<boolean>;
  
  // Settings
  getSettings: () => Promise<any>;
  saveSettings: (settings: any) => Promise<boolean>;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}

export {};
