import React, { useState, useMemo } from 'react';
import { LogEntry } from '../../types';

interface LogStatisticsProps {
  logs: LogEntry[];
  className?: string;
}

interface LogStats {
  totalLogs: number;
  logsByLevel: { [key: string]: number };
  logsByHour: { [key: string]: number };
  logsByFile: { [key: string]: number };
  averageLogsPerHour: number;
  timeRange: {
    start: Date | null;
    end: Date | null;
    duration: string;
  };
  topErrors: Array<{ message: string; count: number; lastOccurred: Date }>;
  contextStats: {
    withContext: number;
    withoutContext: number;
    contextKeys: { [key: string]: number };
  };
}

const LogStatistics: React.FC<LogStatisticsProps> = ({ logs, className = '' }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [selectedTimeRange, setSelectedTimeRange] = useState<'1h' | '6h' | '24h' | 'all'>('all');

  // Filter logs based on selected time range
  const filteredLogs = useMemo(() => {
    if (selectedTimeRange === 'all') return logs;
    
    const now = new Date();
    const cutoffTime = new Date();
    
    switch (selectedTimeRange) {
      case '1h':
        cutoffTime.setHours(now.getHours() - 1);
        break;
      case '6h':
        cutoffTime.setHours(now.getHours() - 6);
        break;
      case '24h':
        cutoffTime.setDate(now.getDate() - 1);
        break;
    }

    return logs.filter(log => log.timestamp >= cutoffTime);
  }, [logs, selectedTimeRange]);

  // Calculate comprehensive statistics
  const statistics = useMemo((): LogStats => {
    if (filteredLogs.length === 0) {
      return {
        totalLogs: 0,
        logsByLevel: {},
        logsByHour: {},
        logsByFile: {},
        averageLogsPerHour: 0,
        timeRange: { start: null, end: null, duration: '0 seconds' },
        topErrors: [],
        contextStats: { withContext: 0, withoutContext: 0, contextKeys: {} }
      };
    }

    const logsByLevel: { [key: string]: number } = {};
    const logsByHour: { [key: string]: number } = {};
    const logsByFile: { [key: string]: number } = {};
    const errorMessages: Map<string, { count: number; lastOccurred: Date }> = new Map();
    const contextStats = { withContext: 0, withoutContext: 0, contextKeys: {} as { [key: string]: number } };

    let startTime = filteredLogs[0].timestamp;
    let endTime = filteredLogs[0].timestamp;

    filteredLogs.forEach(log => {
      // Level statistics
      logsByLevel[log.level] = (logsByLevel[log.level] || 0) + 1;

      // Hourly statistics
      const hourKey = log.timestamp.toISOString().split('T')[0] + ' ' + 
                     log.timestamp.getHours().toString().padStart(2, '0') + ':00';
      logsByHour[hourKey] = (logsByHour[hourKey] || 0) + 1;

      // File statistics
      if (log.file) {
        const fileName = log.file.split('/').pop() || log.file;
        logsByFile[fileName] = (logsByFile[fileName] || 0) + 1;
      }

      // Time range
      if (log.timestamp < startTime) startTime = log.timestamp;
      if (log.timestamp > endTime) endTime = log.timestamp;

      // Error message tracking
      if (log.level.toLowerCase() === 'error') {
        const existing = errorMessages.get(log.message);
        if (existing) {
          existing.count++;
          if (log.timestamp > existing.lastOccurred) {
            existing.lastOccurred = log.timestamp;
          }
        } else {
          errorMessages.set(log.message, { count: 1, lastOccurred: log.timestamp });
        }
      }

      // Context statistics
      if (log.context && log.context !== '{}') {
        contextStats.withContext++;
        try {
          const contextObj = JSON.parse(log.context);
          Object.keys(contextObj).forEach(key => {
            contextStats.contextKeys[key] = (contextStats.contextKeys[key] || 0) + 1;
          });
        } catch (e) {
          // Invalid JSON, still count as having context
        }
      } else {
        contextStats.withoutContext++;
      }
    });

    // Calculate duration
    const durationMs = endTime.getTime() - startTime.getTime();
    const durationHours = durationMs / (1000 * 60 * 60);
    const averageLogsPerHour = durationHours > 0 ? filteredLogs.length / durationHours : 0;

    // Format duration
    let duration = '';
    if (durationMs < 60000) {
      duration = `${Math.round(durationMs / 1000)} seconds`;
    } else if (durationMs < 3600000) {
      duration = `${Math.round(durationMs / 60000)} minutes`;
    } else if (durationMs < 86400000) {
      duration = `${Math.round(durationMs / 3600000)} hours`;
    } else {
      duration = `${Math.round(durationMs / 86400000)} days`;
    }

    // Top errors
    const topErrors = Array.from(errorMessages.entries())
      .map(([message, data]) => ({ message, count: data.count, lastOccurred: data.lastOccurred }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    return {
      totalLogs: filteredLogs.length,
      logsByLevel,
      logsByHour,
      logsByFile,
      averageLogsPerHour,
      timeRange: { start: startTime, end: endTime, duration },
      topErrors,
      contextStats
    };
  }, [filteredLogs]);

  // Get level color
  const getLevelColor = (level: string) => {
    switch (level.toUpperCase()) {
      case 'ERROR': return 'text-red-600 dark:text-red-400';
      case 'WARNING': return 'text-yellow-600 dark:text-yellow-400';
      case 'INFO': return 'text-blue-600 dark:text-blue-400';
      case 'DEBUG': return 'text-gray-600 dark:text-gray-400';
      case 'DUMP': return 'text-purple-600 dark:text-purple-400';
      default: return 'text-gray-800 dark:text-gray-200';
    }
  };

  // Create simple bar chart component
  const SimpleBar: React.FC<{ 
    value: number; 
    maxValue: number; 
    label: string; 
    color?: string;
    showValue?: boolean;
  }> = ({ value, maxValue, label, color = 'bg-primary-500', showValue = true }) => {
    const percentage = maxValue > 0 ? (value / maxValue) * 100 : 0;
    
    return (
      <div className="flex items-center space-x-3 mb-2">
        <div className="w-20 text-xs text-gray-600 dark:text-gray-400 truncate">
          {label}
        </div>
        <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
          <div 
            className={`h-2 rounded-full transition-all duration-300 ${color}`}
            style={{ width: `${percentage}%` }}
          />
        </div>
        {showValue && (
          <div className="w-12 text-xs text-gray-900 dark:text-gray-100 text-right">
            {value}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className={`bg-white dark:bg-dark-surface border border-gray-200 dark:border-dark-border rounded-lg ${className}`}>
      {/* Statistics Header */}
      <div className="flex items-center justify-between p-3 border-b border-gray-200 dark:border-dark-border">
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="flex items-center space-x-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100"
        >
          <svg 
            className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-90' : ''}`} 
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
          <span>Log Statistics</span>
        </button>

        {/* Quick Stats */}
        <div className="flex items-center space-x-4 text-xs text-gray-600 dark:text-gray-400">
          <span>{statistics.totalLogs} logs</span>
          {Object.keys(statistics.logsByLevel).map(level => (
            <span key={level} className={getLevelColor(level)}>
              {statistics.logsByLevel[level]} {level.toLowerCase()}
            </span>
          ))}
        </div>
      </div>

      {/* Detailed Statistics */}
      {isExpanded && (
        <div className="p-4 space-y-6">
          {/* Time Range Selector */}
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
              Time Range
            </label>
            <div className="flex space-x-2">
              {(['1h', '6h', '24h', 'all'] as const).map(range => (
                <button
                  key={range}
                  onClick={() => setSelectedTimeRange(range)}
                  className={`px-3 py-1 text-xs rounded-md transition-colors ${
                    selectedTimeRange === range
                      ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/20 dark:text-primary-300'
                      : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
                  }`}
                >
                  {range === 'all' ? 'All Time' : `Last ${range.toUpperCase()}`}
                </button>
              ))}
            </div>
          </div>

          {/* Overview Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3">
              <div className="text-xs text-gray-600 dark:text-gray-400">Total Logs</div>
              <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                {statistics.totalLogs.toLocaleString()}
              </div>
            </div>
            
            <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3">
              <div className="text-xs text-gray-600 dark:text-gray-400">Time Span</div>
              <div className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                {statistics.timeRange.duration}
              </div>
            </div>
            
            <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3">
              <div className="text-xs text-gray-600 dark:text-gray-400">Avg/Hour</div>
              <div className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                {Math.round(statistics.averageLogsPerHour)}
              </div>
            </div>
            
            <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3">
              <div className="text-xs text-gray-600 dark:text-gray-400">With Context</div>
              <div className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                {Math.round((statistics.contextStats.withContext / statistics.totalLogs) * 100)}%
              </div>
            </div>
          </div>

          {/* Log Levels Chart */}
          <div>
            <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-3">
              Logs by Level
            </h3>
            <div className="space-y-2">
              {Object.entries(statistics.logsByLevel)
                .sort(([,a], [,b]) => b - a)
                .map(([level, count]) => (
                  <SimpleBar
                    key={level}
                    label={level}
                    value={count}
                    maxValue={Math.max(...Object.values(statistics.logsByLevel))}
                    color={level === 'ERROR' ? 'bg-red-500' : 
                           level === 'WARNING' ? 'bg-yellow-500' :
                           level === 'INFO' ? 'bg-blue-500' :
                           level === 'DEBUG' ? 'bg-gray-500' : 'bg-purple-500'}
                  />
                ))}
            </div>
          </div>

          {/* Top Files */}
          {Object.keys(statistics.logsByFile).length > 0 && (
            <div>
              <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-3">
                Most Active Files
              </h3>
              <div className="space-y-2">
                {Object.entries(statistics.logsByFile)
                  .sort(([,a], [,b]) => b - a)
                  .slice(0, 5)
                  .map(([file, count]) => (
                    <SimpleBar
                      key={file}
                      label={file}
                      value={count}
                      maxValue={Math.max(...Object.values(statistics.logsByFile))}
                      color="bg-green-500"
                    />
                  ))}
              </div>
            </div>
          )}

          {/* Top Errors */}
          {statistics.topErrors.length > 0 && (
            <div>
              <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-3">
                Most Frequent Errors
              </h3>
              <div className="space-y-3">
                {statistics.topErrors.map((error, index) => (
                  <div key={index} className="bg-red-50 dark:bg-red-900/10 rounded-lg p-3 border border-red-200 dark:border-red-800">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium text-red-700 dark:text-red-400">
                        {error.count} occurrences
                      </span>
                      <span className="text-xs text-red-600 dark:text-red-500">
                        Last: {error.lastOccurred.toLocaleTimeString()}
                      </span>
                    </div>
                    <p className="text-sm text-red-900 dark:text-red-200 font-mono truncate">
                      {error.message}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Hourly Activity */}
          <div>
            <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-3">
              Activity Timeline (Last 24 Hours)
            </h3>
            <div className="flex items-end space-x-1 h-20 bg-gray-50 dark:bg-gray-800 rounded-lg p-2">
              {Object.entries(statistics.logsByHour)
                .slice(-24)
                .map(([hour, count]) => {
                  const maxCount = Math.max(...Object.values(statistics.logsByHour));
                  const height = maxCount > 0 ? (count / maxCount) * 100 : 0;
                  
                  return (
                    <div key={hour} className="flex-1 flex flex-col items-center">
                      <div 
                        className="w-full bg-primary-500 rounded-sm min-h-[2px] transition-all duration-300"
                        style={{ height: `${height}%` }}
                        title={`${hour}: ${count} logs`}
                      />
                      <span className="text-xs text-gray-500 dark:text-gray-400 mt-1 rotate-45 origin-left">
                        {hour.split(' ')[1]}
                      </span>
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Context Data Statistics */}
          {Object.keys(statistics.contextStats.contextKeys).length > 0 && (
            <div>
              <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-3">
                Common Context Keys
              </h3>
              <div className="flex flex-wrap gap-2">
                {Object.entries(statistics.contextStats.contextKeys)
                  .sort(([,a], [,b]) => b - a)
                  .slice(0, 10)
                  .map(([key, count]) => (
                    <span 
                      key={key}
                      className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-200"
                    >
                      {key}
                      <span className="ml-1 text-xs text-blue-600 dark:text-blue-400">
                        {count}
                      </span>
                    </span>
                  ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default LogStatistics;
