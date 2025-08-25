import { useState, useEffect } from 'react';
import { MediaLibrary } from './MediaLibrary';
import { PlaybackWindow } from './PlaybackWindow';
import { Timeline } from './Timeline'; // Import the new Timeline component
import { useMediaManager, ManagedMediaFile } from '@/hooks/useMediaManager';
import { runFFmpegCommand } from '@/lib/ffmpeg';
import { fetchFile } from '@ffmpeg/util';

export interface MediaFile {
  id: string;
  name: string;
  type: 'video' | 'audio' | 'image';
  duration?: string;
  size?: string;
  thumbnail?: string;
  url?: string; // Add URL for playback of processed files
}

export interface TrimParameters {
  startTime: string;
  endTime: string;
  startFrame: number;
  endFrame: number;
  frameRate: number;
}

export interface FFmpegOperation {
  type: 'trim' | 'concatenate' | 'watermark' | 'resolution' | 'custom';
  command: string[]; // <--- Changed from string to string[]
  description: string;
}

const VideoStudio = () => {
  const [selectedMedia, setSelectedMedia] = useState<string[]>([]);
  const [activeVideo, setActiveVideo] = useState<MediaFile | null>(null);
  const [operation, setOperation] = useState<FFmpegOperation>({
    type: 'trim',
    command: [], // <--- Changed to empty array
    description: 'Select media and operation to generate command'
  });
  const [trimParams, setTrimParams] = useState<TrimParameters>({ startTime: '00:00:01', endTime: '00:00:02', startFrame: 30, endFrame: 60, frameRate: 30 });
  const [trimUnit, setTrimUnit] = useState<'time' | 'frames'>('time');
  const [isProcessing, setIsProcessing] = useState(false);
  const [status, setStatus] = useState('Ready');

  // All media file logic is now handled by our robust custom hook.
  const { mediaFiles, addMediaFile, addUploadedFiles, removeMediaFile } = useMediaManager();

  const handleMediaReorder = (reorderedMedia: ManagedMediaFile[]) => {
    const reorderedIds = reorderedMedia.map(media => media.id);
    setSelectedMedia(reorderedIds);
  };

  const handleStartProcess = async () => {
    if (selectedMedia.length === 0 || !operation.command || operation.command.length === 0) {
      setStatus('Error: No media selected or command not generated');
      return;
    }

    setIsProcessing(true);
    setStatus('Processing video in the browser... This may take a moment.');

    try {
      // 1. Get selected files' data
      const selectedFiles = mediaFiles.filter(f => selectedMedia.includes(f.id)) as ManagedMediaFile[];
      const inputFiles = await Promise.all(
        selectedFiles.map(async (file) => {
          // For uploaded files, use the stored File object. For others, fetch from the server.
          const data = file.isUploaded && file.fileData ? await fetchFile(file.fileData) : await fetchFile(`/videos/${file.name}`);
          return {
            name: file.name,
            data
          };
        })
      );
      
      // 2. Run FFmpeg command in the browser
      const outputData = await runFFmpegCommand(operation.command, inputFiles);

      // 3. Create a new media file from the output
      const blob = new Blob([outputData.buffer], { type: 'video/mp4' });
      const videoUrl = URL.createObjectURL(blob);
      
      const newFile: ManagedMediaFile = {
        id: `processed-${Date.now()}`,
        name: `output-${Date.now()}.mp4`,
        type: 'video',
        thumbnailStatus: 'done',
        url: videoUrl,
        thumbnail: videoUrl, // Use the video URL for the thumbnail preview
        size: `${(blob.size / 1024 / 1024).toFixed(2)} MB`
      };

      // 4. Add to library and set as active video for playback
      addMediaFile(newFile);
      setActiveVideo(newFile);

      setStatus('Success: Video processed! Now playing in the window above.');
      
    } catch (error: any) {
      console.error('Error processing video:', error);
      const errorMessage = error?.message || 'An unknown error occurred.';
      setStatus(`Error: ${errorMessage} See console for details.`);
    } finally {
      setIsProcessing(false);
    }
  };

  const generateFfmpegCommand = (
    type: FFmpegOperation['type'],
    files: MediaFile[],
    trim: TrimParameters,
    trimUnit: 'time' | 'frames' // Add trimUnit to determine command type
  ): string[] => { // <--- Changed return type
    if (files.length === 0) return [];
  
    const outputFilename = `output-${Date.now()}.mp4`;

    switch (type) {
      case 'trim': {
        if (files.length > 1) return []; // Should be handled in UI, but safe fallback
        
        if (trimUnit === 'frames') {
          const startTime = trim.startFrame / trim.frameRate;
          const endTime = trim.endFrame / trim.frameRate;
          return ['-ss', startTime.toString(), '-i', files[0].name, '-to', endTime.toString(), outputFilename];
        }
        
        // Default to time-based trimming
        return ['-ss', trim.startTime, '-i', files[0].name, '-to', trim.endTime, outputFilename];
      }
      case 'concatenate': {
        if (files.length < 2) return [];
        const inputArgs = files.flatMap(f => ['-i', f.name]);
        const filterComplex = files.map((_, i) => `[${i}:v][${i}:a]`).join('') + `concat=n=${files.length}:v=1:a=1[outv][outa]`;
        return [...inputArgs, '-filter_complex', filterComplex, '-map', '[outv]', '-map', '[outa]', outputFilename];
      }
      case 'watermark': {
        const videoFile = files.find(f => f.type === 'video');
        const imageFile = files.find(f => f.type === 'image');
        if (!videoFile || !imageFile) return [];
        return ['-i', videoFile.name, '-i', imageFile.name, '-filter_complex', '[1:v]scale=150:-1[wm];[0:v][wm]overlay=W-w-10:H-h-10', outputFilename];
      }
      case 'resolution': {
        const videoFile = files.find(f => f.type === 'video');
        if (!videoFile) return [];
        return ['-i', videoFile.name, '-vf', 'scale=1280:720', outputFilename];
      }
      case 'custom':
        // Custom command still needs to be handled, assuming it's a string for now and will be split.
        // For simplicity, we'll return an empty array if the user has manually typed something.
        // A more robust solution would be to parse the string, but that's out of scope for this fix.
        return operation.command;
      default:
        return [];
    }
  };

  const handleOperationChange = (op: Partial<FFmpegOperation>) => {
    if (op.type === 'custom') {
      if (typeof op.command === 'string') {
        setOperation(prev => ({ ...prev, ...op, command: op.command.split(' ') }));
      } else if (op.command) {
        setOperation(prev => ({ ...prev, ...op as FFmpegOperation }));
      } else {
        setOperation(prev => ({ ...prev, ...op, command: [] }));
      }
    } else if (op.command && Array.isArray(op.command)) {
      setOperation(prev => ({ ...prev, ...op as FFmpegOperation }));
    } else {
       setOperation(prev => ({ ...prev, ...op, command: [] }));
    }
  };

  useEffect(() => {
    const selectedFiles = mediaFiles.filter(f => selectedMedia.includes(f.id));
    const commandArgs = generateFfmpegCommand(operation.type, selectedFiles, trimParams, trimUnit);
    // Join for display, but keep as array in state
    setOperation(prev => ({...prev, command: commandArgs }));
  }, [selectedMedia, operation.type, mediaFiles, trimParams, trimUnit]);

  return (
    <div className="min-h-screen bg-background text-foreground p-4 lg:p-8 font-sans">
      <div className="container mx-auto">
        <header className="mb-8">
          <h1 className="text-3xl font-bold">n8n FFmpeg Video Suite</h1>
          <p className="text-muted-foreground">A professional video editing interface</p>
        </header>

        <main className="flex flex-col gap-8">
          <PlaybackWindow activeVideo={activeVideo} onClose={() => setActiveVideo(null)} />
          
          <Timeline 
            selectedMedia={selectedMedia.map(id => mediaFiles.find(f => f.id === id)).filter(Boolean) as ManagedMediaFile[]}
            onMediaReorder={handleMediaReorder}
          />

          <MediaLibrary 
            mediaFiles={mediaFiles}
            selectedMedia={selectedMedia}
            onSelectionChange={setSelectedMedia}
            onPlayVideo={(file: MediaFile) => setActiveVideo(file)}
            onFilesUploaded={addUploadedFiles}
            onRemoveMedia={removeMediaFile}
            operation={operation}
            onOperationChange={handleOperationChange}
            trimParams={trimParams}
            onTrimParamsChange={setTrimParams}
            trimUnit={trimUnit}
            onTrimUnitChange={setTrimUnit}
            onStartProcess={handleStartProcess}
            isProcessing={isProcessing}
            status={status}
          />
        </main>
      </div>
    </div>
  );
};

export default VideoStudio;
