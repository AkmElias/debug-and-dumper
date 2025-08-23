/**
 * WordPress Debug Log File Service
 * Handles real file system integration for reading and watching debug.log files
 */

import { LogEntry, LogLevel } from '../types';

export interface LogFileInfo {
  path: string;
  name: string;
  size: number;
  lastModified: Date;
  isWatching: boolean;
  watcherId?: string;
}

export interface LogParseResult {
  logs: LogEntry[];
  errors: string[];
  totalLines: number;
  skippedLines: number;
}

export class LogFileService {
  private static instance: LogFileService;
  private activeFiles: Map<string, LogFileInfo> = new Map();
  private notificationSettings = {
    enabled: true,
    soundEnabled: true,
    levels: ['ERROR', 'WARNING'] as string[], // Only notify for these levels
    cooldownMs: 5000 // Minimum time between notifications for same file
  };
  private lastNotificationTime: Map<string, number> = new Map();
  
  private parseErrorPatterns: RegExp[] = [
    // WordPress error patterns
    /^\[(\d{2}-\w{3}-\d{4} \d{2}:\d{2}:\d{2} \w+)\] PHP (Fatal error|Warning|Notice|Parse error|Deprecated): (.+?) in (.+?) on line (\d+)$/,
    /^\[(\d{2}-\w{3}-\d{4} \d{2}:\d{2}:\d{2} \w+)\] WordPress database error (.+?) for query (.+?) made by (.+?)$/,
    /^\[(\d{2}-\w{3}-\d{4} \d{2}:\d{2}:\d{2} \w+)\] (.+)$/,
  ];

  private constructor() {}

  static getInstance(): LogFileService {
    if (!LogFileService.instance) {
      LogFileService.instance = new LogFileService();
    }
    return LogFileService.instance;
  }

  /**
   * Select a log file using file dialog
   */
  async selectLogFile(): Promise<string | null> {
    try {
      console.log('Attempting to select log file...');
      console.log('Window electronAPI:', (window as any).electronAPI);
      
      // Use Electron API through preload
      const filePath = await (window as any).electronAPI?.selectLogFile();
      console.log('Selected file path:', filePath);
      return filePath || null;
    } catch (error) {
      console.error('Error selecting log file:', error);
      return null;
    }
  }

  /**
   * Read and parse a log file
   */
  async readLogFile(filePath: string): Promise<LogParseResult> {
    try {
      // Use Electron API to read file
      const content = await (window as any).electronAPI?.readLogFile(filePath);
      
      if (!content) {
        throw new Error('File is empty or could not be read');
      }

      const parseResult = this.parseLogContent(content);
      
      // Update file info
      const fileInfo: LogFileInfo = {
        path: filePath,
        name: filePath.split('/').pop() || 'debug.log',
        size: content.length,
        lastModified: new Date(),
        isWatching: false
      };
      
      this.activeFiles.set(filePath, fileInfo);
      
      return parseResult;
    } catch (error) {
      console.error('Error reading log file:', error);
      throw new Error(`Failed to read log file: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Start watching a log file for changes
   */
  async startWatching(filePath: string, onUpdate: (logs: LogEntry[]) => void): Promise<string | null> {
    try {
      const fileInfo = this.activeFiles.get(filePath);
      if (!fileInfo) {
        throw new Error('File must be loaded before watching');
      }

      if (fileInfo.isWatching) {
        console.warn('File is already being watched');
        return fileInfo.watcherId || null;
      }

      // Set up file change listener
      (window as any).electronAPI?.onLogFileChanged((_event: any, data: { watcherId: string; content: string }) => {
        if (data.watcherId === fileInfo.watcherId) {
          try {
            const parseResult = this.parseLogContent(data.content);
            
            // Check for new error-level logs and send notifications
            this.checkForNewErrors(parseResult.logs);
            
            onUpdate(parseResult.logs);
            
            // Update file info
            fileInfo.size = data.content.length;
            fileInfo.lastModified = new Date();
          } catch (error) {
            console.error('Error parsing updated log content:', error);
          }
        }
      });

      // Set up error listener
      (window as any).electronAPI?.onLogFileError((_event: any, data: { watcherId: string; error: string }) => {
        if (data.watcherId === fileInfo.watcherId) {
          console.error('File watching error:', data.error);
        }
      });

      // Start watching
      const watcherId = await (window as any).electronAPI?.watchLogFile(filePath);
      
      if (watcherId) {
        fileInfo.watcherId = watcherId;
        fileInfo.isWatching = true;
        this.activeFiles.set(filePath, fileInfo);
        
        console.log(`Started watching file: ${filePath} (ID: ${watcherId})`);
        return watcherId;
      }
      
      return null;
    } catch (error) {
      console.error('Error starting file watch:', error);
      return null;
    }
  }

  /**
   * Stop watching a log file
   */
  async stopWatching(filePath: string): Promise<boolean> {
    try {
      const fileInfo = this.activeFiles.get(filePath);
      if (!fileInfo || !fileInfo.watcherId) {
        return false;
      }

      const success = await (window as any).electronAPI?.stopWatchingLogFile(fileInfo.watcherId);
      
      if (success) {
        fileInfo.isWatching = false;
        fileInfo.watcherId = undefined;
        this.activeFiles.set(filePath, fileInfo);
        console.log(`Stopped watching file: ${filePath}`);
      }
      
      return success || false;
    } catch (error) {
      console.error('Error stopping file watch:', error);
      return false;
    }
  }

  /**
   * Parse log file content into LogEntry objects
   */
  private parseLogContent(content: string): LogParseResult {
    const lines = content.split('\n');
    const logs: LogEntry[] = [];
    const errors: string[] = [];
    let skippedLines = 0;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      try {
        const logEntry = this.parseLogLine(line, i + 1);
        if (logEntry) {
          logs.push(logEntry);
        } else {
          skippedLines++;
        }
      } catch (error) {
        errors.push(`Line ${i + 1}: ${error instanceof Error ? error.message : 'Parse error'}`);
        skippedLines++;
      }
    }

    return {
      logs: logs.reverse(), // Most recent first
      errors,
      totalLines: lines.length,
      skippedLines
    };
  }

  /**
   * Parse a single log line into a LogEntry
   */
  private parseLogLine(line: string, lineNumber: number): LogEntry | null {
    // Try each pattern
    for (const pattern of this.parseErrorPatterns) {
      const match = line.match(pattern);
      if (match) {
        return this.createLogEntry(match, line, lineNumber);
      }
    }

    // If no pattern matches, try to extract basic info
    const basicMatch = line.match(/^\[([^\]]+)\]\s*(.+)$/);
    if (basicMatch) {
      return {
        id: `log-${Date.now()}-${lineNumber}`,
        timestamp: this.parseTimestamp(basicMatch[1]),
        level: this.extractLogLevel(basicMatch[2]) as LogLevel,
        message: basicMatch[2].trim(),
        file: undefined,
        line: undefined,
        context: undefined
      };
    }

    return null;
  }

  /**
   * Create LogEntry from regex match
   */
  private createLogEntry(match: RegExpMatchArray, originalLine: string, lineNumber: number): LogEntry {
    const timestamp = this.parseTimestamp(match[1]);
    let level: LogLevel = 'INFO';
    let message = '';
    let file: string | undefined = undefined;
    let line: number | undefined = undefined;
    let context: string | undefined = undefined;

    if (match.length >= 6) {
      // PHP error pattern
      level = this.normalizeLogLevel(match[2]) as LogLevel;
      message = match[3];
      file = match[4];
      line = parseInt(match[5], 10);
    } else if (match.length >= 4) {
      // WordPress database error
      level = 'ERROR';
      message = `Database error: ${match[2]}`;
      context = JSON.stringify({
        query: match[3],
        caller: match[4]
      });
    } else {
      // Generic pattern
      message = match[2] || originalLine;
      level = this.extractLogLevel(message) as LogLevel;
    }

    return {
      id: `log-${timestamp.getTime()}-${lineNumber}`,
      timestamp,
      level,
      message: message.trim(),
      file,
      line,
      context
    };
  }

  /**
   * Parse WordPress timestamp format
   */
  private parseTimestamp(timestampStr: string): Date {
    try {
      // WordPress format: "02-Jan-2024 10:30:15 UTC"
      const cleaned = timestampStr.replace(/\s+UTC$/, '');
      const parts = cleaned.match(/^(\d{2})-(\w{3})-(\d{4})\s+(\d{2}):(\d{2}):(\d{2})$/);
      
      if (parts) {
        const [, day, month, year, hour, minute, second] = parts;
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 
                           'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const monthIndex = monthNames.indexOf(month);
        
        if (monthIndex !== -1) {
          return new Date(parseInt(year), monthIndex, parseInt(day), 
                         parseInt(hour), parseInt(minute), parseInt(second));
        }
      }
      
      // Fallback: try to parse as standard format
      return new Date(timestampStr);
    } catch (error) {
      console.warn('Could not parse timestamp:', timestampStr);
      return new Date();
    }
  }

  /**
   * Normalize log level from PHP error types
   */
  private normalizeLogLevel(phpLevel: string): string {
    const level = phpLevel.toLowerCase();
    if (level.includes('fatal')) return 'ERROR';
    if (level.includes('error')) return 'ERROR';
    if (level.includes('warning')) return 'WARNING';
    if (level.includes('notice')) return 'INFO';
    if (level.includes('deprecated')) return 'WARNING';
    if (level.includes('parse')) return 'ERROR';
    return 'INFO';
  }

  /**
   * Extract log level from message content
   */
  private extractLogLevel(message: string): string {
    const lowerMessage = message.toLowerCase();
    if (lowerMessage.includes('fatal') || lowerMessage.includes('error')) return 'ERROR';
    if (lowerMessage.includes('warning') || lowerMessage.includes('deprecated')) return 'WARNING';
    if (lowerMessage.includes('notice') || lowerMessage.includes('info')) return 'INFO';
    if (lowerMessage.includes('debug')) return 'DEBUG';
    return 'INFO';
  }

  /**
   * Get info about active files
   */
  getActiveFiles(): LogFileInfo[] {
    return Array.from(this.activeFiles.values());
  }

  /**
   * Get info about a specific file
   */
  getFileInfo(filePath: string): LogFileInfo | null {
    return this.activeFiles.get(filePath) || null;
  }

  /**
   * Clear (truncate) a log file
   */
  async clearLogFile(filePath: string): Promise<boolean> {
    try {
      console.log('Clearing log file:', filePath);
      
      // Use Electron API to clear/truncate file
      const success = await (window as any).electronAPI?.clearLogFile(filePath);
      
      if (success) {
        console.log('Log file cleared successfully');
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('Error clearing log file:', error);
      return false;
    }
  }

  /**
   * Check for new errors and send notifications
   */
  private async checkForNewErrors(logs: LogEntry[]): Promise<void> {
    if (!this.notificationSettings.enabled) return;

    // Find the most recent error-level logs (last 5 entries)
    const recentErrorLogs = logs
      .slice(0, 5) // Only check the 5 most recent logs
      .filter(log => this.notificationSettings.levels.includes(log.level.toUpperCase()));

    if (recentErrorLogs.length === 0) return;

    // Get the most critical error to notify about
    const criticalLog = recentErrorLogs.find(log => log.level.toUpperCase() === 'ERROR') || recentErrorLogs[0];
    
    // Check cooldown
    const now = Date.now();
    const lastNotification = this.lastNotificationTime.get('general') || 0;
    
    if (now - lastNotification < this.notificationSettings.cooldownMs) {
      return; // Still in cooldown period
    }

    // Send notification
    try {
      const success = await this.sendErrorNotification(criticalLog);
      if (success) {
        this.lastNotificationTime.set('general', now);
      }
    } catch (error) {
      console.error('Failed to send error notification:', error);
    }
  }

  /**
   * Send notification for error log
   */
  private async sendErrorNotification(log: LogEntry): Promise<boolean> {
    const title = this.getNotificationTitle(log.level);
    const body = this.getNotificationBody(log);
    
    try {
      const success = await (window as any).electronAPI?.showNotification({
        title,
        body,
        level: log.level,
        silent: !this.notificationSettings.soundEnabled
      });

      console.log(`Sent notification for ${log.level}: ${log.message.substring(0, 50)}...`);
      return success || false;
    } catch (error) {
      console.error('Error sending notification:', error);
      return false;
    }
  }

  /**
   * Get notification title based on log level
   */
  private getNotificationTitle(level: string): string {
    switch (level.toUpperCase()) {
      case 'ERROR':
        return '🚨 WordPress Error Detected';
      case 'WARNING':
        return '⚠️ WordPress Warning';
      case 'CRITICAL':
        return '💥 Critical Error';
      default:
        return '📝 WordPress Log Update';
    }
  }

  /**
   * Get notification body from log entry
   */
  private getNotificationBody(log: LogEntry): string {
    let body = log.message.length > 100 
      ? log.message.substring(0, 97) + '...' 
      : log.message;

    if (log.file && log.line) {
      const fileName = log.file.split('/').pop();
      body += `\n\n📁 ${fileName}:${log.line}`;
    }

    return body;
  }

  /**
   * Update notification settings
   */
  updateNotificationSettings(settings: Partial<typeof LogFileService.prototype.notificationSettings>): void {
    this.notificationSettings = { ...this.notificationSettings, ...settings };
  }

  /**
   * Get current notification settings
   */
  getNotificationSettings(): typeof LogFileService.prototype.notificationSettings {
    return { ...this.notificationSettings };
  }

  /**
   * Remove a file from tracking
   */
  removeFile(filePath: string): void {
    const fileInfo = this.activeFiles.get(filePath);
    if (fileInfo?.isWatching) {
      this.stopWatching(filePath);
    }
    this.activeFiles.delete(filePath);
  }
}

export default LogFileService;
