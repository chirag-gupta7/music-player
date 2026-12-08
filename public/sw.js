// Background playback service worker
// This service worker helps maintain audio playback when the tab is not active

const CACHE_NAME = 'music-player-v1';
const urlsToCache = [
  '/',
  '/static/js/bundle.js',
  '/static/css/main.css',
  '/manifest.json'
];

// Install event
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        return cache.addAll(urlsToCache);
      })
  );
});

// Fetch event
self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request)
      .then((response) => {
        // Return cached version or fetch from network
        return response || fetch(event.request);
      })
  );
});

// Activate event
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});

// Handle background sync for audio playback
self.addEventListener('sync', (event) => {
  if (event.tag === 'background-audio-sync') {
    event.waitUntil(handleBackgroundSync());
  }
});

async function handleBackgroundSync() {
  // Keep audio context alive for background playback
  try {
    const clients = await self.clients.matchAll();
    clients.forEach(client => {
      client.postMessage({
        type: 'BACKGROUND_SYNC',
        data: { message: 'Maintaining audio context' }
      });
    });
  } catch (error) {
    console.error('Background sync error:', error);
  }
}

// Handle messages from the main thread
self.addEventListener('message', (event) => {
  const { type, data } = event.data;

  switch (type) {
    case 'SKIP_WAITING':
      self.skipWaiting();
      break;
    
    case 'AUDIO_STATE_UPDATE':
      // Store audio state for background processing
      handleAudioStateUpdate(data);
      break;
    
    case 'REGISTER_BACKGROUND_SYNC':
      // Register background sync
      event.waitUntil(
        self.registration.sync.register('background-audio-sync')
      );
      break;
    
    default:
      break;
  }
});

function handleAudioStateUpdate(audioState) {
  // Store current audio state in IndexedDB or cache for background processing
  // This helps maintain playback state when the app is backgrounded
  try {
    // Use broadcast channel to communicate with other tabs
    const channel = new BroadcastChannel('music-player-sync');
    channel.postMessage({
      type: 'AUDIO_STATE_SYNC',
      data: audioState
    });
  } catch (error) {
    console.error('Audio state update error:', error);
  }
}