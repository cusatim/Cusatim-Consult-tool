/**
 * QualityManager - Quality Management Component
 * Comprehensive quality management system for Run of Show processes
 */

'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { 
  CheckCircle, 
  AlertTriangle, 
  Plus, 
  Trash2, 
  Settings,
  Target,
  Award,
  TrendingUp,
  FileCheck,
  Users,
  Clock,
  BarChart3
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { 
  QualityFramework,
  QualityCheckpoint,
  QualityStandard,
  CheckpointCriteria,
  SuccessMetric,
  ResourceLibrary
} from '../types/index';

interface QualityManagerProps {
  quality: QualityFramework;
  resources: ResourceLibrary;
  onQualityUpdate: (quality: QualityFramework) => void;
  onResourcesUpdate: (resources: ResourceLibrary) => void;
  onNext: () => void;
  onPrevious: () => void;
}

export function QualityManager({ 
  quality, 
  resources, 
  onQualityUpdate, 
  onResourcesUpdate, 
  onNext, 
  onPrevious 
}: QualityManagerProps) {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('standards');

  // Quality Standards Management
  const addQualityStandard = () => {
    const newStandard: QualityStandard = {
      id: `standard-${Date.now()}`,
      title: '',
      description: '',
      category: 'PROCESS',
      requirements: [],
      measurable: true,
      criticality: 'MEDIUM'
    };
    
    onQualityUpdate({
      ...quality,
      standards: [...quality.standards, newStandard]
    });
  };

  const updateQualityStandard = (index: number, updates: Partial<QualityStandard>) => {
    const updatedStandards = [...quality.standards];
    updatedStandards[index] = { ...updatedStandards[index], ...updates };
    onQualityUpdate({
      ...quality,
      standards: updatedStandards
    });
  };

  const removeQualityStandard = (index: number) => {
    onQualityUpdate({
      ...quality,
      standards: quality.standards.filter((_, i) => i !== index)
    });
  };

  // Quality Checkpoints Management
  const addQualityCheckpoint = () => {
    const newCheckpoint: QualityCheckpoint = {
      id: `checkpoint-${Date.now()}`,
      stepId: '',
      title: '',
      description: '',
      criteria: [],
      passingScore: 80,
      measurement: 'BINARY',
      frequency: 'ALWAYS',
      automated: false
    };
    
    onQualityUpdate({
      ...quality,
      checkpoints: [...quality.checkpoints, newCheckpoint]
    });
  };

  const updateQualityCheckpoint = (index: number, updates: Partial<QualityCheckpoint>) => {
    const updatedCheckpoints = [...quality.checkpoints];
    updatedCheckpoints[index] = { ...updatedCheckpoints[index], ...updates };
    onQualityUpdate({
      ...quality,
      checkpoints: updatedCheckpoints
    });
  };

  const removeQualityCheckpoint = (index: number) => {
    onQualityUpdate({
      ...quality,
      checkpoints: quality.checkpoints.filter((_, i) => i !== index)
    });
  };

  const addCheckpointCriteria = (checkpointIndex: number) => {
    const newCriteria: CheckpointCriteria = {
      id: `criteria-${Date.now()}`,
      description: '',
      weight: 1,
      passCondition: '',
      measurement: ''
    };

    const updatedCheckpoints = [...quality.checkpoints];
    updatedCheckpoints[checkpointIndex].criteria.push(newCriteria);
    onQualityUpdate({
      ...quality,
      checkpoints: updatedCheckpoints
    });
  };

  const updateCheckpointCriteria = (checkpointIndex: number, criteriaIndex: number, updates: Partial<CheckpointCriteria>) => {
    const updatedCheckpoints = [...quality.checkpoints];
    updatedCheckpoints[checkpointIndex].criteria[criteriaIndex] = {
      ...updatedCheckpoints[checkpointIndex].criteria[criteriaIndex],
      ...updates
    };
    onQualityUpdate({
      ...quality,
      checkpoints: updatedCheckpoints
    });
  };

  const removeCheckpointCriteria = (checkpointIndex: number, criteriaIndex: number) => {
    const updatedCheckpoints = [...quality.checkpoints];
    updatedCheckpoints[checkpointIndex].criteria = updatedCheckpoints[checkpointIndex].criteria.filter((_, i) => i !== criteriaIndex);
    onQualityUpdate({
      ...quality,
      checkpoints: updatedCheckpoints
    });
  };

  // Success Metrics Management
  const addSuccessMetric = () => {
    const newMetric: SuccessMetric = {
      id: `metric-${Date.now()}`,
      name: '',
      description: '',
      type: 'PERCENTAGE',
      target: 100,
      unit: '%',
      frequency: 'PER_EXECUTION',
      critical: false
    };
    
    onQualityUpdate({
      ...quality,
      metrics: [...quality.metrics, newMetric]
    });
  };

  const updateSuccessMetric = (index: number, updates: Partial<SuccessMetric>) => {
    const updatedMetrics = [...quality.metrics];
    updatedMetrics[index] = { ...updatedMetrics[index], ...updates };
    onQualityUpdate({
      ...quality,
      metrics: updatedMetrics
    });
  };

  const removeSuccessMetric = (index: number) => {
    onQualityUpdate({
      ...quality,
      metrics: quality.metrics.filter((_, i) => i !== index)
    });
  };

  const getQualityScore = () => {
    const totalStandards = quality.standards.length;
    const totalCheckpoints = quality.checkpoints.length;
    const totalMetrics = quality.metrics.length;
    
    if (totalStandards === 0 && totalCheckpoints === 0 && totalMetrics === 0) return 0;
    
    const standardsWeight = 0.4;
    const checkpointsWeight = 0.4;
    const metricsWeight = 0.2;
    
    const standardsScore = totalStandards > 0 ? 100 : 0;
    const checkpointsScore = totalCheckpoints > 0 ? Math.min(100, (totalCheckpoints / 3) * 100) : 0;
    const metricsScore = totalMetrics > 0 ? Math.min(100, (totalMetrics / 2) * 100) : 0;
    
    return Math.round(standardsScore * standardsWeight + checkpointsScore * checkpointsWeight + metricsScore * metricsWeight);
  };

  const getCriticalityColor = (criticality: string) => {
    switch (criticality) {
      case 'HIGH': return 'text-red-600';
      case 'MEDIUM': return 'text-yellow-600';
      case 'LOW': return 'text-green-600';
      default: return 'text-gray-600';
    }
  };

  const qualityScore = getQualityScore();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Quality Management</h2>
          <p className="text-gray-600">Define standards, checkpoints, and success metrics</p>
        </div>
        
        <div className="flex items-center space-x-4">
          <div className="text-right">
            <div className="text-sm text-gray-600">Quality Score</div>
            <div className="flex items-center space-x-2">
              <Progress value={qualityScore} className="w-24" />
              <span className="text-lg font-semibold">{qualityScore}%</span>
            </div>
          </div>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="standards">
            <Award className="w-4 h-4 mr-2" />
            Standards ({quality.standards.length})
          </TabsTrigger>
          <TabsTrigger value="checkpoints">
            <CheckCircle className="w-4 h-4 mr-2" />
            Checkpoints ({quality.checkpoints.length})
          </TabsTrigger>
          <TabsTrigger value="metrics">
            <TrendingUp className="w-4 h-4 mr-2" />
            Metrics ({quality.metrics.length})
          </TabsTrigger>
          <TabsTrigger value="overview">
            <BarChart3 className="w-4 h-4 mr-2" />
            Overview
          </TabsTrigger>
        </TabsList>

        {/* Quality Standards */}
        <TabsContent value="standards" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Quality Standards</span>
                <Button onClick={addQualityStandard}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Standard
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {quality.standards.map((standard, index) => (
                <Card key={standard.id} className="p-4">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Input
                        value={standard.title}
                        onChange={(e) => updateQualityStandard(index, { title: e.target.value })}
                        placeholder="Standard title"
                        className="flex-1 mr-4"
                      />
                      <div className="flex items-center space-x-2">
                        <select
                          value={standard.criticality}
                          onChange={(e) => updateQualityStandard(index, { criticality: e.target.value as QualityStandard['criticality'] })}
                          className="p-2 border border-gray-300 rounded-md"
                        >
                          <option value="LOW">Low</option>
                          <option value="MEDIUM">Medium</option>
                          <option value="HIGH">High</option>
                        </select>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeQualityStandard(index)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                    
                    <Textarea
                      value={standard.description}
                      onChange={(e) => updateQualityStandard(index, { description: e.target.value })}
                      placeholder="Describe this quality standard..."
                      rows={3}
                    />
                    
                    <div className="flex items-center space-x-4">
                      <Badge variant="secondary">{standard.category}</Badge>
                      <Badge variant={standard.measurable ? 'default' : 'outline'}>
                        {standard.measurable ? 'Measurable' : 'Qualitative'}
                      </Badge>
                      <Badge className={getCriticalityColor(standard.criticality)}>
                        {standard.criticality} Priority
                      </Badge>
                    </div>
                  </div>
                </Card>
              ))}
              
              {quality.standards.length === 0 && (
                <div className="text-center py-12 text-gray-500">
                  <Award className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No quality standards defined</p>
                  <p className="text-sm">Add standards to ensure consistent quality</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Quality Checkpoints */}
        <TabsContent value="checkpoints" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Quality Checkpoints</span>
                <Button onClick={addQualityCheckpoint}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Checkpoint
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {quality.checkpoints.map((checkpoint, index) => (
                <Card key={checkpoint.id} className="p-4">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Input
                        value={checkpoint.title}
                        onChange={(e) => updateQualityCheckpoint(index, { title: e.target.value })}
                        placeholder="Checkpoint title"
                        className="flex-1 mr-4"
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeQualityCheckpoint(index)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                    
                    <Textarea
                      value={checkpoint.description}
                      onChange={(e) => updateQualityCheckpoint(index, { description: e.target.value })}
                      placeholder="Describe what this checkpoint validates..."
                      rows={2}
                    />
                    
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <Label>Measurement Type</Label>
                        <select
                          value={checkpoint.measurement}
                          onChange={(e) => updateQualityCheckpoint(index, { measurement: e.target.value as QualityCheckpoint['measurement'] })}
                          className="w-full p-2 border border-gray-300 rounded-md"
                        >
                          <option value="BINARY">Pass/Fail</option>
                          <option value="SCORE">Numeric Score</option>
                          <option value="METRIC">Metric Value</option>
                          <option value="CHECKLIST">Checklist</option>
                        </select>
                      </div>
                      
                      <div>
                        <Label>Frequency</Label>
                        <select
                          value={checkpoint.frequency}
                          onChange={(e) => updateQualityCheckpoint(index, { frequency: e.target.value as QualityCheckpoint['frequency'] })}
                          className="w-full p-2 border border-gray-300 rounded-md"
                        >
                          <option value="ALWAYS">Every Time</option>
                          <option value="SAMPLING">Sample</option>
                          <option value="MILESTONE">At Milestones</option>
                          <option value="ON_FAILURE">On Failure</option>
                        </select>
                      </div>
                      
                      <div>
                        <Label>Passing Score</Label>
                        <Input
                          type="number"
                          value={checkpoint.passingScore}
                          onChange={(e) => updateQualityCheckpoint(index, { passingScore: parseInt(e.target.value) || 0 })}
                          min="0"
                          max="100"
                        />
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-4">
                      <div className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          checked={checkpoint.automated}
                          onChange={(e) => updateQualityCheckpoint(index, { automated: e.target.checked })}
                        />
                        <Label>Automated</Label>
                      </div>
                    </div>

                    {/* Checkpoint Criteria */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label>Criteria ({checkpoint.criteria.length})</Label>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => addCheckpointCriteria(index)}
                        >
                          <Plus className="w-3 h-3 mr-1" />
                          Add Criteria
                        </Button>
                      </div>
                      
                      {checkpoint.criteria.map((criteria, criteriaIndex) => (
                        <div key={criteria.id} className="flex items-center space-x-2 p-2 bg-gray-50 rounded">
                          <Input
                            value={criteria.description}
                            onChange={(e) => updateCheckpointCriteria(index, criteriaIndex, { description: e.target.value })}
                            placeholder="Criteria description"
                            className="flex-1"
                          />
                          <Input
                            type="number"
                            value={criteria.weight}
                            onChange={(e) => updateCheckpointCriteria(index, criteriaIndex, { weight: parseFloat(e.target.value) || 1 })}
                            className="w-16"
                            min="0"
                            step="0.1"
                            title="Weight"
                          />
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeCheckpointCriteria(index, criteriaIndex)}
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                </Card>
              ))}
              
              {quality.checkpoints.length === 0 && (
                <div className="text-center py-12 text-gray-500">
                  <CheckCircle className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No quality checkpoints defined</p>
                  <p className="text-sm">Add checkpoints to validate quality at key points</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Success Metrics */}
        <TabsContent value="metrics" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Success Metrics</span>
                <Button onClick={addSuccessMetric}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Metric
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {quality.metrics.map((metric, index) => (
                <Card key={metric.id} className="p-4">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Input
                        value={metric.name}
                        onChange={(e) => updateSuccessMetric(index, { name: e.target.value })}
                        placeholder="Metric name"
                        className="flex-1 mr-4"
                      />
                      <div className="flex items-center space-x-2">
                        <Badge variant={metric.critical ? 'destructive' : 'secondary'}>
                          {metric.critical ? 'Critical' : 'Standard'}
                        </Badge>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeSuccessMetric(index)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                    
                    <Textarea
                      value={metric.description}
                      onChange={(e) => updateSuccessMetric(index, { description: e.target.value })}
                      placeholder="Describe what this metric measures..."
                      rows={2}
                    />
                    
                    <div className="grid grid-cols-4 gap-4">
                      <div>
                        <Label>Type</Label>
                        <select
                          value={metric.type}
                          onChange={(e) => updateSuccessMetric(index, { type: e.target.value as SuccessMetric['type'] })}
                          className="w-full p-2 border border-gray-300 rounded-md"
                        >
                          <option value="PERCENTAGE">Percentage</option>
                          <option value="COUNT">Count</option>
                          <option value="DURATION">Duration</option>
                          <option value="RATIO">Ratio</option>
                          <option value="BINARY">Yes/No</option>
                        </select>
                      </div>
                      
                      <div>
                        <Label>Target</Label>
                        <Input
                          type="number"
                          value={metric.target}
                          onChange={(e) => updateSuccessMetric(index, { target: parseFloat(e.target.value) || 0 })}
                        />
                      </div>
                      
                      <div>
                        <Label>Unit</Label>
                        <Input
                          value={metric.unit}
                          onChange={(e) => updateSuccessMetric(index, { unit: e.target.value })}
                          placeholder="e.g., %, hrs, units"
                        />
                      </div>
                      
                      <div>
                        <Label>Frequency</Label>
                        <select
                          value={metric.frequency}
                          onChange={(e) => updateSuccessMetric(index, { frequency: e.target.value as SuccessMetric['frequency'] })}
                          className="w-full p-2 border border-gray-300 rounded-md"
                        >
                          <option value="PER_EXECUTION">Per Execution</option>
                          <option value="DAILY">Daily</option>
                          <option value="WEEKLY">Weekly</option>
                          <option value="MONTHLY">Monthly</option>
                        </select>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        checked={metric.critical}
                        onChange={(e) => updateSuccessMetric(index, { critical: e.target.checked })}
                      />
                      <Label>Critical Metric</Label>
                    </div>
                  </div>
                </Card>
              ))}
              
              {quality.metrics.length === 0 && (
                <div className="text-center py-12 text-gray-500">
                  <TrendingUp className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No success metrics defined</p>
                  <p className="text-sm">Add metrics to measure process success</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Overview */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center">
                  <Award className="w-5 h-5 mr-2 text-blue-600" />
                  Quality Standards
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold mb-2">{quality.standards.length}</div>
                <div className="text-sm text-gray-600">
                  Standards defined for consistent quality
                </div>
                {quality.standards.length > 0 && (
                  <div className="mt-4 space-y-1">
                    {quality.standards.slice(0, 3).map((standard, index) => (
                      <div key={index} className="text-sm flex items-center justify-between">
                        <span className="truncate">{standard.title}</span>
                        <Badge size="sm" className={getCriticalityColor(standard.criticality)}>
                          {standard.criticality}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center">
                  <CheckCircle className="w-5 h-5 mr-2 text-green-600" />
                  Quality Checkpoints
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold mb-2">{quality.checkpoints.length}</div>
                <div className="text-sm text-gray-600">
                  Validation points throughout the process
                </div>
                {quality.checkpoints.length > 0 && (
                  <div className="mt-4 space-y-1">
                    <div className="text-sm">
                      <span className="font-medium">Automated: </span>
                      {quality.checkpoints.filter(c => c.automated).length}
                    </div>
                    <div className="text-sm">
                      <span className="font-medium">Manual: </span>
                      {quality.checkpoints.filter(c => !c.automated).length}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center">
                  <TrendingUp className="w-5 h-5 mr-2 text-purple-600" />
                  Success Metrics
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold mb-2">{quality.metrics.length}</div>
                <div className="text-sm text-gray-600">
                  Metrics to measure success
                </div>
                {quality.metrics.length > 0 && (
                  <div className="mt-4 space-y-1">
                    <div className="text-sm">
                      <span className="font-medium">Critical: </span>
                      {quality.metrics.filter(m => m.critical).length}
                    </div>
                    <div className="text-sm">
                      <span className="font-medium">Standard: </span>
                      {quality.metrics.filter(m => !m.critical).length}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Quality Framework Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="font-medium">Overall Quality Score</span>
                  <div className="flex items-center space-x-2">
                    <Progress value={qualityScore} className="w-32" />
                    <span className="font-bold">{qualityScore}%</span>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <div className="font-medium mb-2">Framework Completeness</div>
                    <div className="space-y-1">
                      <div className="flex justify-between">
                        <span>Standards</span>
                        <span className={quality.standards.length > 0 ? 'text-green-600' : 'text-gray-400'}>
                          {quality.standards.length > 0 ? '✓' : '○'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Checkpoints</span>
                        <span className={quality.checkpoints.length > 0 ? 'text-green-600' : 'text-gray-400'}>
                          {quality.checkpoints.length > 0 ? '✓' : '○'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Metrics</span>
                        <span className={quality.metrics.length > 0 ? 'text-green-600' : 'text-gray-400'}>
                          {quality.metrics.length > 0 ? '✓' : '○'}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <div className="font-medium mb-2">Recommendations</div>
                    <div className="space-y-1">
                      {quality.standards.length === 0 && (
                        <div className="text-yellow-600">• Add quality standards</div>
                      )}
                      {quality.checkpoints.length < 2 && (
                        <div className="text-yellow-600">• Add more checkpoints</div>
                      )}
                      {quality.metrics.length === 0 && (
                        <div className="text-yellow-600">• Define success metrics</div>
                      )}
                      {qualityScore >= 80 && (
                        <div className="text-green-600">• Quality framework is complete</div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Navigation */}
      <div className="flex justify-between">
        <Button onClick={onPrevious} variant="outline">
          ← Previous
        </Button>
        <Button onClick={onNext} disabled={qualityScore < 50}>
          Next →
        </Button>
      </div>
    </div>
  );
}