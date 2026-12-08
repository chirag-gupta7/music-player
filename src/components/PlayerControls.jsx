import React, { useState, useRef, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faPlay, 
  faPause, 
  faStepBackward, 
  faStepForward,
  faVolumeUp,
  faVolumeMute,
  faRandom,
  faRedoAlt,
  faList
} from '@fortawesome/free-solid-svg-icons';
import { useAudioPlayer, REPEAT_MODES } from '../contexts/AudioPlayerContext';
import { formatTime, throttle } from '../utils/audioUtils';
import { saveVolume, saveRepeatMode, saveShuffleMode } from '../utils/localStorage';
import './PlayerControls.css';

const PlayerControls = ({ onOpenPlaylist }) => {
  const {
    currentTrack,
    isPlaying,
    volume,
    currentTime,
    duration,
    shuffle,
    repeat,
    isLoading,
    togglePlay,
    handlePrevious,
    handleNext,
    setVolume,
    seek,
    toggleShuffle,
    toggleRepeat
  } = useAudioPlayer();

  const [isDragging, setIsDragging] = useState(false);
  const [showVolumeSlider, setShowVolumeSlider] = useState(false);
  const [tempSeekTime, setTempSeekTime] = useState(0);
  const progressRef = useRef(null);
  const volumeRef = useRef(null);

  // Throttled seek update to improve performance
  const throttledSeek = useRef(throttle((time) => {
    seek(time);
  }, 100));

  // Handle progress bar click and drag
  const handleProgressMouseDown = (e) => {
    if (!progressRef.current || !duration) return;
    
    setIsDragging(true);
    handleProgressUpdate(e);
  };

  const handleProgressUpdate = (e) => {
    if (!progressRef.current || !duration) return;
    
    const rect = progressRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const newTime = (clickX / rect.width) * duration;
    const clampedTime = Math.max(0, Math.min(duration, newTime));
    
    setTempSeekTime(clampedTime);
    
    if (isDragging) {
      throttledSeek.current(clampedTime);
    } else {
      seek(clampedTime);
    }
  };

  // Handle volume slider
  const handleVolumeChange = (e) => {
    const newVolume = parseFloat(e.target.value);
    setVolume(newVolume);
    saveVolume(newVolume);
  };

  const toggleMute = () => {
    const newVolume = volume > 0 ? 0 : 1;
    setVolume(newVolume);
    saveVolume(newVolume);
  };

  const handleShuffleToggle = () => {
    toggleShuffle();
    saveShuffleMode(!shuffle);
  };

  const handleRepeatToggle = () => {
    toggleRepeat();
    const modes = Object.values(REPEAT_MODES);
    const currentIndex = modes.indexOf(repeat);
    const nextIndex = (currentIndex + 1) % modes.length;
    saveRepeatMode(modes[nextIndex]);
  };

  // Mouse event handlers for dragging
  useEffect(() => {
    const handleMouseMove = (e) => {
      if (isDragging) {
        handleProgressUpdate(e);
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, duration]);

  // Get repeat icon based on mode
  const getRepeatIcon = () => {
    switch (repeat) {
      case REPEAT_MODES.ONE:
        return '1';
      case REPEAT_MODES.ALL:
        return faRedoAlt;
      default:
        return faRedoAlt;
    }
  };

  const getRepeatClass = () => {
    return repeat !== REPEAT_MODES.NONE ? 'active' : '';
  };

  const progressPercentage = duration > 0 ? (currentTime / duration) * 100 : 0;
  const displayTime = isDragging ? tempSeekTime : currentTime;

  return (
    <div className="player-controls">
      {/* Progress Bar */}
      <div className="progress-section">
        <span className="time-display current-time">
          {formatTime(displayTime)}
        </span>
        
        <div 
          className="progress-container"
          ref={progressRef}
          onMouseDown={handleProgressMouseDown}
        >
          <div className="progress-bar">
            <div 
              className="progress-fill"
              style={{ width: `${progressPercentage}%` }}
            />
            <div 
              className="progress-handle"
              style={{ left: `${progressPercentage}%` }}
            />
          </div>
        </div>
        
        <span className="time-display total-time">
          {formatTime(duration)}
        </span>
      </div>

      {/* Main Controls */}
      <div className="main-controls">
        {/* Secondary Controls Left */}
        <div className="secondary-controls left">
          <button 
            className={`control-btn shuffle-btn ${shuffle ? 'active' : ''}`}
            onClick={handleShuffleToggle}
            title={shuffle ? 'Disable shuffle' : 'Enable shuffle'}
          >
            <FontAwesomeIcon icon={faRandom} />
          </button>

          <button 
            className={`control-btn repeat-btn ${getRepeatClass()}`}
            onClick={handleRepeatToggle}
            title={`Repeat: ${repeat}`}
          >
            {repeat === REPEAT_MODES.ONE ? (
              <span className="repeat-one">
                <FontAwesomeIcon icon={faRedoAlt} />
                <span className="repeat-number">1</span>
              </span>
            ) : (
              <FontAwesomeIcon icon={faRedoAlt} />
            )}
          </button>
        </div>

        {/* Primary Controls */}
        <div className="primary-controls">
          <button 
            className="control-btn previous-btn"
            onClick={handlePrevious}
            disabled={isLoading}
          >
            <FontAwesomeIcon icon={faStepBackward} />
          </button>

          <button 
            className="control-btn play-btn"
            onClick={togglePlay}
            disabled={!currentTrack || isLoading}
          >
            {isLoading ? (
              <div className="loading-spinner" />
            ) : (
              <FontAwesomeIcon icon={isPlaying ? faPause : faPlay} />
            )}
          </button>

          <button 
            className="control-btn next-btn"
            onClick={handleNext}
            disabled={isLoading}
          >
            <FontAwesomeIcon icon={faStepForward} />
          </button>
        </div>

        {/* Secondary Controls Right */}
        <div className="secondary-controls right">
          <div 
            className="volume-control"
            onMouseEnter={() => setShowVolumeSlider(true)}
            onMouseLeave={() => setShowVolumeSlider(false)}
          >
            <button 
              className="control-btn volume-btn"
              onClick={toggleMute}
            >
              <FontAwesomeIcon icon={volume > 0 ? faVolumeUp : faVolumeMute} />
            </button>
            
            <div className={`volume-slider ${showVolumeSlider ? 'visible' : ''}`}>
              <input
                ref={volumeRef}
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={volume}
                onChange={handleVolumeChange}
                className="volume-input"
              />
            </div>
          </div>

          <button 
            className="control-btn playlist-btn"
            onClick={onOpenPlaylist}
            title="Open playlist"
          >
            <FontAwesomeIcon icon={faList} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default PlayerControls;