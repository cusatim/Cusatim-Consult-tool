/**
 * ResourceManager - Resource Management Component
 * Manages files, links, templates, and resources for Run of Show workflows
 */

'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { 
  FileText, 
  Link, 
  Upload, 
  Plus, 
  Trash2, 
  Download,
  ExternalLink,
  File,
  Image,
  Video,
  FileSpreadsheet,
  Archive
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface Resource {
  id: string;
  name: string;
  type: 'file' | 'link' | 'template';
  category: 'document' | 'image' | 'video' | 'spreadsheet' | 'archive' | 'other';
  url?: string;
  description?: string;
  tags: string[];
  uploadedAt: Date;
  size?: number;
}

interface ResourceManagerProps {
  resources?: Resource[];
  onResourcesChange?: (resources: Resource[]) => void;
  readonly?: boolean;
}

const RESOURCE_CATEGORIES = [
  { value: 'document', label: 'Documents', icon: FileText },
  { value: 'image', label: 'Images', icon: Image },
  { value: 'video', label: 'Videos', icon: Video },
  { value: 'spreadsheet', label: 'Spreadsheets', icon: FileSpreadsheet },
  { value: 'archive', label: 'Archives', icon: Archive },
  { value: 'other', label: 'Other', icon: File }
];

const getResourceIcon = (category: string) => {
  const categoryConfig = RESOURCE_CATEGORIES.find(c => c.value === category);
  return categoryConfig?.icon || File;
};

export function ResourceManager({ 
  resources = [], 
  onResourcesChange,
  readonly = false 
}: ResourceManagerProps) {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [newResource, setNewResource] = useState({
    name: '',
    type: 'file' as Resource['type'],
    category: 'document' as Resource['category'],
    url: '',
    description: '',
    tags: ''
  });

  const filteredResources = resources.filter(resource => {
    const matchesSearch = resource.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         resource.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         resource.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesCategory = selectedCategory === 'all' || resource.category === selectedCategory;
    
    return matchesSearch && matchesCategory;
  });

  const handleAddResource = () => {
    if (!newResource.name) {
      toast({
        title: 'Name Required',
        description: 'Please enter a name for the resource.',
        variant: 'destructive'
      });
      return;
    }

    const resource: Resource = {
      id: `resource-${Date.now()}`,
      name: newResource.name,
      type: newResource.type,
      category: newResource.category,
      url: newResource.url || undefined,
      description: newResource.description || undefined,
      tags: newResource.tags.split(',').map(tag => tag.trim()).filter(Boolean),
      uploadedAt: new Date(),
      size: newResource.type === 'file' ? Math.floor(Math.random() * 1000000) : undefined
    };

    const updatedResources = [...resources, resource];
    onResourcesChange?.(updatedResources);
    
    setNewResource({
      name: '',
      type: 'file',
      category: 'document',
      url: '',
      description: '',
      tags: ''
    });
    setShowAddDialog(false);
    
    toast({
      title: 'Resource Added',
      description: `${resource.name} has been added to your resources.`
    });
  };

  const handleRemoveResource = (resourceId: string) => {
    const resource = resources.find(r => r.id === resourceId);
    const updatedResources = resources.filter(r => r.id !== resourceId);
    onResourcesChange?.(updatedResources);
    
    toast({
      title: 'Resource Removed',
      description: `${resource?.name} has been removed.`
    });
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '';
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Resource Manager</h3>
          <p className="text-sm text-gray-600">
            Organize files, links, and templates for your Run of Show
          </p>
        </div>
        {!readonly && (
          <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Add Resource
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Resource</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="resource-name">Name</Label>
                  <Input
                    id="resource-name"
                    value={newResource.name}
                    onChange={(e) => setNewResource(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Resource name"
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="resource-type">Type</Label>
                    <select
                      id="resource-type"
                      value={newResource.type}
                      onChange={(e) => setNewResource(prev => ({ ...prev, type: e.target.value as Resource['type'] }))}
                      className="w-full p-2 border border-gray-300 rounded-md"
                    >
                      <option value="file">File</option>
                      <option value="link">Link</option>
                      <option value="template">Template</option>
                    </select>
                  </div>
                  
                  <div>
                    <Label htmlFor="resource-category">Category</Label>
                    <select
                      id="resource-category"
                      value={newResource.category}
                      onChange={(e) => setNewResource(prev => ({ ...prev, category: e.target.value as Resource['category'] }))}
                      className="w-full p-2 border border-gray-300 rounded-md"
                    >
                      {RESOURCE_CATEGORIES.map(cat => (
                        <option key={cat.value} value={cat.value}>{cat.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
                
                {newResource.type === 'link' && (
                  <div>
                    <Label htmlFor="resource-url">URL</Label>
                    <Input
                      id="resource-url"
                      value={newResource.url}
                      onChange={(e) => setNewResource(prev => ({ ...prev, url: e.target.value }))}
                      placeholder="https://..."
                    />
                  </div>
                )}
                
                <div>
                  <Label htmlFor="resource-description">Description</Label>
                  <Textarea
                    id="resource-description"
                    value={newResource.description}
                    onChange={(e) => setNewResource(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Optional description"
                  />
                </div>
                
                <div>
                  <Label htmlFor="resource-tags">Tags</Label>
                  <Input
                    id="resource-tags"
                    value={newResource.tags}
                    onChange={(e) => setNewResource(prev => ({ ...prev, tags: e.target.value }))}
                    placeholder="tag1, tag2, tag3"
                  />
                </div>
                
                <div className="flex justify-end space-x-2">
                  <Button variant="outline" onClick={() => setShowAddDialog(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleAddResource}>
                    Add Resource
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Search and Filters */}
      <div className="flex items-center space-x-4">
        <Input
          placeholder="Search resources..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="flex-1"
        />
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="p-2 border border-gray-300 rounded-md"
        >
          <option value="all">All Categories</option>
          {RESOURCE_CATEGORIES.map(cat => (
            <option key={cat.value} value={cat.value}>{cat.label}</option>
          ))}
        </select>
      </div>

      {/* Resource Tabs */}
      <Tabs defaultValue="all">
        <TabsList>
          <TabsTrigger value="all">All ({filteredResources.length})</TabsTrigger>
          <TabsTrigger value="file">Files ({filteredResources.filter(r => r.type === 'file').length})</TabsTrigger>
          <TabsTrigger value="link">Links ({filteredResources.filter(r => r.type === 'link').length})</TabsTrigger>
          <TabsTrigger value="template">Templates ({filteredResources.filter(r => r.type === 'template').length})</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="space-y-4">
          <ResourceGrid resources={filteredResources} readonly={readonly} onRemove={handleRemoveResource} />
        </TabsContent>
        
        <TabsContent value="file" className="space-y-4">
          <ResourceGrid resources={filteredResources.filter(r => r.type === 'file')} readonly={readonly} onRemove={handleRemoveResource} />
        </TabsContent>
        
        <TabsContent value="link" className="space-y-4">
          <ResourceGrid resources={filteredResources.filter(r => r.type === 'link')} readonly={readonly} onRemove={handleRemoveResource} />
        </TabsContent>
        
        <TabsContent value="template" className="space-y-4">
          <ResourceGrid resources={filteredResources.filter(r => r.type === 'template')} readonly={readonly} onRemove={handleRemoveResource} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

interface ResourceGridProps {
  resources: Resource[];
  readonly: boolean;
  onRemove: (id: string) => void;
}

function ResourceGrid({ resources, readonly, onRemove }: ResourceGridProps) {
  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    }).format(date);
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '';
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  };

  if (resources.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        <File className="w-12 h-12 mx-auto mb-4 opacity-50" />
        <p>No resources found</p>
        <p className="text-sm">Add files, links, or templates to get started</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {resources.map((resource) => {
        const IconComponent = getResourceIcon(resource.category);
        
        return (
          <Card key={resource.id} className="hover:shadow-md transition-shadow">
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between">
                <div className="flex items-center space-x-2">
                  <IconComponent className="w-5 h-5 text-gray-500" />
                  <CardTitle className="text-sm font-medium truncate">
                    {resource.name}
                  </CardTitle>
                </div>
                {!readonly && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onRemove(resource.id)}
                    className="h-6 w-6 p-0 text-gray-400 hover:text-red-600"
                  >
                    <Trash2 className="w-3 h-3" />
                  </Button>
                )}
              </div>
              <div className="flex items-center space-x-2">
                <Badge variant="secondary" className="text-xs">
                  {resource.type}
                </Badge>
                <Badge variant="outline" className="text-xs">
                  {resource.category}
                </Badge>
              </div>
            </CardHeader>
            
            <CardContent className="pt-0">
              {resource.description && (
                <p className="text-sm text-gray-600 mb-2 line-clamp-2">
                  {resource.description}
                </p>
              )}
              
              <div className="flex items-center justify-between text-xs text-gray-500 mb-2">
                <span>{formatDate(resource.uploadedAt)}</span>
                {resource.size && (
                  <span>{formatFileSize(resource.size)}</span>
                )}
              </div>
              
              {resource.tags.length > 0 && (
                <div className="flex flex-wrap gap-1 mb-2">
                  {resource.tags.slice(0, 3).map((tag, index) => (
                    <Badge key={index} variant="outline" className="text-xs px-1 py-0">
                      {tag}
                    </Badge>
                  ))}
                  {resource.tags.length > 3 && (
                    <Badge variant="outline" className="text-xs px-1 py-0">
                      +{resource.tags.length - 3}
                    </Badge>
                  )}
                </div>
              )}
              
              <div className="flex space-x-2">
                {resource.type === 'link' && resource.url ? (
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 text-xs"
                    onClick={() => window.open(resource.url, '_blank')}
                  >
                    <ExternalLink className="w-3 h-3 mr-1" />
                    Open
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 text-xs"
                    onClick={() => {
                      // Simulate download
                      const link = document.createElement('a');
                      link.href = '#';
                      link.download = resource.name;
                      link.click();
                    }}
                  >
                    <Download className="w-3 h-3 mr-1" />
                    Download
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}