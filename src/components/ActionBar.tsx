import { Play, Loader2, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface ActionBarProps {
  onStartProcess: () => void;
  isProcessing: boolean;
  disabled: boolean;
  selectedCount: number;
}

export const ActionBar = ({ onStartProcess, isProcessing, disabled, selectedCount }: ActionBarProps) => {
  return (
    <div>
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-card-foreground mb-2">Process Control</h3>
        <div className="flex items-center space-x-4 text-sm text-muted-foreground">
          <div className="flex items-center space-x-1">
            <FileText className="h-4 w-4" />
            <span>{selectedCount} {selectedCount === 1 ? 'file' : 'files'} selected</span>
          </div>
        </div>
      </div>

      <Button
        onClick={onStartProcess}
        disabled={disabled || isProcessing}
        size="lg"
        className="w-full"
      >
        {isProcessing ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Processing...
          </>
        ) : (
          <>
            <Play className="mr-2 h-4 w-4" />
            Start Process
          </>
        )}
      </Button>
    </div>
  );
};
