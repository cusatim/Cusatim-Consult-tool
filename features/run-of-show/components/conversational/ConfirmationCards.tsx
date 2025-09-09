/**
 * ConfirmationCards - User Data Validation Component
 * 
 * This component displays extracted data from the conversation and allows users
 * to confirm, edit, or reject the AI's interpretation of their input. It provides
 * a visual interface for validating structured data before it's committed to
 * the workflow.
 * 
 * Features:
 * - Visual confirmation cards for different data types
 * - Inline editing of extracted information
 * - Confidence indicators for AI extractions
 * - Bulk confirmation/rejection actions
 * - Integration with conversation flow
 * 
 * Created: January 2025
 * Last Updated: January 2025
 */

'use client';

import React, { useState, useCallback } from 'react';
import { 
  CheckCircle, 
  XCircle, 
  Edit3, 
  User, 
  Play, 
  Clock, 
  Wrench,
  Target,
  AlertTriangle,
  Sparkles
} from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

// Import types
import type { DataConfirmation } from '../../types';

// =============================================================================
// INTERFACES
// =============================================================================

interface ConfirmationCardsProps {
  /** Array of confirmations awaiting user validation */
  confirmations: DataConfirmation[];
  
  /** Callback when user confirms or rejects data */
  onConfirm: (confirmationId: string, confirmed: boolean, updatedData?: any) => void;
  
  /** Whether to show bulk actions */
  showBulkActions?: boolean;
}

interface ConfirmationCardProps {
  confirmation: DataConfirmation;
  onConfirm: (confirmed: boolean, updatedData?: any) => void;
}

// =============================================================================
// CONFIRMATION CARD COMPONENT
// =============================================================================

function ConfirmationCard({ confirmation, onConfirm }: ConfirmationCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedData, setEditedData] = useState(confirmation.extractedData);
  
  // =============================================================================
  // STYLING HELPERS
  // =============================================================================
  
  const getTypeIcon = (type: DataConfirmation['type']) => {
    const icons = {
      'STEP': Play,
      'STAKEHOLDER': User,
      'RESOURCE': Wrench,
      'DURATION': Clock,
      'DEPENDENCY': Target,
      'OBJECTIVE': Target
    };
    return icons[type] || Play;
  };
  
  const getTypeColor = (type: DataConfirmation['type']) => {
    const colors = {
      'STEP': 'bg-blue-50 border-blue-200 text-blue-900',
      'STAKEHOLDER': 'bg-purple-50 border-purple-200 text-purple-900',
      'RESOURCE': 'bg-green-50 border-green-200 text-green-900',
      'DURATION': 'bg-orange-50 border-orange-200 text-orange-900',
      'DEPENDENCY': 'bg-red-50 border-red-200 text-red-900',
      'OBJECTIVE': 'bg-yellow-50 border-yellow-200 text-yellow-900'
    };
    return colors[type] || colors.STEP;
  };
  
  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'text-green-600 bg-green-50';
    if (confidence >= 0.6) return 'text-yellow-600 bg-yellow-50';
    return 'text-red-600 bg-red-50';
  };
  
  // =============================================================================
  // EVENT HANDLERS
  // =============================================================================
  
  const handleConfirm = useCallback(() => {
    onConfirm(true, isEditing ? editedData : undefined);
    setIsEditing(false);
  }, [onConfirm, isEditing, editedData]);
  
  const handleReject = useCallback(() => {
    onConfirm(false);
    setIsEditing(false);
  }, [onConfirm]);
  
  const handleEdit = useCallback(() => {
    setIsEditing(true);
  }, []);
  
  const handleSaveEdit = useCallback(() => {
    onConfirm(true, editedData);
    setIsEditing(false);
  }, [onConfirm, editedData]);
  
  const handleCancelEdit = useCallback(() => {
    setEditedData(confirmation.extractedData);
    setIsEditing(false);
  }, [confirmation.extractedData]);
  
  // =============================================================================
  // RENDER HELPERS
  // =============================================================================
  
  const renderDataContent = () => {
    const { type, extractedData } = confirmation;
    
    if (isEditing) {
      return renderEditForm();
    }
    
    switch (type) {
      case 'STEP':
        return (
          <div className="space-y-2">
            <div>
              <span className="font-medium text-sm">Step: </span>
              <span className="text-sm">{extractedData.title}</span>
            </div>
            {extractedData.description && (
              <div>
                <span className="font-medium text-sm">Description: </span>
                <span className="text-sm text-gray-600">{extractedData.description}</span>
              </div>
            )}
            {extractedData.stakeholder && (
              <div>
                <span className="font-medium text-sm">Assigned to: </span>
                <Badge variant="secondary" className="text-xs">{extractedData.stakeholder}</Badge>
              </div>
            )}
            {extractedData.tools && extractedData.tools.length > 0 && (
              <div>
                <span className="font-medium text-sm">Tools: </span>
                {extractedData.tools.map((tool: string, index: number) => (
                  <Badge key={index} variant="outline" className="text-xs mr-1">{tool}</Badge>
                ))}
              </div>
            )}
          </div>
        );
        
      case 'STAKEHOLDER':
        return (
          <div className="space-y-2">
            <div>
              <span className="font-medium text-sm">Role: </span>
              <span className="text-sm">{extractedData.role}</span>
            </div>
            {extractedData.responsibilities && extractedData.responsibilities.length > 0 && (
              <div>
                <span className="font-medium text-sm">Responsibilities: </span>
                <span className="text-sm text-gray-600">{extractedData.responsibilities.join(', ')}</span>
              </div>
            )}
            {extractedData.involvement && (
              <div>
                <span className="font-medium text-sm">Involvement: </span>
                <Badge variant="secondary" className="text-xs">{extractedData.involvement}</Badge>
              </div>
            )}
          </div>
        );
        
      case 'RESOURCE':
        return (
          <div className="space-y-2">
            <div>
              <span className="font-medium text-sm">Resource: </span>
              <span className="text-sm">{extractedData.name}</span>
            </div>
            {extractedData.type && (
              <div>
                <span className="font-medium text-sm">Type: </span>
                <Badge variant="outline" className="text-xs">{extractedData.type}</Badge>
              </div>
            )}
          </div>
        );
        
      case 'DURATION':
        return (
          <div>
            <span className="font-medium text-sm">Duration: </span>
            <span className="text-sm">{extractedData.duration} minutes</span>
          </div>
        );
        
      default:
        return (
          <div className="text-sm text-gray-600">
            {JSON.stringify(extractedData, null, 2)}
          </div>
        );
    }
  };
  
  const renderEditForm = () => {
    const { type } = confirmation;
    
    switch (type) {
      case 'STEP':
        return (
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Step Title</label>
              <Input
                value={editedData.title || ''}
                onChange={(e) => setEditedData({ ...editedData, title: e.target.value })}
                className="text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Description</label>
              <Textarea
                value={editedData.description || ''}
                onChange={(e) => setEditedData({ ...editedData, description: e.target.value })}
                rows={2}
                className="text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Assigned Stakeholder</label>
              <Input
                value={editedData.stakeholder || ''}
                onChange={(e) => setEditedData({ ...editedData, stakeholder: e.target.value })}
                className="text-sm"
              />
            </div>
          </div>
        );
        
      case 'STAKEHOLDER':
        return (
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Role</label>
              <Input
                value={editedData.role || ''}
                onChange={(e) => setEditedData({ ...editedData, role: e.target.value })}
                className="text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Responsibilities</label>
              <Textarea
                value={(editedData.responsibilities || []).join(', ')}
                onChange={(e) => setEditedData({ 
                  ...editedData, 
                  responsibilities: e.target.value.split(',').map(r => r.trim()) 
                })}
                rows={2}
                className="text-sm"
                placeholder="Enter responsibilities separated by commas"
              />
            </div>
          </div>
        );
        
      default:
        return (
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Data</label>
            <Textarea
              value={JSON.stringify(editedData, null, 2)}
              onChange={(e) => {
                try {
                  setEditedData(JSON.parse(e.target.value));
                } catch {
                  // Invalid JSON, keep as string for now
                }
              }}
              rows={3}
              className="text-sm font-mono"
            />
          </div>
        );
    }
  };
  
  // =============================================================================
  // RENDER
  // =============================================================================
  
  const TypeIcon = getTypeIcon(confirmation.type);
  
  return (
    <Card className={cn("mb-3", getTypeColor(confirmation.type))}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TypeIcon className="w-4 h-4" />
            <span className="text-sm font-medium">
              {confirmation.type.replace('_', ' ')}
            </span>
            <Badge className={cn("text-xs px-2 py-0", getConfidenceColor(confirmation.confidence))}>
              <Sparkles className="w-3 h-3 mr-1" />
              {Math.round(confirmation.confidence * 100)}% confident
            </Badge>
          </div>
          
          {confirmation.requiresUserValidation && (
            <AlertTriangle className="w-4 h-4 text-orange-500" />
          )}
        </div>
      </CardHeader>
      
      <CardContent className="space-y-3">
        {/* Description */}
        <p className="text-sm text-gray-700">{confirmation.description}</p>
        
        {/* Data Content */}
        {renderDataContent()}
        
        {/* Actions */}
        <div className="flex items-center justify-between pt-2 border-t border-gray-200">
          {isEditing ? (
            <div className="flex gap-2">
              <Button onClick={handleSaveEdit} size="sm" className="text-xs">
                <CheckCircle className="w-3 h-3 mr-1" />
                Save
              </Button>
              <Button onClick={handleCancelEdit} variant="outline" size="sm" className="text-xs">
                Cancel
              </Button>
            </div>
          ) : (
            <div className="flex gap-2">
              <Button onClick={handleConfirm} size="sm" className="bg-green-600 hover:bg-green-700 text-xs">
                <CheckCircle className="w-3 h-3 mr-1" />
                Confirm
              </Button>
              <Button onClick={handleEdit} variant="outline" size="sm" className="text-xs">
                <Edit3 className="w-3 h-3 mr-1" />
                Edit
              </Button>
              <Button onClick={handleReject} variant="outline" size="sm" className="text-xs text-red-600 hover:text-red-700">
                <XCircle className="w-3 h-3 mr-1" />
                Reject
              </Button>
            </div>
          )}
          
          <div className="text-xs text-gray-500">
            ID: {confirmation.id.slice(-6)}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// =============================================================================
// MAIN COMPONENT
// =============================================================================

export function ConfirmationCards({ 
  confirmations, 
  onConfirm, 
  showBulkActions = true 
}: ConfirmationCardsProps) {
  
  // =============================================================================
  // BULK ACTIONS
  // =============================================================================
  
  const handleConfirmAll = useCallback(() => {
    confirmations.forEach(confirmation => {
      onConfirm(confirmation.id, true);
    });
  }, [confirmations, onConfirm]);
  
  const handleRejectAll = useCallback(() => {
    confirmations.forEach(confirmation => {
      onConfirm(confirmation.id, false);
    });
  }, [confirmations, onConfirm]);
  
  // =============================================================================
  // RENDER
  // =============================================================================
  
  if (confirmations.length === 0) {
    return null;
  }
  
  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-gray-900 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-orange-500" />
          Please Confirm ({confirmations.length})
        </h3>
        
        {showBulkActions && confirmations.length > 1 && (
          <div className="flex gap-2">
            <Button onClick={handleConfirmAll} size="sm" variant="outline" className="text-xs">
              ✓ Confirm All
            </Button>
            <Button onClick={handleRejectAll} size="sm" variant="outline" className="text-xs text-red-600">
              ✗ Reject All
            </Button>
          </div>
        )}
      </div>
      
      {/* Confirmation Cards */}
      <div className="space-y-0">
        {confirmations.map((confirmation) => (
          <ConfirmationCard
            key={confirmation.id}
            confirmation={confirmation}
            onConfirm={(confirmed, updatedData) => onConfirm(confirmation.id, confirmed, updatedData)}
          />
        ))}
      </div>
      
      {/* Footer Help */}
      <div className="text-xs text-gray-500 bg-gray-50 p-3 rounded">
        💡 <strong>Tip:</strong> I extract information from our conversation automatically. 
        Please confirm if I understood correctly or edit any details before we continue.
      </div>
    </div>
  );
}