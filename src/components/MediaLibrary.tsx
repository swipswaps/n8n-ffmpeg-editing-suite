import React, { useState, useEffect, useRef } from 'react';
import { MediaFile, FFmpegOperation, TrimParameters } from './VideoStudio';
import { ManagedMediaFile } from '@/hooks/useMediaManager';
import { Play, Music, Image, Video, Clock, HardDrive, CheckCircle, LayoutGrid, List, Loader2, AlertTriangle, Settings, ChevronDown, Scissors, Upload, X } from 'lucide-react';
import { cn } from '@/lib/utils';
// import { TrimParameters } from './EditingControls'; // This file is deleted, let's define interface here

// Import Shadcn UI components
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { ActionBar } from './ActionBar';
import { StatusBar } from './StatusBar';
import { Progress } from '@/components/ui/progress';

export interface TrimParameters {
  startTime: string;
  endTime: string;
}

interface MediaLibraryProps {
  mediaFiles: ManagedMediaFile[];
  selectedMedia: string[];
  onSelectionChange: (selected: string[]) => void;
  onPlayVideo: (file: MediaFile) => void;
  onFilesUploaded: (files: FileList) => void;
  onRemoveMedia: (id: string) => void;
  // Props for EditingControls
  operation: FFmpegOperation;
  onOperationChange: (operation: Partial<FFmpegOperation>) => void;
  trimParams: TrimParameters;
  onTrimParamsChange: (params: TrimParameters) => void;
  trimUnit: 'time' | 'frames';
  onTrimUnitChange: (unit: 'time' | 'frames') => void;
  // Props for ActionBar
  onStartProcess: () => void;
  isProcessing: boolean;
  // Props for StatusBar
  status: string;
}

const operationTypes = [
  { value: 'trim', label: 'Trim Video', description: 'Cut video segments by time' },
  { value: 'concatenate', label: 'Concatenate', description: 'Join multiple videos' },
  { value: 'watermark', label: 'Add Watermark', description: 'Overlay image or text' },
  { value: 'resolution', label: 'Change Resolution', description: 'Scale video dimensions' },
  { value: 'custom', label: 'Custom Command', description: 'Write your own FFmpeg command' }
] as const;


export const MediaLibrary = ({ 
  mediaFiles, 
  selectedMedia, 
  onSelectionChange, 
  onPlayVideo,
  onFilesUploaded,
  onRemoveMedia,
  operation,
  onOperationChange,
  trimParams,
  onTrimParamsChange,
  trimUnit,
  onTrimUnitChange,
  onStartProcess,
  isProcessing,
  status,
}: MediaLibraryProps) => {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Logic from EditingControls
  const currentOperationType = operationTypes.find(op => op.value === operation.type);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const selectedMediaCount = selectedMedia.length;

  const handleOperationTypeChange = (type: FFmpegOperation['type']) => {
    onOperationChange({ type, command: '' }); // Reset command when type changes
    setIsDropdownOpen(false); // Close dropdown after selection
  };

  const handleCustomCommandChange = (command: string) => {
    onOperationChange({ 
      command, 
      description: 'Custom FFmpeg operation',
      type: 'custom'
    });
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);
  // End of logic from EditingControls

  const toggleSelection = (id: string) => {
    onSelectionChange(
      selectedMedia.includes(id)
        ? selectedMedia.filter((mediaId) => mediaId !== id)
        : [...selectedMedia, id]
    );
  };

  const getMediaIcon = (type: MediaFile['type']) => {
    switch (type) {
      case 'video': return <Video className="h-8 w-8 text-primary" />;
      case 'audio': return <Music className="h-8 w-8 text-accent" />;
      case 'image': return <Image className="h-8 w-8 text-success" />;
      default: return <Play className="h-8 w-8 text-muted-foreground" />;
    }
  };
  
  const getMediaColor = (type: MediaFile['type']) => {
    switch (type) {
      case 'video': return 'border-primary/50 bg-primary/5';
      case 'audio': return 'border-accent/50 bg-accent/5';
      case 'image': return 'border-success/50 bg-success/5';
      default: return 'border-muted/50 bg-muted/5';
    }
  };

  const renderMediaPreview = (file: ManagedMediaFile) => {
    if (file.isUploaded && file.uploadProgress !== undefined && file.uploadProgress < 100) {
      return (
        <div className="w-full flex flex-col items-center justify-center">
          <Progress value={file.uploadProgress} className="w-full" />
          <p className="text-sm mt-2">{file.uploadProgress}%</p>
        </div>
      );
    }

    if (file.type === 'video') {
      switch (file.thumbnailStatus) {
        case 'generating':
          return <Loader2 className="h-12 w-12 text-muted-foreground animate-spin" />;
        case 'done':
          if (file.thumbnail) {
            return <img src={file.thumbnail} alt={file.name} className="h-12 w-12 object-cover rounded-md mx-auto" />;
          }
          return <AlertTriangle className="h-12 w-12 text-destructive" />; // Fallback if thumb is missing
        case 'error':
          return <AlertTriangle className="h-12 w-12 text-destructive" />;
        case 'pending':
        default:
          return <Video className="h-8 w-8 text-primary" />;
      }
    }
    
    // Fallback for non-video files
    switch (file.type) {
      case 'audio': return <Music className="h-8 w-8 text-accent" />;
      case 'image': return <Image className="h-8 w-8 text-success" />;
      default: return <Play className="h-8 w-8 text-muted-foreground" />;
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <CardTitle>Media Library</CardTitle>
          <div className="flex items-center space-x-2">
            <Button asChild variant="outline">
              <label htmlFor="file-upload" className="cursor-pointer flex items-center gap-2">
                <Upload className="h-4 w-4" />
                <span>Upload Media</span>
                <input id="file-upload" type="file" multiple className="sr-only" onChange={(e) => e.target.files && onFilesUploaded(e.target.files)} />
              </label>
            </Button>
            <Button variant={viewMode === 'grid' ? 'default' : 'secondary'} size="icon" onClick={() => setViewMode('grid')}>
              <LayoutGrid className="h-5 w-5" />
            </Button>
            <Button variant={viewMode === 'list' ? 'default' : 'secondary'} size="icon" onClick={() => setViewMode('list')}>
              <List className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className={cn("grid gap-4", viewMode === 'grid' ? "grid-cols-2 md:grid-cols-3 lg:grid-cols-4" : "grid-cols-1")}>
          {mediaFiles.map((file) => (
            <Card
              key={file.id}
              className={cn(
                "relative group transition-all duration-200 overflow-hidden",
                selectedMedia.includes(file.id) ? 'ring-2 ring-primary' : ''
              )}
              data-testid={`media-card-${file.name}`}
            >
              <div className="absolute top-2 left-2 z-10">
                <Checkbox
                  id={`select-${file.id}`}
                  checked={selectedMedia.includes(file.id)}
                  onCheckedChange={() => toggleSelection(file.id)}
                  onClick={(e) => e.stopPropagation()}
                />
              </div>

              <Button
                variant="ghost"
                size="icon"
                className="absolute top-2 right-2 z-10 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemoveMedia(file.id);
                }}
              >
                <X className="h-4 w-4" />
              </Button>

              {selectedMedia.includes(file.id) && (
                <CheckCircle className="absolute -top-2 -right-2 h-6 w-6 text-primary bg-background rounded-full z-10" />
              )}
              <CardContent
                className="p-4 flex flex-col items-center text-center h-40 justify-center cursor-pointer"
                onClick={() => file.type === 'video' && onPlayVideo(file)}
              >
                {renderMediaPreview(file)}
                <p className="mt-2 font-medium text-sm truncate w-full">{file.name}</p>
                <div className="text-xs text-muted-foreground mt-1 flex items-center space-x-2">
                  {file.duration && <div className="flex items-center space-x-1"><Clock className="h-3 w-3" /><span>{file.duration}</span></div>}
                  {file.size && <div className="flex items-center space-x-1"><HardDrive className="h-3 w-3" /><span>{file.size}</span></div>}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </CardContent>

      {/* Editing Controls now embedded here */}
      <CardHeader className="border-t">
        <CardTitle className="flex items-center"><Settings className="h-5 w-5 mr-2" />Configure Operation</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 pt-4">
        <div className="relative">
          <Label htmlFor="operationType">Operation Type</Label>
          <div className="relative" ref={dropdownRef}>
            <Button 
              variant="outline" 
              className="w-full justify-between" 
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            >
              {currentOperationType?.label || 'Select an operation'} <ChevronDown className="h-4 w-4" />
            </Button>
            
            {isDropdownOpen && (
              <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-background-elevated border rounded-md shadow-lg max-h-60 overflow-auto">
                {operationTypes.map(op => (
                  <button
                    key={op.value}
                    className="w-full px-3 py-2 text-left hover:bg-accent/50 first:rounded-t-md last:rounded-b-md focus:outline-none focus:bg-accent/50"
                    onClick={() => handleOperationTypeChange(op.value)}
                  >
                    {op.label}
                  </button>
                ))}
              </div>
            )}
          </div>
          <p className="text-sm text-muted-foreground mt-1">{currentOperationType?.description}</p>
        </div>
        
        {operation.type === 'trim' && (
          <div className="bg-background-surface p-4 rounded-md border border-border space-y-3">
            <div className="flex justify-between items-center">
              <h4 className="text-sm font-medium text-card-foreground flex items-center"><Scissors className="h-4 w-4 mr-2" />Trim Settings</h4>
              <div className="flex items-center rounded-md bg-muted p-1">
                <Button variant={trimUnit === 'time' ? 'secondary' : 'ghost'} size="sm" onClick={() => onTrimUnitChange('time')} className="rounded-sm h-7 px-2">Time</Button>
                <Button variant={trimUnit === 'frames' ? 'secondary' : 'ghost'} size="sm" onClick={() => onTrimUnitChange('frames')} className="rounded-sm h-7 px-2">Frames</Button>
              </div>
            </div>

            {selectedMediaCount === 0 && (
              <p className="text-xs text-muted-foreground italic">
                Select a video file to enable trim settings.
              </p>
            )}
            
            {trimUnit === 'time' ? (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="startTime">Start Time</Label>
                  <Input
                    type="text"
                    id="startTime"
                    value={trimParams.startTime}
                    onChange={(e) => onTrimParamsChange({ ...trimParams, startTime: e.target.value })}
                    placeholder="00:00:10"
                  />
                </div>
                <div>
                  <Label htmlFor="endTime">End Time</Label>
                  <Input
                    type="text"
                    id="endTime"
                    value={trimParams.endTime}
                    onChange={(e) => onTrimParamsChange({ ...trimParams, endTime: e.target.value })}
                    placeholder="00:00:20"
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="startFrame">Start Frame</Label>
                  <Input
                    type="number"
                    id="startFrame"
                    value={trimParams.startFrame}
                    onChange={(e) => onTrimParamsChange({ ...trimParams, startFrame: parseInt(e.target.value, 10) || 0 })}
                  />
                </div>
                <div>
                  <Label htmlFor="endFrame">End Frame</Label>
                  <Input
                    type="number"
                    id="endFrame"
                    value={trimParams.endFrame}
                    onChange={(e) => onTrimParamsChange({ ...trimParams, endFrame: parseInt(e.target.value, 10) || 0 })}
                  />
                </div>
                <div className="col-span-2">
                  <Label htmlFor="frameRate">Frame Rate (fps)</Label>
                  <Input
                    type="number"
                    id="frameRate"
                    value={trimParams.frameRate}
                    onChange={(e) => onTrimParamsChange({ ...trimParams, frameRate: parseInt(e.target.value, 10) || 30 })}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        <div>
          <Label htmlFor="ffmpegCommand">Generated FFmpeg Arguments</Label>
          <textarea
            id="ffmpegCommand"
            readOnly={operation.type !== 'custom'}
            value={operation.command.join(' ')}
            onChange={(e) => handleCustomCommandChange(e.target.value)}
            placeholder={operation.type === 'custom' ? 'Enter your custom command...' : 'Auto-generated based on selection...'}
            className="w-full bg-input border border-border rounded-md px-3 py-2 text-foreground font-mono text-sm h-24 resize-none focus:ring-2 focus:ring-ring"
          />
        </div>
      </CardContent>
      <CardFooter className="flex-col items-start gap-4">
        <ActionBar
          onStartProcess={onStartProcess}
          isProcessing={isProcessing}
          disabled={selectedMedia.length === 0}
          selectedCount={selectedMedia.length}
        />
        <StatusBar status={status} isProcessing={isProcessing} />
      </CardFooter>
    </Card>
  );
};
