import React, { useState } from 'react';
import { Site } from '../../types';
import { useSettings } from '../../hooks/useSettings';

interface SiteManagerProps {
  onSiteSelected: (site: Site) => void;
  activeSiteId?: string;
}

const SiteManager: React.FC<SiteManagerProps> = ({ onSiteSelected, activeSiteId }) => {
  const { settings, addSite, removeSite } = useSettings();
  const [showAddForm, setShowAddForm] = useState(false);
  const [siteName, setSiteName] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  const handleAddSite = async () => {
    if (!siteName.trim()) return;

    setIsAdding(true);
    try {
      // Open file picker
      if (window.electronAPI) {
        const logPath = await window.electronAPI.selectLogFile();
        
        if (logPath) {
          const newSite = await addSite({
            name: siteName.trim(),
            logPath,
            isActive: true,
            color: generateSiteColor()
          });
          
          setSiteName('');
          setShowAddForm(false);
          onSiteSelected(newSite);
        }
      } else {
        // Development mode fallback (browser testing)
        console.log('Running in browser mode - simulating file selection');
        alert('Running in browser mode. Use "npm run dev" to test Electron file picker.\n\nFor now, I\'ll create a demo site with a mock file path.');
        
        const mockLogPath = '/Users/demo/wordpress/wp-content/debug.log';
        const newSite = await addSite({
          name: siteName.trim(),
          logPath: mockLogPath,
          isActive: true,
          color: generateSiteColor()
        });
        
        setSiteName('');
        setShowAddForm(false);
        onSiteSelected(newSite);
      }
    } catch (error) {
      console.error('Failed to add site:', error);
      alert('Failed to add site: ' + (error instanceof Error ? error.message : String(error)));
    } finally {
      setIsAdding(false);
    }
  };

  const handleRemoveSite = async (siteId: string) => {
    if (window.confirm('Are you sure you want to remove this site?')) {
      try {
        await removeSite(siteId);
      } catch (error) {
        console.error('Failed to remove site:', error);
      }
    }
  };

  if (settings.sites.length === 0 && !showAddForm) {
    return (
      <div className="p-6 text-center">
        <div className="max-w-md mx-auto">
          <svg className="w-16 h-16 mx-auto text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} 
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
            No log files added
          </h3>
          <p className="text-gray-500 dark:text-gray-400 mb-6">
            Add your first WordPress debug log file to start monitoring errors and dumps.
          </p>
          <button
            onClick={() => setShowAddForm(true)}
            className="btn-primary"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Add Log File
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="border-b border-gray-200 dark:border-dark-border">
      {/* Site Tabs */}
      <div className="flex items-center px-4 py-2 space-x-2 overflow-x-auto">
        {settings.sites.map(site => (
          <div
            key={site.id}
            className={`flex items-center rounded-md text-sm font-medium whitespace-nowrap transition-colors ${
              activeSiteId === site.id
                ? 'bg-primary-100 text-primary-700 dark:bg-primary-900 dark:text-primary-200'
                : 'text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-dark-surface'
            }`}
          >
            <button
              onClick={() => onSiteSelected(site)}
              className="flex items-center px-3 py-2 flex-1"
            >
              <div 
                className="w-2 h-2 rounded-full mr-2"
                style={{ backgroundColor: site.color }}
              />
              {site.name}
            </button>
            <button
              onClick={() => handleRemoveSite(site.id)}
              className="p-2 rounded-r-md hover:bg-red-100 dark:hover:bg-red-900/20 transition-colors"
              title="Remove site"
            >
              <svg className="w-3 h-3 text-gray-400 hover:text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        ))}

        {/* Add Site Button */}
        {!showAddForm && (
          <button
            onClick={() => setShowAddForm(true)}
            className="flex items-center px-3 py-2 text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 border border-dashed border-gray-300 dark:border-gray-600 rounded-md hover:border-gray-400 dark:hover:border-gray-500 transition-colors"
          >
            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Add Site & Select Log File
          </button>
        )}
      </div>

      {/* Add Site Form */}
      {showAddForm && (
        <div className="px-4 py-3 bg-gray-50 dark:bg-dark-surface border-t border-gray-200 dark:border-dark-border">
          <div className="flex items-center space-x-2">
            <input
              type="text"
              value={siteName}
              onChange={(e) => setSiteName(e.target.value)}
              placeholder="Site name (e.g., My WordPress Site)"
              className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-dark-bg text-gray-900 dark:text-white"
              onKeyPress={(e) => e.key === 'Enter' && siteName.trim() && handleAddSite()}
              disabled={isAdding}
              autoFocus
            />
            <button
              onClick={handleAddSite}
              disabled={!siteName.trim() || isAdding}
              className="btn-primary text-sm disabled:opacity-50 disabled:cursor-not-allowed"
              title={!siteName.trim() ? "Please enter a site name first" : "Select log file"}
            >
              {isAdding ? (
                <>
                  <svg className="w-4 h-4 mr-1 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  Adding...
                </>
              ) : (
                'Add & Select File'
              )}
            </button>
            <button
              onClick={() => {
                setShowAddForm(false);
                setSiteName('');
              }}
              className="btn-secondary text-sm"
              disabled={isAdding}
            >
              Cancel
            </button>
          </div>
          {!siteName.trim() && (
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 pl-1">
              👆 Enter a name for your WordPress site, then click "Add & Select File" to choose the debug.log file
            </p>
          )}
        </div>
      )}
    </div>
  );
};

// Generate a random color for new sites
function generateSiteColor(): string {
  const colors = [
    '#3b82f6', // blue
    '#10b981', // green  
    '#f59e0b', // yellow
    '#ef4444', // red
    '#8b5cf6', // purple
    '#06b6d4', // cyan
    '#f97316', // orange
    '#84cc16', // lime
  ];
  
  return colors[Math.floor(Math.random() * colors.length)];
}

export default SiteManager;
