import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faMusic, faCompactDisc } from '@fortawesome/free-solid-svg-icons';
import { useAudioPlayer } from '../contexts/AudioPlayerContext';
import { formatTime } from '../utils/audioUtils';
import './NowPlaying.css';

const NowPlaying = () => {
  const { 
    currentTrack, 
    isPlaying, 
    currentTime, 
    duration,
    currentPlaylistIndex,
    playlist
  } = useAudioPlayer();

  if (!currentTrack) {
    return (
      <div className="now-playing">
        <div className="now-playing-empty">
          <div className="album-art-placeholder">
            <FontAwesomeIcon icon={faMusic} />
          </div>
          <div className="track-info">
            <h2>No track selected</h2>
            <p>Upload some music to get started</p>
          </div>
        </div>
      </div>
    );
  }

  const progressPercentage = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className="now-playing">
      <div className="now-playing-content">
        {/* Album Art Section */}
        <div className="album-art-section">
          <div className={`album-art-container ${isPlaying ? 'playing' : ''}`}>
            {currentTrack.albumArt ? (
              <img 
                src={currentTrack.albumArt} 
                alt={`${currentTrack.album} album art`}
                className="album-art-image"
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.nextSibling.style.display = 'flex';
                }}
              />
            ) : null}
            <div 
              className="album-art-placeholder"
              style={{ display: currentTrack.albumArt ? 'none' : 'flex' }}
            >
              <FontAwesomeIcon icon={faCompactDisc} className="album-icon" />
            </div>
            
            {/* Vinyl record effect */}
            <div className="vinyl-overlay">
              <div className="vinyl-center"></div>
              <div className="vinyl-grooves">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="vinyl-groove"></div>
                ))}
              </div>
            </div>
          </div>

          {/* Track Progress Ring */}
          <div className="progress-ring">
            <svg viewBox="0 0 120 120" className="progress-svg">
              <circle
                cx="60"
                cy="60"
                r="50"
                fill="none"
                stroke="rgba(255, 255, 255, 0.1)"
                strokeWidth="4"
              />
              <circle
                cx="60"
                cy="60"
                r="50"
                fill="none"
                stroke="#4fc3f7"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={`${2 * Math.PI * 50}`}
                strokeDashoffset={`${2 * Math.PI * 50 * (1 - progressPercentage / 100)}`}
                className="progress-circle"
              />
            </svg>
          </div>
        </div>

        {/* Track Information */}
        <div className="track-details">
          <div className="track-header">
            <h1 className="track-title">{currentTrack.title}</h1>
            <div className="track-meta">
              <span className="track-artist">{currentTrack.artist}</span>
              {currentTrack.album !== 'Unknown Album' && (
                <>
                  <span className="separator">•</span>
                  <span className="track-album">{currentTrack.album}</span>
                </>
              )}
            </div>
          </div>

          {/* Additional Track Info */}
          <div className="track-additional-info">
            <div className="info-row">
              <span className="info-label">Duration:</span>
              <span className="info-value">{formatTime(duration)}</span>
            </div>
            
            {currentTrack.year && (
              <div className="info-row">
                <span className="info-label">Year:</span>
                <span className="info-value">{currentTrack.year}</span>
              </div>
            )}
            
            {currentTrack.genre !== 'Unknown' && (
              <div className="info-row">
                <span className="info-label">Genre:</span>
                <span className="info-value">{currentTrack.genre}</span>
              </div>
            )}
            
            {currentTrack.track && (
              <div className="info-row">
                <span className="info-label">Track:</span>
                <span className="info-value">{currentTrack.track}</span>
              </div>
            )}
          </div>

          {/* Playlist Position */}
          {playlist.length > 0 && (
            <div className="playlist-position">
              <span className="position-text">
                Track {currentPlaylistIndex + 1} of {playlist.length}
              </span>
              <div className="playlist-progress">
                <div 
                  className="playlist-progress-fill"
                  style={{ width: `${((currentPlaylistIndex + 1) / playlist.length) * 100}%` }}
                />
              </div>
            </div>
          )}

          {/* Time Display */}
          <div className="time-info">
            <span className="current-time">{formatTime(currentTime)}</span>
            <span className="time-separator">/</span>
            <span className="total-time">{formatTime(duration)}</span>
          </div>
        </div>
      </div>

      {/* Background Effect */}
      <div className="now-playing-background">
        {currentTrack.albumArt && (
          <img 
            src={currentTrack.albumArt} 
            alt="Background"
            className="background-image"
          />
        )}
        <div className="background-overlay"></div>
      </div>

      {/* Audio Waveform Decoration */}
      <div className="audio-waves">
        {[...Array(20)].map((_, i) => (
          <div 
            key={i} 
            className={`wave-bar ${isPlaying ? 'animated' : ''}`}
            style={{ 
              animationDelay: `${i * 0.1}s`,
              height: `${Math.random() * 30 + 10}px`
            }}
          />
        ))}
      </div>
    </div>
  );
};

export default NowPlaying;