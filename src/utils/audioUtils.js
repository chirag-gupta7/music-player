import { parseBlob } from 'music-metadata-browser';
import { v4 as uuidv4 } from 'uuid';

// Audio file type validation
export const SUPPORTED_AUDIO_FORMATS = ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/m4a', 'audio/aac'];

export const isValidAudioFile = (file) => {
  return SUPPORTED_AUDIO_FORMATS.includes(file.type) || 
         /\.(mp3|wav|ogg|m4a|aac)$/i.test(file.name);
};

// Parse audio metadata
export const parseAudioMetadata = async (file) => {
  try {
    const metadata = await parseBlob(file);
    const url = URL.createObjectURL(file);
    
    return {
      id: uuidv4(),
      title: metadata.common.title || file.name.replace(/\.[^/.]+$/, ""),
      artist: metadata.common.artist || 'Unknown Artist',
      album: metadata.common.album || 'Unknown Album',
      duration: metadata.format.duration || 0,
      genre: metadata.common.genre ? metadata.common.genre[0] : 'Unknown',
      year: metadata.common.year || null,
      track: metadata.common.track?.no || null,
      albumArt: metadata.common.picture && metadata.common.picture.length > 0 
        ? URL.createObjectURL(new Blob([metadata.common.picture[0].data], { type: metadata.common.picture[0].format }))
        : null,
      url,
      file,
      size: file.size,
      addedAt: new Date().toISOString()
    };
  } catch (error) {
    console.error('Error parsing metadata:', error);
    // Fallback if metadata parsing fails
    const url = URL.createObjectURL(file);
    return {
      id: uuidv4(),
      title: file.name.replace(/\.[^/.]+$/, ""),
      artist: 'Unknown Artist',
      album: 'Unknown Album',
      duration: 0,
      genre: 'Unknown',
      year: null,
      track: null,
      albumArt: null,
      url,
      file,
      size: file.size,
      addedAt: new Date().toISOString()
    };
  }
};

// Format time duration
export const formatTime = (seconds) => {
  if (!seconds || isNaN(seconds)) return '0:00';
  
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

// Format file size
export const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

// Generate random color for visualizer
export const getRandomColor = () => {
  const colors = [
    '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
    '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9'
  ];
  return colors[Math.floor(Math.random() * colors.length)];
};

// Debounce function for performance optimization
export const debounce = (func, wait) => {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
};

// Throttle function for frequent updates
export const throttle = (func, limit) => {
  let inThrottle;
  return function() {
    const args = arguments;
    const context = this;
    if (!inThrottle) {
      func.apply(context, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
};

// Shuffle array
export const shuffleArray = (array) => {
  const newArray = [...array];
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
  }
  return newArray;
};

// Get audio waveform data
export const getWaveformData = (audioData, samples = 100) => {
  if (!audioData) return [];
  
  const blockSize = Math.floor(audioData.length / samples);
  const waveformData = [];
  
  for (let i = 0; i < samples; i++) {
    let sum = 0;
    for (let j = 0; j < blockSize; j++) {
      sum += audioData[i * blockSize + j];
    }
    waveformData.push(sum / blockSize);
  }
  
  return waveformData;
};

// Clean up object URLs to prevent memory leaks
export const cleanupObjectURL = (url) => {
  if (url && url.startsWith('blob:')) {
    URL.revokeObjectURL(url);
  }
};

// Validate playlist data
export const isValidPlaylist = (playlist) => {
  return Array.isArray(playlist) && playlist.every(track => 
    track && 
    typeof track === 'object' && 
    track.id && 
    track.title && 
    track.url
  );
};