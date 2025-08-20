import { useState } from 'react';
import { BrowserRouter as Router } from 'react-router-dom';
import Sidebar from './components/Layout/Sidebar';
import Header from './components/Layout/Header';
import SiteManager from './components/DebugLogs/SiteManager';
import LogViewer from './components/DebugLogs/LogViewer';
import { Site } from './types';

// Debug Logs Section with Site Management
const DebugLogsSection = () => {
  const [activeSite, setActiveSite] = useState<Site | null>(null);
  const [isWatching, setIsWatching] = useState(true);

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
        <LogViewer 
          site={activeSite}
          isWatching={isWatching}
          onWatchingChange={setIsWatching}
        />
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
