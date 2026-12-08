import React, { useEffect, useRef, useState } from 'react';
import { useAudioPlayer } from '../contexts/AudioPlayerContext';
import { getWaveformData, getRandomColor } from '../utils/audioUtils';
import './AudioVisualizer.css';

const AudioVisualizer = ({ width = 400, height = 200, barCount = 64, style = 'bars' }) => {
  const canvasRef = useRef(null);
  const animationRef = useRef(null);
  const { getAudioData, isPlaying } = useAudioPlayer();
  const [visualizerStyle, setVisualizerStyle] = useState(style);
  const [colors, setColors] = useState([]);
  const [isAnimating, setIsAnimating] = useState(false);

  // Generate random colors for bars
  useEffect(() => {
    const newColors = Array.from({ length: barCount }, () => getRandomColor());
    setColors(newColors);
  }, [barCount]);

  // Animation loop
  useEffect(() => {
    if (!isPlaying) {
      setIsAnimating(false);
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
      return;
    }

    setIsAnimating(true);
    
    const animate = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const ctx = canvas.getContext('2d');
      const audioData = getAudioData();

      if (!audioData) {
        animationRef.current = requestAnimationFrame(animate);
        return;
      }

      // Clear canvas
      ctx.clearRect(0, 0, width, height);

      // Draw visualization based on style
      switch (visualizerStyle) {
        case 'bars':
          drawBars(ctx, audioData);
          break;
        case 'wave':
          drawWave(ctx, audioData);
          break;
        case 'circular':
          drawCircular(ctx, audioData);
          break;
        case 'particles':
          drawParticles(ctx, audioData);
          break;
        default:
          drawBars(ctx, audioData);
      }

      animationRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isPlaying, visualizerStyle, width, height, barCount]);

  // Draw bar visualization
  const drawBars = (ctx, audioData) => {
    const barWidth = width / barCount;
    const heightScale = height / 255;

    for (let i = 0; i < barCount; i++) {
      const barHeight = (audioData[i] || 0) * heightScale;
      const x = i * barWidth;
      const y = height - barHeight;

      // Create gradient
      const gradient = ctx.createLinearGradient(0, height, 0, y);
      gradient.addColorStop(0, colors[i] || '#4fc3f7');
      gradient.addColorStop(1, lightenColor(colors[i] || '#4fc3f7', 40));

      ctx.fillStyle = gradient;
      ctx.fillRect(x, y, barWidth - 1, barHeight);

      // Add glow effect
      ctx.shadowColor = colors[i] || '#4fc3f7';
      ctx.shadowBlur = 10;
      ctx.fillRect(x, y, barWidth - 1, barHeight);
      ctx.shadowBlur = 0;
    }
  };

  // Draw wave visualization
  const drawWave = (ctx, audioData) => {
    const waveformData = getWaveformData(audioData, width);
    
    ctx.strokeStyle = '#4fc3f7';
    ctx.lineWidth = 2;
    ctx.beginPath();

    waveformData.forEach((amplitude, index) => {
      const x = (index / waveformData.length) * width;
      const y = height / 2 + (amplitude - 128) * (height / 255);
      
      if (index === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    });

    ctx.stroke();

    // Add filled area under the wave
    ctx.fillStyles = 'rgba(79, 195, 247, 0.2)';
    ctx.fill();
  };

  // Draw circular visualization
  const drawCircular = (ctx, audioData) => {
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = Math.min(centerX, centerY) - 20;
    const angleStep = (Math.PI * 2) / barCount;

    for (let i = 0; i < barCount; i++) {
      const amplitude = audioData[i] || 0;
      const barHeight = (amplitude / 255) * radius * 0.8;
      const angle = i * angleStep;

      const startX = centerX + Math.cos(angle) * (radius - barHeight);
      const startY = centerY + Math.sin(angle) * (radius - barHeight);
      const endX = centerX + Math.cos(angle) * radius;
      const endY = centerY + Math.sin(angle) * radius;

      // Create gradient
      const gradient = ctx.createLinearGradient(startX, startY, endX, endY);
      gradient.addColorStop(0, 'rgba(79, 195, 247, 0.8)');
      gradient.addColorStop(1, colors[i % colors.length] || '#4fc3f7');

      ctx.strokeStyle = gradient;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(endX, endY);
      ctx.stroke();
    }

    // Draw center circle
    ctx.fillStyle = 'rgba(79, 195, 247, 0.1)';
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius * 0.3, 0, Math.PI * 2);
    ctx.fill();
  };

  // Draw particle visualization
  const drawParticles = (ctx, audioData) => {
    const particleCount = Math.min(barCount, 50);
    
    for (let i = 0; i < particleCount; i++) {
      const amplitude = audioData[i] || 0;
      const size = (amplitude / 255) * 10 + 2;
      const x = (i / particleCount) * width + Math.sin(Date.now() * 0.001 + i) * 20;
      const y = height / 2 + (amplitude - 128) * (height / 400) + Math.cos(Date.now() * 0.002 + i) * 30;

      // Create radial gradient for glow effect
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, size * 2);
      gradient.addColorStop(0, colors[i % colors.length] || '#4fc3f7');
      gradient.addColorStop(1, 'transparent');

      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  // Helper function to lighten colors
  const lightenColor = (color, percent) => {
    const num = parseInt(color.replace("#", ""), 16);
    const amt = Math.round(2.55 * percent);
    const R = (num >> 16) + amt;
    const B = (num >> 8 & 0x00FF) + amt;
    const G = (num & 0x0000FF) + amt;
    return "#" + (0x1000000 + (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 + 
           (B < 255 ? B < 1 ? 0 : B : 255) * 0x100 + 
           (G < 255 ? G < 1 ? 0 : G : 255)).toString(16).slice(1);
  };

  return (
    <div className="audio-visualizer">
      <div className="visualizer-controls">
        <button 
          className={visualizerStyle === 'bars' ? 'active' : ''}
          onClick={() => setVisualizerStyle('bars')}
        >
          Bars
        </button>
        <button 
          className={visualizerStyle === 'wave' ? 'active' : ''}
          onClick={() => setVisualizerStyle('wave')}
        >
          Wave
        </button>
        <button 
          className={visualizerStyle === 'circular' ? 'active' : ''}
          onClick={() => setVisualizerStyle('circular')}
        >
          Circular
        </button>
        <button 
          className={visualizerStyle === 'particles' ? 'active' : ''}
          onClick={() => setVisualizerStyle('particles')}
        >
          Particles
        </button>
      </div>
      
      <div className="visualizer-container">
        <canvas
          ref={canvasRef}
          width={width}
          height={height}
          className={`visualizer-canvas ${isAnimating ? 'animating' : ''}`}
        />
        
        {!isPlaying && (
          <div className="visualizer-placeholder">
            <div className="pulse-circle"></div>
            <p>Play music to see visualization</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AudioVisualizer;