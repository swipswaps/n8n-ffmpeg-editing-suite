import { CheckCircle, Loader2, AlertCircle, Info } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StatusBarProps {
  status: string;
  isProcessing: boolean;
}

export const StatusBar = ({ status, isProcessing }: StatusBarProps) => {
  const getStatusIcon = () => {
    if (isProcessing) {
      return <Loader2 className="h-4 w-4 animate-spin text-accent" />;
    }
    if (status.toLowerCase().includes('completed') || status.toLowerCase().includes('success')) {
      return <CheckCircle className="h-4 w-4 text-success" />;
    }
    if (status.toLowerCase().includes('error') || status.toLowerCase().includes('failed')) {
      return <AlertCircle className="h-4 w-4 text-destructive" />;
    }
    return <Info className="h-4 w-4 text-primary" />;
  };

  const getStatusColor = () => {
    if (isProcessing) return 'text-accent';
    if (status.toLowerCase().includes('completed') || status.toLowerCase().includes('success')) return 'text-success';
    if (status.toLowerCase().includes('error') || status.toLowerCase().includes('failed')) return 'text-destructive';
    return 'text-muted-foreground';
  };

  return (
    <div className="bg-card rounded-lg border border-border p-4 shadow-md">
      <div className="flex items-center space-x-2">
        {getStatusIcon()}
        <span className={cn("text-sm font-medium", getStatusColor())}>
          {status}
        </span>
      </div>
    </div>
  );
};
