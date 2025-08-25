import { useState, useEffect, useCallback } from 'react';
import { MediaFile } from '@/components/VideoStudio';
import { generateThumbnail } from '@/lib/ffmpeg';

export type ThumbnailStatus = 'pending' | 'generating' | 'done' | 'error';

export interface ManagedMediaFile extends MediaFile {
  thumbnailStatus: ThumbnailStatus;
  isUploaded?: boolean;
  fileData?: File;
  uploadProgress?: number; // Add upload progress
}

// Initial state of media files, now including thumbnail status
const initialMediaFiles: ManagedMediaFile[] = [
    { id: '1', name: 'sample.mp4', type: 'video', duration: '0:10', size: '1 MB', thumbnailStatus: 'pending' },
    { id: '2', name: 'soundtrack.mp3', type: 'audio', duration: '3:15', size: '8 MB', thumbnailStatus: 'pending' },
    { id: '3', name: 'logo.png', type: 'image', size: '1.2 MB', thumbnailStatus: 'pending' },
    { id: '4', name: 'b-roll_footage.mp4', type: 'video', duration: '1:12', size: '98 MB', thumbnailStatus: 'pending' },
    { id: '5', name: 'outro_graphics.mp4', type: 'video', duration: '0:10', size: '15 MB', thumbnailStatus: 'pending' },
    { id: '6', name: 'voiceover.wav', type: 'audio', duration: '5:45', size: '60 MB', thumbnailStatus: 'pending' },
];

export function useMediaManager() {
  const [mediaFiles, setMediaFiles] = useState<ManagedMediaFile[]>(initialMediaFiles);

  const updateFileStatus = useCallback((id: string, status: ThumbnailStatus, thumbnail?: string) => {
    setMediaFiles(currentFiles =>
      currentFiles.map(file =>
        file.id === id ? { ...file, thumbnailStatus: status, thumbnail: thumbnail || file.thumbnail } : file
      )
    );
  }, []);

  const updateFileUploadProgress = useCallback((id: string, progress: number) => {
    setMediaFiles(currentFiles =>
      currentFiles.map(file =>
        file.id === id ? { ...file, uploadProgress: progress } : file
      )
    );
  }, []);

  const removeMediaFile = useCallback((id: string) => {
    setMediaFiles(currentFiles => currentFiles.filter(file => file.id !== id));
  }, []);

  const addMediaFile = useCallback((file: ManagedMediaFile) => {
    setMediaFiles(currentFiles => [...currentFiles, file]);
  }, []);

  const addUploadedFiles = useCallback(async (files: FileList) => {
    const newFiles: ManagedMediaFile[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const fileUrl = URL.createObjectURL(file);
      const newFile: ManagedMediaFile = {
        id: `uploaded-${file.name}-${Date.now()}`,
        name: file.name,
        type: file.type.startsWith('video/') ? 'video' : file.type.startsWith('audio/') ? 'audio' : 'image',
        url: fileUrl, // Use the blob URL for direct access
        size: `${(file.size / 1024 / 1024).toFixed(2)} MB`,
        thumbnailStatus: file.type.startsWith('video/') ? 'pending' : 'done', // Only videos need thumbnails
        isUploaded: true, // Flag to indicate this is a user file
        fileData: file, // Store the actual file object
        uploadProgress: 0, // Start with 0 progress
      };
      newFiles.push(newFile);
    }
    setMediaFiles(currentFiles => [...currentFiles, ...newFiles]);

    // Simulate upload progress
    newFiles.forEach(file => {
      if (file.isUploaded) {
        let progress = 0;
        const interval = setInterval(() => {
          progress += 10;
          if (progress <= 100) {
            updateFileUploadProgress(file.id, progress);
          } else {
            clearInterval(interval);
          }
        }, 100);
      }
    });
  }, []);


  useEffect(() => {
    const processThumbnails = () => {
      mediaFiles.forEach(async (file) => {
        if (file.type === 'video' && file.thumbnailStatus === 'pending' && (!file.isUploaded || file.uploadProgress === 100)) {
          try {
            updateFileStatus(file.id, 'generating');
            // Use the blob URL for uploaded files, otherwise use the server path
            const sourceUrl = file.url || `/videos/${file.name}`;
            const thumbnailUrl = await generateThumbnail(sourceUrl);
            updateFileStatus(file.id, 'done', thumbnailUrl);
          } catch (error) {
            console.error(`Failed to generate thumbnail for ${file.name}:`, error);
            updateFileStatus(file.id, 'error');
          }
        }
      });
    };

    processThumbnails();
  }, [mediaFiles, updateFileStatus]);

  return { mediaFiles, addMediaFile, addUploadedFiles, removeMediaFile };
}
