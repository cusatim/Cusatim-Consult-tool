/**
 * AI Status Indicator Component
 * Shows real-time status of Claude API connection
 */

'use client';

import React, { useState, useEffect } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  AlertCircle, 
  CheckCircle, 
  RefreshCw, 
  Wifi, 
  WifiOff,
  Loader2 
} from 'lucide-react';

export type AIStatus = 'checking' | 'operational' | 'error' | 'degraded';

interface AIStatusDetails {
  status: AIStatus;
  message?: string;
  model?: string;
  responseTime?: number;
  lastChecked?: Date;
}

interface AIStatusIndicatorProps {
  /** Check interval in milliseconds (default: 30000) */
  checkInterval?: number;
  /** Show detailed status information */
  showDetails?: boolean;
  /** Callback when status changes */
  onStatusChange?: (status: AIStatus) => void;
  /** Compact mode for embedding in headers */
  compact?: boolean;
}

export function AIStatusIndicator({
  checkInterval = 30000,
  showDetails = false,
  onStatusChange,
  compact = false
}: AIStatusIndicatorProps) {
  const [status, setStatus] = useState<AIStatusDetails>({
    status: 'checking',
    lastChecked: new Date()
  });
  const [isManuallyChecking, setIsManuallyChecking] = useState(false);

  const checkStatus = async () => {
    try {
      const response = await fetch('/api/ai/status');
      const data = await response.json();
      
      const newStatus: AIStatusDetails = {
        status: data.status === 'operational' ? 'operational' : 'error',
        message: data.message,
        model: data.details?.model,
        responseTime: data.details?.responseTime,
        lastChecked: new Date()
      };
      
      setStatus(newStatus);
      onStatusChange?.(newStatus.status);
      
    } catch (error) {
      const errorStatus: AIStatusDetails = {
        status: 'error',
        message: 'Unable to check AI service status',
        lastChecked: new Date()
      };
      
      setStatus(errorStatus);
      onStatusChange?.('error');
    }
  };

  const handleManualCheck = async () => {
    setIsManuallyChecking(true);
    await checkStatus();
    setIsManuallyChecking(false);
  };

  useEffect(() => {
    // Initial check
    checkStatus();
    
    // Set up periodic checks
    const interval = setInterval(checkStatus, checkInterval);
    
    return () => clearInterval(interval);
  }, [checkInterval]);

  const getStatusIcon = () => {
    switch (status.status) {
      case 'operational':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'error':
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      case 'degraded':
        return <AlertCircle className="h-4 w-4 text-yellow-500" />;
      default:
        return <Loader2 className="h-4 w-4 animate-spin" />;
    }
  };

  const getStatusColor = () => {
    switch (status.status) {
      case 'operational':
        return 'bg-green-500';
      case 'error':
        return 'bg-red-500';
      case 'degraded':
        return 'bg-yellow-500';
      default:
        return 'bg-gray-500';
    }
  };

  const getStatusText = () => {
    switch (status.status) {
      case 'operational':
        return 'AI Service Operational';
      case 'error':
        return 'AI Service Unavailable';
      case 'degraded':
        return 'AI Service Degraded';
      default:
        return 'Checking AI Service...';
    }
  };

  // Compact mode for headers/toolbars
  if (compact) {
    return (
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1.5">
          <div className={`h-2 w-2 rounded-full ${getStatusColor()} animate-pulse`} />
          <span className="text-xs text-muted-foreground">
            AI: {status.status === 'operational' ? 'Active' : 'Offline'}
          </span>
        </div>
        {status.status === 'error' && (
          <Button
            size="sm"
            variant="ghost"
            onClick={handleManualCheck}
            disabled={isManuallyChecking}
            className="h-6 px-2"
          >
            {isManuallyChecking ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <RefreshCw className="h-3 w-3" />
            )}
          </Button>
        )}
      </div>
    );
  }

  // Full alert mode
  if (status.status === 'error') {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>AI Service Unavailable</AlertTitle>
        <AlertDescription className="space-y-2">
          <p>
            {status.message || 'The AI service is currently unavailable. You can continue working, but AI-powered features will be limited.'}
          </p>
          <div className="flex items-center gap-2 mt-2">
            <Button
              size="sm"
              variant="outline"
              onClick={handleManualCheck}
              disabled={isManuallyChecking}
            >
              {isManuallyChecking ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Checking...
                </>
              ) : (
                <>
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Retry Connection
                </>
              )}
            </Button>
            <span className="text-xs text-muted-foreground">
              Last checked: {status.lastChecked?.toLocaleTimeString()}
            </span>
          </div>
        </AlertDescription>
      </Alert>
    );
  }

  if (status.status === 'degraded') {
    return (
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>AI Service Degraded</AlertTitle>
        <AlertDescription>
          The AI service is experiencing slower response times. Your experience may be affected.
        </AlertDescription>
      </Alert>
    );
  }

  // Operational status (only show if showDetails is true)
  if (!showDetails && status.status === 'operational') {
    return null;
  }

  return (
    <div className="flex items-center gap-3 p-2 rounded-lg bg-muted/50">
      {getStatusIcon()}
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">{getStatusText()}</span>
          {status.model && (
            <Badge variant="secondary" className="text-xs">
              {status.model}
            </Badge>
          )}
        </div>
        {showDetails && status.responseTime && (
          <span className="text-xs text-muted-foreground">
            Response time: {status.responseTime}ms
          </span>
        )}
      </div>
      {showDetails && (
        <Button
          size="sm"
          variant="ghost"
          onClick={handleManualCheck}
          disabled={isManuallyChecking}
        >
          {isManuallyChecking ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4" />
          )}
        </Button>
      )}
    </div>
  );
}

/**
 * Hook to use AI status in other components
 */
export function useAIStatus(checkInterval = 30000): AIStatusDetails {
  const [status, setStatus] = useState<AIStatusDetails>({
    status: 'checking',
    lastChecked: new Date()
  });

  useEffect(() => {
    const checkStatus = async () => {
      try {
        const response = await fetch('/api/ai/status');
        const data = await response.json();
        
        setStatus({
          status: data.status === 'operational' ? 'operational' : 'error',
          message: data.message,
          model: data.details?.model,
          responseTime: data.details?.responseTime,
          lastChecked: new Date()
        });
      } catch {
        setStatus({
          status: 'error',
          message: 'Unable to check AI service status',
          lastChecked: new Date()
        });
      }
    };

    checkStatus();
    const interval = setInterval(checkStatus, checkInterval);
    return () => clearInterval(interval);
  }, [checkInterval]);

  return status;
}