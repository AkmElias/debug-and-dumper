import React, { useState, useEffect, useRef, useCallback } from 'react';
import { LogEntry, Site } from '../../types';
import { LogFileService } from '../../services/LogFileService';

interface LogViewerProps {
  site: Site;
  isWatching: boolean;
  onWatchingChange: (watching: boolean) => void;
}

const LogViewer: React.FC<LogViewerProps> = ({ site, isWatching, onWatchingChange }) => {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [autoScroll, setAutoScroll] = useState(true);
  const [expandedLogs, setExpandedLogs] = useState<Set<string>>(new Set());
  const [selectedLevels, setSelectedLevels] = useState<Set<string>>(new Set(['ERROR', 'WARNING', 'INFO', 'DEBUG', 'DUMP']));
  const [isFileWatching, setIsFileWatching] = useState(false);
  const logContainerRef = useRef<HTMLDivElement>(null);
  const logFileService = LogFileService.getInstance();

  // Handle watching changes
  const handleWatchingChange = async (shouldWatch: boolean) => {
    const logPath = site.logPath;
    if (!logPath || logPath === '/Users/demo/wordpress/wp-content/debug.log') {
      console.log('Cannot watch demo/invalid file path');
      return;
    }

    try {
      if (shouldWatch) {
        const watcherId = await logFileService.startWatching(logPath, (updatedLogs) => {
          setLogs(updatedLogs);
        });
        
        if (watcherId) {
          setIsFileWatching(true);
          onWatchingChange(true);
        }
      } else {
        await logFileService.stopWatching(logPath);
        setIsFileWatching(false);
        onWatchingChange(false);
      }
    } catch (err) {
      console.error('Watching error:', err);
      setError(err instanceof Error ? err.message : 'Failed to toggle file watching');
    }
  };

  // Initialize log watching
  useEffect(() => {
    if (!site) return;

    const initializeLogWatcher = async () => {
      try {
        setIsLoading(true);
        setError(null);

        // If site has a log path, use it to load the actual file
        if (site.logPath && site.logPath !== '/Users/demo/wordpress/wp-content/debug.log') {
          console.log('Loading real log file for site:', site.name, 'from:', site.logPath);
          try {
            const parseResult = await logFileService.readLogFile(site.logPath);
            setLogs(parseResult.logs);

            if (parseResult.errors.length > 0) {
              console.warn('Parse errors:', parseResult.errors);
            }
          } catch (err) {
            console.error('Failed to load real log file, falling back to demo data:', err);
            setLogs(generateDemoLogs());
          }
        } else {
          // Fallback to demo data if no valid log path
          console.log('Loading demo data for site:', site.name);
          setLogs(generateDemoLogs());
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load log file');
        console.error('Log watcher error:', err);
      } finally {
        setIsLoading(false);
      }
    };

    initializeLogWatcher();
  }, [site, logFileService]);

  // Handle clearing log file
  const handleClearLogFile = useCallback(async () => {
    const logPath = site.logPath;
    if (!logPath || logPath === '/Users/demo/wordpress/wp-content/debug.log') {
      alert('Cannot clear demo data. Please select a real log file first.');
      return;
    }

    const confirmed = window.confirm(
      'Are you sure you want to clear this log file?\n\n' +
      'This will permanently delete ALL log entries from the file.\n' +
      'This action cannot be undone!'
    );

    if (!confirmed) return;

    try {
      setIsLoading(true);
      const success = await logFileService.clearLogFile(logPath);
      
      if (success) {
        // Clear the frontend logs immediately
        setLogs([]);
        console.log('Log file cleared successfully');
        
        // Show success message
        alert('Log file has been cleared successfully!');
      } else {
        alert('Failed to clear log file. Please try again.');
      }
    } catch (error) {
      console.error('Error clearing log file:', error);
      alert('Error clearing log file: ' + (error instanceof Error ? error.message : 'Unknown error'));
    } finally {
      setIsLoading(false);
    }
  }, [site.logPath, logFileService]);

  // Generate demo logs for testing
  const generateDemoLogs = (): LogEntry[] => {
    const demoLogs: LogEntry[] = [
      {
        id: '1',
        timestamp: new Date(Date.now() - 600000),
        level: 'ERROR',
        message: 'Fatal error: Uncaught Error: Call to undefined function wp_get_current_user() in /wp-content/themes/mytheme/functions.php:42',
        file: '/wp-content/themes/mytheme/functions.php',
        line: 42,
        context: JSON.stringify({
          stack_trace: [
            "wp_get_current_user() called in functions.php:42",
            "my_custom_function() called in functions.php:38",
            "wp_head hook fired in header.php:15",
            "get_header() called in index.php:12"
          ],
          error_type: "Fatal Error",
          memory_usage: "25.4 MB",
          request_uri: "/wp-admin/edit.php"
        }),
        raw: '[20-Aug-2025 10:35:23 UTC] PHP Fatal error: Uncaught Error: Call to undefined function wp_get_current_user()'
      },
      {
        id: '2',
        timestamp: new Date(Date.now() - 480000),
        level: 'WARNING',
        message: 'Warning: Invalid argument supplied for foreach() in /wp-content/plugins/woocommerce/includes/class-wc-cart.php on line 156',
        file: '/wp-content/plugins/woocommerce/includes/class-wc-cart.php',
        line: 156,
        context: JSON.stringify({
          function: "WC_Cart::calculate_totals()",
          expected_type: "array",
          actual_type: "null",
          cart_contents: "empty",
          user_session: "guest_user_12345",
          request_method: "POST"
        }),
        raw: '[20-Aug-2025 10:37:43 UTC] PHP Warning: Invalid argument supplied for foreach()'
      },
      {
        id: '3',
        timestamp: new Date(Date.now() - 360000),
        level: 'INFO',
        message: 'User login successful: admin (ID: 1) from IP: 192.168.1.100',
        context: JSON.stringify({ 
          user_id: 1, 
          username: 'admin', 
          user_email: 'admin@mysite.com',
          ip_address: '192.168.1.100',
          user_agent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
          login_time: '2025-08-20 10:41:23',
          last_login: '2025-08-19 15:30:12',
          session_id: 'sess_abc123def456'
        }),
        raw: '[20-Aug-2025 10:41:23 UTC] User login successful: admin'
      },
      {
        id: '4',
        timestamp: new Date(Date.now() - 240000),
        level: 'DUMP',
        message: 'WooCommerce Product Query Debug - products.php:87',
        file: '/wp-content/themes/mytheme/template-parts/products.php',
        line: 87,
        context: JSON.stringify({
          query_args: {
            post_type: 'product',
            posts_per_page: 12,
            meta_query: [
              {
                key: '_stock_status',
                value: 'instock',
                compare: '='
              }
            ],
            tax_query: [
              {
                taxonomy: 'product_cat',
                field: 'slug',
                terms: ['clothing', 'accessories']
              }
            ]
          },
          found_posts: 47,
          query_time: "0.0234 seconds",
          cache_status: "miss",
          memory_usage: "2.1 MB"
        }),
        raw: '[DUMP] WooCommerce Product Query Debug - products.php:87'
      },
      {
        id: '5',
        timestamp: new Date(Date.now() - 120000),
        level: 'ERROR',
        message: 'Database connection error: SQLSTATE[HY000] [2002] Connection refused',
        context: JSON.stringify({
          db_host: 'localhost:3306',
          db_name: 'wordpress_db',
          db_user: 'wp_user',
          error_code: 2002,
          attempts: 3,
          last_attempt: '2025-08-20 10:46:23',
          connection_timeout: 30,
          ssl_enabled: false
        }),
        raw: '[20-Aug-2025 10:46:23 UTC] Database connection error: SQLSTATE[HY000] [2002] Connection refused'
      },
      {
        id: '6',
        timestamp: new Date(Date.now() - 60000),
        level: 'WARNING',
        message: 'Deprecated: Function create_function() is deprecated in /wp-content/plugins/old-plugin/legacy-functions.php on line 23',
        file: '/wp-content/plugins/old-plugin/legacy-functions.php',
        line: 23,
        context: JSON.stringify({
          deprecated_function: "create_function()",
          replacement: "anonymous functions (closures)",
          php_version: "8.1.12",
          wordpress_version: "6.3.1",
          plugin_name: "Legacy Plugin v2.1.4",
          suppression_possible: true
        }),
        raw: '[20-Aug-2025 10:47:23 UTC] PHP Deprecated: Function create_function() is deprecated'
      },
      {
        id: '7',
        timestamp: new Date(Date.now() - 30000),
        level: 'DEBUG',
        message: 'Cache regenerated for post ID: 1542 (The Ultimate Guide to WordPress)',
        context: JSON.stringify({
          post_id: 1542,
          post_title: "The Ultimate Guide to WordPress",
          cache_key: "post_meta_1542",
          cache_group: "posts",
          cache_duration: 3600,
          cache_size: "15.7 KB",
          generation_time: "0.045 seconds",
          cache_driver: "Redis"
        }),
        raw: '[DEBUG] Cache regenerated for post ID: 1542'
      },
      {
        id: '8',
        timestamp: new Date(Date.now() - 10000),
        level: 'INFO',
        message: 'WooCommerce order #10847 completed successfully',
        context: JSON.stringify({
          order_id: 10847,
          customer_id: 456,
          customer_email: "john.doe@example.com",
          order_total: "$129.99",
          payment_method: "stripe",
          transaction_id: "txn_1234567890",
          items_count: 3,
          shipping_method: "flat_rate:1",
          order_date: "2025-08-20 10:48:30",
          processing_time: "2.3 seconds"
        }),
        raw: '[INFO] WooCommerce order #10847 completed successfully'
      }
    ];
    return demoLogs;
  };

  const toggleLogExpansion = (logId: string) => {
    console.log('Toggling expansion for log:', logId);
    const newExpanded = new Set(expandedLogs);
    if (newExpanded.has(logId)) {
      newExpanded.delete(logId);
      console.log('Collapsing log:', logId);
    } else {
      newExpanded.add(logId);
      console.log('Expanding log:', logId);
    }
    setExpandedLogs(newExpanded);
    console.log('Current expanded logs:', Array.from(newExpanded));
  };

  const copyLogToClipboard = async (log: LogEntry) => {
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
  };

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

  const filteredLogs = logs.filter(log => selectedLevels.has(log.level));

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
    <div className="flex-1 flex flex-col">
      {/* Log Controls */}
      <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-dark-surface border-b border-gray-200 dark:border-dark-border">
        <div className="flex items-center space-x-4">
          <div className="flex items-center">
            <span className="text-sm text-gray-600 dark:text-gray-400 mr-2">Status:</span>
            <div className={`flex items-center px-2 py-1 rounded-full text-xs font-medium ${
              (isWatching || isFileWatching)
                ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400' 
                : 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400'
            }`}>
              <div className={`w-2 h-2 rounded-full mr-1 ${
                (isWatching || isFileWatching) ? 'bg-green-500 animate-pulse' : 'bg-gray-400'
              }`} />
              {(isWatching || isFileWatching) ? 'Watching' : 'Paused'}
            </div>
          </div>
          
          <div className="text-sm text-gray-600 dark:text-gray-400">
            {filteredLogs.length} of {logs.length} entries
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {/* Level Filter Buttons */}
          <div className="flex items-center space-x-1 mr-4">
            {['ERROR', 'WARNING', 'INFO', 'DEBUG', 'DUMP'].map(level => (
              <button
                key={level}
                onClick={() => {
                  const newSelected = new Set(selectedLevels);
                  if (newSelected.has(level)) {
                    newSelected.delete(level);
                  } else {
                    newSelected.add(level);
                  }
                  setSelectedLevels(newSelected);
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
            onClick={() => handleWatchingChange(!(isWatching || isFileWatching))}
            disabled={!site.logPath || site.logPath === '/Users/demo/wordpress/wp-content/debug.log'}
            className="btn-secondary text-xs"
          >
            {(isWatching || isFileWatching) ? 'Stop Watching' : 'Start Watching'}
          </button>
          
          <button
            onClick={handleClearLogFile}
            className="btn-danger text-xs"
            disabled={logs.length === 0 || !site.logPath || site.logPath === '/Users/demo/wordpress/wp-content/debug.log'}
            title="Permanently clear the log file"
          >
            🗑️ Clear File
          </button>
        </div>
      </div>

      {/* Log Entries */}
      <div 
        ref={logContainerRef}
        className="flex-1 overflow-auto"
      >
        {filteredLogs.length === 0 ? (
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
          <div className="divide-y divide-gray-200 dark:divide-dark-border">
            {filteredLogs.map((log) => (
              <div
                key={log.id}
                className={`group relative hover:bg-gray-50 dark:hover:bg-dark-surface/50 transition-colors`}
              >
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
                          {log.file.split('/').pop()}{log.line && `:${log.line}`}
                        </div>
                      )}
                      
                      {/* Action Buttons */}
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center space-x-1">
                        <button
                          onClick={() => copyLogToClipboard(log)}
                          className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                          title="Copy to clipboard"
                        >
                          <svg className="w-3 h-3 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                          </svg>
                        </button>
                        
                        {log.context && log.context !== '{}' && (
                          <button
                            onClick={() => toggleLogExpansion(log.id)}
                            className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                            title="Toggle details"
                          >
                            <svg 
                              className={`w-3 h-3 text-gray-500 transition-transform ${
                                expandedLogs.has(log.id) ? 'rotate-180' : ''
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
                    {log.message}
                  </div>
                  
                  {log.context && log.context !== '{}' && expandedLogs.has(log.id) && (
                    <div className="mt-3 border-t border-gray-200 dark:border-gray-700 pt-3">
                      <div className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-2">Context Details</div>
                      <div className="bg-gray-100 dark:bg-gray-800 rounded-lg p-3 overflow-x-auto">
                        <pre className="text-xs text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                          {JSON.stringify(JSON.parse(log.context || '{}'), null, 2)}
                        </pre>
                      </div>
                    </div>
                  )}
                  
                  {!expandedLogs.has(log.id) && log.context && log.context !== '{}' && (
                    <div className="mt-2">
                      <button
                        onClick={() => {
                          console.log('View details clicked for log:', log.id, 'context:', log.context);
                          toggleLogExpansion(log.id);
                        }}
                        className="text-xs text-primary-600 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300 font-medium"
                      >
                        View details...
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default LogViewer;