import React, { useState, useCallback, useMemo } from 'react';
import { LogEntry } from '../../types';

interface LogSearchProps {
  logs: LogEntry[];
  onFilteredLogsChange: (
    filteredLogs: LogEntry[], 
    searchQuery?: string, 
    options?: { 
      caseSensitive: boolean; 
      useRegex: boolean; 
      searchFields: { message: boolean; file: boolean; context: boolean } 
    }
  ) => void;
  className?: string;
}

interface SearchState {
  query: string;
  searchFields: {
    message: boolean;
    file: boolean;
    context: boolean;
  };
  caseSensitive: boolean;
  useRegex: boolean;
}

const LogSearch: React.FC<LogSearchProps> = ({ logs, onFilteredLogsChange, className = '' }) => {
  const [searchState, setSearchState] = useState<SearchState>({
    query: '',
    searchFields: {
      message: true,
      file: true,
      context: false
    },
    caseSensitive: false,
    useRegex: false
  });
  const [searchHistory, setSearchHistory] = useState<string[]>([]);
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Debounced search function
  const performSearch = useCallback(
    (searchConfig: SearchState) => {
      if (!searchConfig.query.trim()) {
        onFilteredLogsChange(logs);
        return;
      }

      try {
        const filteredLogs = logs.filter(log => {
          const searchTerm = searchConfig.caseSensitive 
            ? searchConfig.query 
            : searchConfig.query.toLowerCase();

          let searchableText = '';

          // Build searchable text based on selected fields
          if (searchConfig.searchFields.message) {
            searchableText += (searchConfig.caseSensitive ? log.message : log.message.toLowerCase()) + ' ';
          }

          if (searchConfig.searchFields.file && log.file) {
            searchableText += (searchConfig.caseSensitive ? log.file : log.file.toLowerCase()) + ' ';
          }

          if (searchConfig.searchFields.context && log.context && log.context !== '{}') {
            try {
              const contextStr = JSON.stringify(JSON.parse(log.context));
              searchableText += (searchConfig.caseSensitive ? contextStr : contextStr.toLowerCase()) + ' ';
            } catch (e) {
              // Invalid JSON in context, search raw string
              searchableText += (searchConfig.caseSensitive ? log.context : log.context.toLowerCase()) + ' ';
            }
          }

          // Perform search based on mode
          if (searchConfig.useRegex) {
            try {
              const regex = new RegExp(searchTerm, searchConfig.caseSensitive ? 'g' : 'gi');
              return regex.test(searchableText);
            } catch (e) {
              // Invalid regex, fall back to string search
              return searchableText.includes(searchTerm);
            }
          } else {
            return searchableText.includes(searchTerm);
          }
        });

        onFilteredLogsChange(
          filteredLogs, 
          searchConfig.query,
          {
            caseSensitive: searchConfig.caseSensitive,
            useRegex: searchConfig.useRegex,
            searchFields: searchConfig.searchFields
          }
        );
      } catch (error) {
        console.error('Search error:', error);
        onFilteredLogsChange(logs, '', { caseSensitive: false, useRegex: false, searchFields: { message: true, file: true, context: false } });
      }
    },
    [logs, onFilteredLogsChange]
  );

  // Debounced search with 300ms delay
  const debouncedSearch = useMemo(() => {
    let timeoutId: NodeJS.Timeout;
    return (searchConfig: SearchState) => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => performSearch(searchConfig), 300);
    };
  }, [performSearch]);

  // Handle search query change
  const handleQueryChange = useCallback((query: string) => {
    const newState = { ...searchState, query };
    setSearchState(newState);
    debouncedSearch(newState);
  }, [searchState, debouncedSearch]);

  // Handle search field toggles
  const handleFieldToggle = useCallback((field: keyof SearchState['searchFields']) => {
    const newState = {
      ...searchState,
      searchFields: {
        ...searchState.searchFields,
        [field]: !searchState.searchFields[field]
      }
    };
    setSearchState(newState);
    performSearch(newState);
  }, [searchState, performSearch]);

  // Handle search options
  const handleOptionToggle = useCallback((option: 'caseSensitive' | 'useRegex') => {
    const newState = { ...searchState, [option]: !searchState[option] };
    setSearchState(newState);
    performSearch(newState);
  }, [searchState, performSearch]);

  // Add to search history and clear
  const handleSearch = useCallback(() => {
    if (searchState.query.trim() && !searchHistory.includes(searchState.query)) {
      setSearchHistory(prev => [searchState.query, ...prev.slice(0, 9)]); // Keep last 10
    }
  }, [searchState.query, searchHistory]);

  // Clear search
  const handleClear = useCallback(() => {
    const newState = { ...searchState, query: '' };
    setSearchState(newState);
    onFilteredLogsChange(logs);
  }, [searchState, logs, onFilteredLogsChange]);

  // Use search from history
  const handleHistorySelect = useCallback((query: string) => {
    handleQueryChange(query);
  }, [handleQueryChange]);

  return (
    <div className={`bg-white dark:bg-dark-surface border-b border-gray-200 dark:border-dark-border ${className}`}>
      <div className="p-4">
        {/* Main Search Input */}
        <div className="flex items-center space-x-2 mb-3">
          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              value={searchState.query}
              onChange={(e) => handleQueryChange(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="Search logs..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-dark-bg text-gray-900 dark:text-white"
            />
            {searchState.query && (
              <button
                onClick={handleClear}
                className="absolute inset-y-0 right-0 pr-3 flex items-center"
              >
                <svg className="w-4 h-4 text-gray-400 hover:text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
          
          <button
            onClick={() => setShowAdvanced(!showAdvanced)}
            className={`px-3 py-2 text-xs rounded-md transition-colors ${
              showAdvanced
                ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/20 dark:text-primary-400'
                : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
            }`}
          >
            Advanced
          </button>
        </div>

        {/* Advanced Search Options */}
        {showAdvanced && (
          <div className="space-y-3 pt-3 border-t border-gray-200 dark:border-gray-700">
            {/* Search Fields */}
            <div>
              <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                Search In:
              </label>
              <div className="flex items-center space-x-4">
                {Object.entries(searchState.searchFields).map(([field, enabled]) => (
                  <label key={field} className="flex items-center text-xs">
                    <input
                      type="checkbox"
                      checked={enabled}
                      onChange={() => handleFieldToggle(field as keyof SearchState['searchFields'])}
                      className="mr-1 text-primary-600 focus:ring-primary-500"
                    />
                    <span className="text-gray-600 dark:text-gray-400 capitalize">
                      {field === 'file' ? 'File Path' : field}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Search Options */}
            <div>
              <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                Options:
              </label>
              <div className="flex items-center space-x-4">
                <label className="flex items-center text-xs">
                  <input
                    type="checkbox"
                    checked={searchState.caseSensitive}
                    onChange={() => handleOptionToggle('caseSensitive')}
                    className="mr-1 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="text-gray-600 dark:text-gray-400">Case Sensitive</span>
                </label>
                <label className="flex items-center text-xs">
                  <input
                    type="checkbox"
                    checked={searchState.useRegex}
                    onChange={() => handleOptionToggle('useRegex')}
                    className="mr-1 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="text-gray-600 dark:text-gray-400">Regex</span>
                </label>
              </div>
            </div>

            {/* Search History */}
            {searchHistory.length > 0 && (
              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                  Recent Searches:
                </label>
                <div className="flex flex-wrap gap-2">
                  {searchHistory.slice(0, 5).map((historyQuery, index) => (
                    <button
                      key={index}
                      onClick={() => handleHistorySelect(historyQuery)}
                      className="px-2 py-1 text-xs bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 rounded hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                    >
                      {historyQuery.length > 20 ? historyQuery.slice(0, 20) + '...' : historyQuery}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Search Results Summary */}
        {searchState.query && (
          <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {searchState.useRegex && (
                <span className="inline-flex items-center px-2 py-1 rounded text-xs bg-blue-100 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 mr-2">
                  REGEX
                </span>
              )}
              {searchState.caseSensitive && (
                <span className="inline-flex items-center px-2 py-1 rounded text-xs bg-orange-100 dark:bg-orange-900/20 text-orange-700 dark:text-orange-400 mr-2">
                  Aa
                </span>
              )}
              Searching in: {Object.entries(searchState.searchFields)
                .filter(([, enabled]) => enabled)
                .map(([field]) => field)
                .join(', ')}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default LogSearch;
