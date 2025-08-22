import React, { useState, useCallback, useMemo } from 'react';
import { LogEntry } from '../../types';

export interface FilterPreset {
  id: string;
  name: string;
  filters: {
    dateRange: {
      start: Date | null;
      end: Date | null;
    };
    filePaths: string[];
    includeContextData: boolean;
    customRegex: string;
  };
}

interface LogFiltersProps {
  logs: LogEntry[];
  onFilteredLogsChange: (filteredLogs: LogEntry[]) => void;
  className?: string;
}

interface FilterState {
  dateRange: {
    start: Date | null;
    end: Date | null;
  };
  filePaths: string[];
  availableFiles: string[];
  includeContextData: boolean;
  customRegex: string;
  activePresets: string[];
}

const DEFAULT_PRESETS: FilterPreset[] = [
  {
    id: 'errors-only',
    name: 'Errors Only',
    filters: {
      dateRange: { start: null, end: null },
      filePaths: [],
      includeContextData: true,
      customRegex: ''
    }
  },
  {
    id: 'recent-hour',
    name: 'Last Hour',
    filters: {
      dateRange: { 
        start: new Date(Date.now() - 60 * 60 * 1000), 
        end: new Date() 
      },
      filePaths: [],
      includeContextData: false,
      customRegex: ''
    }
  },
  {
    id: 'database-logs',
    name: 'Database Related',
    filters: {
      dateRange: { start: null, end: null },
      filePaths: [],
      includeContextData: true,
      customRegex: '(mysql|sql|database|query|db)'
    }
  },
  {
    id: 'php-errors',
    name: 'PHP Errors',
    filters: {
      dateRange: { start: null, end: null },
      filePaths: [],
      includeContextData: true,
      customRegex: '(fatal|parse|syntax|undefined|notice)'
    }
  }
];

const LogFilters: React.FC<LogFiltersProps> = ({ logs, onFilteredLogsChange, className = '' }) => {
  const [filters, setFilters] = useState<FilterState>({
    dateRange: { start: null, end: null },
    filePaths: [],
    availableFiles: [],
    includeContextData: true,
    customRegex: '',
    activePresets: []
  });

  const [isExpanded, setIsExpanded] = useState(false);
  const [presets] = useState<FilterPreset[]>(DEFAULT_PRESETS);

  // Extract available file paths from logs
  const availableFiles = useMemo(() => {
    const files = new Set<string>();
    logs.forEach(log => {
      if (log.file) {
        files.add(log.file);
      }
    });
    return Array.from(files).sort();
  }, [logs]);

  // Apply filters to logs
  const applyFilters = useCallback((filterState: FilterState) => {
    let filteredLogs = [...logs];

    // Date range filter
    if (filterState.dateRange.start || filterState.dateRange.end) {
      filteredLogs = filteredLogs.filter(log => {
        const logTime = log.timestamp.getTime();
        const startTime = filterState.dateRange.start?.getTime() || 0;
        const endTime = filterState.dateRange.end?.getTime() || Date.now();
        return logTime >= startTime && logTime <= endTime;
      });
    }

    // File path filter
    if (filterState.filePaths.length > 0) {
      filteredLogs = filteredLogs.filter(log => 
        log.file && filterState.filePaths.some(path => 
          log.file?.includes(path) || log.file?.endsWith(path)
        )
      );
    }

    // Context data filter
    if (!filterState.includeContextData) {
      filteredLogs = filteredLogs.filter(log => 
        !log.context || log.context === '{}' || log.context.trim() === ''
      );
    }

    // Custom regex filter
    if (filterState.customRegex.trim()) {
      try {
        const regex = new RegExp(filterState.customRegex, 'i');
        filteredLogs = filteredLogs.filter(log => {
          return regex.test(log.message) || 
                 (log.file && regex.test(log.file)) ||
                 (log.context && regex.test(log.context));
        });
      } catch (e) {
        console.warn('Invalid regex pattern:', filterState.customRegex);
      }
    }

    return filteredLogs;
  }, [logs]);

  // Handle filter changes
  const handleFilterChange = useCallback((newFilters: Partial<FilterState>) => {
    const updatedFilters = { ...filters, ...newFilters };
    setFilters(updatedFilters);
    const filtered = applyFilters(updatedFilters);
    onFilteredLogsChange(filtered);
  }, [filters, applyFilters, onFilteredLogsChange]);

  // Apply preset
  const applyPreset = useCallback((presetId: string) => {
    const preset = presets.find(p => p.id === presetId);
    if (!preset) return;

    const newFilters = {
      ...filters,
      dateRange: preset.filters.dateRange,
      filePaths: preset.filters.filePaths,
      includeContextData: preset.filters.includeContextData,
      customRegex: preset.filters.customRegex,
      activePresets: [...filters.activePresets, presetId]
    };

    handleFilterChange(newFilters);
  }, [presets, filters, handleFilterChange]);

  // Clear all filters
  const clearFilters = useCallback(() => {
    const clearedFilters = {
      dateRange: { start: null, end: null },
      filePaths: [],
      availableFiles,
      includeContextData: true,
      customRegex: '',
      activePresets: []
    };
    setFilters(clearedFilters);
    onFilteredLogsChange(logs);
  }, [availableFiles, onFilteredLogsChange, logs]);

  // Format date for input
  const formatDateForInput = (date: Date | null) => {
    if (!date) return '';
    return date.toISOString().slice(0, 16); // YYYY-MM-DDTHH:MM
  };

  // Parse date from input
  const parseDateFromInput = (value: string) => {
    if (!value) return null;
    return new Date(value);
  };

  const hasActiveFilters = filters.dateRange.start || filters.dateRange.end || 
                          filters.filePaths.length > 0 || filters.customRegex.trim() ||
                          !filters.includeContextData || filters.activePresets.length > 0;

  return (
    <div className={`bg-white dark:bg-dark-surface border border-gray-200 dark:border-dark-border rounded-lg ${className}`}>
      {/* Filter Header */}
      <div className="flex items-center justify-between p-3 border-b border-gray-200 dark:border-dark-border">
        <div className="flex items-center space-x-2">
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
            <span>Advanced Filters</span>
          </button>
          
          {hasActiveFilters && (
            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-primary-100 text-primary-800 dark:bg-primary-900/20 dark:text-primary-200">
              Active
            </span>
          )}
        </div>

        <div className="flex items-center space-x-2">
          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="p-1 text-gray-400 hover:text-red-600 dark:hover:text-red-400 rounded"
              title="Clear all filters"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Filter Controls */}
      {isExpanded && (
        <div className="p-4 space-y-4">
          {/* Quick Presets */}
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
              Quick Presets
            </label>
            <div className="flex flex-wrap gap-2">
              {presets.map(preset => (
                <button
                  key={preset.id}
                  onClick={() => applyPreset(preset.id)}
                  className={`px-3 py-1 text-xs rounded-md font-medium transition-colors ${
                    filters.activePresets.includes(preset.id)
                      ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/20 dark:text-primary-300'
                      : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                  }`}
                >
                  {preset.name}
                </button>
              ))}
            </div>
          </div>

          {/* Date Range Filter */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                Start Date & Time
              </label>
              <input
                type="datetime-local"
                value={formatDateForInput(filters.dateRange.start)}
                onChange={(e) => handleFilterChange({
                  dateRange: {
                    ...filters.dateRange,
                    start: parseDateFromInput(e.target.value)
                  }
                })}
                className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-dark-surface text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
            
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                End Date & Time
              </label>
              <input
                type="datetime-local"
                value={formatDateForInput(filters.dateRange.end)}
                onChange={(e) => handleFilterChange({
                  dateRange: {
                    ...filters.dateRange,
                    end: parseDateFromInput(e.target.value)
                  }
                })}
                className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-dark-surface text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* File Path Filter */}
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
              Filter by File Paths ({availableFiles.length} files available)
            </label>
            <div className="max-h-32 overflow-y-auto space-y-1 border border-gray-200 dark:border-gray-600 rounded p-2">
              {availableFiles.map(file => (
                <label key={file} className="flex items-center space-x-2 text-xs">
                  <input
                    type="checkbox"
                    checked={filters.filePaths.includes(file)}
                    onChange={(e) => {
                      const newPaths = e.target.checked
                        ? [...filters.filePaths, file]
                        : filters.filePaths.filter(p => p !== file);
                      handleFilterChange({ filePaths: newPaths });
                    }}
                    className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="font-mono text-gray-600 dark:text-gray-400 truncate">
                    {file.split('/').pop()}
                  </span>
                  <span className="text-gray-400 dark:text-gray-500 text-xs">
                    {file}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Custom Regex Filter */}
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
              Custom Regex Pattern
            </label>
            <input
              type="text"
              value={filters.customRegex}
              onChange={(e) => handleFilterChange({ customRegex: e.target.value })}
              placeholder="e.g. (error|warning|fatal)"
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-dark-surface text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-primary-500 focus:border-transparent font-mono"
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Search across message, file path, and context using regex patterns
            </p>
          </div>

          {/* Additional Options */}
          <div className="flex items-center justify-between">
            <label className="flex items-center space-x-2 text-sm">
              <input
                type="checkbox"
                checked={filters.includeContextData}
                onChange={(e) => handleFilterChange({ includeContextData: e.target.checked })}
                className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              />
              <span className="text-gray-700 dark:text-gray-300">Include logs with context data</span>
            </label>
          </div>
        </div>
      )}
    </div>
  );
};

export default LogFilters;
