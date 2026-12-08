import React, { useState, useEffect } from 'react';
import { AudioPlayerProvider } from './contexts/AudioPlayerContext';
import FileUpload from './components/FileUpload';
import NowPlaying from './components/NowPlaying';
import PlayerControls from './components/PlayerControls';
import AudioVisualizer from './components/AudioVisualizer';
import PlaylistSidebar from './components/PlaylistSidebar';
import useKeyboardShortcuts from './hooks/useKeyboardShortcuts';
import { 
  loadVolume, 
  loadRepeatMode, 
  loadShuffleMode,
  loadCurrentPlaylist 
} from './utils/localStorage';
import './App.css';

function AppContent() {
  const [showPlaylist, setShowPlaylist] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  
  // Initialize keyboard shortcuts
  const { shortcuts } = useKeyboardShortcuts();

  const handleOpenPlaylist = () => {
    setShowPlaylist(true);
  };

  const handleClosePlaylist = () => {
    setShowPlaylist(false);
  };

  const toggleShortcuts = () => {
    setShowShortcuts(!showShortcuts);
  };

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-content">
          <h1 className="app-title">
            <span className="music-note">🎵</span>
            Music Player
          </h1>
          <button 
            className="shortcuts-btn"
            onClick={toggleShortcuts}
            title="Keyboard Shortcuts"
          >
            ⌨️
          </button>
        </div>
      </header>

      <main className="app-main">
        {/* File Upload Section */}
        <section className="upload-section">
          <FileUpload />
        </section>

        {/* Now Playing Section */}
        <section className="now-playing-section">
          <NowPlaying />
        </section>

        {/* Audio Visualizer */}
        <section className="visualizer-section">
          <AudioVisualizer 
            width={800} 
            height={200} 
            barCount={64}
          />
        </section>

        {/* Player Controls */}
        <section className="controls-section">
          <PlayerControls onOpenPlaylist={handleOpenPlaylist} />
        </section>
      </main>

      {/* Playlist Sidebar */}
      <PlaylistSidebar 
        isOpen={showPlaylist}
        onClose={handleClosePlaylist}
      />

      {/* Keyboard Shortcuts Modal */}
      {showShortcuts && (
        <div className="shortcuts-modal">
          <div className="shortcuts-overlay" onClick={toggleShortcuts}></div>
          <div className="shortcuts-content">
            <div className="shortcuts-header">
              <h2>Keyboard Shortcuts</h2>
              <button onClick={toggleShortcuts} className="close-shortcuts">
                ✕
              </button>
            </div>
            <div className="shortcuts-list">
              {shortcuts.map((shortcut, index) => (
                <div key={index} className="shortcut-item">
                  <kbd className="shortcut-key">{shortcut.key}</kbd>
                  <span className="shortcut-description">{shortcut.description}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Background Animation */}
      <div className="app-background">
        <div className="background-gradient"></div>
        <div className="floating-notes">
          {[...Array(20)].map((_, i) => (
            <div key={i} className="note" style={{
              left: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 10}s`,
              animationDuration: `${15 + Math.random() * 10}s`
            }}>
              🎵
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function App() {
  return (
    <AudioPlayerProvider>
      <AppContent />
    </AudioPlayerProvider>
  );
}

export default App;
