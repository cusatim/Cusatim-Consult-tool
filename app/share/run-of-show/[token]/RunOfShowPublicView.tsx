'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Download, 
  Clock, 
  Users, 
  FileText, 
  Share2, 
  Eye,
  CheckCircle,
  ArrowRight
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface SharedDocument {
  id: string;
  title: string;
  description: string | null;
  overview: any;
  stakeholders: any;
  workflow: any;
  timeline: any;
  qualityCheckpoints: any;
  status: string;
  visibility: string;
  createdAt: string;
  updatedAt: string;
  author: {
    name: string | null;
    email: string;
    image: string | null;
  };
  stats: {
    collaborators: number;
    versions: number;
  };
}

interface RunOfShowPublicViewProps {
  document: SharedDocument;
}

export function RunOfShowPublicView({ document }: RunOfShowPublicViewProps) {
  const [activeView, setActiveView] = useState('overview');
  const [isExporting, setIsExporting] = useState(false);
  const { toast } = useToast();

  const handleExport = async () => {
    try {
      setIsExporting(true);
      
      const response = await fetch(`/api/run-of-show/${document.id}/export`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          format: 'A4',
          includeHeader: true,
          includeFooter: true,
          watermark: 'SHARED DOCUMENT',
          branding: {
            companyName: document.author.name || 'Organization',
          },
        }),
      });

      if (response.ok) {
        // Create blob and download
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${document.title.replace(/[^a-z0-9]/gi, '_')}_shared.pdf`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);

        toast({
          title: 'Export Successful',
          description: 'PDF has been downloaded successfully.',
        });
      } else {
        throw new Error('Export failed');
      }
    } catch (error) {
      toast({
        title: 'Export Failed',
        description: 'Unable to export the document. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast({
        title: 'Link Copied',
        description: 'Share link has been copied to clipboard.',
      });
    } catch (error) {
      toast({
        title: 'Share Failed',
        description: 'Unable to copy share link.',
        variant: 'destructive',
      });
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'DRAFT': return 'bg-gray-100 text-gray-800';
      case 'IN_PROGRESS': return 'bg-yellow-100 text-yellow-800';
      case 'COMPLETED': return 'bg-blue-100 text-blue-800';
      case 'PUBLISHED': return 'bg-green-100 text-green-800';
      case 'ARCHIVED': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <FileText className="w-6 h-6 text-emerald-600 mr-3" />
              <div>
                <h1 className="text-lg font-semibold text-gray-900">
                  Shared Run of Show
                </h1>
                <p className="text-sm text-gray-500">
                  {document.visibility === 'PUBLIC' ? 'Public' : 'Team'} Document
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <Button
                onClick={handleShare}
                variant="outline"
                size="sm"
              >
                <Share2 className="w-4 h-4 mr-2" />
                Share
              </Button>
              <Button
                onClick={handleExport}
                disabled={isExporting}
                size="sm"
                className="bg-emerald-600 hover:bg-emerald-700"
              >
                <Download className="w-4 h-4 mr-2" />
                {isExporting ? 'Exporting...' : 'Export PDF'}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Document Header */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h1 className="text-2xl font-bold text-gray-900 mb-2">
                {document.title}
              </h1>
              {document.description && (
                <p className="text-gray-600 mb-4">
                  {document.description}
                </p>
              )}
              
              <div className="flex items-center gap-4 text-sm text-gray-500">
                <div className="flex items-center gap-1">
                  <Eye className="w-4 h-4" />
                  Created by {document.author.name || document.author.email}
                </div>
                <div className="flex items-center gap-1">
                  <Clock className="w-4 h-4" />
                  {formatDate(document.createdAt)}
                </div>
                {document.stats.collaborators > 0 && (
                  <div className="flex items-center gap-1">
                    <Users className="w-4 h-4" />
                    {document.stats.collaborators} collaborators
                  </div>
                )}
              </div>
            </div>
            
            <div className="flex flex-col items-end gap-2">
              <Badge className={getStatusColor(document.status)}>
                {document.status}
              </Badge>
              <Badge variant="outline" className="text-xs">
                v{document.stats.versions + 1}
              </Badge>
            </div>
          </div>
        </div>

        {/* Document Content */}
        <Card>
          <CardHeader>
            <CardTitle>Document Content</CardTitle>
            <Tabs value={activeView} onValueChange={setActiveView}>
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="stakeholders">Stakeholders</TabsTrigger>
                <TabsTrigger value="workflow">Workflow</TabsTrigger>
                <TabsTrigger value="timeline">Timeline</TabsTrigger>
              </TabsList>
            </Tabs>
          </CardHeader>
          
          <CardContent>
            <TabsContent value="overview">
              {document.overview ? (
                <div className="space-y-4">
                  {document.overview.objective && (
                    <div>
                      <h3 className="font-medium text-gray-900 mb-2">Objective</h3>
                      <p className="text-gray-600">{document.overview.objective}</p>
                    </div>
                  )}
                  {document.overview.estimatedDuration && (
                    <div>
                      <h3 className="font-medium text-gray-900 mb-2">Estimated Duration</h3>
                      <p className="text-gray-600">{document.overview.estimatedDuration} minutes</p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  No overview information available
                </div>
              )}
            </TabsContent>

            <TabsContent value="stakeholders">
              {document.stakeholders?.length > 0 ? (
                <div className="grid gap-4 md:grid-cols-2">
                  {document.stakeholders.map((stakeholder: any, index: number) => (
                    <div key={index} className="border rounded-lg p-4">
                      <h4 className="font-medium text-gray-900">{stakeholder.name}</h4>
                      <p className="text-emerald-600 text-sm">{stakeholder.role}</p>
                      {stakeholder.department && (
                        <Badge variant="outline" className="mt-2 text-xs">
                          {stakeholder.department}
                        </Badge>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  No stakeholder information available
                </div>
              )}
            </TabsContent>

            <TabsContent value="workflow">
              {document.workflow?.steps?.length > 0 ? (
                <div className="space-y-4">
                  {document.workflow.steps.map((step: any, index: number) => (
                    <div key={index} className="border rounded-lg p-4">
                      <div className="flex items-start gap-3">
                        <div className="bg-emerald-100 text-emerald-800 rounded-full w-6 h-6 flex items-center justify-center text-sm font-medium">
                          {index + 1}
                        </div>
                        <div className="flex-1">
                          <h5 className="font-medium text-gray-900">{step.title}</h5>
                          {step.description && (
                            <p className="text-gray-600 text-sm mt-1">{step.description}</p>
                          )}
                          <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                            {step.assignedStakeholder && (
                              <span className="flex items-center gap-1">
                                <Users className="w-3 h-3" />
                                {step.assignedStakeholder}
                              </span>
                            )}
                            {step.estimatedDuration && (
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {step.estimatedDuration} min
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  No workflow steps available
                </div>
              )}
            </TabsContent>

            <TabsContent value="timeline">
              {document.timeline ? (
                <div className="space-y-4">
                  {document.timeline.totalDuration && (
                    <div className="border rounded-lg p-4">
                      <h4 className="font-medium text-gray-900">Total Duration</h4>
                      <p className="text-gray-600">{document.timeline.totalDuration} minutes</p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  No timeline information available
                </div>
              )}
            </TabsContent>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="mt-8 text-center">
          <p className="text-sm text-gray-500 mb-4">
            This document was created using an AI-powered process documentation system.
          </p>
          <div className="flex items-center justify-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600" />
            <span className="text-sm text-gray-600">
              Generated on {formatDate(document.updatedAt)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}