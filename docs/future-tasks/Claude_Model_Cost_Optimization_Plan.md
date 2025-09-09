# Claude Model Cost Optimization Implementation Plan

## Executive Summary
Implementing cheaper Claude models and intelligent model selection could save up to **95% on AI costs** by using Claude Haiku ($0.25 input/$1.25 output per million tokens) instead of Claude Sonnet ($3 input/$15 output) for appropriate tasks.

## Current Cost Analysis
**Current Usage**: Claude 3.5 Sonnet generating 1000+ tokens per section × 8 sections = ~8,000-10,000 tokens per playbook
**Estimated Cost Per Playbook**: $0.12-0.20 with Sonnet vs $0.008-0.015 with Haiku (~95% savings potential)

## Claude Model Pricing (2024-2025)

### Current Anthropic Pricing (Per Million Tokens)

#### Claude 4 Models (Released 2025)
- **Claude Opus 4**: $15 input / $75 output per million tokens
- **Claude Sonnet 4**: $3 input / $15 output per million tokens

#### Claude 3.5 Models  
- **Claude 3.5 Sonnet**: $3 input / $15 output per million tokens

#### Claude 3 Models (Legacy)
- **Claude 3 Haiku**: $0.25 input / $1.25 output per million tokens ⭐ **CHEAPEST OPTION**
- **Claude 3 Sonnet**: Pricing varies by usage tier
- **Claude 3 Opus**: $15 input / $75 output per million tokens

### Cost-Saving Features Available
- **Prompt Caching**: Up to 90% cost savings with prompt caching
- **Batch Processing**: 50% discount on both input and output tokens

## Implementation Strategy

### Phase 1: Immediate Cost Reduction (Quick Wins)
1. **Switch Testing Environment to Haiku**
   - Update `CLAUDE_MODEL` environment variable to `claude-3-haiku-20240307`
   - Test playbook generation quality with Haiku model
   - Maintain Sonnet as fallback for complex sections

2. **Implement Task-Based Model Selection Service**
   - Create `ModelSelectionService` that routes requests based on complexity
   - Simple tasks (Executive Summary, Implementation Timeline) → Haiku
   - Complex tasks (Risk Assessment, Strategic Recommendations) → Sonnet
   - Critical tasks (Custom Solutions) → Sonnet/Opus

### Phase 2: User Profile Learning System
1. **Enhanced User Profile Tracking**
   - Add `aiModelPreferences`, `complexityLevel`, `previousInteractions` to UserProfile schema
   - Track successful playbook generations and user satisfaction ratings
   - Store template/pattern success rates per user industry/role

2. **Adaptive Model Selection**
   - Start new users with mixed model approach (Haiku + Sonnet validation)
   - Learn user preference patterns (detailed vs concise, technical vs business-focused)
   - Gradually optimize to cheaper models based on user acceptance

### Phase 3: Advanced Optimization Features
1. **Prompt Caching Implementation** (Up to 90% cost savings)
   - Cache industry-specific prompts, user profile contexts
   - Reuse cached prompts for similar user profiles
   - Implement intelligent cache invalidation

2. **Content Quality Validation Pipeline**
   - Use Haiku to generate initial content
   - AI-powered quality assessment to determine if Sonnet revision needed
   - Only escalate to higher models when quality threshold not met

## Technical Implementation Details

### New Services to Create:
1. **`ModelSelectionService`** - Intelligent model routing based on task complexity
2. **`CostTrackingService`** - Monitor usage patterns and cost per user/organization
3. **`ContentQualityService`** - Validate output quality and determine model escalation needs
4. **`UserLearningService`** - Track user interactions and optimize model selection over time

### Database Schema Additions:
```sql
-- Add to UserProfile table
aiModelPreferences Json?
complexityPreference String? -- "concise", "detailed", "technical"
costBudgetTier String? -- "economy", "balanced", "premium"
lastModelUsed String?
avgSatisfactionScore Float?

-- New AIInteraction tracking table
CREATE TABLE ai_interactions (
  id UUID PRIMARY KEY,
  userId UUID,
  sessionId UUID,
  modelUsed String,
  taskType String,
  tokenCount Int,
  costUSD Decimal,
  qualityScore Float?,
  userSatisfactionRating Int?,
  createdAt DateTime
);
```

### Environment Configuration:
```env
# Model Selection Strategy
AI_MODEL_SELECTION_STRATEGY="adaptive" # "fixed", "cost_optimized", "adaptive"
DEFAULT_MODEL_TIER="economy" # "economy" (Haiku), "balanced" (Sonnet), "premium" (Opus)
QUALITY_THRESHOLD_MIN=7.0 # Out of 10, when to escalate to higher model
ENABLE_MODEL_LEARNING=true
ENABLE_PROMPT_CACHING=true
MAX_COST_PER_USER_MONTHLY=50.00

# Model Configuration
CLAUDE_HAIKU_MODEL="claude-3-haiku-20240307"
CLAUDE_SONNET_MODEL="claude-3-5-sonnet-20241022"
CLAUDE_OPUS_MODEL="claude-3-opus-20240229"
```

### Task Complexity Mapping:
- **Haiku Tasks (Cheap)**: Executive Summary, Timeline, Basic Lists, FAQ sections, Simple formatting
- **Sonnet Tasks (Balanced)**: Strategic Analysis, Custom Solutions, Complex Problem-Solving, Technical content
- **Opus Tasks (Premium)**: Legal/Compliance review, High-stakes strategic planning, Complex reasoning

## Cost Projections

### Current State:
- All tasks use Sonnet: ~$0.15 per playbook
- Monthly cost (1000 playbooks): ~$150

### After Optimization:
- 70% Haiku, 25% Sonnet, 5% Opus: ~$0.04 per playbook  
- Monthly cost (1000 playbooks): ~$40
- **Savings: ~$110/month (73% cost reduction)**

## Model Selection Logic Example

```typescript
interface ModelSelectionCriteria {
  taskType: 'executive_summary' | 'strategic_analysis' | 'implementation_plan' | 'risk_assessment';
  userProfile: {
    industry: string;
    complexityPreference: 'concise' | 'detailed' | 'technical';
    costTier: 'economy' | 'balanced' | 'premium';
  };
  contentLength: 'short' | 'medium' | 'long';
  previousQualityScores?: number[];
}

function selectOptimalModel(criteria: ModelSelectionCriteria): ClaudeModel {
  // Economy tier - always use cheapest unless quality issues
  if (criteria.userProfile.costTier === 'economy') {
    return shouldEscalateFromHaiku(criteria) ? 'sonnet' : 'haiku';
  }
  
  // Premium tier - prioritize quality
  if (criteria.userProfile.costTier === 'premium') {
    return criteria.taskType === 'risk_assessment' ? 'opus' : 'sonnet';
  }
  
  // Balanced tier - intelligent selection
  return getBalancedModel(criteria);
}
```

## Quality Validation System

```typescript
interface QualityMetrics {
  coherence: number;        // 1-10
  completeness: number;     // 1-10
  relevance: number;        // 1-10
  actionability: number;    // 1-10
  industrySpecificity: number; // 1-10
}

function validateContentQuality(content: string, userContext: UserProfile): QualityMetrics {
  // AI-powered content analysis
  // Return metrics to determine if escalation needed
}
```

## Implementation Priority:
1. **Week 1**: Add ModelSelectionService with basic task routing
2. **Week 2**: Switch testing to Haiku, validate quality with A/B testing
3. **Week 3**: Implement user profile learning basics and cost tracking
4. **Week 4**: Add quality validation pipeline and prompt caching

## Risk Mitigation:
- Quality validation ensures no degradation in output quality
- Gradual rollout with A/B testing comparing Haiku vs Sonnet results
- Fallback mechanisms to higher models when quality drops below threshold
- User satisfaction tracking to prevent quality issues
- Cost caps per user to prevent unexpected charges

## Success Metrics:
- **Cost Reduction**: Target 60-80% reduction in AI costs
- **Quality Maintenance**: Keep user satisfaction scores above 8/10
- **User Experience**: No increase in completion time or user complaints
- **Adaptive Learning**: Improve model selection accuracy over time

## Future Enhancements:
1. **Multi-Model Orchestration**: Use multiple models for different sections of same playbook
2. **Real-time Cost Optimization**: Adjust model selection based on current API pricing
3. **Industry-Specific Models**: Fine-tune model selection per industry vertical
4. **Custom Model Training**: Eventually train smaller, specialized models for common tasks

---

**Status**: Future Task - Ready for Implementation
**Estimated Development Time**: 3-4 weeks
**Estimated Cost Savings**: 60-80% reduction in AI operational costs
**Risk Level**: Low (with proper quality validation)