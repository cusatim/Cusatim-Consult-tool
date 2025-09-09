/**
 * useRunOfShowState - State Management Hook for Run of Show Builder
 * 
 * This hook provides comprehensive state management for the Run of Show Builder,
 * including document content, builder state, undo/redo functionality, and persistence.
 * 
 * Features:
 * - Document content state management
 * - Builder UI state (selected elements, viewport, etc.)
 * - Undo/redo history with snapshots
 * - Auto-save functionality
 * - Loading and error states
 * - Optimistic updates
 * 
 * Architecture:
 * - Uses Zustand for performant state management
 * - Integrates with existing Document API patterns
 * - Provides TypeScript-safe state updates
 * - Implements snapshot pattern for undo/redo
 * 
 * Created: January 2025
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';

import type { 
  RunOfShowContent, 
  RunOfShowBuilderState, 
  RunOfShowSnapshot,
  ProcessStep,
  Stakeholder,
  StepConnection
} from '../types';

// =============================================================================
// ZUSTAND STORE DEFINITION
// =============================================================================

interface RunOfShowStore {
  // State
  runOfShow: RunOfShowContent;
  builderState: RunOfShowBuilderState;
  saveState: 'SAVED' | 'SAVING' | 'UNSAVED' | 'ERROR';
  isLoading: boolean;
  error: string | null;
  
  // History for undo/redo
  history: {
    past: RunOfShowSnapshot[];
    future: RunOfShowSnapshot[];
  };
  
  // Actions
  setRunOfShow: (runOfShow: RunOfShowContent) => void;
  updateRunOfShow: (updates: Partial<RunOfShowContent>) => void;
  setBuilderState: (builderState: Partial<RunOfShowBuilderState>) => void;
  setSaveState: (saveState: 'SAVED' | 'SAVING' | 'UNSAVED' | 'ERROR') => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  
  // History actions
  takeSnapshot: () => void;
  undo: () => boolean;
  redo: () => boolean;
  clearHistory: () => void;
  
  // Reset
  reset: () => void;
}

const createDefaultRunOfShow = (): RunOfShowContent => ({
  metadata: {
    version: '1.0',
    createdWith: 'BUILDER',
    complexityLevel: 'BASIC',
    tags: []
  },
  overview: {
    title: '',
    description: '',
    objective: '',
    estimatedDuration: 0,
    frequency: 'AS_NEEDED',
    impact: 'MEDIUM',
    successCriteria: []
  },
  stakeholders: [],
  workflow: {
    steps: [],
    connections: [],
    layout: {
      type: 'HIERARCHICAL',
      direction: 'TOP_BOTTOM',
      spacing: { x: 200, y: 100 },
      alignment: 'CENTER'
    }
  },
  timeline: {
    totalDuration: 0,
    criticalPath: [],
    milestones: [],
    constraints: [],
    bufferTime: { percentage: 20, minimumMinutes: 15 }
  },
  quality: {
    standards: [],
    checkpoints: [],
    metrics: [],
    reviews: []
  },
  resources: {
    files: [],
    links: [],
    templates: [],
    tools: []
  },
  troubleshooting: {
    commonIssues: [],
    escalationPaths: [],
    emergencyProcedures: [],
    contacts: []
  }
});

const createDefaultBuilderState = (): RunOfShowBuilderState => ({
  runOfShow: createDefaultRunOfShow(),
  selectedElements: [],
  editingElement: undefined,
  viewMode: 'BUILDER',
  layoutMode: 'HIERARCHICAL',
  viewport: { x: 0, y: 0, zoom: 1 },
  saveState: 'SAVED',
  history: {
    past: [],
    future: [],
    canUndo: false,
    canRedo: false
  }
});

const useRunOfShowStore = create<RunOfShowStore>()(
  immer((set, get) => ({
    // Initial state
    runOfShow: createDefaultRunOfShow(),
    builderState: createDefaultBuilderState(),
    saveState: 'SAVED',
    isLoading: false,
    error: null,
    history: {
      past: [],
      future: []
    },
    
    // Actions
    setRunOfShow: (runOfShow) => {
      set((state) => {
        state.runOfShow = runOfShow;
        state.saveState = 'UNSAVED';
      });
    },
    
    updateRunOfShow: (updates) => {
      set((state) => {
        Object.assign(state.runOfShow, updates);
        state.saveState = 'UNSAVED';
      });
    },
    
    setBuilderState: (updates) => {
      set((state) => {
        Object.assign(state.builderState, updates);
      });
    },
    
    setSaveState: (saveState) => {
      set((state) => {
        state.saveState = saveState;
      });
    },
    
    setLoading: (loading) => {
      set((state) => {
        state.isLoading = loading;
      });
    },
    
    setError: (error) => {
      set((state) => {
        state.error = error;
      });
    },
    
    // History actions
    takeSnapshot: () => {
      set((state) => {
        const snapshot: RunOfShowSnapshot = {
          timestamp: Date.now(),
          runOfShow: JSON.parse(JSON.stringify(state.runOfShow)),
          viewport: { ...state.builderState.viewport },
          selectedElements: [...state.builderState.selectedElements]
        };
        
        state.history.past.push(snapshot);
        state.history.future = [];
        
        // Limit history size to prevent memory issues
        if (state.history.past.length > 50) {
          state.history.past = state.history.past.slice(-50);
        }
      });
    },
    
    undo: () => {
      const { history, runOfShow, builderState } = get();
      
      if (history.past.length === 0) return false;
      
      set((state) => {
        const current: RunOfShowSnapshot = {
          timestamp: Date.now(),
          runOfShow: JSON.parse(JSON.stringify(state.runOfShow)),
          viewport: { ...state.builderState.viewport },
          selectedElements: [...state.builderState.selectedElements]
        };
        
        const previous = state.history.past.pop()!;
        state.history.future.unshift(current);
        
        state.runOfShow = previous.runOfShow;
        state.builderState.viewport = previous.viewport;
        state.builderState.selectedElements = previous.selectedElements;
        state.saveState = 'UNSAVED';
      });
      
      return true;
    },
    
    redo: () => {
      const { history } = get();
      
      if (history.future.length === 0) return false;
      
      set((state) => {
        const current: RunOfShowSnapshot = {
          timestamp: Date.now(),
          runOfShow: JSON.parse(JSON.stringify(state.runOfShow)),
          viewport: { ...state.builderState.viewport },
          selectedElements: [...state.builderState.selectedElements]
        };
        
        const next = state.history.future.shift()!;
        state.history.past.push(current);
        
        state.runOfShow = next.runOfShow;
        state.builderState.viewport = next.viewport;
        state.builderState.selectedElements = next.selectedElements;
        state.saveState = 'UNSAVED';
      });
      
      return true;
    },
    
    clearHistory: () => {
      set((state) => {
        state.history.past = [];
        state.history.future = [];
      });
    },
    
    reset: () => {
      set(() => ({
        runOfShow: createDefaultRunOfShow(),
        builderState: createDefaultBuilderState(),
        saveState: 'SAVED',
        isLoading: false,
        error: null,
        history: {
          past: [],
          future: []
        }
      }));
    }
  }))
);

// =============================================================================
// MAIN HOOK
// =============================================================================

interface UseRunOfShowStateOptions {
  documentId?: string;
  templateId?: string;
  initialContent?: Partial<RunOfShowContent>;
  autoSaveInterval?: number;
}

export function useRunOfShowState(
  documentId?: string,
  templateId?: string,
  initialContent?: Partial<RunOfShowContent>,
  options: UseRunOfShowStateOptions = {}
) {
  const {
    autoSaveInterval = 30000 // 30 seconds
  } = options;
  
  // Store state
  const {
    runOfShow,
    builderState,
    saveState,
    isLoading,
    error,
    history,
    setRunOfShow,
    updateRunOfShow: storeUpdateRunOfShow,
    setBuilderState,
    setSaveState,
    setLoading,
    setError,
    takeSnapshot,
    undo: storeUndo,
    redo: storeRedo,
    clearHistory,
    reset
  } = useRunOfShowStore();
  
  // Computed values
  const canUndo = history.past.length > 0;
  const canRedo = history.future.length > 0;
  
  // =============================================================================
  // INITIALIZATION
  // =============================================================================
  
  useEffect(() => {
    const initializeRunOfShow = async () => {
      setLoading(true);
      setError(null);
      
      try {
        let initialRunOfShow: RunOfShowContent;
        
        if (documentId) {
          // Load existing document
          // This would integrate with your existing Document API
          // const document = await DocumentApi.getDocument(documentId);
          // initialRunOfShow = document.content as RunOfShowContent;
          
          // For now, use default with any provided initial content
          initialRunOfShow = {
            ...createDefaultRunOfShow(),
            ...initialContent
          };
        } else if (templateId) {
          // Load from template
          // This would integrate with your template system
          // const template = await TemplateApi.getTemplate(templateId);
          // initialRunOfShow = template.content as RunOfShowContent;
          
          // For now, use default with any provided initial content
          initialRunOfShow = {
            ...createDefaultRunOfShow(),
            ...initialContent
          };
        } else {
          // Create new from initial content
          initialRunOfShow = {
            ...createDefaultRunOfShow(),
            ...initialContent
          };
        }
        
        setRunOfShow(initialRunOfShow);
        setSaveState(documentId ? 'SAVED' : 'UNSAVED');
        clearHistory();
        takeSnapshot();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to initialize Run of Show');
      } finally {
        setLoading(false);
      }
    };
    
    initializeRunOfShow();
  }, [documentId, templateId, initialContent, setRunOfShow, setSaveState, setLoading, setError, clearHistory, takeSnapshot]);
  
  // =============================================================================
  // AUTO-SAVE
  // =============================================================================
  
  useEffect(() => {
    if (autoSaveInterval <= 0 || !documentId || saveState !== 'UNSAVED') {
      return;
    }
    
    const autoSaveTimer = setTimeout(() => {
      handleSave();
    }, autoSaveInterval);
    
    return () => clearTimeout(autoSaveTimer);
  }, [runOfShow, autoSaveInterval, documentId, saveState]);
  
  // =============================================================================
  // HANDLERS
  // =============================================================================
  
  const updateRunOfShow = useCallback((updates: Partial<RunOfShowContent>) => {
    takeSnapshot();
    storeUpdateRunOfShow(updates);
  }, [takeSnapshot, storeUpdateRunOfShow]);
  
  const updateBuilderState = useCallback((updates: Partial<RunOfShowBuilderState>) => {
    setBuilderState(updates);
  }, [setBuilderState]);
  
  const undo = useCallback(() => {
    return storeUndo();
  }, [storeUndo]);
  
  const redo = useCallback(() => {
    return storeRedo();
  }, [storeRedo]);
  
  const handleSave = useCallback(async () => {
    if (saveState === 'SAVING') return;
    
    setSaveState('SAVING');
    
    try {
      // This would integrate with your existing Document API
      // if (documentId) {
      //   await DocumentApi.updateDocument(documentId, { content: runOfShow });
      // } else {
      //   const newDocument = await DocumentApi.createDocument({
      //     type: 'RUN_OF_SHOW',
      //     content: runOfShow
      //   });
      //   documentId = newDocument.id;
      // }
      
      setSaveState('SAVED');
      return true;
    } catch (err) {
      setSaveState('ERROR');
      setError(err instanceof Error ? err.message : 'Failed to save Run of Show');
      return false;
    }
  }, [runOfShow, documentId, saveState, setSaveState, setError]);
  
  // =============================================================================
  // WORKFLOW-SPECIFIC HELPERS
  // =============================================================================
  
  const addProcessStep = useCallback((step: Omit<ProcessStep, 'id'>) => {
    const newStep: ProcessStep = {
      ...step,
      id: `step_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    };
    
    updateRunOfShow({
      workflow: {
        ...runOfShow.workflow,
        steps: [...runOfShow.workflow.steps, newStep]
      }
    });
    
    return newStep;
  }, [runOfShow.workflow, updateRunOfShow]);
  
  const updateProcessStep = useCallback((stepId: string, updates: Partial<ProcessStep['data']>) => {
    const updatedSteps = runOfShow.workflow.steps.map(step => 
      step.id === stepId 
        ? { ...step, data: { ...step.data, ...updates } }
        : step
    );
    
    updateRunOfShow({
      workflow: {
        ...runOfShow.workflow,
        steps: updatedSteps
      }
    });
  }, [runOfShow.workflow, updateRunOfShow]);
  
  const removeProcessStep = useCallback((stepId: string) => {
    const updatedSteps = runOfShow.workflow.steps.filter(step => step.id !== stepId);
    const updatedConnections = runOfShow.workflow.connections.filter(
      conn => conn.source !== stepId && conn.target !== stepId
    );
    
    updateRunOfShow({
      workflow: {
        ...runOfShow.workflow,
        steps: updatedSteps,
        connections: updatedConnections
      }
    });
  }, [runOfShow.workflow, updateRunOfShow]);
  
  const addStakeholder = useCallback((stakeholder: Omit<Stakeholder, 'id'>) => {
    const newStakeholder: Stakeholder = {
      ...stakeholder,
      id: `stakeholder_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    };
    
    updateRunOfShow({
      stakeholders: [...runOfShow.stakeholders, newStakeholder]
    });
    
    return newStakeholder;
  }, [runOfShow.stakeholders, updateRunOfShow]);
  
  const updateStakeholder = useCallback((stakeholderId: string, updates: Partial<Stakeholder>) => {
    const updatedStakeholders = runOfShow.stakeholders.map(stakeholder =>
      stakeholder.id === stakeholderId
        ? { ...stakeholder, ...updates }
        : stakeholder
    );
    
    updateRunOfShow({
      stakeholders: updatedStakeholders
    });
  }, [runOfShow.stakeholders, updateRunOfShow]);
  
  const removeStakeholder = useCallback((stakeholderId: string) => {
    const updatedStakeholders = runOfShow.stakeholders.filter(
      stakeholder => stakeholder.id !== stakeholderId
    );
    
    // Also remove stakeholder assignments from steps
    const updatedSteps = runOfShow.workflow.steps.map(step => ({
      ...step,
      data: {
        ...step.data,
        assignedStakeholders: step.data.assignedStakeholders.filter(id => id !== stakeholderId)
      }
    }));
    
    updateRunOfShow({
      stakeholders: updatedStakeholders,
      workflow: {
        ...runOfShow.workflow,
        steps: updatedSteps
      }
    });
  }, [runOfShow.stakeholders, runOfShow.workflow, updateRunOfShow]);
  
  // =============================================================================
  // RETURN HOOK INTERFACE
  // =============================================================================
  
  return {
    // State
    runOfShow,
    builderState,
    saveState,
    isLoading,
    error,
    
    // History
    canUndo,
    canRedo,
    
    // Actions
    updateRunOfShow,
    updateBuilderState,
    takeSnapshot,
    undo,
    redo,
    handleSave,
    reset,
    
    // Workflow helpers
    addProcessStep,
    updateProcessStep,
    removeProcessStep,
    addStakeholder,
    updateStakeholder,
    removeStakeholder
  };
}