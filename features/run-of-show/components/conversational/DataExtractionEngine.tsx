/**
 * DataExtractionEngine - Claude API Integration for Conversational Data Processing
 * 
 * This component handles the core AI processing for the conversational workflow builder.
 * It processes user responses, extracts structured workflow data, generates follow-up
 * questions, and manages the conversation flow.
 * 
 * Features:
 * - Natural language processing through Claude API
 * - Structured data extraction from conversational input
 * - Context-aware question generation
 * - Conversation state management
 * - Integration with QUEUE for process optimization
 * 
 * Architecture:
 * - Uses Claude API for conversation processing
 * - Implements prompt engineering for workflow data extraction
 * - Manages conversation context and memory
 * - Provides error handling and fallback mechanisms
 * 
 * Created: January 2025
 * Last Updated: January 2025
 */

import type { 
  ConversationMessage,
  ConversationState,
  ConversationProcessingResult,
  DataConfirmation,
  ProcessOptimizationSuggestion,
  QuestionType,
  QuestionContext,
  ValidationError,
  RunOfShowContent,
  ProcessStep,
  Stakeholder
} from '../../types';

// =============================================================================
// INTERFACES
// =============================================================================

interface ProcessUserResponseParams {
  userInput: string;
  conversationHistory: ConversationMessage[];
  currentStage: ConversationState['stage'];
  extractedData: Partial<RunOfShowContent>;
  userProfile?: any;
}

interface ClaudeAPIRequest {
  messages: Array<{
    role: 'user' | 'assistant' | 'system';
    content: string;
  }>;
  systemPrompt: string;
  maxTokens: number;
  temperature: number;
}

interface ClaudeAPIResponse {
  content: string;
  confidence: number;
  extractedData?: any;
  nextQuestionType?: QuestionType;
}

// =============================================================================
// PROMPT TEMPLATES
// =============================================================================

const SYSTEM_PROMPTS = {
  DISCOVERY: `You are an expert business process consultant helping a user document their workflow through conversation. 

Your goal in the DISCOVERY stage is to:
1. Understand what process they want to document
2. Identify the main objective and outcome
3. Get basic context about frequency and importance
4. Begin identifying key stakeholders

Extract structured data for:
- Process title/name
- Process description  
- Main objective
- Frequency (how often it happens)
- Impact level (business importance)
- Initial stakeholder mentions

Ask natural follow-up questions that feel conversational, not like a form. Focus on understanding their process story.`,

  STEPS: `You are an expert business process consultant in the STEPS discovery phase.

Your goal is to:
1. Walk through the process step-by-step with the user
2. Identify the sequence and flow of activities
3. Extract stakeholder responsibilities for each step
4. Understand tools and resources used
5. Identify handoff points and dependencies

For each step mentioned, extract:
- Step title and description
- Primary stakeholder/role responsible
- Tools or systems used
- Estimated duration
- Dependencies on other steps
- What triggers this step

Ask follow-up questions like:
- "What happens next?"
- "Who handles that part?"
- "What tools do they use?"
- "How do they know to start this step?"
- "How long does that typically take?"`,

  DETAILS: `You are in the DETAILS enhancement phase, helping refine the workflow.

Your goal is to:
1. Fill in missing details for each step
2. Clarify stakeholder roles and responsibilities  
3. Identify resources, tools, and templates needed
4. Understand quality checks and success criteria
5. Explore edge cases and exception handling

Focus on making the process comprehensive and actionable.`,

  VALIDATION: `You are in the VALIDATION phase, helping confirm the complete workflow.

Your goal is to:
1. Review the complete process with the user
2. Confirm all steps and stakeholders are correct
3. Identify any missing pieces
4. Suggest optimizations and improvements
5. Ensure the workflow is ready for implementation

Present a summary of what you've captured and ask for confirmation.`
};

const EXTRACTION_EXAMPLES = {
  PROCESS_STEP: `
Example extraction from: "The field researcher collects data and puts it in Google Docs"

Extract:
{
  "step": {
    "title": "Data Collection", 
    "description": "Field researcher collects project data",
    "stakeholder": "Field Researcher",
    "tools": ["Google Docs"],
    "estimatedDuration": null
  }
}`,

  STAKEHOLDER: `
Example extraction from: "The project manager reviews it before it goes to the client"

Extract:
{
  "stakeholder": {
    "role": "Project Manager",
    "responsibilities": ["Review data quality", "Approve for client delivery"],
    "involvement": "APPROVER"
  }
}`,

  OBJECTIVE: `
Example extraction from: "We need to turn field research into impact reports for our clients"

Extract:
{
  "overview": {
    "title": "Field Research to Impact Report Process",
    "description": "Convert field research data into client-ready impact reports",
    "objective": "Deliver comprehensive impact reports to clients based on field research findings"
  }
}`
};

// =============================================================================
// MAIN CLASS
// =============================================================================

export class DataExtractionEngine {
  
  /**
   * Process a user's conversational response and extract structured data
   */
  static async processUserResponse({
    userInput,
    conversationHistory,
    currentStage,
    extractedData,
    userProfile
  }: ProcessUserResponseParams): Promise<ConversationProcessingResult> {
    
    try {
      // Build context for Claude API
      const context = this.buildConversationContext(
        conversationHistory,
        currentStage,
        extractedData,
        userProfile
      );
      
      // Create Claude API request
      const apiRequest = this.buildClaudeRequest(
        userInput,
        context,
        currentStage
      );
      
      // Call Claude API (stub implementation)
      const apiResponse = await this.callClaudeAPI(apiRequest);
      
      // Process the response
      const result = this.processClaudeResponse(
        apiResponse,
        currentStage,
        extractedData
      );
      
      return result;
      
    } catch (error) {
      console.error('Error processing user response:', error);
      
      // Return fallback response
      return {
        assistantResponse: error.message.includes('AI service') 
          ? "I'm having trouble connecting to the AI service right now. Your response has been saved and will be processed when the service is available. You can continue with manual entry or try again in a moment."
          : "I'm having trouble processing that response. Could you please rephrase or provide a bit more detail?",
        confidence: 0,
        validationErrors: [{
          type: error.message.includes('AI service') ? 'SERVICE_ERROR' : 'BUSINESS_LOGIC_ERROR',
          field: 'processing',
          message: error.message || 'Failed to process user input',
          severity: 'ERROR'
        }]
      };
    }
  }
  
  /**
   * Build conversation context for Claude API
   */
  private static buildConversationContext(
    history: ConversationMessage[],
    stage: ConversationState['stage'],
    extractedData: Partial<RunOfShowContent>,
    userProfile?: any
  ): string {
    
    const contextParts = [];
    
    // Add user profile context
    if (userProfile?.industry) {
      contextParts.push(`User Industry: ${userProfile.industry}`);
    }
    if (userProfile?.role) {
      contextParts.push(`User Role: ${userProfile.role}`);
    }
    
    // Add current progress context
    contextParts.push(`Current Stage: ${stage}`);
    
    if (extractedData.overview?.title) {
      contextParts.push(`Process Being Documented: ${extractedData.overview.title}`);
    }
    
    if (extractedData.workflow?.steps?.length) {
      contextParts.push(`Steps Identified So Far: ${extractedData.workflow.steps.length}`);
    }
    
    if (extractedData.stakeholders?.length) {
      contextParts.push(`Stakeholders Identified: ${extractedData.stakeholders.map(s => s.role).join(', ')}`);
    }
    
    // Add recent conversation history
    const recentMessages = history.slice(-6); // Last 6 messages for context
    if (recentMessages.length > 0) {
      contextParts.push('\nRecent Conversation:');
      recentMessages.forEach(msg => {
        if (msg.role !== 'SYSTEM') {
          contextParts.push(`${msg.role}: ${msg.content}`);
        }
      });
    }
    
    return contextParts.join('\n');
  }
  
  /**
   * Build Claude API request
   */
  private static buildClaudeRequest(
    userInput: string,
    context: string,
    stage: ConversationState['stage']
  ): ClaudeAPIRequest {
    
    const systemPrompt = `${SYSTEM_PROMPTS[stage]}

Context:
${context}

${EXTRACTION_EXAMPLES.PROCESS_STEP}
${EXTRACTION_EXAMPLES.STAKEHOLDER}
${EXTRACTION_EXAMPLES.OBJECTIVE}

Instructions:
1. Process the user's response naturally and conversationally
2. Extract any structured data following the examples above
3. Generate a natural follow-up question to continue the conversation
4. Return your response in this JSON format:
{
  "assistantResponse": "Your conversational response and next question",
  "extractedData": { /* any structured data extracted */ },
  "confidence": 0.8,
  "nextQuestionType": "DISCOVERY|STEPS|CLARIFICATION|etc"
}`;

    return {
      messages: [{
        role: 'user',
        content: userInput
      }],
      systemPrompt,
      maxTokens: 1000,
      temperature: 0.3
    };
  }
  
  /**
   * Call Claude API with real integration
   */
  private static async callClaudeAPI(request: ClaudeAPIRequest): Promise<ClaudeAPIResponse> {
    try {
      // Call the actual Claude API endpoint
      const response = await fetch('/api/ai/process-discovery', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: request.messages,
          systemPrompt: request.systemPrompt,
          maxTokens: request.maxTokens,
          temperature: request.temperature
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        
        // Check if this is an explicit error response
        if (errorData.error) {
          console.error('Claude API error:', errorData.message);
          
          // For development/demo mode, use mock response
          if (process.env.NODE_ENV === 'development' && errorData.code === 401) {
            console.warn('API key invalid, using mock response in development');
            return this.getMockResponse(request);
          }
          
          // In production, throw error to surface to user
          throw new Error(errorData.message || 'AI service temporarily unavailable');
        }
        
        // Network or other errors
        throw new Error(`AI service error: ${response.statusText}`);
      }

      const data = await response.json();
      
      // Validate response structure
      if (!data.content) {
        console.error('Invalid API response structure:', data);
        throw new Error('Invalid response from AI service');
      }
      
      return {
        content: data.content,
        confidence: data.confidence || 0.8,
        nextQuestionType: data.nextQuestionType || 'STEPS'
      };
    } catch (error: any) {
      console.error('Error calling Claude API:', error.message);
      
      // Only use mock in development for specific errors
      if (process.env.NODE_ENV === 'development' && 
          (error.message.includes('API key') || error.message.includes('fetch'))) {
        console.warn('Using mock response in development due to:', error.message);
        return this.getMockResponse(request);
      }
      
      // In production, propagate the error
      throw error;
    }
  }

  /**
   * Mock response fallback for development/testing
   */
  private static getMockResponse(request: ClaudeAPIRequest): ClaudeAPIResponse {
    const userInput = request.messages[0].content.toLowerCase();
    
    // Mock response based on input patterns
    if (userInput.includes('research') && userInput.includes('report')) {
      return {
        content: JSON.stringify({
          assistantResponse: "Got it! So you're documenting how to turn field research into impact reports. That sounds like a valuable process. Tell me, who typically initiates this process? Is it when a client requests a report, or do you create them on a regular schedule?",
          extractedData: {
            overview: {
              title: "Field Research to Impact Report Process",
              description: "Process for converting field research data into client-ready impact reports",
              objective: "Deliver comprehensive impact reports based on field research findings"
            }
          },
          confidence: 0.85,
          nextQuestionType: "STAKEHOLDER"
        }),
        confidence: 0.85,
        nextQuestionType: 'STAKEHOLDER'
      };
    }
    
    // Default response for step discovery
    return {
      content: JSON.stringify({
        assistantResponse: "That's helpful information. Can you walk me through what happens next in this process? What's the first major step that takes place?",
        extractedData: {},
        confidence: 0.7,
        nextQuestionType: "STEPS"
      }),
      confidence: 0.7,
      nextQuestionType: 'STEPS'
    };
  }
  
  /**
   * Process Claude API response
   */
  private static processClaudeResponse(
    response: ClaudeAPIResponse,
    currentStage: ConversationState['stage'],
    existingData: Partial<RunOfShowContent>
  ): ConversationProcessingResult {
    
    try {
      const parsed = JSON.parse(response.content);
      
      // Merge extracted data with existing data
      const mergedData = this.mergeExtractedData(existingData, parsed.extractedData || {});
      
      // Generate confirmations if needed
      const confirmations = this.generateConfirmations(parsed.extractedData || {});
      
      // Determine next stage
      const nextStage = this.determineNextStage(currentStage, mergedData);
      
      return {
        assistantResponse: parsed.assistantResponse,
        extractedData: mergedData,
        confirmations,
        nextStage,
        confidence: parsed.confidence || response.confidence,
        optimizationSuggestions: [] // TODO: Add QUEUE integration
      };
      
    } catch (error) {
      console.error('Error parsing Claude response:', error);
      
      return {
        assistantResponse: response.content,
        confidence: response.confidence,
        extractedData: existingData
      };
    }
  }
  
  /**
   * Merge newly extracted data with existing data
   */
  private static mergeExtractedData(
    existing: Partial<RunOfShowContent>, 
    extracted: any
  ): Partial<RunOfShowContent> {
    
    const merged = { ...existing };
    
    // Merge overview data
    if (extracted.overview) {
      merged.overview = { ...existing.overview, ...extracted.overview };
    }
    
    // Merge stakeholders
    if (extracted.stakeholder) {
      merged.stakeholders = merged.stakeholders || [];
      const existingStakeholder = merged.stakeholders.find(s => s.role === extracted.stakeholder.role);
      
      if (existingStakeholder) {
        Object.assign(existingStakeholder, extracted.stakeholder);
      } else {
        merged.stakeholders.push(extracted.stakeholder);
      }
    }
    
    // Merge workflow steps
    if (extracted.step) {
      merged.workflow = merged.workflow || { steps: [], connections: [] };
      const stepWithId = {
        ...extracted.step,
        id: `step-${merged.workflow.steps.length + 1}`,
        position: { x: 100, y: 50 + (merged.workflow.steps.length * 100) }
      };
      merged.workflow.steps.push(stepWithId);
    }
    
    return merged;
  }
  
  /**
   * Generate data confirmations for user validation
   */
  private static generateConfirmations(extractedData: any): DataConfirmation[] {
    const confirmations: DataConfirmation[] = [];
    
    if (extractedData.step) {
      confirmations.push({
        id: `confirm-step-${Date.now()}`,
        type: 'STEP',
        extractedData: extractedData.step,
        confidence: 0.8,
        requiresUserValidation: true,
        description: `I understood this as: "${extractedData.step.title}" - ${extractedData.step.description}. Is this correct?`
      });
    }
    
    if (extractedData.stakeholder) {
      confirmations.push({
        id: `confirm-stakeholder-${Date.now()}`,
        type: 'STAKEHOLDER',
        extractedData: extractedData.stakeholder,
        confidence: 0.8,
        requiresUserValidation: true,
        description: `I identified "${extractedData.stakeholder.role}" as a key stakeholder. Is this right?`
      });
    }
    
    return confirmations;
  }
  
  /**
   * Determine next conversation stage based on progress
   */
  private static determineNextStage(
    currentStage: ConversationState['stage'],
    extractedData: Partial<RunOfShowContent>
  ): ConversationState['stage'] | undefined {
    
    const hasBasicInfo = extractedData.overview?.title && extractedData.overview?.objective;
    const hasSteps = (extractedData.workflow?.steps?.length || 0) >= 3;
    const hasStakeholders = (extractedData.stakeholders?.length || 0) >= 2;
    
    switch (currentStage) {
      case 'DISCOVERY':
        if (hasBasicInfo) return 'STEPS';
        break;
        
      case 'STEPS':
        if (hasSteps) return 'DETAILS';
        break;
        
      case 'DETAILS':
        if (hasBasicInfo && hasSteps && hasStakeholders) return 'VALIDATION';
        break;
        
      case 'VALIDATION':
        // User manually completes from validation
        break;
    }
    
    return undefined; // Stay in current stage
  }
}