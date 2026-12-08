// Service Worker registration and background playback utilities
import { throttle } from './audioUtils';

class BackgroundPlaybackManager {
  constructor() {
    this.isRegistered = false;
    this.broadcastChannel = null;
    this.wakeLock = null;
    this.init();
  }

  async init() {
    // Register service worker
    if ('serviceWorker' in navigator) {
      try {
        const registration = await navigator.serviceWorker.register('/sw.js');
        this.isRegistered = true;
        console.log('Service Worker registered:', registration);

        // Handle service worker updates
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              // New service worker available
              this.notifyUpdate();
            }
          });
        });
      } catch (error) {
        console.error('Service Worker registration failed:', error);
      }
    }

    // Initialize broadcast channel for cross-tab communication
    if ('BroadcastChannel' in window) {
      this.broadcastChannel = new BroadcastChannel('music-player-sync');
      this.broadcastChannel.addEventListener('message', this.handleBroadcastMessage.bind(this));
    }

    // Initialize wake lock for preventing screen sleep during playback
    this.initWakeLock();

    // Handle page visibility changes
    document.addEventListener('visibilitychange', this.handleVisibilityChange.bind(this));
  }

  // Initialize wake lock API
  async initWakeLock() {
    if ('wakeLock' in navigator) {
      try {
        // Note: Wake lock requires user interaction to be granted
        document.addEventListener('click', this.requestWakeLock.bind(this), { once: true });
      } catch (error) {
        console.error('Wake Lock API not supported:', error);
      }
    }
  }

  // Request wake lock to prevent screen from sleeping
  async requestWakeLock() {
    try {
      if ('wakeLock' in navigator) {
        this.wakeLock = await navigator.wakeLock.request('screen');
        console.log('Wake lock acquired');

        // Re-acquire wake lock when page becomes visible again
        this.wakeLock.addEventListener('release', () => {
          console.log('Wake lock released');
        });
      }
    } catch (error) {
      console.error('Failed to acquire wake lock:', error);
    }
  }

  // Release wake lock
  async releaseWakeLock() {
    if (this.wakeLock) {
      await this.wakeLock.release();
      this.wakeLock = null;
    }
  }

  // Handle page visibility changes
  handleVisibilityChange() {
    if (document.hidden) {
      // Page is hidden - register background sync
      this.registerBackgroundSync();
    } else {
      // Page is visible - acquire wake lock if playing
      if (this.isPlaying) {
        this.requestWakeLock();
      }
    }
  }

  // Register background sync
  registerBackgroundSync() {
    if (this.isRegistered && 'serviceWorker' in navigator) {
      navigator.serviceWorker.ready.then((registration) => {
        return registration.sync.register('background-audio-sync');
      }).catch((error) => {
        console.error('Background sync registration failed:', error);
      });
    }
  }

  // Update audio state for background processing
  updateAudioState = throttle((audioState) => {
    this.isPlaying = audioState.isPlaying;

    // Send to service worker
    if (this.isRegistered && 'serviceWorker' in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({
        type: 'AUDIO_STATE_UPDATE',
        data: audioState
      });
    }

    // Broadcast to other tabs
    if (this.broadcastChannel) {
      this.broadcastChannel.postMessage({
        type: 'AUDIO_STATE_SYNC',
        data: audioState
      });
    }

    // Manage wake lock based on playback state
    if (audioState.isPlaying && !document.hidden) {
      this.requestWakeLock();
    } else if (!audioState.isPlaying) {
      this.releaseWakeLock();
    }
  }, 1000);

  // Handle broadcast messages from other tabs or service worker
  handleBroadcastMessage(event) {
    const { type, data } = event.data;
    
    switch (type) {
      case 'AUDIO_STATE_SYNC':
        // Handle audio state sync from other tabs
        this.handleAudioStateSync(data);
        break;
      
      case 'PLAYBACK_COMMAND':
        // Handle playback commands from other tabs
        this.handlePlaybackCommand(data);
        break;
        
      default:
        break;
    }
  }

  // Handle audio state synchronization
  handleAudioStateSync(audioState) {
    // Emit custom event for components to listen to
    const syncEvent = new CustomEvent('audioStateSync', {
      detail: audioState
    });
    window.dispatchEvent(syncEvent);
  }

  // Handle playback commands
  handlePlaybackCommand(command) {
    const commandEvent = new CustomEvent('playbackCommand', {
      detail: command
    });
    window.dispatchEvent(commandEvent);
  }

  // Send playback command to other tabs
  sendPlaybackCommand(command) {
    if (this.broadcastChannel) {
      this.broadcastChannel.postMessage({
        type: 'PLAYBACK_COMMAND',
        data: command
      });
    }
  }

  // Notify about service worker update
  notifyUpdate() {
    const updateEvent = new CustomEvent('serviceWorkerUpdate');
    window.dispatchEvent(updateEvent);
  }

  // Clean up resources
  cleanup() {
    if (this.broadcastChannel) {
      this.broadcastChannel.close();
    }
    
    this.releaseWakeLock();
    
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
  }
}

// Create singleton instance
const backgroundPlaybackManager = new BackgroundPlaybackManager();

// Media Session API integration for system media controls
export const initMediaSession = (audioPlayerState) => {
  if ('mediaSession' in navigator) {
    const { currentTrack, isPlaying } = audioPlayerState;
    
    if (currentTrack) {
      // Set metadata
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentTrack.title,
        artist: currentTrack.artist,
        album: currentTrack.album,
        artwork: currentTrack.albumArt ? [
          { src: currentTrack.albumArt, sizes: '256x256', type: 'image/jpeg' }
        ] : []
      });

      // Set playback state
      navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
    }
  }
};

// Set media session action handlers
export const setMediaSessionHandlers = (handlers) => {
  if ('mediaSession' in navigator) {
    const actionHandlers = {
      play: handlers.play,
      pause: handlers.pause,
      previoustrack: handlers.previous,
      nexttrack: handlers.next,
      seekto: handlers.seek,
      seekbackward: (details) => {
        const seekTime = details.seekOffset || 10;
        handlers.seekBackward(seekTime);
      },
      seekforward: (details) => {
        const seekTime = details.seekOffset || 10;
        handlers.seekForward(seekTime);
      }
    };

    // Set action handlers
    Object.entries(actionHandlers).forEach(([action, handler]) => {
      try {
        navigator.mediaSession.setActionHandler(action, handler);
      } catch (error) {
        console.warn(`Media Session action "${action}" not supported:`, error);
      }
    });
  }
};

// Update media session position state
export const updateMediaSessionPositionState = ({ duration, currentTime, playbackRate = 1.0 }) => {
  if ('mediaSession' in navigator && 'setPositionState' in navigator.mediaSession) {
    try {
      navigator.mediaSession.setPositionState({
        duration: duration,
        playbackRate: playbackRate,
        position: currentTime
      });
    } catch (error) {
      console.warn('Failed to update media session position state:', error);
    }
  }
};

export default backgroundPlaybackManager;