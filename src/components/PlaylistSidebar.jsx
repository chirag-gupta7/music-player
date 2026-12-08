import React, { useState, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faPlay, 
  faPause, 
  faTrash, 
  faPlus,
  faList,
  faMusic,
  faTimes,
  faEdit,
  faSave
} from '@fortawesome/free-solid-svg-icons';
import { useAudioPlayer } from '../contexts/AudioPlayerContext';
import { formatTime } from '../utils/audioUtils';
import { 
  loadPlaylists, 
  createPlaylist, 
  deletePlaylist, 
  updatePlaylist,
  saveCurrentPlaylist 
} from '../utils/localStorage';
import './PlaylistSidebar.css';

const PlaylistSidebar = ({ isOpen, onClose }) => {
  const { 
    playlist, 
    currentTrack, 
    isPlaying, 
    currentPlaylistIndex,
    playTrackAtIndex, 
    removeFromPlaylist,
    setPlaylist,
    togglePlay
  } = useAudioPlayer();

  const [savedPlaylists, setSavedPlaylists] = useState([]);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [editingPlaylist, setEditingPlaylist] = useState(null);
  const [editingName, setEditingName] = useState('');

  // Load saved playlists on component mount
  useEffect(() => {
    const playlists = loadPlaylists();
    setSavedPlaylists(playlists);
  }, []);

  // Save current playlist to localStorage whenever it changes
  useEffect(() => {
    if (playlist.length > 0) {
      saveCurrentPlaylist(playlist);
    }
  }, [playlist]);

  const handleCreatePlaylist = () => {
    if (newPlaylistName.trim()) {
      const newPlaylist = createPlaylist(newPlaylistName.trim(), playlist);
      setSavedPlaylists(prev => [...prev, newPlaylist]);
      setNewPlaylistName('');
      setShowCreateForm(false);
    }
  };

  const handleDeletePlaylist = (playlistId) => {
    if (window.confirm('Are you sure you want to delete this playlist?')) {
      deletePlaylist(playlistId);
      setSavedPlaylists(prev => prev.filter(p => p.id !== playlistId));
    }
  };

  const handleLoadPlaylist = (savedPlaylist) => {
    setPlaylist(savedPlaylist.tracks);
  };

  const handleStartEditing = (playlist) => {
    setEditingPlaylist(playlist.id);
    setEditingName(playlist.name);
  };

  const handleSaveEdit = (playlistId) => {
    if (editingName.trim()) {
      const updatedPlaylist = updatePlaylist(playlistId, { name: editingName.trim() });
      if (updatedPlaylist) {
        setSavedPlaylists(prev => 
          prev.map(p => p.id === playlistId ? updatedPlaylist : p)
        );
      }
    }
    setEditingPlaylist(null);
    setEditingName('');
  };

  const handleCancelEdit = () => {
    setEditingPlaylist(null);
    setEditingName('');
  };

  const handleTrackPlay = (index) => {
    if (index === currentPlaylistIndex && currentTrack) {
      togglePlay();
    } else {
      playTrackAtIndex(index);
    }
  };

  const handleRemoveTrack = (index) => {
    removeFromPlaylist(index);
  };

  if (!isOpen) return null;

  return (
    <div className="playlist-sidebar">
      <div className="playlist-sidebar-overlay" onClick={onClose}></div>
      <div className="playlist-sidebar-content">
        <div className="playlist-sidebar-header">
          <h2>
            <FontAwesomeIcon icon={faList} />
            Playlists
          </h2>
          <button className="close-button" onClick={onClose}>
            <FontAwesomeIcon icon={faTimes} />
          </button>
        </div>

        <div className="playlist-sidebar-body">
          {/* Current Playlist */}
          <div className="current-playlist-section">
            <div className="section-header">
              <h3>Now Playing Queue ({playlist.length})</h3>
              {playlist.length > 0 && (
                <button 
                  className="create-playlist-btn"
                  onClick={() => setShowCreateForm(true)}
                  title="Save current queue as playlist"
                >
                  <FontAwesomeIcon icon={faPlus} />
                </button>
              )}
            </div>

            {/* Create playlist form */}
            {showCreateForm && (
              <div className="create-playlist-form">
                <input
                  type="text"
                  value={newPlaylistName}
                  onChange={(e) => setNewPlaylistName(e.target.value)}
                  placeholder="Playlist name"
                  onKeyPress={(e) => e.key === 'Enter' && handleCreatePlaylist()}
                  autoFocus
                />
                <div className="form-buttons">
                  <button onClick={handleCreatePlaylist}>
                    <FontAwesomeIcon icon={faSave} />
                  </button>
                  <button onClick={() => {
                    setShowCreateForm(false);
                    setNewPlaylistName('');
                  }}>
                    <FontAwesomeIcon icon={faTimes} />
                  </button>
                </div>
              </div>
            )}

            <div className="track-list">
              {playlist.length === 0 ? (
                <div className="empty-playlist">
                  <FontAwesomeIcon icon={faMusic} />
                  <p>No tracks in queue</p>
                  <p>Upload some music to get started!</p>
                </div>
              ) : (
                playlist.map((track, index) => (
                  <div 
                    key={track.id} 
                    className={`track-item ${index === currentPlaylistIndex ? 'active' : ''}`}
                  >
                    <button 
                      className="play-button"
                      onClick={() => handleTrackPlay(index)}
                    >
                      <FontAwesomeIcon 
                        icon={
                          index === currentPlaylistIndex && isPlaying 
                            ? faPause 
                            : faPlay
                        } 
                      />
                    </button>
                    
                    <div className="track-info">
                      <div className="track-title">{track.title}</div>
                      <div className="track-artist">{track.artist}</div>
                    </div>
                    
                    <div className="track-duration">
                      {formatTime(track.duration)}
                    </div>
                    
                    <button 
                      className="remove-button"
                      onClick={() => handleRemoveTrack(index)}
                      title="Remove from queue"
                    >
                      <FontAwesomeIcon icon={faTrash} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Saved Playlists */}
          <div className="saved-playlists-section">
            <h3>Saved Playlists ({savedPlaylists.length})</h3>
            
            <div className="saved-playlists-list">
              {savedPlaylists.length === 0 ? (
                <div className="empty-playlists">
                  <FontAwesomeIcon icon={faList} />
                  <p>No saved playlists</p>
                </div>
              ) : (
                savedPlaylists.map((savedPlaylist) => (
                  <div key={savedPlaylist.id} className="saved-playlist-item">
                    <div className="playlist-info">
                      {editingPlaylist === savedPlaylist.id ? (
                        <div className="edit-form">
                          <input
                            type="text"
                            value={editingName}
                            onChange={(e) => setEditingName(e.target.value)}
                            onKeyPress={(e) => {
                              if (e.key === 'Enter') handleSaveEdit(savedPlaylist.id);
                              if (e.key === 'Escape') handleCancelEdit();
                            }}
                            autoFocus
                          />
                          <div className="edit-buttons">
                            <button onClick={() => handleSaveEdit(savedPlaylist.id)}>
                              <FontAwesomeIcon icon={faSave} />
                            </button>
                            <button onClick={handleCancelEdit}>
                              <FontAwesomeIcon icon={faTimes} />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="playlist-name">{savedPlaylist.name}</div>
                          <div className="playlist-meta">
                            {savedPlaylist.tracks.length} track{savedPlaylist.tracks.length !== 1 ? 's' : ''}
                          </div>
                        </>
                      )}
                    </div>
                    
                    {editingPlaylist !== savedPlaylist.id && (
                      <div className="playlist-actions">
                        <button 
                          onClick={() => handleLoadPlaylist(savedPlaylist)}
                          title="Load playlist"
                        >
                          <FontAwesomeIcon icon={faPlay} />
                        </button>
                        <button 
                          onClick={() => handleStartEditing(savedPlaylist)}
                          title="Rename playlist"
                        >
                          <FontAwesomeIcon icon={faEdit} />
                        </button>
                        <button 
                          onClick={() => handleDeletePlaylist(savedPlaylist.id)}
                          title="Delete playlist"
                          className="delete-btn"
                        >
                          <FontAwesomeIcon icon={faTrash} />
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PlaylistSidebar;