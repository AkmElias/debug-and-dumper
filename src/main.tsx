import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// Type declaration for Electron API
declare global {
  interface Window {
    electronAPI: {
      selectLogFile: () => Promise<string | null>;
      getAppVersion: () => Promise<string>;
      startFileWatcher: (filePath: string) => Promise<void>;
      stopFileWatcher: (filePath: string) => Promise<void>;
      onLogUpdate: (callback: (event: any, data: any) => void) => () => void;
      onDumpReceived: (callback: (event: any, data: any) => void) => () => void;
      showNotification: (title: string, message: string, type: string) => Promise<void>;
      getSettings: () => Promise<any>;
      saveSettings: (settings: any) => Promise<void>;
    };
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
