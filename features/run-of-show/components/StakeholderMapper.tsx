/**
 * StakeholderMapper - Stakeholder Identification and Mapping Component
 * 
 * This component provides an intuitive interface for identifying, adding, and managing
 * stakeholders in a Run of Show process. It includes drag-and-drop functionality,
 * role-based templates, and visual stakeholder mapping.
 * 
 * Features:
 * - Stakeholder role templates from consulting frameworks
 * - Visual stakeholder cards with customization
 * - RACI matrix integration
 * - Influence and involvement mapping
 * - Drag-and-drop stakeholder assignment
 * 
 * Created: January 2025
 */

'use client';

import React, { useState, useCallback } from 'react';
import { Plus, User, Building, Phone, Mail, Edit2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';

import type { Stakeholder } from '../types/index';

interface StakeholderMapperProps {
  stakeholders: Stakeholder[];
  onUpdate: (stakeholders: Stakeholder[]) => void;
  onNext: () => void;
  onPrevious: () => void;
}

// Predefined stakeholder templates based on consulting frameworks
const STAKEHOLDER_TEMPLATES = [
  {
    id: 'executive-sponsor',
    name: 'Executive Sponsor',
    role: 'Senior Leadership',
    department: 'Executive',
    responsibilities: [
      'Final decision authority',
      'Resource allocation',
      'Strategic alignment',
      'Stakeholder communication'
    ],
    influence: 'HIGH' as const,
    involvement: 'OWNER' as const,
    color: '#DC2626'
  },
  {
    id: 'project-manager',
    name: 'Project Manager',
    role: 'Project Management',
    department: 'Operations',
    responsibilities: [
      'Day-to-day coordination',
      'Timeline management',
      'Resource coordination',
      'Progress reporting'
    ],
    influence: 'HIGH' as const,
    involvement: 'OWNER' as const,
    color: '#2563EB'
  },
  {
    id: 'business-analyst',
    name: 'Business Analyst',
    role: 'Analysis & Documentation',
    department: 'Business',
    responsibilities: [
      'Requirements gathering',
      'Process documentation',
      'Stakeholder interviews',
      'Solution design'
    ],
    influence: 'MEDIUM' as const,
    involvement: 'CONTRIBUTOR' as const,
    color: '#059669'
  },
  {
    id: 'subject-matter-expert',
    name: 'Subject Matter Expert',
    role: 'Domain Expertise',
    department: 'Various',
    responsibilities: [
      'Domain knowledge',
      'Technical guidance',
      'Solution validation',
      'Training support'
    ],
    influence: 'MEDIUM' as const,
    involvement: 'CONSULTED' as const,
    color: '#7C3AED'
  },
  {
    id: 'end-user',
    name: 'End User',
    role: 'Process Execution',
    department: 'Operations',
    responsibilities: [
      'Process execution',
      'Feedback provision',
      'Testing participation',
      'Adoption support'
    ],
    influence: 'LOW' as const,
    involvement: 'CONTRIBUTOR' as const,
    color: '#EA580C'
  }
];

export function StakeholderMapper({ stakeholders, onUpdate, onNext, onPrevious }: StakeholderMapperProps) {
  const [editingStakeholder, setEditingStakeholder] = useState<Stakeholder | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [newStakeholder, setNewStakeholder] = useState<Partial<Stakeholder>>({});

  // =============================================================================
  // EVENT HANDLERS
  // =============================================================================

  const handleAddFromTemplate = useCallback((template: typeof STAKEHOLDER_TEMPLATES[0]) => {
    const stakeholder: Stakeholder = {
      id: `stakeholder_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      name: '',
      role: template.role,
      department: template.department,
      responsibilities: template.responsibilities,
      influence: template.influence,
      involvement: template.involvement,
      visual: {
        color: template.color,
        initials: ''
      }
    };
    
    setNewStakeholder(stakeholder);
    setIsCreating(true);
  }, []);

  const handleCreateStakeholder = useCallback(() => {
    if (!newStakeholder.name?.trim() || !newStakeholder.role?.trim()) return;

    const stakeholder: Stakeholder = {
      id: `stakeholder_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      name: newStakeholder.name.trim(),
      role: newStakeholder.role.trim(),
      department: newStakeholder.department || '',
      responsibilities: newStakeholder.responsibilities || [],
      contactInfo: newStakeholder.contactInfo,
      influence: newStakeholder.influence || 'MEDIUM',
      involvement: newStakeholder.involvement || 'CONTRIBUTOR',
      visual: {
        color: newStakeholder.visual?.color || '#6B7280',
        initials: newStakeholder.name.trim().split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
      }
    };

    onUpdate([...stakeholders, stakeholder]);
    setNewStakeholder({});
    setIsCreating(false);
  }, [newStakeholder, stakeholders, onUpdate]);

  const handleEditStakeholder = useCallback((stakeholder: Stakeholder) => {
    setEditingStakeholder(stakeholder);
  }, []);

  const handleUpdateStakeholder = useCallback((updates: Partial<Stakeholder>) => {
    if (!editingStakeholder) return;

    const updatedStakeholders = stakeholders.map(s =>
      s.id === editingStakeholder.id
        ? { 
            ...s, 
            ...updates,
            visual: {
              ...s.visual,
              ...updates.visual,
              initials: updates.name ? 
                updates.name.trim().split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) :
                s.visual.initials
            }
          }
        : s
    );

    onUpdate(updatedStakeholders);
    setEditingStakeholder(null);
  }, [editingStakeholder, stakeholders, onUpdate]);

  const handleDeleteStakeholder = useCallback((stakeholderId: string) => {
    const updatedStakeholders = stakeholders.filter(s => s.id !== stakeholderId);
    onUpdate(updatedStakeholders);
  }, [stakeholders, onUpdate]);

  // =============================================================================
  // RENDER HELPERS
  // =============================================================================

  const renderStakeholderCard = (stakeholder: Stakeholder) => (
    <Card key={stakeholder.id} className="relative group hover:shadow-md transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center space-x-3">
            <Avatar className="h-12 w-12" style={{ backgroundColor: stakeholder.visual.color }}>
              <AvatarFallback className="text-white font-semibold">
                {stakeholder.visual.initials}
              </AvatarFallback>
            </Avatar>
            <div>
              <h3 className="font-semibold text-gray-900">{stakeholder.name}</h3>
              <p className="text-sm text-gray-500">{stakeholder.role}</p>
              {stakeholder.department && (
                <p className="text-xs text-gray-400">{stakeholder.department}</p>
              )}
            </div>
          </div>
          <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button
              onClick={() => handleEditStakeholder(stakeholder)}
              variant="ghost"
              size="sm"
            >
              <Edit2 className="h-4 w-4" />
            </Button>
            <Button
              onClick={() => handleDeleteStakeholder(stakeholder.id)}
              variant="ghost"
              size="sm"
              className="text-red-600 hover:text-red-700"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-500">Influence:</span>
            <Badge variant={stakeholder.influence === 'HIGH' ? 'default' : 'secondary'}>
              {stakeholder.influence}
            </Badge>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-500">Involvement:</span>
            <Badge variant="outline">
              {stakeholder.involvement}
            </Badge>
          </div>
        </div>

        {stakeholder.responsibilities.length > 0 && (
          <div className="mt-3">
            <p className="text-xs font-medium text-gray-700 mb-1">Key Responsibilities:</p>
            <ul className="text-xs text-gray-500 space-y-1">
              {stakeholder.responsibilities.slice(0, 2).map((responsibility, index) => (
                <li key={index}>• {responsibility}</li>
              ))}
              {stakeholder.responsibilities.length > 2 && (
                <li className="text-gray-400">
                  +{stakeholder.responsibilities.length - 2} more...
                </li>
              )}
            </ul>
          </div>
        )}

        {stakeholder.contactInfo && (
          <div className="mt-3 pt-3 border-t border-gray-100">
            <div className="flex items-center space-x-3 text-xs text-gray-500">
              {stakeholder.contactInfo.email && (
                <div className="flex items-center space-x-1">
                  <Mail className="h-3 w-3" />
                  <span>{stakeholder.contactInfo.email}</span>
                </div>
              )}
              {stakeholder.contactInfo.phone && (
                <div className="flex items-center space-x-1">
                  <Phone className="h-3 w-3" />
                  <span>{stakeholder.contactInfo.phone}</span>
                </div>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );

  const renderStakeholderForm = (stakeholder: Partial<Stakeholder>, onSave: () => void, onCancel: () => void) => (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="stakeholder-name">Name *</Label>
          <Input
            id="stakeholder-name"
            value={stakeholder.name || ''}
            onChange={(e) => stakeholder.name !== undefined && setNewStakeholder({ ...newStakeholder, name: e.target.value })}
            placeholder="Enter stakeholder name"
          />
        </div>
        <div>
          <Label htmlFor="stakeholder-role">Role *</Label>
          <Input
            id="stakeholder-role"
            value={stakeholder.role || ''}
            onChange={(e) => stakeholder.role !== undefined && setNewStakeholder({ ...newStakeholder, role: e.target.value })}
            placeholder="Enter role or title"
          />
        </div>
      </div>

      <div>
        <Label htmlFor="stakeholder-department">Department</Label>
        <Input
          id="stakeholder-department"
          value={stakeholder.department || ''}
          onChange={(e) => setNewStakeholder({ ...newStakeholder, department: e.target.value })}
          placeholder="Enter department or organization"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="stakeholder-influence">Influence Level</Label>
          <Select
            value={stakeholder.influence || 'MEDIUM'}
            onValueChange={(value: 'LOW' | 'MEDIUM' | 'HIGH') => 
              setNewStakeholder({ ...newStakeholder, influence: value })
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="LOW">Low</SelectItem>
              <SelectItem value="MEDIUM">Medium</SelectItem>
              <SelectItem value="HIGH">High</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="stakeholder-involvement">Involvement Level</Label>
          <Select
            value={stakeholder.involvement || 'CONTRIBUTOR'}
            onValueChange={(value: 'INFORMED' | 'CONSULTED' | 'CONTRIBUTOR' | 'OWNER') => 
              setNewStakeholder({ ...newStakeholder, involvement: value })
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="INFORMED">Informed</SelectItem>
              <SelectItem value="CONSULTED">Consulted</SelectItem>
              <SelectItem value="CONTRIBUTOR">Contributor</SelectItem>
              <SelectItem value="OWNER">Owner</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div>
        <Label htmlFor="stakeholder-responsibilities">Key Responsibilities</Label>
        <Textarea
          id="stakeholder-responsibilities"
          value={(stakeholder.responsibilities || []).join('\n')}
          onChange={(e) => setNewStakeholder({ 
            ...newStakeholder, 
            responsibilities: e.target.value.split('\n').filter(r => r.trim()) 
          })}
          placeholder="Enter each responsibility on a new line"
          rows={4}
        />
      </div>

      <div className="flex justify-end space-x-3">
        <Button onClick={onCancel} variant="outline">
          Cancel
        </Button>
        <Button onClick={onSave}>
          {editingStakeholder ? 'Update' : 'Add'} Stakeholder
        </Button>
      </div>
    </div>
  );

  // =============================================================================
  // MAIN RENDER
  // =============================================================================

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center">
        <h2 className="text-2xl font-bold mb-2">Identify Your Stakeholders</h2>
        <p className="text-gray-600">
          Map the key people involved in this process. We'll use consulting-grade stakeholder analysis.
        </p>
      </div>

      {/* Templates Section */}
      {stakeholders.length === 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Choose from Common Roles</CardTitle>
            <p className="text-sm text-gray-500">
              Start with these consulting-proven stakeholder templates
            </p>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {STAKEHOLDER_TEMPLATES.map((template) => (
                <Card key={template.id} className="cursor-pointer hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-center space-x-3 mb-3">
                      <div 
                        className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold"
                        style={{ backgroundColor: template.color }}
                      >
                        <User className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="font-semibold">{template.name}</h3>
                        <p className="text-sm text-gray-500">{template.role}</p>
                      </div>
                    </div>
                    <ul className="text-xs text-gray-600 mb-3 space-y-1">
                      {template.responsibilities.slice(0, 2).map((resp, index) => (
                        <li key={index}>• {resp}</li>
                      ))}
                    </ul>
                    <Button 
                      onClick={() => handleAddFromTemplate(template)}
                      variant="outline" 
                      size="sm" 
                      className="w-full"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add This Role
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Current Stakeholders */}
      {stakeholders.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">Your Stakeholders ({stakeholders.length})</h3>
            <Dialog>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Stakeholder
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Add New Stakeholder</DialogTitle>
                </DialogHeader>
                {renderStakeholderForm(
                  newStakeholder,
                  handleCreateStakeholder,
                  () => {
                    setNewStakeholder({});
                    setIsCreating(false);
                  }
                )}
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {stakeholders.map(renderStakeholderCard)}
          </div>
        </div>
      )}

      {/* Create Dialog */}
      <Dialog open={isCreating} onOpenChange={setIsCreating}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Add New Stakeholder</DialogTitle>
          </DialogHeader>
          {renderStakeholderForm(
            newStakeholder,
            handleCreateStakeholder,
            () => {
              setNewStakeholder({});
              setIsCreating(false);
            }
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={!!editingStakeholder} onOpenChange={() => setEditingStakeholder(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Stakeholder</DialogTitle>
          </DialogHeader>
          {editingStakeholder && renderStakeholderForm(
            editingStakeholder,
            () => handleUpdateStakeholder(editingStakeholder),
            () => setEditingStakeholder(null)
          )}
        </DialogContent>
      </Dialog>

      {/* Navigation */}
      <div className="flex items-center justify-between pt-6 border-t">
        <Button onClick={onPrevious} variant="outline">
          ← Previous: Introduction
        </Button>
        
        <div className="text-center">
          <p className="text-sm text-gray-500 mb-2">
            {stakeholders.length === 0 
              ? "Add at least one stakeholder to continue" 
              : `${stakeholders.length} stakeholder${stakeholders.length !== 1 ? 's' : ''} identified`
            }
          </p>
        </div>
        
        <Button 
          onClick={onNext} 
          disabled={stakeholders.length === 0}
        >
          Next: Visual Workflow →
        </Button>
      </div>
    </div>
  );
}