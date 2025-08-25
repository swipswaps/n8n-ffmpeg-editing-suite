import { MediaFile } from './VideoStudio';
import { PlayCircle, X } from 'lucide-react';

interface PlaybackWindowProps {
  activeVideo: MediaFile | null;
  onClose: () => void;
}

export const PlaybackWindow = ({ activeVideo, onClose }: PlaybackWindowProps) => {
  if (!activeVideo) {
    return (
      <div className="bg-card rounded-lg border border-border p-6 shadow-md h-full flex flex-col items-center justify-center text-center">
        <PlayCircle className="h-12 w-12 text-muted-foreground mb-4" />
        <h3 className="text-lg font-semibold text-card-foreground">Playback Window</h3>
        <p className="text-sm text-muted-foreground">Select a video from the Media Library to play it here.</p>
      </div>
    );
  }

  return (
    <div className="bg-black rounded-lg border border-border shadow-md h-full flex flex-col relative">
      <div className="p-4 bg-card-elevated flex justify-between items-center border-b border-border">
        <h3 className="text-lg font-semibold text-card-foreground truncate">{activeVideo.name}</h3>
        <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
          <X className="h-5 w-5" />
        </button>
      </div>
      <div className="flex-grow flex items-center justify-center p-2">
        {/* The video source now intelligently chooses between a blob URL (for processed files) or a server path */}
        <video controls autoPlay className="max-w-full max-h-full" key={activeVideo.id}>
          <source src={activeVideo.url || `/videos/${activeVideo.name}`} type="video/mp4" />
          Your browser does not support the video tag.
        </video>
      </div>
    </div>
  );
};
