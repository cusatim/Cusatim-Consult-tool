/**
 * Run of Show Builder - TypeScript Type Definitions
 * 
 * This file contains all the TypeScript interfaces and types for the Run of Show Builder feature.
 * The Run of Show Builder is a visual workflow builder that allows users to create comprehensive
 * process documentation with stakeholder mapping, timeline visualization, and detailed steps.
 * 
 * Architecture:
 * - Extends existing Document system using JSON content field
 * - Integrates with ReactFlow for visual workflow building
 * - Supports drag-and-drop stakeholder assignment
 * - Professional-grade process documentation output
 * 
 * Created: January 2025
 * Last Updated: January 2025
 */

import type { Node, Edge, XYPosition } from '@xyflow/react';

// =============================================================================
// CORE RUN OF SHOW INTERFACES
// =============================================================================

/**
 * Main Run of Show document content structure
 * Stored in the existing Document.content JSON field
 */
export interface RunOfShowContent {
  /** Metadata about the Run of Show document */
  metadata: RunOfShowMetadata;
  
  /** Overview information about the process */
  overview: ProcessOverview;
  
  /** List of stakeholders involved in the process */
  stakeholders: Stakeholder[];
  
  /** Visual workflow structure with nodes and connections */
  workflow: WorkflowStructure;
  
  /** Timeline and scheduling information */
  timeline: TimelineConfig;
  
  /** Quality assurance and checkpoints */
  quality: QualityFramework;
  
  /** Resources, files, and templates */
  resources: ResourceLibrary;
  
  /** Troubleshooting and issue management */
  troubleshooting: TroubleshootingGuide;
}

/**
 * Metadata for Run of Show documents
 */
export interface RunOfShowMetadata {
  /** Version of the data structure */
  version: string;
  
  /** How this Run of Show was created */
  createdWith: 'BUILDER' | 'MIGRATION' | 'TEMPLATE' | 'IMPORT';
  
  /** Template ID if created from template */
  templateId?: string;
  
  /** Industry or process category */
  category?: string;
  
  /** Complexity level assessment */
  complexityLevel: 'BASIC' | 'INTERMEDIATE' | 'ADVANCED';
  
  /** Tags for organization and search */
  tags: string[];
}

/**
 * High-level overview of the process
 */
export interface ProcessOverview {
  /** Process title */
  title: string;
  
  /** Detailed description of the process */
  description: string;
  
  /** Primary objective or goal */
  objective: string;
  
  /** Estimated total duration in minutes */
  estimatedDuration: number;
  
  /** Expected frequency of execution */
  frequency: 'ONE_TIME' | 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'QUARTERLY' | 'ANNUALLY' | 'AS_NEEDED';
  
  /** Business impact level */
  impact: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  
  /** Success criteria */
  successCriteria: string[];
}

// =============================================================================
// STAKEHOLDER MANAGEMENT
// =============================================================================

/**
 * Stakeholder in the Run of Show process
 */
export interface Stakeholder {
  /** Unique identifier */
  id: string;
  
  /** Stakeholder name or role title */
  name: string;
  
  /** Job role or position */
  role: string;
  
  /** Department or organization */
  department?: string;
  
  /** List of responsibilities */
  responsibilities: string[];
  
  /** Contact information */
  contactInfo?: ContactInfo;
  
  /** Level of influence in the process */
  influence: 'LOW' | 'MEDIUM' | 'HIGH';
  
  /** Level of involvement required */
  involvement: 'INFORMED' | 'CONSULTED' | 'CONTRIBUTOR' | 'OWNER';
  
  /** Visual properties for workflow display */
  visual: {
    color: string;
    avatar?: string;
    initials: string;
  };
  
  /** Availability constraints */
  availability?: AvailabilityConstraint[];
}

/**
 * Contact information for stakeholders
 */
export interface ContactInfo {
  email?: string;
  phone?: string;
  teams?: string;
  slack?: string;
}

/**
 * Availability constraint for stakeholders
 */
export interface AvailabilityConstraint {
  type: 'TIME_RANGE' | 'BLACKOUT_PERIOD' | 'TIMEZONE' | 'CALENDAR_CONFLICT';
  description: string;
  startTime?: string;
  endTime?: string;
  timezone?: string;
}

// =============================================================================
// WORKFLOW STRUCTURE
// =============================================================================

/**
 * Visual workflow structure using ReactFlow
 */
export interface WorkflowStructure {
  /** Workflow process steps as ReactFlow nodes */
  steps: ProcessStep[];
  
  /** Connections between steps as ReactFlow edges */
  connections: StepConnection[];
  
  /** Visual layout configuration */
  layout: WorkflowLayout;
  
  /** Workflow validation results */
  validation?: WorkflowValidation;
}

/**
 * Individual process step (ReactFlow Node)
 */
export interface ProcessStep extends Node {
  /** Step data specific to Run of Show */
  data: ProcessStepData;
}

/**
 * Data structure for process step nodes
 */
export interface ProcessStepData {
  /** Step title */
  title: string;
  
  /** Detailed description */
  description: string;
  
  /** Type of step */
  stepType: 'START' | 'PROCESS' | 'DECISION' | 'MILESTONE' | 'END' | 'PARALLEL' | 'SYNC';
  
  /** Estimated duration in minutes */
  estimatedDuration: number;
  
  /** Assigned stakeholders */
  assignedStakeholders: string[];
  
  /** Prerequisites for this step */
  prerequisites: string[];
  
  /** Resources needed */
  resources: StepResource[];
  
  /** Detailed instructions */
  instructions: string;
  
  /** Quality checkpoints */
  checkpoints: QualityCheckpoint[];
  
  /** Success criteria for this step */
  successCriteria: string[];
  
  /** Common issues and solutions */
  troubleshooting: TroubleshootingItem[];
  
  /** Step status for tracking */
  status: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED' | 'BLOCKED' | 'SKIPPED';
  
  /** Visual customization */
  visual: {
    color: string;
    icon?: string;
    size: 'SMALL' | 'MEDIUM' | 'LARGE';
  };
}

/**
 * Connection between process steps (ReactFlow Edge)
 */
export interface StepConnection extends Edge {
  /** Connection data specific to Run of Show */
  data?: StepConnectionData;
}

/**
 * Data structure for step connections
 */
export interface StepConnectionData {
  /** Type of connection */
  connectionType: 'SEQUENCE' | 'DEPENDENCY' | 'CONDITION' | 'ESCALATION' | 'INFORMATION';
  
  /** Condition for conditional connections */
  condition?: string;
  
  /** Label for the connection */
  label?: string;
  
  /** Delay between connected steps */
  delay?: number;
  
  /** Visual styling */
  visual?: {
    color?: string;
    style?: 'SOLID' | 'DASHED' | 'DOTTED';
    animated?: boolean;
  };
}

/**
 * Visual layout configuration for the workflow
 */
export interface WorkflowLayout {
  /** Layout algorithm type */
  type: 'LINEAR' | 'HIERARCHICAL' | 'CIRCULAR' | 'FORCE_DIRECTED' | 'CUSTOM';
  
  /** Direction for hierarchical layouts */
  direction: 'TOP_BOTTOM' | 'LEFT_RIGHT' | 'BOTTOM_TOP' | 'RIGHT_LEFT';
  
  /** Spacing between nodes */
  spacing: {
    x: number;
    y: number;
  };
  
  /** Alignment for nodes */
  alignment: 'START' | 'CENTER' | 'END';
  
  /** Custom positions (for CUSTOM layout) */
  customPositions?: Record<string, XYPosition>;
}

/**
 * Workflow validation results
 */
export interface WorkflowValidation {
  /** Overall validation status */
  isValid: boolean;
  
  /** List of validation issues */
  issues: ValidationIssue[];
  
  /** Warnings that don't prevent execution */
  warnings: ValidationWarning[];
  
  /** Performance metrics */
  metrics: {
    totalSteps: number;
    estimatedDuration: number;
    criticalPathLength: number;
    parallelPaths: number;
  };
}

/**
 * Validation issue
 */
export interface ValidationIssue {
  type: 'MISSING_STAKEHOLDER' | 'CIRCULAR_DEPENDENCY' | 'ORPHANED_STEP' | 'MISSING_CONNECTION';
  severity: 'ERROR' | 'WARNING' | 'INFO';
  stepId?: string;
  message: string;
  suggestion?: string;
}

/**
 * Validation warning
 */
export interface ValidationWarning {
  type: 'LONG_DURATION' | 'HIGH_COMPLEXITY' | 'MISSING_RESOURCES';
  stepId?: string;
  message: string;
}

// =============================================================================
// TIMELINE AND SCHEDULING
// =============================================================================

/**
 * Timeline configuration and scheduling
 */
export interface TimelineConfig {
  /** Total estimated duration */
  totalDuration: number;
  
  /** Critical path through the workflow */
  criticalPath: string[];
  
  /** Key milestones */
  milestones: ProcessMilestone[];
  
  /** Schedule constraints */
  constraints: ScheduleConstraint[];
  
  /** Buffer time allocation */
  bufferTime: {
    percentage: number;
    minimumMinutes: number;
  };
}

/**
 * Process milestone
 */
export interface ProcessMilestone {
  id: string;
  title: string;
  description: string;
  stepId: string;
  estimatedTime: number;
  importance: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  dependencies: string[];
}

/**
 * Schedule constraint
 */
export interface ScheduleConstraint {
  type: 'FIXED_START' | 'FIXED_END' | 'NO_LATER_THAN' | 'NO_EARLIER_THAN' | 'RESOURCE_CONSTRAINT';
  stepId?: string;
  datetime?: string;
  description: string;
}

// =============================================================================
// QUALITY ASSURANCE
// =============================================================================

/**
 * Quality framework for the Run of Show
 */
export interface QualityFramework {
  /** Overall quality standards */
  standards: QualityStandard[];
  
  /** Quality checkpoints throughout process */
  checkpoints: QualityCheckpoint[];
  
  /** Success metrics and KPIs */
  metrics: SuccessMetric[];
  
  /** Review and approval processes */
  reviews: ReviewProcess[];
}

/**
 * Quality standard definition
 */
export interface QualityStandard {
  id: string;
  title: string;
  description: string;
  category: 'OUTPUT' | 'PROCESS' | 'TIMING' | 'STAKEHOLDER' | 'COMPLIANCE';
  requirement: string;
  measurable: boolean;
}

/**
 * Quality checkpoint
 */
export interface QualityCheckpoint {
  id: string;
  stepId: string;
  title: string;
  description: string;
  criteria: CheckpointCriteria[];
  passingScore: number;
  measurement: 'BINARY' | 'SCORE' | 'METRIC' | 'CHECKLIST';
  frequency: 'ALWAYS' | 'SAMPLING' | 'MILESTONE' | 'ON_FAILURE';
  automated: boolean;
}

/**
 * Checkpoint criteria
 */
export interface CheckpointCriteria {
  id: string;
  description: string;
  weight: number;
  passCondition: string;
  measurement?: string;
}

/**
 * Success metric definition
 */
export interface SuccessMetric {
  id: string;
  name: string;
  description: string;
  category: 'EFFICIENCY' | 'QUALITY' | 'STAKEHOLDER' | 'BUSINESS_IMPACT';
  target: number;
  unit: string;
  measurement: 'TIME' | 'COUNT' | 'PERCENTAGE' | 'RATING' | 'CURRENCY';
  frequency: 'PER_EXECUTION' | 'DAILY' | 'WEEKLY' | 'MONTHLY';
}

/**
 * Review process definition
 */
export interface ReviewProcess {
  id: string;
  title: string;
  triggerEvent: 'STEP_COMPLETION' | 'MILESTONE' | 'TIME_BASED' | 'ISSUE_RAISED';
  reviewers: string[];
  criteria: string[];
  approvalRequired: boolean;
  escalationPath?: string[];
}

// =============================================================================
// RESOURCES AND ASSETS
// =============================================================================

/**
 * Resource library for the Run of Show
 */
export interface ResourceLibrary {
  /** Files and documents */
  files: ResourceFile[];
  
  /** External links and URLs */
  links: ResourceLink[];
  
  /** Templates and forms */
  templates: ResourceTemplate[];
  
  /** Tools and applications */
  tools: ResourceTool[];
}

/**
 * File resource
 */
export interface ResourceFile {
  id: string;
  name: string;
  description?: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  url: string;
  category: 'TEMPLATE' | 'FORM' | 'DOCUMENT' | 'IMAGE' | 'VIDEO' | 'CHECKLIST';
  stepIds: string[];
  uploadedAt: string;
  version: string;
}

/**
 * Link resource
 */
export interface ResourceLink {
  id: string;
  title: string;
  url: string;
  description?: string;
  category: 'REFERENCE' | 'TOOL' | 'SYSTEM' | 'DOCUMENTATION' | 'TRAINING';
  stepIds: string[];
  metadata?: {
    favicon?: string;
    preview?: string;
    lastChecked?: string;
  };
}

/**
 * Template resource
 */
export interface ResourceTemplate {
  id: string;
  name: string;
  description: string;
  templateType: 'EMAIL' | 'DOCUMENT' | 'FORM' | 'CHECKLIST' | 'SCRIPT';
  content: string;
  variables: TemplateVariable[];
  stepIds: string[];
  category: string;
}

/**
 * Template variable
 */
export interface TemplateVariable {
  name: string;
  description: string;
  type: 'TEXT' | 'NUMBER' | 'DATE' | 'BOOLEAN' | 'LIST';
  required: boolean;
  defaultValue?: any;
}

/**
 * Tool resource
 */
export interface ResourceTool {
  id: string;
  name: string;
  description: string;
  category: 'SOFTWARE' | 'SYSTEM' | 'PLATFORM' | 'SERVICE' | 'EQUIPMENT';
  url?: string;
  accessRequired: boolean;
  stepIds: string[];
  configuration?: Record<string, any>;
}

/**
 * Step-specific resource
 */
export interface StepResource {
  resourceId: string;
  resourceType: 'FILE' | 'LINK' | 'TEMPLATE' | 'TOOL';
  required: boolean;
  notes?: string;
}

// =============================================================================
// TROUBLESHOOTING AND ISSUE MANAGEMENT
// =============================================================================

/**
 * Troubleshooting guide
 */
export interface TroubleshootingGuide {
  /** Common issues and solutions */
  commonIssues: TroubleshootingItem[];
  
  /** Escalation paths */
  escalationPaths: EscalationPath[];
  
  /** Emergency procedures */
  emergencyProcedures: EmergencyProcedure[];
  
  /** Contact directory */
  contacts: EmergencyContact[];
}

/**
 * Troubleshooting item
 */
export interface TroubleshootingItem {
  id: string;
  title: string;
  description: string;
  symptoms: string[];
  causes: string[];
  solutions: Solution[];
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  frequency: 'RARE' | 'OCCASIONAL' | 'FREQUENT' | 'VERY_FREQUENT';
  stepIds: string[];
}

/**
 * Solution to a problem
 */
export interface Solution {
  id: string;
  description: string;
  steps: string[];
  timeRequired: number;
  skillLevel: 'BASIC' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT';
  resources: string[];
  successRate: number;
}

/**
 * Escalation path
 */
export interface EscalationPath {
  id: string;
  trigger: string;
  levels: EscalationLevel[];
  timeouts: number[];
  autoEscalate: boolean;
}

/**
 * Escalation level
 */
export interface EscalationLevel {
  level: number;
  title: string;
  contacts: string[];
  authority: string[];
  expectedResponse: number;
}

/**
 * Emergency procedure
 */
export interface EmergencyProcedure {
  id: string;
  title: string;
  trigger: string;
  priority: 'P1' | 'P2' | 'P3' | 'P4';
  immediateActions: string[];
  contacts: string[];
  followUpRequired: boolean;
}

/**
 * Emergency contact
 */
export interface EmergencyContact {
  id: string;
  name: string;
  role: string;
  primary: ContactInfo;
  backup?: ContactInfo;
  availability: string;
  expertise: string[];
}

// =============================================================================
// BUILDER INTERFACES
// =============================================================================

/**
 * State management for the Run of Show Builder
 */
export interface RunOfShowBuilderState {
  /** Current Run of Show data */
  runOfShow: RunOfShowContent;
  
  /** Selected elements in the workflow */
  selectedElements: string[];
  
  /** Currently editing element */
  editingElement?: {
    type: 'STEP' | 'STAKEHOLDER' | 'CONNECTION';
    id: string;
  };
  
  /** Current view mode */
  viewMode: 'BUILDER' | 'TIMELINE' | 'PREVIEW' | 'STAKEHOLDER_MAP';
  
  /** Workflow layout mode */
  layoutMode: 'LINEAR' | 'HIERARCHICAL' | 'FORCE_DIRECTED' | 'CUSTOM';
  
  /** Zoom and viewport state */
  viewport: {
    x: number;
    y: number;
    zoom: number;
  };
  
  /** Validation state */
  validation?: WorkflowValidation;
  
  /** Save state */
  saveState: 'SAVED' | 'SAVING' | 'UNSAVED' | 'ERROR';
  
  /** Undo/redo history */
  history: {
    past: RunOfShowSnapshot[];
    future: RunOfShowSnapshot[];
    canUndo: boolean;
    canRedo: boolean;
  };
}

/**
 * Snapshot for undo/redo functionality
 */
export interface RunOfShowSnapshot {
  timestamp: number;
  runOfShow: RunOfShowContent;
  viewport: { x: number; y: number; zoom: number };
  selectedElements: string[];
}

/**
 * Export options for Run of Show
 */
export interface RunOfShowExportOptions {
  format: 'PDF' | 'WORD' | 'MARKDOWN' | 'JSON' | 'PNG' | 'SVG';
  includeStakeholders: boolean;
  includeTimeline: boolean;
  includeResources: boolean;
  includeCheckpoints: boolean;
  includeTroubleshooting: boolean;
  customBranding?: {
    logo?: string;
    colors?: {
      primary: string;
      secondary: string;
    };
    fonts?: {
      heading: string;
      body: string;
    };
  };
}

// =============================================================================
// UTILITY TYPES
// =============================================================================

/**
 * Node palette item for drag and drop
 */
export interface NodePaletteItem {
  id: string;
  title: string;
  description: string;
  category: 'TRIGGERS' | 'ACTIONS' | 'DECISIONS' | 'MILESTONES' | 'UTILITIES';
  icon: string;
  stepType: ProcessStepData['stepType'];
  defaultData: Partial<ProcessStepData>;
  complexity: 'BASIC' | 'INTERMEDIATE' | 'ADVANCED';
}

/**
 * Template for creating Run of Show
 */
export interface RunOfShowTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  industry: string[];
  complexity: 'BASIC' | 'INTERMEDIATE' | 'ADVANCED';
  estimatedDuration: number;
  template: Partial<RunOfShowContent>;
  usage: number;
  rating: number;
  createdBy: string;
  createdAt: string;
}

/**
 * Search and filter options
 */
export interface RunOfShowFilter {
  search?: string;
  category?: string;
  complexity?: 'BASIC' | 'INTERMEDIATE' | 'ADVANCED';
  stakeholderCount?: { min: number; max: number };
  duration?: { min: number; max: number };
  tags?: string[];
  status?: 'DRAFT' | 'ACTIVE' | 'COMPLETED' | 'ARCHIVED';
  dateRange?: { start: string; end: string };
}

// =============================================================================
// API INTERFACES
// =============================================================================

/**
 * API request for creating Run of Show
 */
export interface CreateRunOfShowRequest {
  title: string;
  description?: string;
  templateId?: string;
  organizationId?: string;
  initialContent?: Partial<RunOfShowContent>;
}

/**
 * API response for Run of Show operations
 */
export interface RunOfShowApiResponse {
  id: string;
  title: string;
  content: RunOfShowContent;
  status: 'DRAFT' | 'ACTIVE' | 'COMPLETED' | 'ARCHIVED';
  createdAt: string;
  updatedAt: string;
  owner: {
    id: string;
    name: string;
    email: string;
  };
  organization?: {
    id: string;
    name: string;
  };
}

// =============================================================================
// ANALYTICS AND METRICS
// =============================================================================

/**
 * Usage analytics for Run of Show
 */
export interface RunOfShowAnalytics {
  /** Execution metrics */
  execution: {
    totalExecutions: number;
    averageDuration: number;
    successRate: number;
    commonFailurePoints: string[];
  };
  
  /** Stakeholder metrics */
  stakeholder: {
    averageStakeholders: number;
    mostCommonRoles: string[];
    engagementLevel: Record<string, number>;
  };
  
  /** Resource utilization */
  resources: {
    mostUsedResources: string[];
    resourceEffectiveness: Record<string, number>;
    missingResources: string[];
  };
  
  /** Quality metrics */
  quality: {
    checkpointPassRate: number;
    averageQualityScore: number;
    improvementTrends: Array<{ date: string; score: number }>;
  };
}

// =============================================================================
// CONVERSATIONAL WORKFLOW BUILDER INTERFACES
// =============================================================================

/**
 * Message in a conversational workflow building session
 */
export interface ConversationMessage {
  /** Role of the message sender */
  role: 'USER' | 'ASSISTANT' | 'SYSTEM';
  
  /** Message content */
  content: string;
  
  /** Message timestamp */
  timestamp: Date;
  
  /** Any structured data extracted from this message */
  extractedData?: Partial<RunOfShowContent>;
  
  /** Message ID for tracking */
  id?: string;
  
  /** Confidence score for extracted data (0-1) */
  confidence?: number;
}

/**
 * Current state of a conversational workflow building session
 */
export interface ConversationState {
  /** Current stage of the conversation */
  stage: 'DISCOVERY' | 'STEPS' | 'DETAILS' | 'VALIDATION' | 'COMPLETE';
  
  /** Data extracted so far from the conversation */
  extractedData: Partial<RunOfShowContent>;
  
  /** Complete conversation history */
  conversationHistory: ConversationMessage[];
  
  /** Data confirmations pending user approval */
  pendingConfirmations: DataConfirmation[];
  
  /** Context for generating the next question */
  nextQuestionContext?: QuestionContext;
  
  /** Current session metadata */
  sessionMetadata: {
    startTime: Date;
    userProfile?: any;
    totalInteractions: number;
    averageResponseTime: number;
  };
}

/**
 * Data confirmation requiring user validation
 */
export interface DataConfirmation {
  /** Unique confirmation ID */
  id: string;
  
  /** Type of data being confirmed */
  type: 'STEP' | 'STAKEHOLDER' | 'RESOURCE' | 'DURATION' | 'DEPENDENCY' | 'OBJECTIVE';
  
  /** The extracted data awaiting confirmation */
  extractedData: any;
  
  /** AI confidence in the extraction (0-1) */
  confidence: number;
  
  /** Whether this requires explicit user validation */
  requiresUserValidation: boolean;
  
  /** User-friendly description of what was extracted */
  description: string;
  
  /** Visual representation for the workflow builder */
  visualRepresentation?: any;
  
  /** Whether user has confirmed this data */
  confirmed?: boolean;
  
  /** User modifications to the extracted data */
  userModifications?: any;
}

/**
 * Context information for generating the next conversation question
 */
export interface QuestionContext {
  /** Previous questions asked */
  previousQuestions: string[];
  
  /** Data still needed to complete the workflow */
  missingDataPoints: string[];
  
  /** Current conversation topic focus */
  currentFocus: string;
  
  /** Suggested follow-up question types */
  suggestedQuestionTypes: QuestionType[];
  
  /** User's apparent expertise level */
  userExpertiseLevel: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
}

/**
 * Types of questions the AI can ask
 */
export type QuestionType = 
  | 'DISCOVERY'        // "What process are you documenting?"
  | 'CLARIFICATION'    // "Can you explain more about..."
  | 'STAKEHOLDER'      // "Who is involved in this step?"
  | 'TOOLS'           // "What tools do they use?"
  | 'TIMING'          // "How long does this take?"
  | 'DEPENDENCIES'    // "What needs to happen first?"
  | 'EXCEPTIONS'      // "What could go wrong?"
  | 'HANDOFFS'        // "How do they know to start?"
  | 'VALIDATION'      // "Does this look correct?"
  | 'OPTIMIZATION';   // "Could this be improved?"

/**
 * Process optimization suggestion from QUEUE integration
 */
export interface ProcessOptimizationSuggestion {
  /** Type of optimization */
  type: 'EFFICIENCY' | 'RISK_MITIGATION' | 'BEST_PRACTICE' | 'AUTOMATION' | 'STANDARDIZATION';
  
  /** The suggestion text */
  suggestion: string;
  
  /** Reasoning behind the suggestion */
  reasoning: string;
  
  /** Steps to implement the suggestion */
  implementationSteps: string[];
  
  /** Expected impact level */
  impactLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  
  /** Which workflow steps this applies to */
  applicableSteps: string[];
  
  /** Estimated time savings (in minutes) */
  estimatedTimeSavings?: number;
  
  /** Estimated cost impact */
  estimatedCostImpact?: number;
  
  /** Risk level of implementing this suggestion */
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  
  /** Priority for implementation */
  priority: number; // 1-10 scale
}

/**
 * Validation error for conversation data
 */
export interface ValidationError {
  /** Error type */
  type: 'MISSING_DATA' | 'INCONSISTENT_DATA' | 'INVALID_FORMAT' | 'BUSINESS_LOGIC_ERROR';
  
  /** Field or section with the error */
  field: string;
  
  /** Human-readable error message */
  message: string;
  
  /** Suggested fix or question to resolve */
  suggestedFix?: string;
  
  /** Severity level */
  severity: 'ERROR' | 'WARNING' | 'INFO';
}

/**
 * Result from processing a user's conversational response
 */
export interface ConversationProcessingResult {
  /** Structured data extracted from the response */
  extractedData?: Partial<RunOfShowContent>;
  
  /** AI-generated response to continue the conversation */
  assistantResponse?: string;
  
  /** Data confirmations for user validation */
  confirmations?: DataConfirmation[];
  
  /** Next conversation stage if transitioning */
  nextStage?: ConversationState['stage'];
  
  /** Process optimization suggestions */
  optimizationSuggestions?: ProcessOptimizationSuggestion[];
  
  /** Validation errors found */
  validationErrors?: ValidationError[];
  
  /** Confidence score for the processing (0-1) */
  confidence: number;
  
  /** Whether this response completed a major milestone */
  milestoneCompleted?: string;
}

// =============================================================================
// EXPORTS
// =============================================================================

// Main interfaces
export type {
  RunOfShowContent,
  RunOfShowMetadata,
  ProcessOverview,
  Stakeholder,
  WorkflowStructure,
  ProcessStep,
  ProcessStepData,
  StepConnection,
  StepConnectionData,
  TimelineConfig,
  QualityFramework,
  ResourceLibrary,
  TroubleshootingGuide,
};

// Builder interfaces
export type {
  RunOfShowBuilderState,
  RunOfShowSnapshot,
  RunOfShowExportOptions,
  NodePaletteItem,
  RunOfShowTemplate,
  RunOfShowFilter,
};

// API interfaces
export type {
  CreateRunOfShowRequest,
  RunOfShowApiResponse,
  RunOfShowAnalytics,
};

// Utility types
export type {
  ContactInfo,
  AvailabilityConstraint,
  ResourceFile,
  ResourceLink,
  ResourceTemplate,
  ResourceTool,
  StepResource,
  TroubleshootingItem,
  Solution,
  EscalationPath,
  EmergencyProcedure,
  QualityCheckpoint,
  SuccessMetric,
  ValidationIssue,
  ValidationWarning,
};

// Note: Conversational workflow builder types are already exported as interfaces above