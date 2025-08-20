import { LogEntry, LogLevel } from '../types';

/**
 * WordPress Log Parser
 * Handles various WordPress debug log formats and converts them to structured data
 */

// Common WordPress log patterns
const LOG_PATTERNS = {
  // Standard WordPress format: [20-Dec-2023 10:30:25 UTC] PHP Fatal error: ...
  standard: /^\[([^\]]+)\]\s+(PHP\s+)?(Fatal error|Warning|Notice|Parse error|Deprecated|Strict Standards):\s*(.+)$/,
  
  // WP Debug format: [20-Dec-2023 10:30:25] WordPress database error ...
  wordpress: /^\[([^\]]+)\]\s+(WordPress\s+.+?):\s*(.+)$/,
  
  // Custom WP_DEBUG format: [DEBUG] [2023-12-20 10:30:25] Message here
  debug: /^\[(DEBUG|INFO|WARNING|ERROR|CRITICAL|DUMP)\]\s*\[([^\]]+)\]\s*(.+)$/,
  
  // Simple format: ERROR: Something went wrong
  simple: /^(ERROR|WARNING|NOTICE|INFO|DEBUG):\s*(.+)$/,
  
  // Dump format: [DUMP] [2023-12-20 10:30:25] {label} {data}
  dump: /^\[DUMP\]\s*\[([^\]]+)\]\s*(?:\{([^}]+)\}\s*)?(.+)$/,
};

export function parseLogLine(line: string, lineNumber: number): LogEntry | null {
  // Skip empty lines and separators
  if (!line.trim() || line.match(/^[-=]+$/)) {
    return null;
  }

  // Try each pattern
  for (const [patternName, pattern] of Object.entries(LOG_PATTERNS)) {
    const match = line.match(pattern);
    if (match) {
      return parseMatchedLog(match, patternName, line, lineNumber);
    }
  }

  // If no pattern matches, treat as generic info
  return {
    id: generateLogId(lineNumber),
    timestamp: new Date(),
    level: 'INFO',
    message: line.trim(),
    context: 'unknown'
  };
}

function parseMatchedLog(match: RegExpMatchArray, patternName: string, originalLine: string, lineNumber: number): LogEntry {
  const id = generateLogId(lineNumber);
  
  switch (patternName) {
    case 'standard': {
      const [, timestamp, , level, message] = match;
      return {
        id,
        timestamp: parseTimestamp(timestamp),
        level: mapPhpLevelToLogLevel(level),
        message: message.trim(),
        context: 'php'
      };
    }
    
    case 'wordpress': {
      const [, timestamp, type, message] = match;
      return {
        id,
        timestamp: parseTimestamp(timestamp),
        level: mapWordPressTypeToLogLevel(type),
        message: message.trim(),
        context: 'wordpress'
      };
    }
    
    case 'debug': {
      const [, level, timestamp, message] = match;
      return {
        id,
        timestamp: parseTimestamp(timestamp),
        level: level as LogLevel,
        message: message.trim(),
        context: 'debug'
      };
    }
    
    case 'simple': {
      const [, level, message] = match;
      return {
        id,
        timestamp: new Date(),
        level: level as LogLevel,
        message: message.trim(),
        context: 'simple'
      };
    }
    
    case 'dump': {
      const [, timestamp, label, data] = match;
      let parsedData;
      
      try {
        parsedData = JSON.parse(data);
      } catch {
        parsedData = data;
      }
      
      return {
        id,
        timestamp: parseTimestamp(timestamp),
        level: 'DUMP',
        message: label || 'Variable Dump',
        context: 'dump',
        isDump: true,
        dumpData: parsedData
      };
    }
    
    default:
      return {
        id,
        timestamp: new Date(),
        level: 'INFO',
        message: originalLine.trim(),
        context: 'unknown'
      };
  }
}

function parseTimestamp(timestampStr: string): Date {
  // Handle various timestamp formats
  const formats = [
    // WordPress standard: 20-Dec-2023 10:30:25 UTC
    /^(\d{1,2})-(\w{3})-(\d{4})\s+(\d{1,2}):(\d{2}):(\d{2})(?:\s+UTC)?$/,
    // ISO format: 2023-12-20 10:30:25
    /^(\d{4})-(\d{2})-(\d{2})\s+(\d{1,2}):(\d{2}):(\d{2})$/,
    // Simple format: 2023-12-20T10:30:25
    /^(\d{4})-(\d{2})-(\d{2})T(\d{1,2}):(\d{2}):(\d{2})$/
  ];

  for (const format of formats) {
    const match = timestampStr.match(format);
    if (match) {
      try {
        return new Date(timestampStr);
      } catch {
        // Fallback to current time if parsing fails
        return new Date();
      }
    }
  }

  return new Date();
}

function mapPhpLevelToLogLevel(phpLevel: string): LogLevel {
  const levelMap: Record<string, LogLevel> = {
    'Fatal error': 'CRITICAL',
    'Parse error': 'CRITICAL',
    'Warning': 'WARNING',
    'Notice': 'INFO',
    'Deprecated': 'WARNING',
    'Strict Standards': 'INFO'
  };

  return levelMap[phpLevel] || 'ERROR';
}

function mapWordPressTypeToLogLevel(type: string): LogLevel {
  if (type.includes('error')) return 'ERROR';
  if (type.includes('warning')) return 'WARNING';
  if (type.includes('notice')) return 'INFO';
  if (type.includes('debug')) return 'DEBUG';
  return 'INFO';
}

function generateLogId(lineNumber: number): string {
  return `log_${Date.now()}_${lineNumber}`;
}

/**
 * Parse multiple log lines from a file
 */
export function parseLogContent(content: string): LogEntry[] {
  const lines = content.split('\n');
  const entries: LogEntry[] = [];

  for (let i = 0; i < lines.length; i++) {
    const entry = parseLogLine(lines[i], i + 1);
    if (entry) {
      entries.push(entry);
    }
  }

  return entries;
}

/**
 * Get log entry color class based on level
 */
export function getLogLevelColor(level: LogLevel): string {
  const colorMap: Record<LogLevel, string> = {
    'DEBUG': 'text-severity-debug border-severity-debug',
    'INFO': 'text-severity-info border-severity-info',
    'WARNING': 'text-severity-warning border-severity-warning',
    'ERROR': 'text-severity-error border-severity-error',
    'CRITICAL': 'text-severity-critical border-severity-critical bg-red-50 dark:bg-red-900/20',
    'DUMP': 'text-severity-dump border-severity-dump bg-purple-50 dark:bg-purple-900/20'
  };

  return colorMap[level] || colorMap['INFO'];
}
