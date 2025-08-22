import React, { useState, useCallback, useEffect } from 'react';
import { LogFileService, LogFileInfo } from '../../services/LogFileService';

interface FileManagerProps {
  onFileSelected: (filePath: string) => void;
  onWatchingChange: (isWatching: boolean) => void;
  className?: string;
}

interface FileStatus {
  isLoading: boolean;
  error: string | null;
  selectedFile: string | null;
  fileInfo: LogFileInfo | null;
}

const FileManager: React.FC<FileManagerProps> = ({ 
  onFileSelected, 
  onWatchingChange,
  className = '' 
}) => {
  const [status, setStatus] = useState<FileStatus>({
    isLoading: false,
    error: null,
    selectedFile: null,
    fileInfo: null
  });
  
  const [recentFiles, setRecentFiles] = useState<string[]>([]);
  const logFileService = LogFileService.getInstance();

  // Load recent files from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('recentLogFiles');
    if (saved) {
      try {
        setRecentFiles(JSON.parse(saved));
      } catch (error) {
        console.error('Error loading recent files:', error);
      }
    }
  }, []);

  // Save recent files to localStorage
  const saveRecentFiles = useCallback((files: string[]) => {
    const uniqueFiles = Array.from(new Set(files)).slice(0, 5); // Keep last 5 unique files
    setRecentFiles(uniqueFiles);
    localStorage.setItem('recentLogFiles', JSON.stringify(uniqueFiles));
  }, []);

  // Handle file selection
  const handleSelectFile = useCallback(async () => {
    setStatus(prev => ({ ...prev, isLoading: true, error: null }));
    
    try {
      const filePath = await logFileService.selectLogFile();
      
      if (filePath) {
        setStatus(prev => ({ ...prev, selectedFile: filePath }));
        
        // Add to recent files
        const newRecent = [filePath, ...recentFiles.filter(f => f !== filePath)];
        saveRecentFiles(newRecent);
        
        // Notify parent component
        onFileSelected(filePath);
        
        // Get file info
        const fileInfo = logFileService.getFileInfo(filePath);
        setStatus(prev => ({ ...prev, fileInfo }));
      }
    } catch (error) {
      setStatus(prev => ({ 
        ...prev, 
        error: `Failed to select file: ${error instanceof Error ? error.message : 'Unknown error'}` 
      }));
    } finally {
      setStatus(prev => ({ ...prev, isLoading: false }));
    }
  }, [logFileService, recentFiles, saveRecentFiles, onFileSelected]);

  // Handle recent file selection
  const handleRecentFileSelect = useCallback(async (filePath: string) => {
    setStatus(prev => ({ ...prev, isLoading: true, error: null, selectedFile: filePath }));
    
    try {
      // Check if file still exists by trying to read it
      await logFileService.readLogFile(filePath);
      
      // Move to top of recent files
      const newRecent = [filePath, ...recentFiles.filter(f => f !== filePath)];
      saveRecentFiles(newRecent);
      
      // Notify parent component
      onFileSelected(filePath);
      
      // Get file info
      const fileInfo = logFileService.getFileInfo(filePath);
      setStatus(prev => ({ ...prev, fileInfo }));
    } catch (error) {
      setStatus(prev => ({ 
        ...prev, 
        error: `Failed to load file: ${error instanceof Error ? error.message : 'File may no longer exist'}` 
      }));
      
      // Remove from recent files if it doesn't exist
      const newRecent = recentFiles.filter(f => f !== filePath);
      saveRecentFiles(newRecent);
    } finally {
      setStatus(prev => ({ ...prev, isLoading: false }));
    }
  }, [logFileService, recentFiles, saveRecentFiles, onFileSelected]);

  // Handle watching toggle
  const handleWatchingToggle = useCallback(async () => {
    if (!status.selectedFile || !status.fileInfo) return;
    
    try {
      if (status.fileInfo.isWatching) {
        const success = await logFileService.stopWatching(status.selectedFile);
        if (success) {
          onWatchingChange(false);
          const updatedInfo = logFileService.getFileInfo(status.selectedFile);
          setStatus(prev => ({ ...prev, fileInfo: updatedInfo }));
        }
      } else {
        // Watching will be handled by parent component
        onWatchingChange(true);
        const updatedInfo = logFileService.getFileInfo(status.selectedFile);
        setStatus(prev => ({ ...prev, fileInfo: updatedInfo }));
      }
    } catch (error) {
      setStatus(prev => ({ 
        ...prev, 
        error: `Failed to toggle watching: ${error instanceof Error ? error.message : 'Unknown error'}` 
      }));
    }
  }, [status.selectedFile, status.fileInfo, logFileService, onWatchingChange]);

  // Clear recent files
  const handleClearRecent = useCallback(() => {
    setRecentFiles([]);
    localStorage.removeItem('recentLogFiles');
  }, []);

  // Format file size
  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Get short file name
  const getFileName = (path: string): string => {
    return path.split('/').pop() || path;
  };

  return (
    <div className={`bg-white dark:bg-dark-surface border border-gray-200 dark:border-dark-border rounded-lg ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-dark-border">
        <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100">
          Debug Log File
        </h3>
        
        {status.fileInfo && (
          <div className="flex items-center space-x-2">
            {status.fileInfo.isWatching && (
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-200">
                <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse mr-1"></div>
                Watching
              </span>
            )}
            
            <button
              onClick={handleWatchingToggle}
              disabled={!status.selectedFile}
              className="btn-secondary text-xs"
            >
              {status.fileInfo.isWatching ? 'Stop Watching' : 'Start Watching'}
            </button>
          </div>
        )}
      </div>

      {/* File Selection */}
      <div className="p-4 space-y-4">
        {/* Current File Info */}
        {status.selectedFile && status.fileInfo && (
          <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3">
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                  {getFileName(status.selectedFile)}
                </h4>
                <p className="text-xs text-gray-500 dark:text-gray-400 truncate mt-1">
                  {status.selectedFile}
                </p>
                <div className="flex items-center space-x-4 mt-2 text-xs text-gray-600 dark:text-gray-400">
                  <span>Size: {formatFileSize(status.fileInfo.size)}</span>
                  <span>Modified: {status.fileInfo.lastModified.toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* File Selection Buttons */}
        <div className="flex flex-col sm:flex-row gap-2">
          <button
            onClick={handleSelectFile}
            disabled={status.isLoading}
            className="btn-primary flex-1 flex items-center justify-center space-x-2"
          >
            {status.isLoading ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                <span>Loading...</span>
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <span>{status.selectedFile ? 'Change File' : 'Select Log File'}</span>
              </>
            )}
          </button>
        </div>

        {/* Recent Files */}
        {recentFiles.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                Recent Files
              </label>
              <button
                onClick={handleClearRecent}
                className="text-xs text-gray-500 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-400"
              >
                Clear
              </button>
            </div>
            
            <div className="space-y-1 max-h-32 overflow-y-auto">
              {recentFiles.map((filePath, index) => (
                <button
                  key={index}
                  onClick={() => handleRecentFileSelect(filePath)}
                  disabled={status.isLoading}
                  className={`w-full text-left p-2 text-xs rounded-md transition-colors ${
                    filePath === status.selectedFile
                      ? 'bg-primary-100 text-primary-800 dark:bg-primary-900/20 dark:text-primary-200'
                      : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                  }`}
                >
                  <div className="font-medium truncate">{getFileName(filePath)}</div>
                  <div className="text-gray-500 dark:text-gray-400 truncate">{filePath}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Error Display */}
        {status.error && (
          <div className="bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800 rounded-md p-3">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-red-800 dark:text-red-200">
                  File Error
                </h3>
                <div className="mt-2 text-sm text-red-700 dark:text-red-300">
                  {status.error}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Usage Instructions */}
        {!status.selectedFile && (
          <div className="bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800 rounded-md p-3">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-blue-800 dark:text-blue-200">
                  Getting Started
                </h3>
                <div className="mt-2 text-sm text-blue-700 dark:text-blue-300">
                  <p>Select your WordPress debug.log file to start monitoring logs in real-time.</p>
                  <p className="mt-1">Common locations:</p>
                  <ul className="mt-1 list-disc list-inside text-xs">
                    <li>/wp-content/debug.log</li>
                    <li>/wp-content/uploads/debug.log</li>
                    <li>/var/log/apache2/error.log</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default FileManager;
