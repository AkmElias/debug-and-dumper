// Site management types
export interface Site {
  id: string;
  name: string;
  logPath: string;
  isActive: boolean;
  lastModified?: number;
  color?: string;
  created: number;
}

// Log entry types
export interface LogEntry {
  id: string;
  timestamp: Date;
  level: LogLevel;
  message: string;
  context?: string;
  file?: string;
  line?: number;
  trace?: string[];
  isDump?: boolean;
  dumpData?: any;
  raw?: string;
}

export type LogLevel = 'DEBUG' | 'INFO' | 'WARNING' | 'ERROR' | 'CRITICAL' | 'DUMP';

// Settings types
export interface AppSettings {
  sites: Site[];
  theme: 'light' | 'dark' | 'system';
  autoScroll: boolean;
  maxLines: number;
  notifications: boolean;
  filterLevel: LogLevel | 'ALL';
}

// File watcher types
export interface FileWatcherEvent {
  siteId: string;
  type: 'add' | 'change' | 'unlink';
  entries: LogEntry[];
}
