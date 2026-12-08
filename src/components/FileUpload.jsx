import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faUpload, faMusic, faSpinner } from '@fortawesome/free-solid-svg-icons';
import { isValidAudioFile, parseAudioMetadata } from '../utils/audioUtils';
import { useAudioPlayer } from '../contexts/AudioPlayerContext';
import './FileUpload.css';

const FileUpload = () => {
  const { addToPlaylist } = useAudioPlayer();
  const [uploadStatus, setUploadStatus] = useState('idle'); // idle, uploading, success, error
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [errors, setErrors] = useState([]);

  const processFiles = useCallback(async (files) => {
    setUploadStatus('uploading');
    setErrors([]);
    const processedFiles = [];
    const fileErrors = [];

    for (const file of files) {
      try {
        if (!isValidAudioFile(file)) {
          fileErrors.push(`${file.name}: Unsupported file format`);
          continue;
        }

        if (file.size > 50 * 1024 * 1024) { // 50MB limit
          fileErrors.push(`${file.name}: File too large (max 50MB)`);
          continue;
        }

        const audioTrack = await parseAudioMetadata(file);
        processedFiles.push(audioTrack);
        addToPlaylist(audioTrack);
      } catch (error) {
        console.error(`Error processing ${file.name}:`, error);
        fileErrors.push(`${file.name}: Failed to process file`);
      }
    }

    setUploadedFiles(prev => [...prev, ...processedFiles]);
    setErrors(fileErrors);
    setUploadStatus(processedFiles.length > 0 ? 'success' : 'error');

    // Reset status after 3 seconds
    setTimeout(() => {
      setUploadStatus('idle');
    }, 3000);
  }, [addToPlaylist]);

  const onDrop = useCallback((acceptedFiles, rejectedFiles) => {
    if (rejectedFiles.length > 0) {
      const rejectionErrors = rejectedFiles.map(file => 
        `${file.file.name}: ${file.errors.map(e => e.message).join(', ')}`
      );
      setErrors(rejectionErrors);
      setUploadStatus('error');
      setTimeout(() => setUploadStatus('idle'), 3000);
      return;
    }

    if (acceptedFiles.length > 0) {
      processFiles(acceptedFiles);
    }
  }, [processFiles]);

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept: {
      'audio/*': ['.mp3', '.wav', '.ogg', '.m4a', '.aac']
    },
    multiple: true,
    maxSize: 50 * 1024 * 1024 // 50MB
  });

  const getDropzoneClass = () => {
    let baseClass = 'file-upload-dropzone';
    
    if (isDragActive && !isDragReject) {
      baseClass += ' file-upload-dropzone--active';
    } else if (isDragReject) {
      baseClass += ' file-upload-dropzone--reject';
    }
    
    if (uploadStatus === 'uploading') {
      baseClass += ' file-upload-dropzone--uploading';
    } else if (uploadStatus === 'success') {
      baseClass += ' file-upload-dropzone--success';
    } else if (uploadStatus === 'error') {
      baseClass += ' file-upload-dropzone--error';
    }

    return baseClass;
  };

  const getStatusIcon = () => {
    switch (uploadStatus) {
      case 'uploading':
        return <FontAwesomeIcon icon={faSpinner} spin />;
      case 'success':
        return <FontAwesomeIcon icon={faMusic} />;
      case 'error':
        return <FontAwesomeIcon icon={faUpload} />;
      default:
        return <FontAwesomeIcon icon={faUpload} />;
    }
  };

  const getStatusText = () => {
    switch (uploadStatus) {
      case 'uploading':
        return 'Processing files...';
      case 'success':
        return `Successfully added ${uploadedFiles.length} song${uploadedFiles.length !== 1 ? 's' : ''}`;
      case 'error':
        return 'Error processing files';
      default:
        return isDragActive 
          ? 'Drop files here...' 
          : 'Drag & drop audio files here, or click to select';
    }
  };

  return (
    <div className="file-upload">
      <div {...getRootProps()} className={getDropzoneClass()}>
        <input {...getInputProps()} />
        <div className="file-upload-content">
          <div className="file-upload-icon">
            {getStatusIcon()}
          </div>
          <p className="file-upload-text">{getStatusText()}</p>
          <p className="file-upload-hint">
            Supports MP3, WAV, OGG, M4A, AAC files (max 50MB each)
          </p>
        </div>
      </div>

      {errors.length > 0 && (
        <div className="file-upload-errors">
          <h4>Upload Errors:</h4>
          <ul>
            {errors.map((error, index) => (
              <li key={index}>{error}</li>
            ))}
          </ul>
        </div>
      )}

      {uploadedFiles.length > 0 && uploadStatus === 'success' && (
        <div className="file-upload-success">
          <h4>Recently Added:</h4>
          <ul>
            {uploadedFiles.slice(-5).map((file) => (
              <li key={file.id}>
                <span className="file-title">{file.title}</span>
                <span className="file-artist">{file.artist}</span>
              </li>
            ))}
          </ul>
          {uploadedFiles.length > 5 && (
            <p>... and {uploadedFiles.length - 5} more</p>
          )}
        </div>
      )}
    </div>
  );
};

export default FileUpload;