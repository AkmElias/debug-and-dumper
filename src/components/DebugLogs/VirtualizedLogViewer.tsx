import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { VariableSizeList as List } from 'react-window';
import AutoSizer from 'react-virtualized-auto-sizer';
import { LogEntry, Site } from '../../types';
import LogSearch from './LogSearch';
import LogFilters from './LogFilters';
import LogExport from './LogExport';
import LogStatistics from './LogStatistics';
import HighlightedText from '../Common/HighlightedText';
import { highlightSearchMatches } from '../../utils/searchUtils';

interface VirtualizedLogViewerProps {
  site: Site;
  isWatching: boolean;
  onWatchingChange: (watching: boolean) => void;
}

interface LogItemProps {
  index: number;
  style: React.CSSProperties;
  data: {
    logs: LogEntry[];
    expandedLogs: Set<string>;
    onToggleExpansion: (logId: string) => void;
    onCopyLog: (log: LogEntry) => void;
    onHeightChange?: (index: number, height: number) => void;
    searchQuery?: string;
    caseSensitive?: boolean;
    useRegex?: boolean;
    searchFields?: {
      message: boolean;
      file: boolean;
      context: boolean;
    };
  };
}

const LogItem: React.FC<LogItemProps> = ({ index, style, data }) => {
  const { logs, expandedLogs, onToggleExpansion, onCopyLog, searchQuery, caseSensitive = false, useRegex = false, searchFields } = data;
  const log = logs[index];

  if (!log) {
    return <div style={style}>No log data at index {index}</div>;
  }

  // Create highlighted text for message
  const messageMatches = useMemo(() => {
    if (!searchQuery || !searchFields?.message) {
      return [];
    }
    return highlightSearchMatches(log.message, searchQuery, caseSensitive, useRegex);
  }, [log.message, searchQuery, caseSensitive, useRegex, searchFields?.message]);

  // Create highlighted text for file path
  const fileMatches = useMemo(() => {
    if (!searchQuery || !searchFields?.file || !log.file) {
      return [];
    }
    return highlightSearchMatches(log.file, searchQuery, caseSensitive, useRegex);
  }, [log.file, searchQuery, caseSensitive, useRegex, searchFields?.file]);

  const getLogIcon = (level: string) => {
    switch (level.toUpperCase()) {
      case 'ERROR':
        return (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        );
      case 'WARNING':
        return (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
        );
      case 'INFO':
        return (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        );
      case 'DEBUG':
        return (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        );
      case 'DUMP':
        return (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        );
      default:
        return (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        );
    }
  };

  const getLogLevelColor = (level: string) => {
    switch (level.toUpperCase()) {
      case 'ERROR': return 'text-red-600 dark:text-red-400';
      case 'WARNING': return 'text-yellow-600 dark:text-yellow-400';
      case 'INFO': return 'text-blue-600 dark:text-blue-400';
      case 'DEBUG': return 'text-gray-600 dark:text-gray-400';
      case 'DUMP': return 'text-purple-600 dark:text-purple-400';
      default: return 'text-gray-800 dark:text-gray-200';
    }
  };

  const getLogLevelBg = (level: string) => {
    switch (level.toUpperCase()) {
      case 'ERROR': return 'bg-red-50 dark:bg-red-900/10 border-l-red-500';
      case 'WARNING': return 'bg-yellow-50 dark:bg-yellow-900/10 border-l-yellow-500';
      case 'INFO': return 'bg-blue-50 dark:bg-blue-900/10 border-l-blue-500';
      case 'DEBUG': return 'bg-gray-50 dark:bg-gray-900/10 border-l-gray-500';
      case 'DUMP': return 'bg-purple-50 dark:bg-purple-900/10 border-l-purple-500';
      default: return 'bg-white dark:bg-dark-surface border-l-gray-300';
    }
  };

  const formatTime = (timestamp: Date) => {
    return timestamp.toLocaleTimeString([], { 
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const getRelativeTime = (timestamp: Date) => {
    const now = new Date();
    const diff = now.getTime() - timestamp.getTime();
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);

    if (seconds < 60) return `${seconds}s ago`;
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return timestamp.toLocaleDateString();
  };

  const isExpanded = expandedLogs.has(log.id);
  const hasContext = log.context && log.context !== '{}';

  return (
    <div style={style}>
      <div className="group relative hover:bg-gray-50 dark:hover:bg-dark-surface/50 transition-colors border-b border-gray-100 dark:border-dark-border/50">
        <div className={`p-4 border-l-4 ${getLogLevelBg(log.level)}`}>
          <div className="flex items-start justify-between mb-2">
            <div className="flex items-center space-x-3">
              <div className={`flex items-center ${getLogLevelColor(log.level)}`}>
                {getLogIcon(log.level)}
              </div>
              <div className="flex items-center space-x-2">
                <span className={`text-xs font-bold uppercase tracking-wide ${getLogLevelColor(log.level)}`}>
                  {log.level}
                </span>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {formatTime(log.timestamp)}
                </span>
                <span className="text-xs text-gray-400 dark:text-gray-500">
                  {getRelativeTime(log.timestamp)}
                </span>
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              {log.file && (
                <div className="text-xs text-gray-500 dark:text-gray-400 font-mono bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">
                  <HighlightedText
                    text={`${log.file.split('/').pop()}${log.line ? `:${log.line}` : ''}`}
                    matches={fileMatches}
                  />
                </div>
              )}
              
              {/* Action Buttons */}
              <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center space-x-1">
                <button
                  onClick={() => onCopyLog(log)}
                  className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                  title="Copy to clipboard"
                >
                  <svg className="w-3 h-3 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                </button>
                
                {hasContext && (
                  <button
                    onClick={() => onToggleExpansion(log.id)}
                    className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                    title="Toggle details"
                  >
                    <svg 
                      className={`w-3 h-3 text-gray-500 transition-transform ${
                        isExpanded ? 'rotate-180' : ''
                      }`} 
                      fill="none" 
                      stroke="currentColor" 
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                )}
              </div>
            </div>
          </div>
          
          <div className="text-sm text-gray-800 dark:text-gray-200 mb-2 font-mono leading-relaxed">
            <HighlightedText
              text={log.message}
              matches={messageMatches}
            />
          </div>
          
          {hasContext && isExpanded && (
            <div className="mt-3 border-t border-gray-200 dark:border-gray-700 pt-3">
              <div className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-2">Context Details</div>
              <div className="bg-gray-100 dark:bg-gray-800 rounded-lg p-3 overflow-x-auto">
                <pre className="text-xs text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                  {JSON.stringify(JSON.parse(log.context || '{}'), null, 2)}
                </pre>
              </div>
            </div>
          )}
          
          {!isExpanded && hasContext && (
            <div className="mt-2">
              <button
                onClick={() => onToggleExpansion(log.id)}
                className="text-xs text-primary-600 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300 font-medium"
              >
                View details...
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const VirtualizedLogViewer: React.FC<VirtualizedLogViewerProps> = ({ site, isWatching, onWatchingChange }) => {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [autoScroll, setAutoScroll] = useState(true);
  const [expandedLogs, setExpandedLogs] = useState<Set<string>>(new Set());
  const [selectedLevels, setSelectedLevels] = useState<Set<string>>(new Set(['ERROR', 'WARNING', 'INFO', 'DEBUG', 'DUMP']));
  
  // Search and filter state management
  const [searchFilteredLogs, setSearchFilteredLogs] = useState<LogEntry[]>([]);
  const [advancedFilteredLogs, setAdvancedFilteredLogs] = useState<LogEntry[]>([]);
  const [isSearchActive, setIsSearchActive] = useState(false);
  const [isAdvancedFilterActive, setIsAdvancedFilterActive] = useState(false);
  const [currentSearchQuery, setCurrentSearchQuery] = useState('');
  const [currentSearchOptions, setCurrentSearchOptions] = useState({
    caseSensitive: false,
    useRegex: false,
    searchFields: {
      message: true,
      file: true,
      context: false
    }
  });
  
  const listRef = useRef<any>(null);

  // Debug logs state changes
  useEffect(() => {
    console.log('VirtualizedLogViewer - Logs state changed:', {
      logsCount: logs.length,
      selectedLevels: Array.from(selectedLevels),
      isLoading,
      error
    });
  }, [logs, selectedLevels, isLoading, error]);

  const filteredLogs = useMemo(() => {
    // Start with all logs
    let baseLogSet = logs;
    
    // Apply search filtering first
    if (isSearchActive && searchFilteredLogs.length < logs.length) {
      baseLogSet = searchFilteredLogs;
    }
    
    // Apply advanced filtering
    if (isAdvancedFilterActive && advancedFilteredLogs.length < logs.length) {
      // If both search and advanced filters are active, apply advanced to search results
      if (isSearchActive) {
        baseLogSet = advancedFilteredLogs.filter(log => searchFilteredLogs.includes(log));
      } else {
        baseLogSet = advancedFilteredLogs;
      }
    }
    
    // Apply log level filtering last
    const filtered = baseLogSet.filter(log => selectedLevels.has(log.level));
    return filtered;
  }, [logs, searchFilteredLogs, advancedFilteredLogs, isSearchActive, isAdvancedFilterActive, selectedLevels]);

  // Handle advanced filter changes
  const handleAdvancedFilterChange = useCallback((filteredLogs: LogEntry[]) => {
    setAdvancedFilteredLogs(filteredLogs);
    setIsAdvancedFilterActive(filteredLogs.length !== logs.length);
  }, [logs.length]);

  // Handle search filter changes
  const handleSearchFilterChange = useCallback((
    filteredLogs: LogEntry[], 
    searchQuery?: string, 
    options?: { caseSensitive: boolean; useRegex: boolean; searchFields: { message: boolean; file: boolean; context: boolean } }
  ) => {
    setSearchFilteredLogs(filteredLogs);
    setIsSearchActive(filteredLogs.length !== logs.length || !!searchQuery?.trim());
    
    if (searchQuery !== undefined) {
      setCurrentSearchQuery(searchQuery);
    }
    if (options) {
      setCurrentSearchOptions(options);
    }
  }, [logs.length]);

  // Height cache for variable sizing
  const itemHeights = useRef<Map<number, number>>(new Map());

  const getItemHeight = useCallback((index: number) => {
    const cachedHeight = itemHeights.current.get(index);
    if (cachedHeight) {
      return cachedHeight;
    }
    
    // Default height calculation based on log content
    const log = filteredLogs[index];
    if (!log) return 120;
    
    let baseHeight = 120; // Base height for log entry
    
    // Add height for expanded context
    if (expandedLogs.has(log.id) && log.context && log.context !== '{}') {
      try {
        const contextLines = JSON.stringify(JSON.parse(log.context), null, 2).split('\n').length;
        baseHeight += Math.min(contextLines * 16 + 80, 300); // Cap max expansion height
      } catch (e) {
        baseHeight += 100; // Fallback for invalid JSON
      }
    }
    
    return baseHeight;
  }, [filteredLogs, expandedLogs]);

  // Reset item heights when expansion state changes
  const resetItemHeights = useCallback(() => {
    itemHeights.current.clear();
    if (listRef.current) {
      listRef.current.resetAfterIndex(0);
    }
  }, []);

  // Reset heights when expandedLogs changes
  useEffect(() => {
    resetItemHeights();
  }, [expandedLogs, resetItemHeights]);

  const clearLogs = () => {
    if (window.confirm('Clear all logs? This action cannot be undone.')) {
      setLogs([]);
    }
  };

  // Initialize log watching
  useEffect(() => {
    if (!site) return;

    const initializeLogWatcher = async () => {
      try {
        setIsLoading(true);
        setError(null);

        // Generate a large number of demo logs for performance testing
        const demoLogs = generateLargeDemoLogs(1000);
        setLogs(demoLogs);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load log file');
        console.error('Log watcher error:', err);
      } finally {
        setIsLoading(false);
      }
    };

    initializeLogWatcher();
  }, [site, isWatching]);

  // Generate large demo logs for performance testing
  const generateLargeDemoLogs = (count: number): LogEntry[] => {
    const demoLogs: LogEntry[] = [];
    const levels = ['ERROR', 'WARNING', 'INFO', 'DEBUG', 'DUMP'];
    const messages = [
      'Fatal error: Uncaught Error: Call to undefined function wp_get_current_user()',
      'Warning: Invalid argument supplied for foreach() in plugin file',
      'User login successful from IP address',
      'Database query executed successfully',
      'Cache miss for post meta data',
      'Plugin activation hook fired',
      'Theme template file loaded',
      'WooCommerce order processing started',
      'Email notification sent successfully',
      'WordPress core update available'
    ];

    for (let i = 0; i < count; i++) {
      const level = levels[Math.floor(Math.random() * levels.length)];
      const message = messages[Math.floor(Math.random() * messages.length)];
      const timestamp = new Date(Date.now() - (i * 1000 * Math.random() * 3600)); // Random times in last few hours

      demoLogs.push({
        id: `log_${i}`,
        timestamp,
        level: level as 'ERROR' | 'WARNING' | 'INFO' | 'DEBUG' | 'DUMP',
        message: `${message} (Entry #${i + 1})`,
        file: `/wp-content/${Math.random() > 0.5 ? 'themes' : 'plugins'}/example/file.php`,
        line: Math.floor(Math.random() * 500) + 1,
        context: Math.random() > 0.7 ? JSON.stringify({
          entry_number: i + 1,
          random_data: Math.random().toString(36),
          performance_metric: `${(Math.random() * 100).toFixed(2)}ms`,
          memory_usage: `${(Math.random() * 50 + 10).toFixed(1)} MB`
        }) : '{}',
        raw: `[${timestamp.toISOString()}] ${level}: ${message}`
      });
    }

    return demoLogs.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  };

  const toggleLogExpansion = useCallback((logId: string) => {
    setExpandedLogs(prev => {
      const newExpanded = new Set(prev);
      if (newExpanded.has(logId)) {
        newExpanded.delete(logId);
      } else {
        newExpanded.add(logId);
      }
      return newExpanded;
    });
  }, []);

  const copyLogToClipboard = useCallback(async (log: LogEntry) => {
    let logText = `[${log.level}] ${log.timestamp.toISOString()} - ${log.message}`;
    
    // Add context if available
    if (log.context && log.context !== '{}') {
      logText += '\n\nContext:\n' + JSON.stringify(JSON.parse(log.context), null, 2);
    }
    
    // Add file info if available
    if (log.file) {
      logText += `\n\nFile: ${log.file}${log.line ? ':' + log.line : ''}`;
    }
    
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(logText);
      // Optional: Show a toast notification
      console.log('Log copied to clipboard!');
    }
  }, []);

  const getLogLevelColor = (level: string) => {
    switch (level.toUpperCase()) {
      case 'ERROR': return 'text-red-600 dark:text-red-400';
      case 'WARNING': return 'text-yellow-600 dark:text-yellow-400';
      case 'INFO': return 'text-blue-600 dark:text-blue-400';
      case 'DEBUG': return 'text-gray-600 dark:text-gray-400';
      case 'DUMP': return 'text-purple-600 dark:text-purple-400';
      default: return 'text-gray-800 dark:text-gray-200';
    }
  };

  const getLogLevelBg = (level: string) => {
    switch (level.toUpperCase()) {
      case 'ERROR': return 'bg-red-50 dark:bg-red-900/10 border-l-red-500';
      case 'WARNING': return 'bg-yellow-50 dark:bg-yellow-900/10 border-l-yellow-500';
      case 'INFO': return 'bg-blue-50 dark:bg-blue-900/10 border-l-blue-500';
      case 'DEBUG': return 'bg-gray-50 dark:bg-gray-900/10 border-l-gray-500';
      case 'DUMP': return 'bg-purple-50 dark:bg-purple-900/10 border-l-purple-500';
      default: return 'bg-white dark:bg-dark-surface border-l-gray-300';
    }
  };

  const listData = useMemo(() => ({
    logs: filteredLogs,
    expandedLogs,
    onToggleExpansion: toggleLogExpansion,
    onCopyLog: copyLogToClipboard,
    onHeightChange: (index: number, height: number) => {
      itemHeights.current.set(index, height);
    },
    searchQuery: currentSearchQuery,
    caseSensitive: currentSearchOptions.caseSensitive,
    useRegex: currentSearchOptions.useRegex,
    searchFields: currentSearchOptions.searchFields
  }), [filteredLogs, expandedLogs, toggleLogExpansion, copyLogToClipboard, currentSearchQuery, currentSearchOptions]);

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <svg className="w-8 h-8 animate-spin mx-auto mb-2 text-primary-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          <p className="text-gray-600 dark:text-gray-400">Loading log file...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center max-w-md">
          <svg className="w-12 h-12 mx-auto mb-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
            Cannot Load Log File
          </h3>
          <p className="text-gray-600 dark:text-gray-400 mb-4">{error}</p>
          <p className="text-sm text-gray-500 dark:text-gray-500">
            File: {site.logPath}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full">
      {/* Log Controls */}
      <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-dark-surface border-b border-gray-200 dark:border-dark-border">
        <div className="flex items-center space-x-4">
          <div className="flex items-center">
            <span className="text-sm text-gray-600 dark:text-gray-400 mr-2">Status:</span>
            <div className={`flex items-center px-2 py-1 rounded-full text-xs font-medium ${
              isWatching 
                ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400' 
                : 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400'
            }`}>
              <div className={`w-2 h-2 rounded-full mr-1 ${
                isWatching ? 'bg-green-500 animate-pulse' : 'bg-gray-400'
              }`} />
              {isWatching ? 'Watching' : 'Paused'}
            </div>
          </div>
          
          <div className="text-sm text-gray-600 dark:text-gray-400">
            <span className="font-medium">{filteredLogs.length}</span> of <span className="font-medium">{logs.length}</span> entries
            <span className="ml-2 text-xs bg-blue-100 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 px-2 py-1 rounded">
              Virtualized
            </span>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {/* Level Filter Buttons */}
          <div className="flex items-center space-x-1 mr-4">
            {['ERROR', 'WARNING', 'INFO', 'DEBUG', 'DUMP'].map(level => (
              <button
                key={level}
                onClick={() => {
                  setSelectedLevels(prev => {
                    const newSelected = new Set(prev);
                    if (newSelected.has(level)) {
                      newSelected.delete(level);
                    } else {
                      newSelected.add(level);
                    }
                    return newSelected;
                  });
                }}
                className={`px-2 py-1 text-xs rounded-md font-medium transition-colors ${
                  selectedLevels.has(level)
                    ? `${getLogLevelColor(level)} ${getLogLevelBg(level)}`
                    : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'
                }`}
                title={`Toggle ${level} logs`}
              >
                {level}
              </button>
            ))}
          </div>
          
          <button
            onClick={() => setAutoScroll(!autoScroll)}
            className={`px-3 py-1 text-xs rounded-md transition-colors ${
              autoScroll 
                ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/20 dark:text-primary-400' 
                : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
            }`}
          >
            Auto-scroll
          </button>
          
          <button
            onClick={() => onWatchingChange(!isWatching)}
            className="btn-secondary text-xs"
          >
            {isWatching ? 'Pause' : 'Resume'}
          </button>
          
          <button
            onClick={clearLogs}
            className="btn-secondary text-xs"
            disabled={logs.length === 0}
          >
            Clear
          </button>
        </div>
      </div>

      {/* Search Component */}
      <LogSearch 
        logs={logs}
        onFilteredLogsChange={handleSearchFilterChange}
      />

      {/* Advanced Filters Component */}
      <LogFilters
        logs={logs}
        onFilteredLogsChange={handleAdvancedFilterChange}
        className="mt-2"
      />

      {/* Export Component */}
      <LogExport
        logs={filteredLogs}
        className="mt-2"
      />

      {/* Statistics Component */}
      <LogStatistics
        logs={filteredLogs}
        className="mt-2"
      />

      {/* Virtualized Log Entries */}
      <div className="flex-1 min-h-0">
        {isLoading ? (
          <div className="flex-1 flex items-center justify-center p-8">
            <div className="text-center">
              <svg className="w-8 h-8 mx-auto mb-4 text-gray-400 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              <p className="text-gray-600 dark:text-gray-400">Loading logs...</p>
            </div>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="flex-1 flex items-center justify-center p-8">
            <div className="text-center">
              <svg className="w-12 h-12 mx-auto mb-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <p className="text-gray-600 dark:text-gray-400">
                {logs.length === 0 ? 'No log entries found' : 'No entries match current filter'}
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-500 mt-1">
                {logs.length === 0 ? 'Logs will appear here as they are generated' : 'Try adjusting the log level filters above'}
              </p>
            </div>
          </div>
        ) : (
          <div className="w-full" style={{ height: 'calc(100vh - 300px)', minHeight: '400px' }}>
            <AutoSizer>
              {({ height, width }) => {
                // Ensure minimum dimensions
                const actualHeight = Math.max(height, 300);
                const actualWidth = Math.max(width, 300);
                
                return (
                  <List
                    ref={listRef}
                    height={actualHeight}
                    width={actualWidth}
                    itemCount={filteredLogs.length}
                    itemSize={getItemHeight}
                    itemData={listData}
                  >
                    {LogItem}
                  </List>
                );
              }}
            </AutoSizer>
          </div>
        )}
      </div>
    </div>
  );
};

export default VirtualizedLogViewer;
