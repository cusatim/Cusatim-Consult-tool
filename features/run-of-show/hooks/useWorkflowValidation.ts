/**
 * useWorkflowValidation - Workflow validation hook
 * 
 * Provides validation logic for Run of Show workflows, ensuring all required
 * fields are complete and workflow steps are properly connected.
 */

import { useMemo } from 'react';
import type { RunOfShowContent, ProcessStep, Stakeholder } from '../types/index';

export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
  completeness: number;
}

export interface ValidationError {
  field: string;
  message: string;
  severity: 'error' | 'warning';
}

export interface ValidationWarning {
  field: string;
  message: string;
}

export function useWorkflowValidation(runOfShow: RunOfShowContent) {
  const validation = useMemo(() => {
    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];
    let completedFields = 0;
    let totalFields = 10; // Base required fields

    // Validate overview
    if (!runOfShow.overview?.title) {
      errors.push({
        field: 'overview.title',
        message: 'Process title is required',
        severity: 'error'
      });
    } else {
      completedFields++;
    }

    if (!runOfShow.overview?.description) {
      warnings.push({
        field: 'overview.description',
        message: 'Process description is recommended'
      });
    } else {
      completedFields++;
    }

    if (!runOfShow.overview?.objective) {
      errors.push({
        field: 'overview.objective',
        message: 'Process objective is required',
        severity: 'error'
      });
    } else {
      completedFields++;
    }

    // Validate stakeholders
    if (!runOfShow.stakeholders || runOfShow.stakeholders.length === 0) {
      errors.push({
        field: 'stakeholders',
        message: 'At least one stakeholder is required',
        severity: 'error'
      });
    } else {
      completedFields++;
      
      // Check for stakeholder details
      runOfShow.stakeholders.forEach((stakeholder, index) => {
        if (!stakeholder.role) {
          errors.push({
            field: `stakeholders[${index}].role`,
            message: `Stakeholder ${index + 1} is missing a role`,
            severity: 'error'
          });
        }
        if (!stakeholder.responsibilities || stakeholder.responsibilities.length === 0) {
          warnings.push({
            field: `stakeholders[${index}].responsibilities`,
            message: `Stakeholder ${stakeholder.role || index + 1} has no responsibilities defined`
          });
        }
      });
    }

    // Validate workflow steps
    if (!runOfShow.workflow?.steps || runOfShow.workflow.steps.length === 0) {
      errors.push({
        field: 'workflow.steps',
        message: 'At least one workflow step is required',
        severity: 'error'
      });
    } else {
      completedFields++;
      
      // Check for orphaned steps (no connections)
      const connectedStepIds = new Set<string>();
      runOfShow.workflow.connections?.forEach(conn => {
        connectedStepIds.add(conn.source);
        connectedStepIds.add(conn.target);
      });

      runOfShow.workflow.steps.forEach((step, index) => {
        if (!step.data?.title) {
          errors.push({
            field: `workflow.steps[${index}].title`,
            message: `Step ${index + 1} is missing a title`,
            severity: 'error'
          });
        }
        
        // Check if step is connected (except for START and END nodes)
        if (step.data?.stepType !== 'START' && step.data?.stepType !== 'END') {
          if (!connectedStepIds.has(step.id)) {
            warnings.push({
              field: `workflow.steps[${index}]`,
              message: `Step "${step.data?.title || index + 1}" is not connected to other steps`
            });
          }
        }
      });
    }

    // Validate timeline
    if (runOfShow.timeline?.totalDuration) {
      completedFields++;
    } else {
      warnings.push({
        field: 'timeline.totalDuration',
        message: 'Total process duration is not specified'
      });
    }

    // Validate quality checkpoints
    if (runOfShow.quality?.checkpoints && runOfShow.quality.checkpoints.length > 0) {
      completedFields++;
    } else {
      warnings.push({
        field: 'quality.checkpoints',
        message: 'Consider adding quality checkpoints for better process control'
      });
    }

    // Validate resources
    if (runOfShow.resources) {
      completedFields++;
    }

    // Calculate completeness percentage
    const completeness = Math.round((completedFields / totalFields) * 100);

    return {
      isValid: errors.filter(e => e.severity === 'error').length === 0,
      errors,
      warnings,
      completeness
    };
  }, [runOfShow]);

  return validation;
}

// Additional validation utilities
export function validateStakeholder(stakeholder: Stakeholder): ValidationError[] {
  const errors: ValidationError[] = [];
  
  if (!stakeholder.role) {
    errors.push({
      field: 'role',
      message: 'Stakeholder role is required',
      severity: 'error'
    });
  }
  
  if (!stakeholder.name) {
    errors.push({
      field: 'name',
      message: 'Stakeholder name is required',
      severity: 'error'
    });
  }
  
  return errors;
}

export function validateProcessStep(step: ProcessStep): ValidationError[] {
  const errors: ValidationError[] = [];
  
  if (!step.data?.title) {
    errors.push({
      field: 'title',
      message: 'Step title is required',
      severity: 'error'
    });
  }
  
  if (!step.data?.estimatedDuration || step.data.estimatedDuration <= 0) {
    errors.push({
      field: 'estimatedDuration',
      message: 'Step duration must be greater than 0',
      severity: 'warning'
    });
  }
  
  if (!step.data?.assignedStakeholders || step.data.assignedStakeholders.length === 0) {
    errors.push({
      field: 'assignedStakeholders',
      message: 'At least one stakeholder should be assigned',
      severity: 'warning'
    });
  }
  
  return errors;
}