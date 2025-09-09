/**
 * StepDetailEditor - Step Detail Editing Component
 * Advanced editor for detailed step configuration in Run of Show workflows
 */

'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { 
  Clock, 
  Users, 
  CheckCircle, 
  AlertTriangle, 
  Plus, 
  Trash2, 
  FileText,
  Settings,
  Target,
  HelpCircle,
  Briefcase
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { 
  ProcessStep, 
  ProcessStepData,
  StepResource,
  QualityCheckpoint,
  TroubleshootingItem,
  Stakeholder 
} from '../types/index';

interface StepDetailEditorProps {
  step: ProcessStep;
  stakeholders: Stakeholder[];
  onStepUpdate: (updatedStep: ProcessStep) => void;
  onClose: () => void;
  readonly?: boolean;
}

export function StepDetailEditor({ 
  step, 
  stakeholders, 
  onStepUpdate, 
  onClose,
  readonly = false 
}: StepDetailEditorProps) {
  const { toast } = useToast();
  const [formData, setFormData] = useState<ProcessStepData>(step.data);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  useEffect(() => {
    const hasChanges = JSON.stringify(formData) !== JSON.stringify(step.data);
    setHasUnsavedChanges(hasChanges);
  }, [formData, step.data]);

  const handleSave = () => {
    const updatedStep: ProcessStep = {
      ...step,
      data: formData
    };
    
    onStepUpdate(updatedStep);
    setHasUnsavedChanges(false);
    
    toast({
      title: 'Step Updated',
      description: `"${formData.title}" has been saved successfully.`
    });
  };

  const updateField = (field: keyof ProcessStepData, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const addStakeholder = (stakeholderId: string) => {
    if (!formData.assignedStakeholders.includes(stakeholderId)) {
      updateField('assignedStakeholders', [...formData.assignedStakeholders, stakeholderId]);
    }
  };

  const removeStakeholder = (stakeholderId: string) => {
    updateField('assignedStakeholders', 
      formData.assignedStakeholders.filter(id => id !== stakeholderId)
    );
  };

  const addPrerequisite = () => {
    updateField('prerequisites', [...formData.prerequisites, '']);
  };

  const updatePrerequisite = (index: number, value: string) => {
    const updated = [...formData.prerequisites];
    updated[index] = value;
    updateField('prerequisites', updated);
  };

  const removePrerequisite = (index: number) => {
    updateField('prerequisites', formData.prerequisites.filter((_, i) => i !== index));
  };

  const addResource = () => {
    const newResource: StepResource = {
      id: `resource-${Date.now()}`,
      name: '',
      type: 'DOCUMENT',
      required: true,
      url: '',
      description: ''
    };
    updateField('resources', [...formData.resources, newResource]);
  };

  const updateResource = (index: number, updates: Partial<StepResource>) => {
    const updated = [...formData.resources];
    updated[index] = { ...updated[index], ...updates };
    updateField('resources', updated);
  };

  const removeResource = (index: number) => {
    updateField('resources', formData.resources.filter((_, i) => i !== index));
  };

  const addCheckpoint = () => {
    const newCheckpoint: QualityCheckpoint = {
      id: `checkpoint-${Date.now()}`,
      title: '',
      description: '',
      criteria: [],
      required: true,
      automatable: false
    };
    updateField('checkpoints', [...formData.checkpoints, newCheckpoint]);
  };

  const updateCheckpoint = (index: number, updates: Partial<QualityCheckpoint>) => {
    const updated = [...formData.checkpoints];
    updated[index] = { ...updated[index], ...updates };
    updateField('checkpoints', updated);
  };

  const removeCheckpoint = (index: number) => {
    updateField('checkpoints', formData.checkpoints.filter((_, i) => i !== index));
  };

  const addSuccessCriterion = () => {
    updateField('successCriteria', [...formData.successCriteria, '']);
  };

  const updateSuccessCriterion = (index: number, value: string) => {
    const updated = [...formData.successCriteria];
    updated[index] = value;
    updateField('successCriteria', updated);
  };

  const removeSuccessCriterion = (index: number) => {
    updateField('successCriteria', formData.successCriteria.filter((_, i) => i !== index));
  };

  const addTroubleshootingItem = () => {
    const newItem: TroubleshootingItem = {
      id: `trouble-${Date.now()}`,
      issue: '',
      symptoms: [],
      causes: [],
      solutions: [],
      prevention: ''
    };
    updateField('troubleshooting', [...formData.troubleshooting, newItem]);
  };

  const updateTroubleshootingItem = (index: number, updates: Partial<TroubleshootingItem>) => {
    const updated = [...formData.troubleshooting];
    updated[index] = { ...updated[index], ...updates };
    updateField('troubleshooting', updated);
  };

  const removeTroubleshootingItem = (index: number) => {
    updateField('troubleshooting', formData.troubleshooting.filter((_, i) => i !== index));
  };

  const getStepTypeIcon = (stepType: ProcessStepData['stepType']) => {
    switch (stepType) {
      case 'START': return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'PROCESS': return <Settings className="w-4 h-4 text-blue-500" />;
      case 'DECISION': return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      case 'MILESTONE': return <Target className="w-4 h-4 text-purple-500" />;
      case 'END': return <CheckCircle className="w-4 h-4 text-gray-500" />;
      default: return <Settings className="w-4 h-4 text-gray-500" />;
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          {getStepTypeIcon(formData.stepType)}
          <div>
            <h2 className="text-2xl font-bold">{formData.title || 'Untitled Step'}</h2>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <Badge variant="secondary">{formData.stepType}</Badge>
              <Badge variant="outline">
                <Clock className="w-3 h-3 mr-1" />
                {formData.estimatedDuration}min
              </Badge>
              <Badge variant="outline">
                <Users className="w-3 h-3 mr-1" />
                {formData.assignedStakeholders.length} stakeholder(s)
              </Badge>
            </div>
          </div>
        </div>
        
        <div className="flex space-x-2">
          {!readonly && hasUnsavedChanges && (
            <Button onClick={handleSave}>
              Save Changes
            </Button>
          )}
          <Button variant="outline" onClick={onClose}>
            {readonly ? 'Close' : 'Cancel'}
          </Button>
        </div>
      </div>

      <Tabs defaultValue="basic" className="w-full">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="basic">Basic Info</TabsTrigger>
          <TabsTrigger value="stakeholders">Stakeholders</TabsTrigger>
          <TabsTrigger value="resources">Resources</TabsTrigger>
          <TabsTrigger value="quality">Quality</TabsTrigger>
          <TabsTrigger value="success">Success</TabsTrigger>
          <TabsTrigger value="troubleshooting">Troubleshooting</TabsTrigger>
        </TabsList>

        {/* Basic Information */}
        <TabsContent value="basic" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Step Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="title">Step Title</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => updateField('title', e.target.value)}
                    placeholder="Enter step title"
                    disabled={readonly}
                  />
                </div>
                
                <div>
                  <Label htmlFor="stepType">Step Type</Label>
                  <select
                    id="stepType"
                    value={formData.stepType}
                    onChange={(e) => updateField('stepType', e.target.value as ProcessStepData['stepType'])}
                    className="w-full p-2 border border-gray-300 rounded-md"
                    disabled={readonly}
                  >
                    <option value="START">Start</option>
                    <option value="PROCESS">Process</option>
                    <option value="DECISION">Decision</option>
                    <option value="MILESTONE">Milestone</option>
                    <option value="END">End</option>
                    <option value="PARALLEL">Parallel</option>
                    <option value="SYNC">Sync</option>
                  </select>
                </div>
              </div>
              
              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => updateField('description', e.target.value)}
                  placeholder="Detailed description of what happens in this step"
                  rows={3}
                  disabled={readonly}
                />
              </div>
              
              <div>
                <Label htmlFor="instructions">Detailed Instructions</Label>
                <Textarea
                  id="instructions"
                  value={formData.instructions}
                  onChange={(e) => updateField('instructions', e.target.value)}
                  placeholder="Step-by-step instructions for completing this step"
                  rows={5}
                  disabled={readonly}
                />
              </div>
              
              <div>
                <Label htmlFor="duration">Estimated Duration (minutes)</Label>
                <Input
                  id="duration"
                  type="number"
                  value={formData.estimatedDuration}
                  onChange={(e) => updateField('estimatedDuration', parseInt(e.target.value) || 0)}
                  min="0"
                  disabled={readonly}
                />
              </div>

              <div>
                <Label>Prerequisites</Label>
                <div className="space-y-2">
                  {formData.prerequisites.map((prereq, index) => (
                    <div key={index} className="flex items-center space-x-2">
                      <Input
                        value={prereq}
                        onChange={(e) => updatePrerequisite(index, e.target.value)}
                        placeholder="Enter prerequisite"
                        disabled={readonly}
                      />
                      {!readonly && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removePrerequisite(index)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  ))}
                  {!readonly && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={addPrerequisite}
                    >
                      <Plus className="w-4 h-4 mr-1" />
                      Add Prerequisite
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Stakeholders */}
        <TabsContent value="stakeholders" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Assigned Stakeholders</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {formData.assignedStakeholders.map((stakeholderId, index) => {
                    const stakeholder = stakeholders.find(s => s.id === stakeholderId);
                    return (
                      <Badge key={index} variant="secondary" className="flex items-center space-x-1">
                        <Users className="w-3 h-3" />
                        <span>{stakeholder?.role || stakeholderId}</span>
                        {!readonly && (
                          <button
                            onClick={() => removeStakeholder(stakeholderId)}
                            className="ml-1 text-gray-500 hover:text-red-500"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </Badge>
                    );
                  })}
                </div>
                
                {!readonly && (
                  <div>
                    <Label>Add Stakeholder</Label>
                    <select
                      onChange={(e) => {
                        if (e.target.value) {
                          addStakeholder(e.target.value);
                          e.target.value = '';
                        }
                      }}
                      className="w-full p-2 border border-gray-300 rounded-md"
                    >
                      <option value="">Select a stakeholder...</option>
                      {stakeholders
                        .filter(s => !formData.assignedStakeholders.includes(s.id))
                        .map(stakeholder => (
                          <option key={stakeholder.id} value={stakeholder.id}>
                            {stakeholder.role}
                          </option>
                        ))}
                    </select>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Resources */}
        <TabsContent value="resources" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Step Resources</span>
                {!readonly && (
                  <Button onClick={addResource} size="sm">
                    <Plus className="w-4 h-4 mr-1" />
                    Add Resource
                  </Button>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {formData.resources.map((resource, index) => (
                <Card key={resource.id} className="p-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <FileText className="w-4 h-4" />
                        <Input
                          value={resource.name}
                          onChange={(e) => updateResource(index, { name: e.target.value })}
                          placeholder="Resource name"
                          disabled={readonly}
                        />
                        <Badge variant={resource.required ? 'default' : 'secondary'}>
                          {resource.required ? 'Required' : 'Optional'}
                        </Badge>
                      </div>
                      {!readonly && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeResource(index)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                    
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={resource.type}
                        onChange={(e) => updateResource(index, { type: e.target.value as StepResource['type'] })}
                        className="p-2 border border-gray-300 rounded-md"
                        disabled={readonly}
                      >
                        <option value="DOCUMENT">Document</option>
                        <option value="TEMPLATE">Template</option>
                        <option value="TOOL">Tool</option>
                        <option value="SYSTEM">System</option>
                        <option value="OTHER">Other</option>
                      </select>
                      
                      <div className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          checked={resource.required}
                          onChange={(e) => updateResource(index, { required: e.target.checked })}
                          disabled={readonly}
                        />
                        <Label>Required</Label>
                      </div>
                    </div>
                    
                    <Textarea
                      value={resource.description || ''}
                      onChange={(e) => updateResource(index, { description: e.target.value })}
                      placeholder="Resource description"
                      rows={2}
                      disabled={readonly}
                    />
                  </div>
                </Card>
              ))}
              
              {formData.resources.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <Briefcase className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No resources defined</p>
                  <p className="text-sm">Add resources needed for this step</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Quality Checkpoints */}
        <TabsContent value="quality" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Quality Checkpoints</span>
                {!readonly && (
                  <Button onClick={addCheckpoint} size="sm">
                    <Plus className="w-4 h-4 mr-1" />
                    Add Checkpoint
                  </Button>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {formData.checkpoints.map((checkpoint, index) => (
                <Card key={checkpoint.id} className="p-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Input
                        value={checkpoint.title}
                        onChange={(e) => updateCheckpoint(index, { title: e.target.value })}
                        placeholder="Checkpoint title"
                        disabled={readonly}
                      />
                      {!readonly && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeCheckpoint(index)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                    
                    <Textarea
                      value={checkpoint.description}
                      onChange={(e) => updateCheckpoint(index, { description: e.target.value })}
                      placeholder="Checkpoint description"
                      rows={2}
                      disabled={readonly}
                    />
                    
                    <div className="flex items-center space-x-4">
                      <div className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          checked={checkpoint.required}
                          onChange={(e) => updateCheckpoint(index, { required: e.target.checked })}
                          disabled={readonly}
                        />
                        <Label>Required</Label>
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          checked={checkpoint.automatable}
                          onChange={(e) => updateCheckpoint(index, { automatable: e.target.checked })}
                          disabled={readonly}
                        />
                        <Label>Automatable</Label>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
              
              {formData.checkpoints.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <CheckCircle className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No quality checkpoints defined</p>
                  <p className="text-sm">Add checkpoints to ensure quality</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Success Criteria */}
        <TabsContent value="success" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Success Criteria</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {formData.successCriteria.map((criterion, index) => (
                  <div key={index} className="flex items-center space-x-2">
                    <Target className="w-4 h-4 text-green-500" />
                    <Input
                      value={criterion}
                      onChange={(e) => updateSuccessCriterion(index, e.target.value)}
                      placeholder="Enter success criterion"
                      disabled={readonly}
                    />
                    {!readonly && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeSuccessCriterion(index)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                ))}
                
                {!readonly && (
                  <Button
                    variant="outline"
                    onClick={addSuccessCriterion}
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Add Success Criterion
                  </Button>
                )}
                
                {formData.successCriteria.length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    <Target className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>No success criteria defined</p>
                    <p className="text-sm">Define what success looks like for this step</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Troubleshooting */}
        <TabsContent value="troubleshooting" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Troubleshooting Guide</span>
                {!readonly && (
                  <Button onClick={addTroubleshootingItem} size="sm">
                    <Plus className="w-4 h-4 mr-1" />
                    Add Issue
                  </Button>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {formData.troubleshooting.map((item, index) => (
                <Card key={item.id} className="p-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <HelpCircle className="w-4 h-4 text-orange-500" />
                        <Input
                          value={item.issue}
                          onChange={(e) => updateTroubleshootingItem(index, { issue: e.target.value })}
                          placeholder="Issue title"
                          disabled={readonly}
                        />
                      </div>
                      {!readonly && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeTroubleshootingItem(index)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                    
                    <Textarea
                      value={item.prevention || ''}
                      onChange={(e) => updateTroubleshootingItem(index, { prevention: e.target.value })}
                      placeholder="Prevention strategies and solutions"
                      rows={3}
                      disabled={readonly}
                    />
                  </div>
                </Card>
              ))}
              
              {formData.troubleshooting.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <HelpCircle className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No troubleshooting items defined</p>
                  <p className="text-sm">Add common issues and their solutions</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Footer */}
      {!readonly && hasUnsavedChanges && (
        <div className="fixed bottom-4 right-4">
          <Card className="p-4 shadow-lg">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 text-yellow-500" />
              <span className="text-sm">You have unsaved changes</span>
              <Button size="sm" onClick={handleSave}>
                Save Now
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}