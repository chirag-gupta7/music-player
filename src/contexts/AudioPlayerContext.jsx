import React, { createContext, useContext, useReducer, useRef, useEffect } from 'react';
import backgroundPlaybackManager, { 
  initMediaSession, 
  setMediaSessionHandlers, 
  updateMediaSessionPositionState 
} from '../utils/backgroundPlayback';

// Action types
const AUDIO_ACTIONS = {
  SET_CURRENT_TRACK: 'SET_CURRENT_TRACK',
  SET_PLAYING: 'SET_PLAYING',
  SET_VOLUME: 'SET_VOLUME',
  SET_CURRENT_TIME: 'SET_CURRENT_TIME',
  SET_DURATION: 'SET_DURATION',
  SET_SHUFFLE: 'SET_SHUFFLE',
  SET_REPEAT: 'SET_REPEAT',
  SET_PLAYLIST: 'SET_PLAYLIST',
  ADD_TO_PLAYLIST: 'ADD_TO_PLAYLIST',
  REMOVE_FROM_PLAYLIST: 'REMOVE_FROM_PLAYLIST',
  SET_CURRENT_PLAYLIST_INDEX: 'SET_CURRENT_PLAYLIST_INDEX',
  SET_LOADING: 'SET_LOADING'
};

// Repeat modes
export const REPEAT_MODES = {
  NONE: 'none',
  ONE: 'one',
  ALL: 'all'
};

// Initial state
const initialState = {
  currentTrack: null,
  isPlaying: false,
  volume: 1,
  currentTime: 0,
  duration: 0,
  shuffle: false,
  repeat: REPEAT_MODES.NONE,
  playlist: [],
  currentPlaylistIndex: -1,
  isLoading: false
};

// Reducer
const audioPlayerReducer = (state, action) => {
  switch (action.type) {
    case AUDIO_ACTIONS.SET_CURRENT_TRACK:
      return { ...state, currentTrack: action.payload };
    case AUDIO_ACTIONS.SET_PLAYING:
      return { ...state, isPlaying: action.payload };
    case AUDIO_ACTIONS.SET_VOLUME:
      return { ...state, volume: action.payload };
    case AUDIO_ACTIONS.SET_CURRENT_TIME:
      return { ...state, currentTime: action.payload };
    case AUDIO_ACTIONS.SET_DURATION:
      return { ...state, duration: action.payload };
    case AUDIO_ACTIONS.SET_SHUFFLE:
      return { ...state, shuffle: action.payload };
    case AUDIO_ACTIONS.SET_REPEAT:
      return { ...state, repeat: action.payload };
    case AUDIO_ACTIONS.SET_PLAYLIST:
      return { ...state, playlist: action.payload };
    case AUDIO_ACTIONS.ADD_TO_PLAYLIST:
      return { ...state, playlist: [...state.playlist, action.payload] };
    case AUDIO_ACTIONS.REMOVE_FROM_PLAYLIST:
      return { 
        ...state, 
        playlist: state.playlist.filter((_, index) => index !== action.payload) 
      };
    case AUDIO_ACTIONS.SET_CURRENT_PLAYLIST_INDEX:
      return { ...state, currentPlaylistIndex: action.payload };
    case AUDIO_ACTIONS.SET_LOADING:
      return { ...state, isLoading: action.payload };
    default:
      return state;
  }
};

// Context
const AudioPlayerContext = createContext();

// Provider component
export const AudioPlayerProvider = ({ children }) => {
  const [state, dispatch] = useReducer(audioPlayerReducer, initialState);
  const audioRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const dataArrayRef = useRef(null);
  const sourceRef = useRef(null);

  // Initialize Web Audio API
  useEffect(() => {
    const initializeAudioContext = () => {
      if (!audioContextRef.current && audioRef.current) {
        audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
        analyserRef.current = audioContextRef.current.createAnalyser();
        analyserRef.current.fftSize = 256;
        
        const bufferLength = analyserRef.current.frequencyBinCount;
        dataArrayRef.current = new Uint8Array(bufferLength);
        
        sourceRef.current = audioContextRef.current.createMediaElementSource(audioRef.current);
        sourceRef.current.connect(analyserRef.current);
        analyserRef.current.connect(audioContextRef.current.destination);
      }
    };

    if (audioRef.current && !audioContextRef.current) {
      initializeAudioContext();
    }
  }, [state.currentTrack]);

  // Audio event handlers
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleLoadedMetadata = () => {
      dispatch({ type: AUDIO_ACTIONS.SET_DURATION, payload: audio.duration });
      dispatch({ type: AUDIO_ACTIONS.SET_LOADING, payload: false });
    };

    const handleTimeUpdate = () => {
      dispatch({ type: AUDIO_ACTIONS.SET_CURRENT_TIME, payload: audio.currentTime });
      
      // Update media session position
      updateMediaSessionPositionState({
        duration: audio.duration,
        currentTime: audio.currentTime
      });
    };

    const handleEnded = () => {
      handleNext();
    };

    const handlePlay = () => {
      dispatch({ type: AUDIO_ACTIONS.SET_PLAYING, payload: true });
      if (audioContextRef.current && audioContextRef.current.state === 'suspended') {
        audioContextRef.current.resume();
      }
      
      // Update background playback state
      backgroundPlaybackManager.updateAudioState({
        isPlaying: true,
        currentTrack: state.currentTrack,
        currentTime: audio.currentTime,
        duration: audio.duration
      });
    };

    const handlePause = () => {
      dispatch({ type: AUDIO_ACTIONS.SET_PLAYING, payload: false });
      
      // Update background playback state
      backgroundPlaybackManager.updateAudioState({
        isPlaying: false,
        currentTrack: state.currentTrack,
        currentTime: audio.currentTime,
        duration: audio.duration
      });
    };

    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);

    return () => {
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
    };
  }, [state.currentTrack]);

  // Player controls
  const play = () => {
    if (audioRef.current && state.currentTrack) {
      audioRef.current.play();
    }
  };

  const pause = () => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
  };

  const togglePlay = () => {
    if (state.isPlaying) {
      pause();
    } else {
      play();
    }
  };

  const setVolume = (volume) => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
      dispatch({ type: AUDIO_ACTIONS.SET_VOLUME, payload: volume });
    }
  };

  const seek = (time) => {
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      dispatch({ type: AUDIO_ACTIONS.SET_CURRENT_TIME, payload: time });
    }
  };

  const handleNext = () => {
    if (state.playlist.length === 0) return;

    let nextIndex;
    
    if (state.repeat === REPEAT_MODES.ONE) {
      // Repeat current track
      seek(0);
      play();
      return;
    }

    if (state.shuffle) {
      // Random next track
      do {
        nextIndex = Math.floor(Math.random() * state.playlist.length);
      } while (nextIndex === state.currentPlaylistIndex && state.playlist.length > 1);
    } else {
      // Sequential next track
      nextIndex = state.currentPlaylistIndex + 1;
      
      if (nextIndex >= state.playlist.length) {
        if (state.repeat === REPEAT_MODES.ALL) {
          nextIndex = 0;
        } else {
          return; // End of playlist
        }
      }
    }

    playTrackAtIndex(nextIndex);
  };

  const handlePrevious = () => {
    if (state.playlist.length === 0) return;

    // If more than 3 seconds have passed, restart current track
    if (state.currentTime > 3) {
      seek(0);
      return;
    }

    let prevIndex;
    
    if (state.shuffle) {
      // Random previous track
      do {
        prevIndex = Math.floor(Math.random() * state.playlist.length);
      } while (prevIndex === state.currentPlaylistIndex && state.playlist.length > 1);
    } else {
      // Sequential previous track
      prevIndex = state.currentPlaylistIndex - 1;
      
      if (prevIndex < 0) {
        if (state.repeat === REPEAT_MODES.ALL) {
          prevIndex = state.playlist.length - 1;
        } else {
          prevIndex = 0;
        }
      }
    }

    playTrackAtIndex(prevIndex);
  };

  const playTrackAtIndex = (index) => {
    if (index >= 0 && index < state.playlist.length) {
      const track = state.playlist[index];
      dispatch({ type: AUDIO_ACTIONS.SET_CURRENT_TRACK, payload: track });
      dispatch({ type: AUDIO_ACTIONS.SET_CURRENT_PLAYLIST_INDEX, payload: index });
      dispatch({ type: AUDIO_ACTIONS.SET_LOADING, payload: true });
      
      if (audioRef.current) {
        audioRef.current.src = track.url;
        audioRef.current.load();
      }

      // Initialize media session for new track
      initMediaSession({ currentTrack: track, isPlaying: false });
      
      // Update background playback state
      backgroundPlaybackManager.updateAudioState({
        isPlaying: false,
        currentTrack: track,
        currentTime: 0,
        duration: 0
      });
    }
  };

  const addToPlaylist = (track) => {
    dispatch({ type: AUDIO_ACTIONS.ADD_TO_PLAYLIST, payload: track });
  };

  const removeFromPlaylist = (index) => {
    dispatch({ type: AUDIO_ACTIONS.REMOVE_FROM_PLAYLIST, payload: index });
    
    // Adjust current index if necessary
    if (index === state.currentPlaylistIndex) {
      dispatch({ type: AUDIO_ACTIONS.SET_CURRENT_TRACK, payload: null });
      dispatch({ type: AUDIO_ACTIONS.SET_CURRENT_PLAYLIST_INDEX, payload: -1 });
    } else if (index < state.currentPlaylistIndex) {
      dispatch({ type: AUDIO_ACTIONS.SET_CURRENT_PLAYLIST_INDEX, payload: state.currentPlaylistIndex - 1 });
    }
  };

  const setPlaylist = (playlist) => {
    dispatch({ type: AUDIO_ACTIONS.SET_PLAYLIST, payload: playlist });
  };

  const toggleShuffle = () => {
    dispatch({ type: AUDIO_ACTIONS.SET_SHUFFLE, payload: !state.shuffle });
  };

  const toggleRepeat = () => {
    const modes = Object.values(REPEAT_MODES);
    const currentIndex = modes.indexOf(state.repeat);
    const nextIndex = (currentIndex + 1) % modes.length;
    dispatch({ type: AUDIO_ACTIONS.SET_REPEAT, payload: modes[nextIndex] });
  };

  // Get audio analysis data for visualizer
  const getAudioData = () => {
    if (analyserRef.current && dataArrayRef.current) {
      analyserRef.current.getByteFrequencyData(dataArrayRef.current);
      return dataArrayRef.current;
    }
    return null;
  };

  // Initialize media session handlers
  useEffect(() => {
    setMediaSessionHandlers({
      play: play,
      pause: pause,
      previous: handlePrevious,
      next: handleNext,
      seek: (details) => {
        if (details.seekTime) {
          seek(details.seekTime);
        }
      },
      seekBackward: (seekTime) => {
        const newTime = Math.max(0, state.currentTime - seekTime);
        seek(newTime);
      },
      seekForward: (seekTime) => {
        const newTime = Math.min(state.duration, state.currentTime + seekTime);
        seek(newTime);
      }
    });
  }, []);

  // Update media session when track or playing state changes
  useEffect(() => {
    if (state.currentTrack) {
      initMediaSession({ 
        currentTrack: state.currentTrack, 
        isPlaying: state.isPlaying 
      });
    }
  }, [state.currentTrack, state.isPlaying]);

  const value = {
    ...state,
    audioRef,
    play,
    pause,
    togglePlay,
    setVolume,
    seek,
    handleNext,
    handlePrevious,
    playTrackAtIndex,
    addToPlaylist,
    removeFromPlaylist,
    setPlaylist,
    toggleShuffle,
    toggleRepeat,
    getAudioData
  };

  return (
    <AudioPlayerContext.Provider value={value}>
      {children}
      <audio
        ref={audioRef}
        preload="metadata"
        style={{ display: 'none' }}
      />
    </AudioPlayerContext.Provider>
  );
};

// Hook to use the audio player context
export const useAudioPlayer = () => {
  const context = useContext(AudioPlayerContext);
  if (!context) {
    throw new Error('useAudioPlayer must be used within an AudioPlayerProvider');
  }
  return context;
};

export default AudioPlayerContext;