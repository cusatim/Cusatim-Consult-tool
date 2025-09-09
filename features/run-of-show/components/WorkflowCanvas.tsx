/**
 * WorkflowCanvas - ReactFlow Visual Workflow Builder
 * 
 * Main visual workflow builder component using ReactFlow for drag-and-drop workflow creation.
 * Provides interactive visual representation of process steps and their connections.
 */

'use client';

import React, { useCallback, useMemo, useState, useImperativeHandle } from 'react';
import {
  ReactFlow,
  ReactFlowProvider,
  useNodesState,
  useEdgesState,
  addEdge,
  Background,
  Controls,
  MiniMap,
  Panel,
  Node,
  Edge,
  Connection,
  ConnectionMode,
  MarkerType,
  NodeTypes,
  EdgeTypes,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Plus, 
  Save, 
  Download, 
  ZoomIn, 
  ZoomOut, 
  Maximize2,
  Users,
  Clock,
  AlertCircle,
  CheckCircle,
  ArrowRight,
  Workflow,
  Target,
  GitBranch
} from 'lucide-react';
import type { ProcessStep, StepConnection, Stakeholder } from '../types/index';

// Custom Node Component for Process Steps
const ProcessStepNode = ({ data, selected }: { data: any; selected: boolean }) => {
  const getTypeIcon = () => {
    switch (data.type) {
      case 'START': return <Target className="h-4 w-4" />;
      case 'END': return <CheckCircle className="h-4 w-4" />;
      case 'DECISION': return <GitBranch className="h-4 w-4" />;
      case 'PROCESS': return <Workflow className="h-4 w-4" />;
      default: return <ArrowRight className="h-4 w-4" />;
    }
  };

  const getTypeColor = () => {
    switch (data.type) {
      case 'START': return 'bg-green-100 border-green-400 text-green-900';
      case 'END': return 'bg-red-100 border-red-400 text-red-900';
      case 'DECISION': return 'bg-yellow-100 border-yellow-400 text-yellow-900';
      case 'PROCESS': return 'bg-blue-100 border-blue-400 text-blue-900';
      default: return 'bg-gray-100 border-gray-400 text-gray-900';
    }
  };

  return (
    <div className={`px-4 py-3 rounded-lg border-2 ${getTypeColor()} ${selected ? 'ring-2 ring-offset-2 ring-blue-500' : ''} min-w-[200px] max-w-[300px] shadow-sm hover:shadow-md transition-shadow`}>
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2">
          {getTypeIcon()}
          <Badge variant="outline" className="text-xs">
            {data.type}
          </Badge>
        </div>
        {data.estimatedDuration && (
          <div className="flex items-center gap-1 text-xs text-gray-600">
            <Clock className="h-3 w-3" />
            {data.estimatedDuration}m
          </div>
        )}
      </div>
      
      <h3 className="font-semibold text-sm mb-1">{data.label}</h3>
      
      {data.description && (
        <p className="text-xs text-gray-700 mb-2 line-clamp-2">{data.description}</p>
      )}
      
      {data.assignedStakeholder && (
        <div className="flex items-center gap-1 text-xs text-gray-600 mt-2 pt-2 border-t">
          <Users className="h-3 w-3" />
          <span>{data.assignedStakeholder}</span>
        </div>
      )}

      {data.hasIssues && (
        <div className="flex items-center gap-1 text-xs text-amber-600 mt-1">
          <AlertCircle className="h-3 w-3" />
          <span>Has pain points</span>
        </div>
      )}
    </div>
  );
};

// Custom Edge Component
const CustomEdge = ({ 
  id, 
  sourceX, 
  sourceY, 
  targetX, 
  targetY, 
  sourcePosition, 
  targetPosition, 
  data,
  markerEnd 
}: any) => {
  const edgePath = `M ${sourceX},${sourceY} L ${targetX},${targetY}`;
  
  return (
    <>
      <path
        id={id}
        className="react-flow__edge-path"
        d={edgePath}
        strokeWidth={2}
        stroke={data?.conditional ? '#fbbf24' : '#94a3b8'}
        strokeDasharray={data?.optional ? '5,5' : undefined}
        markerEnd={markerEnd}
      />
      {data?.label && (
        <text>
          <textPath
            href={`#${id}`}
            style={{ fontSize: 12 }}
            startOffset="50%"
            textAnchor="middle"
          >
            {data.label}
          </textPath>
        </text>
      )}
    </>
  );
};

const nodeTypes: NodeTypes = {
  processStep: ProcessStepNode,
};

const edgeTypes: EdgeTypes = {
  custom: CustomEdge,
};

interface WorkflowCanvasProps {
  workflow: {
    steps: ProcessStep[];
    connections: StepConnection[];
  };
  stakeholders: Stakeholder[];
  onUpdate: (steps: ProcessStep[], connections: StepConnection[]) => void;
  onNext?: () => void;
  onPrevious?: () => void;
  readOnly?: boolean;
}

export const WorkflowCanvas = React.forwardRef<any, WorkflowCanvasProps>(
  ({ workflow, stakeholders, onUpdate, onNext, onPrevious, readOnly = false }, ref) => {
    const [nodes, setNodes, onNodesChange] = useNodesState([]);
    const [edges, setEdges, onEdgesChange] = useEdgesState([]);
    const [selectedNode, setSelectedNode] = useState<string | null>(null);

    // Convert workflow steps to ReactFlow nodes
    useMemo(() => {
      const flowNodes: Node[] = workflow.steps.map((step, index) => ({
        id: step.id,
        type: 'processStep',
        position: step.position || { 
          x: 250 + (index % 3) * 350, 
          y: 100 + Math.floor(index / 3) * 200 
        },
        data: {
          label: step.title,
          description: step.description,
          type: step.type || 'PROCESS',
          assignedStakeholder: step.assignedStakeholder,
          estimatedDuration: step.estimatedDuration,
          hasIssues: step.painPoints && step.painPoints.length > 0,
        },
      }));

      setNodes(flowNodes);
    }, [workflow.steps, setNodes]);

    // Convert workflow connections to ReactFlow edges
    useMemo(() => {
      const flowEdges: Edge[] = workflow.connections.map((connection) => ({
        id: connection.id || `${connection.source}-${connection.target}`,
        source: connection.source,
        target: connection.target,
        type: 'custom',
        animated: connection.type === 'CONDITIONAL',
        markerEnd: {
          type: MarkerType.ArrowClosed,
          width: 20,
          height: 20,
          color: connection.type === 'CONDITIONAL' ? '#fbbf24' : '#94a3b8',
        },
        data: {
          conditional: connection.type === 'CONDITIONAL',
          optional: connection.type === 'OPTIONAL',
          label: connection.label,
        },
      }));

      setEdges(flowEdges);
    }, [workflow.connections, setEdges]);

    // Handle new connections
    const onConnect = useCallback(
      (params: Connection) => {
        if (readOnly) return;
        
        const newEdge = {
          ...params,
          type: 'custom',
          markerEnd: {
            type: MarkerType.ArrowClosed,
            width: 20,
            height: 20,
            color: '#94a3b8',
          },
        };
        
        setEdges((eds) => addEdge(newEdge, eds));
        
        // Update parent component
        const newConnection: StepConnection = {
          id: `${params.source}-${params.target}`,
          source: params.source!,
          target: params.target!,
          type: 'SEQUENTIAL',
        };
        
        onUpdate(
          workflow.steps,
          [...workflow.connections, newConnection]
        );
      },
      [setEdges, workflow, onUpdate, readOnly]
    );

    // Handle node selection
    const onNodeClick = useCallback((event: React.MouseEvent, node: Node) => {
      setSelectedNode(node.id);
    }, []);

    // Add new step
    const handleAddStep = useCallback(() => {
      if (readOnly) return;
      
      const newStep: ProcessStep = {
        id: `step-${Date.now()}`,
        title: 'New Step',
        description: 'Click to edit this step',
        type: 'PROCESS',
        position: { 
          x: 250 + (nodes.length % 3) * 350, 
          y: 100 + Math.floor(nodes.length / 3) * 200 
        },
        estimatedDuration: 30,
      };

      const newNode: Node = {
        id: newStep.id,
        type: 'processStep',
        position: newStep.position,
        data: {
          label: newStep.title,
          description: newStep.description,
          type: newStep.type,
          estimatedDuration: newStep.estimatedDuration,
        },
      };

      setNodes((nds) => [...nds, newNode]);
      onUpdate([...workflow.steps, newStep], workflow.connections);
    }, [nodes, workflow, setNodes, onUpdate, readOnly]);

    // Update node positions when dragged
    const onNodeDragStop = useCallback(
      (event: React.MouseEvent, node: Node) => {
        if (readOnly) return;
        
        const updatedSteps = workflow.steps.map((step) =>
          step.id === node.id
            ? { ...step, position: node.position }
            : step
        );
        
        onUpdate(updatedSteps, workflow.connections);
      },
      [workflow, onUpdate, readOnly]
    );

    // Expose methods to parent component
    useImperativeHandle(ref, () => ({
      addStep: handleAddStep,
      getSelectedNode: () => selectedNode,
      clearSelection: () => setSelectedNode(null),
    }));

    return (
      <div className="space-y-4">
        <Card className="overflow-hidden">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Workflow className="h-5 w-5 text-emerald-600" />
                <CardTitle>Visual Workflow Builder</CardTitle>
              </div>
              <div className="flex items-center gap-2">
                {!readOnly && (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleAddStep}
                      className="gap-2"
                    >
                      <Plus className="h-4 w-4" />
                      Add Step
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="gap-2"
                    >
                      <Save className="h-4 w-4" />
                      Save
                    </Button>
                  </>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-2"
                >
                  <Download className="h-4 w-4" />
                  Export
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div style={{ height: '600px', width: '100%' }}>
              <ReactFlow
                nodes={nodes}
                edges={edges}
                onNodesChange={readOnly ? undefined : onNodesChange}
                onEdgesChange={readOnly ? undefined : onEdgesChange}
                onConnect={onConnect}
                onNodeClick={onNodeClick}
                onNodeDragStop={onNodeDragStop}
                nodeTypes={nodeTypes}
                edgeTypes={edgeTypes}
                connectionMode={ConnectionMode.Loose}
                fitView
                attributionPosition="bottom-left"
              >
                <Background variant="dots" gap={12} size={1} />
                <Controls 
                  showZoom={true}
                  showFitView={true}
                  showInteractive={!readOnly}
                >
                  <button
                    onClick={() => {}}
                    className="react-flow__controls-button"
                    title="Zoom In"
                  >
                    <ZoomIn className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => {}}
                    className="react-flow__controls-button"
                    title="Zoom Out"
                  >
                    <ZoomOut className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => {}}
                    className="react-flow__controls-button"
                    title="Fit View"
                  >
                    <Maximize2 className="h-4 w-4" />
                  </button>
                </Controls>
                <MiniMap 
                  nodeColor={(node) => {
                    switch (node.data?.type) {
                      case 'START': return '#22c55e';
                      case 'END': return '#ef4444';
                      case 'DECISION': return '#eab308';
                      default: return '#3b82f6';
                    }
                  }}
                  maskColor="rgb(50, 50, 50, 0.8)"
                  className="bg-gray-50"
                />
                <Panel position="top-left" className="bg-white/90 p-2 rounded-lg shadow-sm">
                  <div className="flex items-center gap-4 text-xs">
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 bg-green-400 rounded"></div>
                      <span>Start</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 bg-blue-400 rounded"></div>
                      <span>Process</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 bg-yellow-400 rounded"></div>
                      <span>Decision</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 bg-red-400 rounded"></div>
                      <span>End</span>
                    </div>
                  </div>
                </Panel>
              </ReactFlow>
            </div>
          </CardContent>
        </Card>

        {/* Navigation Buttons */}
        {(onPrevious || onNext) && (
          <div className="flex justify-between">
            {onPrevious && (
              <Button onClick={onPrevious} variant="outline">
                ← Previous
              </Button>
            )}
            {onNext && (
              <Button onClick={onNext} className="ml-auto">
                Next →
              </Button>
            )}
          </div>
        )}
      </div>
    );
  }
);

WorkflowCanvas.displayName = 'WorkflowCanvas';

// Wrapper component with ReactFlowProvider
export const WorkflowCanvasWithProvider = React.forwardRef<any, WorkflowCanvasProps>(
  (props, ref) => {
    return (
      <ReactFlowProvider>
        <WorkflowCanvas ref={ref} {...props} />
      </ReactFlowProvider>
    );
  }
);

WorkflowCanvasWithProvider.displayName = 'WorkflowCanvasWithProvider';

export default WorkflowCanvasWithProvider;