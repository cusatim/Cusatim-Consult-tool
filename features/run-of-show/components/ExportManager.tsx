/**
 * ExportManager - Professional Export Management Component
 * 
 * Handles export of Run of Show documents to various formats including PDF, Word, and Markdown.
 * Provides professional formatting and branding options for exported documents.
 */

'use client';

import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  FileText, 
  FileSpreadsheet, 
  FileCode,
  Download,
  Loader2,
  Check,
  AlertCircle,
  Image,
  Palette,
  Settings,
  Share2,
  Mail,
  Printer
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { RunOfShowContent } from '../types/index';

interface ExportOptions {
  format: 'pdf' | 'word' | 'markdown' | 'html' | 'json';
  includeStakeholders: boolean;
  includeTimeline: boolean;
  includeResources: boolean;
  includeCheckpoints: boolean;
  includePainPoints: boolean;
  includeVisualWorkflow: boolean;
  brandingOptions: {
    includeCompanyLogo: boolean;
    includeCompanyName: boolean;
    colorScheme: 'default' | 'professional' | 'custom';
    customColors?: {
      primary: string;
      secondary: string;
    };
  };
  metadata: {
    author: string;
    title: string;
    description: string;
    version: string;
    confidential: boolean;
  };
}

interface ExportManagerProps {
  runOfShow: RunOfShowContent;
  onExport?: (options: ExportOptions) => Promise<void>;
  onClose: () => void;
  isOpen: boolean;
}

export function ExportManager({ runOfShow, onExport, onClose, isOpen }: ExportManagerProps) {
  const { toast } = useToast();
  const [isExporting, setIsExporting] = useState(false);
  const [exportOptions, setExportOptions] = useState<ExportOptions>({
    format: 'pdf',
    includeStakeholders: true,
    includeTimeline: true,
    includeResources: true,
    includeCheckpoints: true,
    includePainPoints: true,
    includeVisualWorkflow: true,
    brandingOptions: {
      includeCompanyLogo: true,
      includeCompanyName: true,
      colorScheme: 'professional',
    },
    metadata: {
      author: '',
      title: runOfShow.overview.title,
      description: runOfShow.overview.description,
      version: '1.0',
      confidential: false,
    },
  });

  const handleExport = async () => {
    setIsExporting(true);
    try {
      if (onExport) {
        await onExport(exportOptions);
      } else {
        // Simulate export for demonstration
        await simulateExport(exportOptions);
      }
      
      toast({
        title: 'Export Successful',
        description: `Your Run of Show has been exported as ${exportOptions.format.toUpperCase()}.`,
      });
      onClose();
    } catch (error) {
      toast({
        title: 'Export Failed',
        description: 'There was an error exporting your document. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsExporting(false);
    }
  };

  const simulateExport = async (options: ExportOptions) => {
    // Simulate export process
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // In a real implementation, this would:
    // 1. Generate the document in the selected format
    // 2. Apply branding and styling
    // 3. Include selected sections
    // 4. Trigger download or share
    
    console.log('Exporting with options:', options);
  };

  const handleShare = async () => {
    setIsExporting(true);
    try {
      // Generate shareable link
      const shareUrl = `${window.location.origin}/run-of-show/${runOfShow.metadata?.id || 'preview'}`;
      await navigator.clipboard.writeText(shareUrl);
      
      toast({
        title: 'Link Copied',
        description: 'Share link has been copied to clipboard.',
      });
    } catch (error) {
      toast({
        title: 'Share Failed',
        description: 'Unable to generate share link.',
        variant: 'destructive',
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const getFormatIcon = (format: string) => {
    switch (format) {
      case 'pdf': return <FileText className="h-4 w-4" />;
      case 'word': return <FileText className="h-4 w-4" />;
      case 'markdown': return <FileCode className="h-4 w-4" />;
      case 'html': return <FileCode className="h-4 w-4" />;
      case 'json': return <FileSpreadsheet className="h-4 w-4" />;
      default: return <FileText className="h-4 w-4" />;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Export Run of Show</DialogTitle>
          <DialogDescription>
            Configure export options for "{runOfShow.overview.title}"
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="format" className="mt-4">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="format">Format</TabsTrigger>
            <TabsTrigger value="content">Content</TabsTrigger>
            <TabsTrigger value="branding">Branding</TabsTrigger>
            <TabsTrigger value="metadata">Metadata</TabsTrigger>
          </TabsList>

          <TabsContent value="format" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Export Format</CardTitle>
                <CardDescription>Choose your preferred document format</CardDescription>
              </CardHeader>
              <CardContent>
                <RadioGroup
                  value={exportOptions.format}
                  onValueChange={(value) => 
                    setExportOptions({ ...exportOptions, format: value as any })
                  }
                >
                  <div className="grid grid-cols-2 gap-4">
                    <label className="flex items-center space-x-3 cursor-pointer p-3 rounded-lg border hover:bg-gray-50">
                      <RadioGroupItem value="pdf" />
                      <FileText className="h-5 w-5 text-red-600" />
                      <div>
                        <p className="font-medium">PDF</p>
                        <p className="text-xs text-gray-500">Professional document format</p>
                      </div>
                    </label>
                    <label className="flex items-center space-x-3 cursor-pointer p-3 rounded-lg border hover:bg-gray-50">
                      <RadioGroupItem value="word" />
                      <FileText className="h-5 w-5 text-blue-600" />
                      <div>
                        <p className="font-medium">Word</p>
                        <p className="text-xs text-gray-500">Editable document</p>
                      </div>
                    </label>
                    <label className="flex items-center space-x-3 cursor-pointer p-3 rounded-lg border hover:bg-gray-50">
                      <RadioGroupItem value="markdown" />
                      <FileCode className="h-5 w-5 text-gray-600" />
                      <div>
                        <p className="font-medium">Markdown</p>
                        <p className="text-xs text-gray-500">Plain text format</p>
                      </div>
                    </label>
                    <label className="flex items-center space-x-3 cursor-pointer p-3 rounded-lg border hover:bg-gray-50">
                      <RadioGroupItem value="html" />
                      <FileCode className="h-5 w-5 text-orange-600" />
                      <div>
                        <p className="font-medium">HTML</p>
                        <p className="text-xs text-gray-500">Web-ready format</p>
                      </div>
                    </label>
                  </div>
                </RadioGroup>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="content" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Content Selection</CardTitle>
                <CardDescription>Choose which sections to include</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <label className="flex items-center space-x-3">
                  <Checkbox
                    checked={exportOptions.includeVisualWorkflow}
                    onCheckedChange={(checked) =>
                      setExportOptions({ ...exportOptions, includeVisualWorkflow: !!checked })
                    }
                  />
                  <span>Visual Workflow Diagram</span>
                </label>
                <label className="flex items-center space-x-3">
                  <Checkbox
                    checked={exportOptions.includeStakeholders}
                    onCheckedChange={(checked) =>
                      setExportOptions({ ...exportOptions, includeStakeholders: !!checked })
                    }
                  />
                  <span>Stakeholder Mapping</span>
                </label>
                <label className="flex items-center space-x-3">
                  <Checkbox
                    checked={exportOptions.includeTimeline}
                    onCheckedChange={(checked) =>
                      setExportOptions({ ...exportOptions, includeTimeline: !!checked })
                    }
                  />
                  <span>Timeline & Duration</span>
                </label>
                <label className="flex items-center space-x-3">
                  <Checkbox
                    checked={exportOptions.includeResources}
                    onCheckedChange={(checked) =>
                      setExportOptions({ ...exportOptions, includeResources: !!checked })
                    }
                  />
                  <span>Resources & Links</span>
                </label>
                <label className="flex items-center space-x-3">
                  <Checkbox
                    checked={exportOptions.includeCheckpoints}
                    onCheckedChange={(checked) =>
                      setExportOptions({ ...exportOptions, includeCheckpoints: !!checked })
                    }
                  />
                  <span>Quality Checkpoints</span>
                </label>
                <label className="flex items-center space-x-3">
                  <Checkbox
                    checked={exportOptions.includePainPoints}
                    onCheckedChange={(checked) =>
                      setExportOptions({ ...exportOptions, includePainPoints: !!checked })
                    }
                  />
                  <span>Pain Points & Solutions</span>
                </label>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="branding" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Branding Options</CardTitle>
                <CardDescription>Customize the document appearance</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <label className="flex items-center space-x-3">
                    <Checkbox
                      checked={exportOptions.brandingOptions.includeCompanyLogo}
                      onCheckedChange={(checked) =>
                        setExportOptions({
                          ...exportOptions,
                          brandingOptions: {
                            ...exportOptions.brandingOptions,
                            includeCompanyLogo: !!checked,
                          },
                        })
                      }
                    />
                    <span>Include Company Logo</span>
                  </label>
                  <label className="flex items-center space-x-3">
                    <Checkbox
                      checked={exportOptions.brandingOptions.includeCompanyName}
                      onCheckedChange={(checked) =>
                        setExportOptions({
                          ...exportOptions,
                          brandingOptions: {
                            ...exportOptions.brandingOptions,
                            includeCompanyName: !!checked,
                          },
                        })
                      }
                    />
                    <span>Include Company Name</span>
                  </label>
                </div>

                <div className="space-y-2">
                  <Label>Color Scheme</Label>
                  <RadioGroup
                    value={exportOptions.brandingOptions.colorScheme}
                    onValueChange={(value) =>
                      setExportOptions({
                        ...exportOptions,
                        brandingOptions: {
                          ...exportOptions.brandingOptions,
                          colorScheme: value as any,
                        },
                      })
                    }
                  >
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="default" />
                      <Label>Default</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="professional" />
                      <Label>Professional</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="custom" />
                      <Label>Custom</Label>
                    </div>
                  </RadioGroup>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="metadata" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Document Metadata</CardTitle>
                <CardDescription>Additional information for the exported document</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Document Title</Label>
                  <Input
                    value={exportOptions.metadata.title}
                    onChange={(e) =>
                      setExportOptions({
                        ...exportOptions,
                        metadata: { ...exportOptions.metadata, title: e.target.value },
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Author</Label>
                  <Input
                    value={exportOptions.metadata.author}
                    onChange={(e) =>
                      setExportOptions({
                        ...exportOptions,
                        metadata: { ...exportOptions.metadata, author: e.target.value },
                      })
                    }
                    placeholder="Your name or organization"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Version</Label>
                  <Input
                    value={exportOptions.metadata.version}
                    onChange={(e) =>
                      setExportOptions({
                        ...exportOptions,
                        metadata: { ...exportOptions.metadata, version: e.target.value },
                      })
                    }
                  />
                </div>
                <label className="flex items-center space-x-3">
                  <Checkbox
                    checked={exportOptions.metadata.confidential}
                    onCheckedChange={(checked) =>
                      setExportOptions({
                        ...exportOptions,
                        metadata: { ...exportOptions.metadata, confidential: !!checked },
                      })
                    }
                  />
                  <span>Mark as Confidential</span>
                </label>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <div className="flex justify-between items-center mt-6 pt-6 border-t">
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleShare}>
              <Share2 className="h-4 w-4 mr-2" />
              Share
            </Button>
            <Button variant="outline" size="sm" onClick={handlePrint}>
              <Printer className="h-4 w-4 mr-2" />
              Print
            </Button>
          </div>
          <div className="flex gap-2">
            <Button onClick={onClose} variant="outline">
              Cancel
            </Button>
            <Button onClick={handleExport} disabled={isExporting}>
              {isExporting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Exporting...
                </>
              ) : (
                <>
                  {getFormatIcon(exportOptions.format)}
                  <span className="ml-2">Export {exportOptions.format.toUpperCase()}</span>
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}