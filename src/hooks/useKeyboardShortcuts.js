import { useEffect } from 'react';
import { useAudioPlayer } from '../contexts/AudioPlayerContext';

const useKeyboardShortcuts = () => {
  const {
    togglePlay,
    handleNext,
    handlePrevious,
    setVolume,
    volume,
    seek,
    currentTime,
    duration,
    toggleShuffle,
    toggleRepeat
  } = useAudioPlayer();

  useEffect(() => {
    const handleKeyPress = (event) => {
      // Prevent shortcuts when typing in input fields
      if (
        event.target.tagName === 'INPUT' ||
        event.target.tagName === 'TEXTAREA' ||
        event.target.isContentEditable
      ) {
        return;
      }

      // Prevent default browser behavior for media keys
      const mediaKeys = [
        'Space',
        'ArrowLeft',
        'ArrowRight',
        'ArrowUp',
        'ArrowDown',
        'MediaPlayPause',
        'MediaTrackNext',
        'MediaTrackPrevious'
      ];

      if (mediaKeys.includes(event.code)) {
        event.preventDefault();
      }

      switch (event.code) {
        case 'Space':
          // Play/Pause
          togglePlay();
          break;

        case 'ArrowLeft':
          if (event.shiftKey) {
            // Shift + Left Arrow: Previous track
            handlePrevious();
          } else {
            // Left Arrow: Seek backward 10 seconds
            const newTime = Math.max(0, currentTime - 10);
            seek(newTime);
          }
          break;

        case 'ArrowRight':
          if (event.shiftKey) {
            // Shift + Right Arrow: Next track
            handleNext();
          } else {
            // Right Arrow: Seek forward 10 seconds
            const newTime = Math.min(duration, currentTime + 10);
            seek(newTime);
          }
          break;

        case 'ArrowUp':
          // Up Arrow: Volume up
          const newVolumeUp = Math.min(1, volume + 0.1);
          setVolume(newVolumeUp);
          break;

        case 'ArrowDown':
          // Down Arrow: Volume down
          const newVolumeDown = Math.max(0, volume - 0.1);
          setVolume(newVolumeDown);
          break;

        case 'KeyM':
          // M: Mute/Unmute
          const newVolume = volume > 0 ? 0 : 1;
          setVolume(newVolume);
          break;

        case 'KeyS':
          // S: Toggle shuffle
          if (!event.ctrlKey && !event.metaKey) {
            toggleShuffle();
          }
          break;

        case 'KeyR':
          // R: Toggle repeat
          if (!event.ctrlKey && !event.metaKey) {
            toggleRepeat();
          }
          break;

        case 'Home':
          // Home: Seek to beginning
          seek(0);
          break;

        case 'End':
          // End: Seek to end (minus 5 seconds)
          if (duration > 5) {
            seek(duration - 5);
          }
          break;

        case 'Digit1':
        case 'Digit2':
        case 'Digit3':
        case 'Digit4':
        case 'Digit5':
        case 'Digit6':
        case 'Digit7':
        case 'Digit8':
        case 'Digit9':
          // Number keys: Seek to percentage of track
          if (duration > 0) {
            const percentage = parseInt(event.code.replace('Digit', '')) / 10;
            const newTime = duration * percentage;
            seek(newTime);
          }
          break;

        case 'Digit0':
          // 0: Seek to beginning
          seek(0);
          break;

        // Media keys (if supported by browser)
        case 'MediaPlayPause':
          togglePlay();
          break;

        case 'MediaTrackNext':
          handleNext();
          break;

        case 'MediaTrackPrevious':
          handlePrevious();
          break;

        default:
          // Do nothing for other keys
          break;
      }
    };

    // Add event listener
    document.addEventListener('keydown', handleKeyPress);

    // Cleanup function
    return () => {
      document.removeEventListener('keydown', handleKeyPress);
    };
  }, [
    togglePlay,
    handleNext,
    handlePrevious,
    setVolume,
    volume,
    seek,
    currentTime,
    duration,
    toggleShuffle,
    toggleRepeat
  ]);

  // Return shortcuts info for help/documentation
  return {
    shortcuts: [
      { key: 'Space', description: 'Play/Pause' },
      { key: '← →', description: 'Seek backward/forward 10s' },
      { key: 'Shift + ← →', description: 'Previous/Next track' },
      { key: '↑ ↓', description: 'Volume up/down' },
      { key: 'M', description: 'Mute/Unmute' },
      { key: 'S', description: 'Toggle Shuffle' },
      { key: 'R', description: 'Toggle Repeat' },
      { key: 'Home', description: 'Seek to beginning' },
      { key: 'End', description: 'Seek to end' },
      { key: '0-9', description: 'Seek to 0%-90% of track' },
    ]
  };
};

export default useKeyboardShortcuts;