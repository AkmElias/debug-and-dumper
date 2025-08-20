import React, { useState } from 'react';
import { BrowserRouter as Router } from 'react-router-dom';
import Sidebar from './components/Layout/Sidebar';
import Header from './components/Layout/Header';
import SiteManager from './components/DebugLogs/SiteManager';
import { Site } from './types';

// Debug Logs Section with Site Management
const DebugLogsSection = () => {
  const [activeSite, setActiveSite] = useState<Site | null>(null);

  const handleSiteSelected = (site: Site) => {
    setActiveSite(site);
  };

  return (
    <div className="h-full flex flex-col">
      <SiteManager 
        onSiteSelected={handleSiteSelected}
        activeSiteId={activeSite?.id}
      />
      
      {activeSite ? (
        <div className="flex-1 p-6">
          <div className="bg-white dark:bg-dark-surface rounded-lg border border-gray-200 dark:border-dark-border p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                {activeSite.name}
              </h3>
              <span className="text-sm text-gray-500 dark:text-gray-400 font-mono">
                {activeSite.logPath}
              </span>
            </div>
            
            <div className="text-center py-12">
              <svg className="w-16 h-16 mx-auto text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} 
                      d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              <h4 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                Log Viewer Coming Soon
              </h4>
              <p className="text-gray-500 dark:text-gray-400">
                File watching and log display will be implemented in the next chunk.
                <br />
                <span className="text-sm">Phase 2 - Chunk 2: File Watching & Log Display</span>
              </p>
            </div>
          </div>
        </div>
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

function App() {
  const [activeSection, setActiveSection] = useState<'logs' | 'dumper'>('logs');

  const renderContent = () => {
    switch (activeSection) {
      case 'logs':
        return <DebugLogsSection />;
      case 'dumper':
        return <DumperSection />;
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
