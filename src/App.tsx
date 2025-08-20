import React, { useState } from 'react';
import { BrowserRouter as Router } from 'react-router-dom';
import Sidebar from './components/Layout/Sidebar';
import Header from './components/Layout/Header';

// Main sections that will be implemented in phases
const DebugLogsSection = () => (
  <div className="p-6">
    <h2 className="text-2xl font-bold mb-4">Debug Logs</h2>
    <p className="text-gray-600 dark:text-gray-400">
      Debug logs section will be implemented in Phase 2. 
      This will include file watching, multi-site tabs, and log visualization.
    </p>
  </div>
);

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
