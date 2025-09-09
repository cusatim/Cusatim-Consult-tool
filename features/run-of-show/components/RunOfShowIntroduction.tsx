/**
 * RunOfShowIntroduction - Educational Introduction Component
 * 
 * This component introduces users to the Run of Show concept and helps them
 * select the type of process they want to document. It provides educational
 * content explaining the value proposition and guides users through initial setup.
 * 
 * Created: January 2025
 */

'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { RunOfShowContent } from '../types/index';

interface RunOfShowIntroductionProps {
  runOfShow: RunOfShowContent;
  onUpdate: (updates: Partial<RunOfShowContent>) => void;
  onNext: () => void;
}

export function RunOfShowIntroduction({ runOfShow, onUpdate, onNext }: RunOfShowIntroductionProps) {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold mb-4">Welcome to Run of Show Builder</h1>
        <p className="text-lg text-gray-600 mb-6">
          Create professional process documentation that rivals $5K+ consulting deliverables
        </p>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle>What is a Run of Show?</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-600 mb-4">
            A Run of Show is a comprehensive process guide that maps your entire workflow with:
          </p>
          <ul className="list-disc pl-6 space-y-2 text-gray-600">
            <li>Visual workflow mapping with stakeholder assignments</li>
            <li>Detailed step-by-step instructions</li>
            <li>Timeline and dependency management</li>
            <li>Quality checkpoints and success criteria</li>
            <li>Resource management and troubleshooting guides</li>
          </ul>
        </CardContent>
      </Card>
      
      <div className="text-center">
        <Button onClick={onNext} size="lg">
          Let's Build Your Run of Show →
        </Button>
      </div>
    </div>
  );
}