# WP Debug & Dumper – Copilot Instructions

This project is a **cross-platform desktop app built with Electron + React** that combines two powerful tools:
1. **Debug Log Watcher** - Real-time WordPress debug log monitoring
2. **Laravel-style Dumper** - Beautiful variable dumping interface with separate menu

It should feel like a **Laravel Telescope / Symfony VarDumper** style tool, but enhanced for WordPress developers.  

---

## 🎯 Project Context

- WordPress has a `debug.log` file that varies in format across sites.  
- Developers need a **beautiful, real-time log viewer** instead of using tail or opening giant log files.  
- The app should support **multiple sites at once** with **tabbed UI**.  
- It should provide a custom `wp_dump()` function (via plugin) that sends **Symfony VarDumper output** into the log.  
- Desktop app then pretty-prints arrays, objects, and JSON like DevTools.
- **NEW**: Dedicated dumper interface with separate menu for interactive variable inspection and debugging.
- **NEW**: Laravel dd() style dumper that works independently from log files for immediate debugging.  

---

## 🚀 Core Features

### 📋 Main Navigation
- **Sidebar Menu** with two main sections:
  1. **Debug Logs** - File-based log watching
  2. **Dumper** - Interactive variable dumping interface
- **Modern UI** with smooth transitions between sections

### 🗂️ Debug Logs Section

1. **Multi-site Tabs**
   - Each tab represents a WordPress site's log file.
   - Tabs store:
     - Site name (user input).
     - File path (selected via Electron file picker).
   - Configurations saved locally (JSON file or SQLite).

2. **Log Watching**
   - Use `chokidar` or Node's `fs.watch` to tail log files.
   - Handle huge logs efficiently:
     - Load last 500 lines by default.
     - Support infinite scroll for older lines.
   - Send new lines via IPC to React renderer.

3. **Log Viewer UI**
   - Implement with `react-virtualized` for large log performance.
   - Color-coded severity:
     - DEBUG = gray
     - INFO = blue
     - WARNING = yellow
     - ERROR = red
     - CRITICAL = red background
     - DUMP = purple
   - Click on entry → open detail panel (full content, stack trace, dump tree).

### 🔍 Interactive Dumper Section

8. **Laravel-style Dumper Interface**
   - **Separate Menu Item** - "Dumper" in main navigation
   - **Beautiful Dashboard** with:
     - Live dump feed (newest at top)
     - Search and filter capabilities
     - Clear all dumps button
     - Export dumps functionality
   - **Card-based Layout** - Each dump in its own card with:
     - Timestamp and source file info
     - Collapsible/expandable content
     - Copy to clipboard button
     - Delete individual dump option

9. **Enhanced wp_dump() Function**
   - Two modes:
     - **Log Mode**: `wp_dump($data, $label, 'log')` → writes to debug.log
     - **Dumper Mode**: `wp_dump($data, $label, 'dumper')` → sends to dumper interface
   - **Real-time Communication**:
     - HTTP endpoint or WebSocket connection
     - Desktop app listens on configurable port (default: 3737)
     - WordPress plugin sends dumps via HTTP POST
   - **Rich Data Support**:
     - PHP objects, arrays, scalars
     - Database query results
     - WordPress hooks and filters data
     - Custom labels and context

10. **Advanced Dumper Features**
    - **Interactive Object Explorer**:
      - Collapsible tree view for nested data
      - Type annotations (string, int, object, etc.)
      - Memory usage indicators
      - Object method listing
    - **Multiple Display Modes**:
      - Tree view (default)
      - Table view for arrays
      - Raw JSON view
      - Pretty-printed view
    - **Smart Filtering**:
      - Filter by data type
      - Filter by source file
      - Filter by custom labels
      - Search within dump content
    - **Dump Comparison**:
      - Compare two dumps side-by-side
      - Highlight differences
      - Useful for debugging state changes

11. **WordPress Integration**
    - **Plugin Architecture**:
      - Lightweight WordPress plugin
      - Settings page for configuration
      - Enable/disable dumper endpoint
      - Configure connection settings
    - **Security Features**:
      - Local network only by default
      - Optional API key authentication
      - IP whitelist support
      - Disable in production environments

4. **Symfony Dumper + JSON Rendering**
   - WordPress plugin provides `wp_dump($data, $label = null)`:
     - Uses Symfony VarDumper.
     - Writes output with `[DUMP]` marker into `debug.log`.
   - Desktop app detects `[DUMP]` → renders data as collapsible tree using `react-json-tree`.
   - JSON strings inside logs should also render prettily.

5. **Controls**
   - Clear logs:
     - View-only (clear current session).
     - File truncate (`fs.truncate`).
   - Pause/Resume auto-scroll.
   - Search & filter logs:
     - By keyword.
     - By severity.
     - By date/time.

6. **Notifications**
   - On new ERROR/CRITICAL, show desktop notification via Electron Notifications API.
   - Clicking the notification:
     - Opens correct site tab.
     - Scrolls to entry.

7. **Persistence**
   - Save user's site tabs (names + paths).
   - Load them automatically at app startup.

---

## 🛠️ Tech Stack

- **Electron** → Desktop shell + IPC + notifications + HTTP server for dumper.  
- **React + TailwindCSS** → Frontend UI with beautiful components.  
- **chokidar** → File watching for debug logs.  
- **react-virtualized** → Infinite scroll for logs.  
- **react-json-tree** → Dumper/JSON rendering with interactive exploration.
- **express** → HTTP server for receiving dumps from WordPress.
- **socket.io** → Real-time communication for live dumps.
- **SQLite or JSON file** → Store site configs and dump history.  
- **react-router** → Navigation between Debug Logs and Dumper sections.
- **framer-motion** → Smooth animations and transitions.  

---

## 📂 Suggested Folder Structure

```
debug-and-dumper/
├── package.json
├── main.js                          # Electron main process
├── preload.js                       # Electron preload script
├── server/                          # HTTP server for dumper endpoint
│   ├── index.js                     # Express server setup
│   ├── routes/                      
│   │   └── dumps.js                 # API routes for receiving dumps
│   └── middleware/                  
│       └── auth.js                  # Security middleware
├── src/                            # React frontend
│   ├── App.js                      # Main app component with router
│   ├── index.js                    # React entry point
│   ├── components/
│   │   ├── Layout/
│   │   │   ├── Sidebar.js          # Main navigation menu
│   │   │   └── Header.js           # App header
│   │   ├── DebugLogs/
│   │   │   ├── LogTabs.js          # Site tabs management
│   │   │   ├── LogViewer.js        # Virtualized log display
│   │   │   ├── LogEntry.js         # Individual log entry
│   │   │   └── LogControls.js      # Search, filter, clear controls
│   │   ├── Dumper/
│   │   │   ├── DumperDashboard.js  # Main dumper interface
│   │   │   ├── DumpCard.js         # Individual dump card
│   │   │   ├── DumpViewer.js       # Interactive dump explorer
│   │   │   ├── DumpFilters.js      # Filter and search controls
│   │   │   └── DumpComparison.js   # Side-by-side dump comparison
│   │   └── Common/
│   │       ├── JsonTree.js         # Reusable JSON tree component
│   │       ├── SearchBox.js        # Reusable search component
│   │       └── Button.js           # Styled button components
│   ├── hooks/
│   │   ├── useFileWatcher.js       # Custom hook for log file watching
│   │   ├── useDumper.js            # Custom hook for dumper communication
│   │   └── useLocalStorage.js      # Persistent settings hook
│   ├── utils/
│   │   ├── logParser.js            # WordPress log parsing utilities
│   │   ├── dumpFormatter.js        # Dump data formatting
│   │   └── notifications.js        # Desktop notification helpers
│   └── styles/
│       └── index.css               # TailwindCSS styles
├── wordpress-plugin/               # WordPress integration
│   ├── wp-debug-dumper.php         # Main plugin file
│   ├── includes/
│   │   ├── class-dumper.php        # Core dumper functionality
│   │   └── class-settings.php      # Plugin settings page
│   └── assets/
│       └── admin.css               # Admin styles
└── build/                          # Electron build output
    └── ...
```

## 🔧 Implementation Priority

### Phase 1: Core Structure
1. Set up Electron + React boilerplate
2. Create main navigation with sidebar
3. Implement basic routing between sections

### Phase 2: Debug Logs (Existing Features)
1. File watching and log parsing
2. Multi-site tab management
3. Virtualized log display

### Phase 3: Interactive Dumper
1. HTTP server setup in Electron main process
2. WordPress plugin with wp_dump() function
3. Real-time dump receiving and display
4. Interactive dump exploration UI

### Phase 4: Advanced Features
1. Dump comparison functionality
2. Enhanced filtering and search
3. Export/import capabilities
4. Performance optimizations

---

## 💡 Key UI/UX Considerations

- **Sidebar Navigation**: Clean, modern sidebar with icons and labels
- **Smooth Transitions**: Use Framer Motion for page transitions
- **Dark/Light Theme**: Support both themes with toggle
- **Responsive Design**: Works well on different screen sizes
- **Keyboard Shortcuts**: Power-user friendly shortcuts
- **Context Menus**: Right-click menus for common actions
- **Drag & Drop**: Drag log files to create new tabs
- **Status Indicators**: Show connection status, file watching status
- **Loading States**: Beautiful loading animations throughout

