import { useState } from 'react';
import { BrowserRouter as Router } from 'react-router-dom';
import Sidebar from './components/Layout/Sidebar';
import Header from './components/Layout/Header';
import SiteManager from './components/DebugLogs/SiteManager';
import LogViewer from './components/DebugLogs/LogViewer';
import VirtualizedLogViewer from './components/DebugLogs/VirtualizedLogViewer';
import NotificationSettings from './components/Settings/NotificationSettings';
import { Site } from './types';

// Debug Logs Section with Site Management
const DebugLogsSection = () => {
  const [activeSite, setActiveSite] = useState<Site | null>(null);
  const [isWatching, setIsWatching] = useState(true);
  const [useVirtualization, setUseVirtualization] = useState(false);

  const handleSiteSelected = (site: Site) => {
    setActiveSite(site);
  };

  return (
    <div className="h-full flex flex-col">
      <SiteManager 
        onSiteSelected={handleSiteSelected}
        activeSiteId={activeSite?.id}
      />
      
      {/* Performance Mode Toggle */}
      {activeSite && (
        <div className="px-4 py-2 bg-blue-50 dark:bg-blue-900/10 border-b border-blue-200 dark:border-blue-800">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span className="text-sm font-medium text-blue-800 dark:text-blue-200">Performance Mode:</span>
              <button
                onClick={() => setUseVirtualization(!useVirtualization)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  useVirtualization 
                    ? 'bg-blue-600' 
                    : 'bg-gray-200 dark:bg-gray-700'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    useVirtualization ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
              <span className="text-sm text-blue-700 dark:text-blue-300 font-medium">
                {useVirtualization ? '⚡ Virtualized (1000+ entries)' : '🎨 Standard (8 beautiful entries)'}
              </span>
            </div>
            <div className="text-xs text-blue-600 dark:text-blue-400">
              {useVirtualization 
                ? '🚀 High-performance mode with react-window - handles thousands of logs smoothly' 
                : '✨ Beautiful detailed mode - perfect for viewing and analyzing individual logs'
              }
            </div>
          </div>
        </div>
      )}
      
      {activeSite ? (
        useVirtualization ? (
          <VirtualizedLogViewer 
            site={activeSite}
            isWatching={isWatching}
            onWatchingChange={setIsWatching}
          />
        ) : (
          <LogViewer 
            site={activeSite}
            isWatching={isWatching}
            onWatchingChange={setIsWatching}
          />
        )
      ) : (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <svg className="w-16 h-16 mx-auto text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} 
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <p className="text-gray-500 dark:text-gray-400">
              Select a site from the tabs above to view its debug logs
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

const DumperSection = () => (
  <div className="p-6">
    <h2 className="text-2xl font-bold mb-4">Interactive Dumper</h2>
    <p className="text-gray-600 dark:text-gray-400">
      Interactive dumper section will be implemented in Phase 3. 
      This will include real-time dump receiving and beautiful variable exploration.
    </p>
  </div>
);

const SettingsSection = () => (
  <div className="p-6 space-y-6">
    <div>
      <h2 className="text-2xl font-bold mb-2">Settings</h2>
      <p className="text-gray-600 dark:text-gray-400">
        Configure your WordPress Debug & Dumper preferences
      </p>
    </div>
    
    <NotificationSettings />
  </div>
);

function App() {
  const [activeSection, setActiveSection] = useState<'logs' | 'dumper' | 'settings'>('logs');

  const renderContent = () => {
    switch (activeSection) {
      case 'logs':
        return <DebugLogsSection />;
      case 'dumper':
        return <DumperSection />;
      case 'settings':
        return <SettingsSection />;
      default:
        return <DebugLogsSection />;
    }
  };

  return (
    <Router>
      <div className="flex h-screen bg-gray-50 dark:bg-dark-bg">
        {/* Sidebar */}
        <div className="w-64 bg-white dark:bg-dark-surface border-r border-gray-200 dark:border-dark-border">
          <Sidebar 
            activeSection={activeSection} 
            onSectionChange={setActiveSection} 
          />
        </div>

        {/* Main Content */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <Header />
          <main className="flex-1 overflow-auto">
            {renderContent()}
          </main>
        </div>
      </div>
    </Router>
  );
}

export default App;
