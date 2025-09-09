/**
 * Auto-save status indicator component
 * Shows save status and last saved time
 */

import { useEffect, useState } from 'react';
import { Check, Clock, AlertCircle, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface AutoSaveIndicatorProps {
  isAutoSaving: boolean;
  lastSaved: Date | null;
  hasUnsavedChanges: boolean;
  className?: string;
}

export function AutoSaveIndicator({
  isAutoSaving,
  lastSaved,
  hasUnsavedChanges,
  className,
}: AutoSaveIndicatorProps) {
  const [timeText, setTimeText] = useState<string>('');

  // Update time text every second
  useEffect(() => {
    const updateTimeText = () => {
      if (!lastSaved) {
        setTimeText('');
        return;
      }

      const now = new Date();
      const diffMs = now.getTime() - lastSaved.getTime();
      const diffSeconds = Math.floor(diffMs / 1000);
      const diffMinutes = Math.floor(diffSeconds / 60);

      if (diffSeconds < 5) {
        setTimeText('Saved just now');
      } else if (diffSeconds < 60) {
        setTimeText(`Saved ${diffSeconds}s ago`);
      } else if (diffMinutes < 60) {
        setTimeText(`Saved ${diffMinutes}m ago`);
      } else {
        setTimeText(`Saved ${lastSaved.toLocaleTimeString()}`);
      }
    };

    updateTimeText();
    const interval = setInterval(updateTimeText, 1000);

    return () => clearInterval(interval);
  }, [lastSaved]);

  const getStatus = () => {
    if (isAutoSaving) {
      return {
        icon: Loader2,
        text: 'Saving...',
        className: 'text-blue-600 animate-spin',
        bgClassName: 'bg-blue-50',
      };
    }

    if (hasUnsavedChanges) {
      return {
        icon: Clock,
        text: 'Unsaved changes',
        className: 'text-amber-600',
        bgClassName: 'bg-amber-50',
      };
    }

    if (lastSaved) {
      return {
        icon: Check,
        text: timeText,
        className: 'text-green-600',
        bgClassName: 'bg-green-50',
      };
    }

    return {
      icon: AlertCircle,
      text: 'Not saved',
      className: 'text-gray-500',
      bgClassName: 'bg-gray-50',
    };
  };

  const status = getStatus();
  const Icon = status.icon;

  return (
    <div
      className={cn(
        'flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium transition-colors',
        status.bgClassName,
        className
      )}
    >
      <Icon className={cn('w-4 h-4', status.className)} />
      <span className={cn('text-sm', status.className)}>
        {status.text}
      </span>
    </div>
  );
}