import { isValidPlaylist } from './audioUtils';

const STORAGE_KEYS = {
  PLAYLISTS: 'music_player_playlists',
  CURRENT_PLAYLIST: 'music_player_current_playlist',
  PLAYER_SETTINGS: 'music_player_settings',
  VOLUME: 'music_player_volume',
  REPEAT_MODE: 'music_player_repeat_mode',
  SHUFFLE_MODE: 'music_player_shuffle_mode'
};

// Generic storage functions
const setStorageItem = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error('Error saving to localStorage:', error);
    return false;
  }
};

const getStorageItem = (key, defaultValue = null) => {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch (error) {
    console.error('Error reading from localStorage:', error);
    return defaultValue;
  }
};

const removeStorageItem = (key) => {
  try {
    localStorage.removeItem(key);
    return true;
  } catch (error) {
    console.error('Error removing from localStorage:', error);
    return false;
  }
};

// Playlist management
export const savePlaylists = (playlists) => {
  return setStorageItem(STORAGE_KEYS.PLAYLISTS, playlists);
};

export const loadPlaylists = () => {
  const playlists = getStorageItem(STORAGE_KEYS.PLAYLISTS, []);
  return Array.isArray(playlists) ? playlists : [];
};

export const saveCurrentPlaylist = (playlist) => {
  // Don't save file objects, only metadata
  const playlistToSave = playlist.map(track => ({
    ...track,
    file: undefined // Remove file object as it can't be serialized
  }));
  return setStorageItem(STORAGE_KEYS.CURRENT_PLAYLIST, playlistToSave);
};

export const loadCurrentPlaylist = () => {
  const playlist = getStorageItem(STORAGE_KEYS.CURRENT_PLAYLIST, []);
  return isValidPlaylist(playlist) ? playlist : [];
};

export const clearCurrentPlaylist = () => {
  return removeStorageItem(STORAGE_KEYS.CURRENT_PLAYLIST);
};

// Player settings
export const savePlayerSettings = (settings) => {
  return setStorageItem(STORAGE_KEYS.PLAYER_SETTINGS, settings);
};

export const loadPlayerSettings = () => {
  return getStorageItem(STORAGE_KEYS.PLAYER_SETTINGS, {
    volume: 1,
    repeatMode: 'none',
    shuffleMode: false
  });
};

// Volume
export const saveVolume = (volume) => {
  return setStorageItem(STORAGE_KEYS.VOLUME, volume);
};

export const loadVolume = () => {
  return getStorageItem(STORAGE_KEYS.VOLUME, 1);
};

// Repeat mode
export const saveRepeatMode = (mode) => {
  return setStorageItem(STORAGE_KEYS.REPEAT_MODE, mode);
};

export const loadRepeatMode = () => {
  return getStorageItem(STORAGE_KEYS.REPEAT_MODE, 'none');
};

// Shuffle mode
export const saveShuffleMode = (enabled) => {
  return setStorageItem(STORAGE_KEYS.SHUFFLE_MODE, enabled);
};

export const loadShuffleMode = () => {
  return getStorageItem(STORAGE_KEYS.SHUFFLE_MODE, false);
};

// Create a new playlist
export const createPlaylist = (name, tracks = []) => {
  const playlists = loadPlaylists();
  const newPlaylist = {
    id: Date.now().toString(),
    name: name || `Playlist ${playlists.length + 1}`,
    tracks: tracks.map(track => ({
      ...track,
      file: undefined // Remove file object
    })),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  playlists.push(newPlaylist);
  savePlaylists(playlists);
  return newPlaylist;
};

// Update an existing playlist
export const updatePlaylist = (playlistId, updates) => {
  const playlists = loadPlaylists();
  const playlistIndex = playlists.findIndex(p => p.id === playlistId);
  
  if (playlistIndex !== -1) {
    playlists[playlistIndex] = {
      ...playlists[playlistIndex],
      ...updates,
      updatedAt: new Date().toISOString()
    };
    
    // Remove file objects from tracks if present
    if (updates.tracks) {
      playlists[playlistIndex].tracks = updates.tracks.map(track => ({
        ...track,
        file: undefined
      }));
    }
    
    savePlaylists(playlists);
    return playlists[playlistIndex];
  }
  
  return null;
};

// Delete a playlist
export const deletePlaylist = (playlistId) => {
  const playlists = loadPlaylists();
  const filteredPlaylists = playlists.filter(p => p.id !== playlistId);
  
  if (filteredPlaylists.length !== playlists.length) {
    savePlaylists(filteredPlaylists);
    return true;
  }
  
  return false;
};

// Get a specific playlist
export const getPlaylist = (playlistId) => {
  const playlists = loadPlaylists();
  return playlists.find(p => p.id === playlistId) || null;
};

// Add track to playlist
export const addTrackToPlaylist = (playlistId, track) => {
  const playlist = getPlaylist(playlistId);
  if (playlist) {
    const updatedTracks = [...playlist.tracks, {
      ...track,
      file: undefined
    }];
    return updatePlaylist(playlistId, { tracks: updatedTracks });
  }
  return null;
};

// Remove track from playlist
export const removeTrackFromPlaylist = (playlistId, trackId) => {
  const playlist = getPlaylist(playlistId);
  if (playlist) {
    const updatedTracks = playlist.tracks.filter(track => track.id !== trackId);
    return updatePlaylist(playlistId, { tracks: updatedTracks });
  }
  return null;
};

// Clear all stored data
export const clearAllStoredData = () => {
  Object.values(STORAGE_KEYS).forEach(key => {
    removeStorageItem(key);
  });
  return true;
};

// Export all data for backup
export const exportData = () => {
  const data = {};
  Object.entries(STORAGE_KEYS).forEach(([name, key]) => {
    data[name] = getStorageItem(key);
  });
  return data;
};

// Import data from backup
export const importData = (data) => {
  try {
    Object.entries(data).forEach(([name, value]) => {
      const key = STORAGE_KEYS[name];
      if (key && value !== null) {
        setStorageItem(key, value);
      }
    });
    return true;
  } catch (error) {
    console.error('Error importing data:', error);
    return false;
  }
};