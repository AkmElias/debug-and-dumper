import React, { useState, useCallback } from 'react';
import { LogEntry } from '../../types';

interface LogExportProps {
  logs: LogEntry[];
  className?: string;
}

export type ExportFormat = 'json' | 'csv' | 'txt';

interface ExportOptions {
  format: ExportFormat;
  includeContext: boolean;
  includeTimestamp: boolean;
  includeLevel: boolean;
  includeFile: boolean;
  dateFormat: 'iso' | 'readable';
}

interface ExportProgress {
  isExporting: boolean;
  progress: number;
  total: number;
  currentStep: string;
}

const LogExport: React.FC<LogExportProps> = ({ logs, className = '' }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [exportOptions, setExportOptions] = useState<ExportOptions>({
    format: 'json',
    includeContext: true,
    includeTimestamp: true,
    includeLevel: true,
    includeFile: true,
    dateFormat: 'iso'
  });
  const [progress, setProgress] = useState<ExportProgress>({
    isExporting: false,
    progress: 0,
    total: 0,
    currentStep: ''
  });

  // Helper to escape CSV values
  const escapeCsvValue = (value: string): string => {
    if (value.includes(',') || value.includes('"') || value.includes('\n')) {
      return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
  };

  // Format timestamp based on options
  const formatTimestamp = (timestamp: Date, format: 'iso' | 'readable'): string => {
    if (format === 'iso') {
      return timestamp.toISOString();
    }
    return timestamp.toLocaleString();
  };

  // Export to JSON format
  const exportToJson = useCallback(async (logs: LogEntry[], options: ExportOptions): Promise<string> => {
    const exportData = logs.map((log, index) => {
      setProgress(prev => ({ 
        ...prev, 
        progress: index + 1, 
        currentStep: `Processing log ${index + 1}/${logs.length}` 
      }));

      const entry: any = {
        id: log.id,
        message: log.message,
      };

      if (options.includeLevel) entry.level = log.level;
      if (options.includeTimestamp) entry.timestamp = formatTimestamp(log.timestamp, options.dateFormat);
      if (options.includeFile && log.file) {
        entry.file = log.file;
        if (log.line) entry.line = log.line;
      }
      if (options.includeContext && log.context && log.context !== '{}') {
        try {
          entry.context = JSON.parse(log.context);
        } catch (e) {
          entry.context = log.context;
        }
      }

      return entry;
    });

    return JSON.stringify(exportData, null, 2);
  }, []);

  // Export to CSV format
  const exportToCsv = useCallback(async (logs: LogEntry[], options: ExportOptions): Promise<string> => {
    const headers = ['ID', 'Message'];
    
    if (options.includeLevel) headers.push('Level');
    if (options.includeTimestamp) headers.push('Timestamp');
    if (options.includeFile) headers.push('File', 'Line');
    if (options.includeContext) headers.push('Context');

    const csvRows = [headers.join(',')];

    for (let i = 0; i < logs.length; i++) {
      const log = logs[i];
      setProgress(prev => ({ 
        ...prev, 
        progress: i + 1, 
        currentStep: `Processing log ${i + 1}/${logs.length}` 
      }));

      const row = [
        escapeCsvValue(log.id),
        escapeCsvValue(log.message)
      ];

      if (options.includeLevel) row.push(escapeCsvValue(log.level));
      if (options.includeTimestamp) row.push(escapeCsvValue(formatTimestamp(log.timestamp, options.dateFormat)));
      if (options.includeFile) {
        row.push(escapeCsvValue(log.file || ''));
        row.push(escapeCsvValue(log.line?.toString() || ''));
      }
      if (options.includeContext) {
        row.push(escapeCsvValue(log.context || ''));
      }

      csvRows.push(row.join(','));
    }

    return csvRows.join('\n');
  }, []);

  // Export to TXT format
  const exportToTxt = useCallback(async (logs: LogEntry[], options: ExportOptions): Promise<string> => {
    const lines: string[] = [];

    for (let i = 0; i < logs.length; i++) {
      const log = logs[i];
      setProgress(prev => ({ 
        ...prev, 
        progress: i + 1, 
        currentStep: `Processing log ${i + 1}/${logs.length}` 
      }));

      let line = '';

      if (options.includeTimestamp) {
        line += `[${formatTimestamp(log.timestamp, options.dateFormat)}] `;
      }

      if (options.includeLevel) {
        line += `${log.level}: `;
      }

      line += log.message;

      if (options.includeFile && log.file) {
        line += ` (${log.file}${log.line ? `:${log.line}` : ''})`;
      }

      lines.push(line);

      if (options.includeContext && log.context && log.context !== '{}') {
        try {
          const contextObj = JSON.parse(log.context);
          lines.push(`Context: ${JSON.stringify(contextObj, null, 2)}`);
        } catch (e) {
          lines.push(`Context: ${log.context}`);
        }
      }

      lines.push(''); // Empty line between entries
    }

    return lines.join('\n');
  }, []);

  // Main export function
  const handleExport = useCallback(async () => {
    if (logs.length === 0) {
      alert('No logs to export');
      return;
    }

    setProgress({
      isExporting: true,
      progress: 0,
      total: logs.length,
      currentStep: 'Preparing export...'
    });

    try {
      let content: string;
      let filename: string;
      let mimeType: string;

      switch (exportOptions.format) {
        case 'json':
          content = await exportToJson(logs, exportOptions);
          filename = `debug-logs-${new Date().toISOString().split('T')[0]}.json`;
          mimeType = 'application/json';
          break;
        case 'csv':
          content = await exportToCsv(logs, exportOptions);
          filename = `debug-logs-${new Date().toISOString().split('T')[0]}.csv`;
          mimeType = 'text/csv';
          break;
        case 'txt':
          content = await exportToTxt(logs, exportOptions);
          filename = `debug-logs-${new Date().toISOString().split('T')[0]}.txt`;
          mimeType = 'text/plain';
          break;
        default:
          throw new Error('Unsupported export format');
      }

      setProgress(prev => ({ ...prev, currentStep: 'Creating file...' }));

      // Create and download file
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setProgress(prev => ({ ...prev, currentStep: 'Export completed!' }));
      
      // Reset progress after a delay
      setTimeout(() => {
        setProgress({
          isExporting: false,
          progress: 0,
          total: 0,
          currentStep: ''
        });
      }, 2000);

    } catch (error) {
      console.error('Export error:', error);
      alert(`Export failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      setProgress({
        isExporting: false,
        progress: 0,
        total: 0,
        currentStep: ''
      });
    }
  }, [logs, exportOptions, exportToJson, exportToCsv, exportToTxt]);

  return (
    <div className={`bg-white dark:bg-dark-surface border border-gray-200 dark:border-dark-border rounded-lg ${className}`}>
      {/* Export Header */}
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
          <span>Export Logs</span>
          <span className="text-xs text-gray-500">({logs.length} entries)</span>
        </button>

        <button
          onClick={handleExport}
          disabled={logs.length === 0 || progress.isExporting}
          className="btn-primary text-xs disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {progress.isExporting ? (
            <div className="flex items-center space-x-2">
              <svg className="w-3 h-3 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              <span>Exporting...</span>
            </div>
          ) : (
            'Export'
          )}
        </button>
      </div>

      {/* Progress Bar */}
      {progress.isExporting && (
        <div className="p-3 border-b border-gray-200 dark:border-dark-border">
          <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-400 mb-2">
            <span>{progress.currentStep}</span>
            <span>{progress.progress}/{progress.total}</span>
          </div>
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
            <div 
              className="bg-primary-600 h-2 rounded-full transition-all duration-300 ease-out"
              style={{ width: `${(progress.progress / progress.total) * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Export Options */}
      {isExpanded && (
        <div className="p-4 space-y-4">
          {/* Format Selection */}
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
              Export Format
            </label>
            <div className="flex space-x-2">
              {(['json', 'csv', 'txt'] as ExportFormat[]).map(format => (
                <button
                  key={format}
                  onClick={() => setExportOptions(prev => ({ ...prev, format }))}
                  className={`px-3 py-2 text-sm rounded-md font-medium transition-colors ${
                    exportOptions.format === format
                      ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/20 dark:text-primary-300'
                      : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                  }`}
                >
                  {format.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          {/* Include Options */}
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-3">
              Include in Export
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex items-center space-x-2 text-sm">
                <input
                  type="checkbox"
                  checked={exportOptions.includeTimestamp}
                  onChange={(e) => setExportOptions(prev => ({ ...prev, includeTimestamp: e.target.checked }))}
                  className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <span className="text-gray-700 dark:text-gray-300">Timestamps</span>
              </label>

              <label className="flex items-center space-x-2 text-sm">
                <input
                  type="checkbox"
                  checked={exportOptions.includeLevel}
                  onChange={(e) => setExportOptions(prev => ({ ...prev, includeLevel: e.target.checked }))}
                  className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <span className="text-gray-700 dark:text-gray-300">Log Level</span>
              </label>

              <label className="flex items-center space-x-2 text-sm">
                <input
                  type="checkbox"
                  checked={exportOptions.includeFile}
                  onChange={(e) => setExportOptions(prev => ({ ...prev, includeFile: e.target.checked }))}
                  className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <span className="text-gray-700 dark:text-gray-300">File References</span>
              </label>

              <label className="flex items-center space-x-2 text-sm">
                <input
                  type="checkbox"
                  checked={exportOptions.includeContext}
                  onChange={(e) => setExportOptions(prev => ({ ...prev, includeContext: e.target.checked }))}
                  className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <span className="text-gray-700 dark:text-gray-300">Context Data</span>
              </label>
            </div>
          </div>

          {/* Date Format */}
          {exportOptions.includeTimestamp && (
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
                Date Format
              </label>
              <div className="flex space-x-2">
                <button
                  onClick={() => setExportOptions(prev => ({ ...prev, dateFormat: 'iso' }))}
                  className={`px-3 py-1 text-xs rounded-md transition-colors ${
                    exportOptions.dateFormat === 'iso'
                      ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/20 dark:text-primary-300'
                      : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
                  }`}
                >
                  ISO (2024-01-15T10:30:00.000Z)
                </button>
                <button
                  onClick={() => setExportOptions(prev => ({ ...prev, dateFormat: 'readable' }))}
                  className={`px-3 py-1 text-xs rounded-md transition-colors ${
                    exportOptions.dateFormat === 'readable'
                      ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/20 dark:text-primary-300'
                      : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
                  }`}
                >
                  Readable (1/15/2024, 10:30:00 AM)
                </button>
              </div>
            </div>
          )}

          {/* Export Preview */}
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
              Export Preview (first entry)
            </label>
            {logs.length > 0 && (
              <div className="bg-gray-50 dark:bg-gray-800 rounded-md p-3 text-xs font-mono overflow-x-auto">
                <pre className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                  {exportOptions.format === 'json' && JSON.stringify({
                    id: logs[0].id,
                    message: logs[0].message,
                    ...(exportOptions.includeLevel && { level: logs[0].level }),
                    ...(exportOptions.includeTimestamp && { timestamp: formatTimestamp(logs[0].timestamp, exportOptions.dateFormat) }),
                    ...(exportOptions.includeFile && logs[0].file && { 
                      file: logs[0].file, 
                      ...(logs[0].line && { line: logs[0].line }) 
                    }),
                    ...(exportOptions.includeContext && logs[0].context && logs[0].context !== '{}' && { 
                      context: logs[0].context 
                    })
                  }, null, 2)}
                  
                  {exportOptions.format === 'csv' && (() => {
                    const headers = ['ID', 'Message'];
                    if (exportOptions.includeLevel) headers.push('Level');
                    if (exportOptions.includeTimestamp) headers.push('Timestamp');
                    if (exportOptions.includeFile) headers.push('File', 'Line');
                    if (exportOptions.includeContext) headers.push('Context');
                    
                    const values = [logs[0].id, logs[0].message];
                    if (exportOptions.includeLevel) values.push(logs[0].level);
                    if (exportOptions.includeTimestamp) values.push(formatTimestamp(logs[0].timestamp, exportOptions.dateFormat));
                    if (exportOptions.includeFile) values.push(logs[0].file || '', logs[0].line?.toString() || '');
                    if (exportOptions.includeContext) values.push(logs[0].context || '');
                    
                    return headers.join(',') + '\n' + values.map(v => escapeCsvValue(v.toString())).join(',');
                  })()}
                  
                  {exportOptions.format === 'txt' && (() => {
                    let line = '';
                    if (exportOptions.includeTimestamp) line += `[${formatTimestamp(logs[0].timestamp, exportOptions.dateFormat)}] `;
                    if (exportOptions.includeLevel) line += `${logs[0].level}: `;
                    line += logs[0].message;
                    if (exportOptions.includeFile && logs[0].file) line += ` (${logs[0].file}${logs[0].line ? `:${logs[0].line}` : ''})`;
                    if (exportOptions.includeContext && logs[0].context && logs[0].context !== '{}') line += `\nContext: ${logs[0].context}`;
                    return line;
                  })()}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default LogExport;
