/**
 * ProcessTimeline - Timeline Visualization Component (Placeholder)
 */

'use client';

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface ProcessTimelineProps {
  workflow: any;
  timeline: any;
  onUpdate: (timeline: any) => void;
  onNext: () => void;
  onPrevious: () => void;
}

export function ProcessTimeline({ workflow, timeline, onUpdate, onNext, onPrevious }: ProcessTimelineProps) {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Process Timeline (Placeholder)</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-600 mb-4">Timeline visualization will be implemented here.</p>
          <div className="flex justify-between">
            <Button onClick={onPrevious} variant="outline">← Previous</Button>
            <Button onClick={onNext}>Next →</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}