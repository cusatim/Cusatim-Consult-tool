/**
 * Auto-save hook for Run of Show documents
 * Automatically saves changes at regular intervals
 */

import { useCallback, useEffect, useRef } from 'react';
import { useToast } from '@/hooks/use-toast';
import { RunOfShowContent } from '../types';

export interface UseAutoSaveOptions {
  /**
   * Auto-save interval in milliseconds
   * @default 3000 (3 seconds)
   */
  interval?: number;
  
  /**
   * Document ID for updates (null for new documents)
   */
  documentId?: string | null;
  
  /**
   * Whether auto-save is enabled
   * @default true
   */
  enabled?: boolean;
  
  /**
   * Callback when save succeeds
   */
  onSaveSuccess?: (result: any) => void;
  
  /**
   * Callback when save fails
   */
  onSaveError?: (error: Error) => void;
}

export interface UseAutoSaveReturn {
  /**
   * Whether auto-save is currently active
   */
  isAutoSaving: boolean;
  
  /**
   * Timestamp of last successful save
   */
  lastSaved: Date | null;
  
  /**
   * Whether there are unsaved changes
   */
  hasUnsavedChanges: boolean;
  
  /**
   * Manually trigger save
   */
  saveNow: () => Promise<void>;
  
  /**
   * Mark content as changed (triggers save timer)
   */
  markChanged: () => void;
  
  /**
   * Reset auto-save state
   */
  reset: () => void;
}

export function useAutoSave(
  content: RunOfShowContent,
  options: UseAutoSaveOptions = {}
): UseAutoSaveReturn {
  const {
    interval = 3000,
    documentId = null,
    enabled = true,
    onSaveSuccess,
    onSaveError,
  } = options;

  const { toast } = useToast();
  
  // State refs to avoid stale closures
  const isAutoSavingRef = useRef(false);
  const lastSavedRef = useRef<Date | null>(null);
  const hasUnsavedChangesRef = useRef(false);
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastContentRef = useRef<string>('');
  const isMountedRef = useRef(true);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      isMountedRef.current = false;
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, []);

  /**
   * Perform the actual save operation
   */
  const performSave = useCallback(async () => {
    if (!enabled || isAutoSavingRef.current) {
      return;
    }

    try {
      isAutoSavingRef.current = true;
      
      const data = {
        title: content.overview?.title || 'Untitled Run of Show',
        description: content.overview?.description,
        overview: content.overview,
        stakeholders: content.stakeholders,
        workflow: content.workflow,
        timeline: content.timeline,
        qualityCheckpoints: content.qualityCheckpoints,
        status: 'IN_PROGRESS', // Auto-saved documents are in progress
      };

      // Determine if this is create or update
      const isUpdate = !!documentId;
      const url = isUpdate ? `/api/run-of-show/${documentId}` : '/api/run-of-show';
      const method = isUpdate ? 'PATCH' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        throw new Error(`Failed to ${isUpdate ? 'update' : 'save'} document`);
      }

      const result = await response.json();
      
      if (!isMountedRef.current) return;

      // Update state
      lastSavedRef.current = new Date();
      hasUnsavedChangesRef.current = false;
      lastContentRef.current = JSON.stringify(content);

      onSaveSuccess?.(result);

      // Show subtle success toast for manual saves only
      if (!saveTimeoutRef.current) {
        toast({
          title: 'Auto-saved',
          description: 'Your changes have been saved automatically.',
          duration: 2000,
        });
      }

    } catch (error) {
      console.error('Auto-save error:', error);
      
      if (!isMountedRef.current) return;

      onSaveError?.(error as Error);
      
      // Only show error toast for manual saves or first auto-save failure
      if (!saveTimeoutRef.current || !lastSavedRef.current) {
        toast({
          title: 'Save Failed',
          description: 'Unable to auto-save changes. Please save manually.',
          variant: 'destructive',
          duration: 5000,
        });
      }
    } finally {
      if (isMountedRef.current) {
        isAutoSavingRef.current = false;
      }
    }
  }, [content, documentId, enabled, onSaveSuccess, onSaveError, toast]);

  /**
   * Schedule auto-save
   */
  const scheduleAutoSave = useCallback(() => {
    if (!enabled) return;

    // Clear existing timeout
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    // Schedule new save
    saveTimeoutRef.current = setTimeout(() => {
      saveTimeoutRef.current = null;
      performSave();
    }, interval);
  }, [enabled, interval, performSave]);

  /**
   * Mark content as changed
   */
  const markChanged = useCallback(() => {
    const currentContent = JSON.stringify(content);
    
    // Only mark as changed if content actually changed
    if (currentContent !== lastContentRef.current) {
      hasUnsavedChangesRef.current = true;
      scheduleAutoSave();
    }
  }, [content, scheduleAutoSave]);

  /**
   * Manually trigger save
   */
  const saveNow = useCallback(async () => {
    // Clear any pending auto-save
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }
    
    await performSave();
  }, [performSave]);

  /**
   * Reset auto-save state
   */
  const reset = useCallback(() => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }
    
    isAutoSavingRef.current = false;
    lastSavedRef.current = null;
    hasUnsavedChangesRef.current = false;
    lastContentRef.current = JSON.stringify(content);
  }, [content]);

  // Auto-detect content changes
  useEffect(() => {
    markChanged();
  }, [markChanged]);

  // Auto-save when page is about to unload
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChangesRef.current) {
        e.preventDefault();
        e.returnValue = 'You have unsaved changes. Are you sure you want to leave?';
        return e.returnValue;
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && hasUnsavedChangesRef.current) {
        // Force immediate save when tab becomes hidden
        performSave();
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [performSave]);

  return {
    isAutoSaving: isAutoSavingRef.current,
    lastSaved: lastSavedRef.current,
    hasUnsavedChanges: hasUnsavedChangesRef.current,
    saveNow,
    markChanged,
    reset,
  };
}