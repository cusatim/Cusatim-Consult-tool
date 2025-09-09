# Run of Show Conversational Builder - Implementation Plan

## Current State Analysis (75% Complete)

### Completed Components
- ✅ RunOfShowBuilder.tsx - Main builder component with workflow stages
- ✅ RunOfShowCreateClient.tsx - Client wrapper for creation flow
- ✅ RunOfShowDocument.tsx - Document display component
- ✅ Database schema with RunOfShowExperience model
- ✅ Type definitions and interfaces
- ✅ Frontend workflow navigation structure

### Critical Gaps Identified
1. **Missing Document Persistence** - No backend API for saving/loading documents
2. **Mock Data Only** - RunOfShowList shows hardcoded examples
3. **No Real Claude Integration** - Missing conversational AI implementation
4. **Incomplete Viewer Flow** - RunOfShowViewerClient uses mock data
5. **No Export Functionality** - PDF generation not implemented

---

## PHASE 1: Foundation & Persistence Layer (Week 1)
**Objective:** Establish data persistence and API infrastructure for Run of Show documents

### 1.1 Database Schema Extensions
**File:** `/Users/ronjohnson/Desktop/Playbook Builder/Consulting-Doc-Tool/prisma/schema.prisma`

Add to existing schema:
```prisma
model RunOfShowDocument {
  id                String            @id @default(uuid()) @db.Uuid
  userId            String            @db.Uuid
  title             String            @db.VarChar(500)
  description       String?
  status            RunOfShowStatus   @default(DRAFT)
  complexity        ComplexityLevel   @default(BASIC)
  content           Json              // Full RunOfShowContent structure
  metadata          Json              // Version, created with, etc.
  stakeholderCount  Int               @default(0)
  stepCount         Int               @default(0)
  estimatedDuration Int?              // In minutes
  tags              String[]          @default([])
  isPublic          Boolean           @default(false)
  shareToken        String?           @unique @db.VarChar(100)
  createdAt         DateTime          @default(now())
  updatedAt         DateTime          @updatedAt
  publishedAt       DateTime?
  deletedAt         DateTime?
  
  user              User              @relation(fields: [userId], references: [id], onDelete: Cascade)
  conversations     RunOfShowConversation[]
  versions          RunOfShowVersion[]
  exports           RunOfShowExport[]
  
  @@index([userId])
  @@index([status])
  @@index([shareToken])
  @@map("run_of_show_documents")
}

model RunOfShowConversation {
  id            String            @id @default(uuid()) @db.Uuid
  documentId    String            @db.Uuid
  messages      Json              // Array of conversation messages
  context       Json              // Current builder context
  stage         String            @db.VarChar(50)
  createdAt     DateTime          @default(now())
  updatedAt     DateTime          @updatedAt
  
  document      RunOfShowDocument @relation(fields: [documentId], references: [id], onDelete: Cascade)
  
  @@index([documentId])
  @@map("run_of_show_conversations")
}

model RunOfShowVersion {
  id            String            @id @default(uuid()) @db.Uuid
  documentId    String            @db.Uuid
  version       Int
  content       Json
  changes       String?
  createdAt     DateTime          @default(now())
  
  document      RunOfShowDocument @relation(fields: [documentId], references: [id], onDelete: Cascade)
  
  @@unique([documentId, version])
  @@map("run_of_show_versions")
}

model RunOfShowExport {
  id            String            @id @default(uuid()) @db.Uuid
  documentId    String            @db.Uuid
  format        ExportFormat      @default(PDF)
  url           String?
  status        ExportStatus      @default(PENDING)
  createdAt     DateTime          @default(now())
  completedAt   DateTime?
  
  document      RunOfShowDocument @relation(fields: [documentId], references: [id], onDelete: Cascade)
  
  @@index([documentId])
  @@map("run_of_show_exports")
}

enum RunOfShowStatus {
  DRAFT
  IN_PROGRESS
  COMPLETED
  PUBLISHED
  ARCHIVED
}

enum ComplexityLevel {
  BASIC
  INTERMEDIATE
  ADVANCED
  STRATEGIC
}

enum ExportFormat {
  PDF
  DOCX
  HTML
  MARKDOWN
}

enum ExportStatus {
  PENDING
  PROCESSING
  COMPLETED
  FAILED
}
```

### 1.2 API Endpoints Implementation

#### Create Document API
**File:** `/Users/ronjohnson/Desktop/Playbook Builder/Consulting-Doc-Tool/app/api/run-of-show/create/route.ts`
```typescript
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import prisma from '@/lib/prisma'
import { z } from 'zod'

const createSchema = z.object({
  title: z.string().min(1).max(500),
  description: z.string().optional(),
  content: z.object({
    metadata: z.any(),
    overview: z.any(),
    stakeholders: z.array(z.any()),
    workflow: z.any(),
    timeline: z.any(),
    quality: z.any(),
    resources: z.any(),
    troubleshooting: z.any()
  })
})

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json()
  const validation = createSchema.safeParse(body)
  
  if (!validation.success) {
    return NextResponse.json({ error: validation.error }, { status: 400 })
  }

  const document = await prisma.runOfShowDocument.create({
    data: {
      userId: session.user.id,
      title: validation.data.title,
      description: validation.data.description,
      content: validation.data.content,
      metadata: {
        version: '1.0.0',
        createdWith: 'CONVERSATIONAL_BUILDER'
      },
      stakeholderCount: validation.data.content.stakeholders.length,
      stepCount: validation.data.content.workflow.steps.length,
      estimatedDuration: validation.data.content.timeline.totalDuration
    }
  })

  return NextResponse.json({ document })
}
```

#### List Documents API
**File:** `/Users/ronjohnson/Desktop/Playbook Builder/Consulting-Doc-Tool/app/api/run-of-show/list/route.ts`
```typescript
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const documents = await prisma.runOfShowDocument.findMany({
    where: {
      userId: session.user.id,
      deletedAt: null
    },
    orderBy: {
      updatedAt: 'desc'
    },
    select: {
      id: true,
      title: true,
      description: true,
      status: true,
      complexity: true,
      stakeholderCount: true,
      stepCount: true,
      estimatedDuration: true,
      createdAt: true,
      updatedAt: true
    }
  })

  return NextResponse.json({ documents })
}
```

#### Get Document API
**File:** `/Users/ronjohnson/Desktop/Playbook Builder/Consulting-Doc-Tool/app/api/run-of-show/[id]/route.ts`
```typescript
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const document = await prisma.runOfShowDocument.findFirst({
    where: {
      id: params.id,
      OR: [
        { userId: session.user.id },
        { isPublic: true },
        { shareToken: params.id }
      ]
    },
    include: {
      user: {
        select: {
          name: true,
          email: true
        }
      }
    }
  })

  if (!document) {
    return NextResponse.json({ error: 'Document not found' }, { status: 404 })
  }

  return NextResponse.json({ document })
}
```

### 1.3 Update Frontend Components

#### Update RunOfShowList to use real API
**File:** `/Users/ronjohnson/Desktop/Playbook Builder/Consulting-Doc-Tool/features/run-of-show/components/library/RunOfShowList.tsx`
- Replace mock data with actual API call
- Add error handling and loading states
- Implement delete functionality

#### Update RunOfShowViewerClient
**File:** `/Users/ronjohnson/Desktop/Playbook Builder/Consulting-Doc-Tool/app/run-of-show/[id]/RunOfShowViewerClient.tsx`
- Fetch real document from API
- Add proper error handling
- Implement save/update functionality

### 1.4 Validation Milestones - Phase 1
1. **Database Migration:** Run `npx prisma migrate dev` successfully
2. **API Testing:** Create, list, and retrieve documents via Postman/Thunder Client
3. **Frontend Integration:** Dashboard shows real documents from database
4. **CRUD Operations:** Can create, read, update, delete Run of Show documents
5. **Data Persistence:** Documents persist across sessions

---

## PHASE 2: Conversational AI Integration (Week 2)
**Objective:** Implement Claude AI conversational interface for guided document creation

### 2.1 Claude API Integration Service
**File:** `/Users/ronjohnson/Desktop/Playbook Builder/Consulting-Doc-Tool/lib/services/claude-service.ts`
```typescript
import Anthropic from '@anthropic-ai/sdk'

export class ClaudeService {
  private client: Anthropic
  
  constructor() {
    this.client = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY
    })
  }

  async generateRunOfShowContent(
    stage: string,
    context: any,
    userInput: string
  ): Promise<any> {
    const prompts = {
      stakeholders: this.getStakeholderPrompt(context, userInput),
      workflow: this.getWorkflowPrompt(context, userInput),
      timeline: this.getTimelinePrompt(context, userInput),
      quality: this.getQualityPrompt(context, userInput)
    }

    const response = await this.client.messages.create({
      model: 'claude-3-sonnet-20241022',
      messages: [{
        role: 'user',
        content: prompts[stage]
      }],
      max_tokens: 2000
    })

    return this.parseResponse(stage, response.content)
  }

  private getStakeholderPrompt(context: any, input: string): string {
    return `Based on this Run of Show about "${context.title}":
    ${input}
    
    Generate a list of key stakeholders with:
    - Name/Role
    - Department
    - Responsibilities
    - Contact approach
    
    Format as JSON array.`
  }
  
  // Additional prompt methods...
}
```

### 2.2 Conversational Builder Component
**File:** `/Users/ronjohnson/Desktop/Playbook Builder/Consulting-Doc-Tool/features/run-of-show/components/ConversationalBuilder.tsx`
```typescript
export function ConversationalBuilder({
  stage,
  context,
  onUpdate,
  onNext
}: ConversationalBuilderProps) {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)

  const handleSend = async () => {
    setIsProcessing(true)
    
    // Add user message
    const userMessage = { role: 'user', content: input }
    setMessages([...messages, userMessage])
    
    // Call Claude API
    const response = await fetch('/api/run-of-show/ai/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        stage,
        context,
        message: input
      })
    })
    
    const data = await response.json()
    
    // Update context with generated content
    onUpdate(data.content)
    
    // Add AI response
    setMessages([...messages, userMessage, {
      role: 'assistant',
      content: data.message
    }])
    
    setIsProcessing(false)
    setInput('')
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto p-4">
        {messages.map((msg, i) => (
          <ChatMessage key={i} {...msg} />
        ))}
      </div>
      <div className="border-t p-4">
        <div className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Describe your process..."
            className="flex-1"
            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
          />
          <Button onClick={handleSend} disabled={isProcessing}>
            Send
          </Button>
        </div>
      </div>
    </div>
  )
}
```

### 2.3 AI Generation API Endpoint
**File:** `/Users/ronjohnson/Desktop/Playbook Builder/Consulting-Doc-Tool/app/api/run-of-show/ai/generate/route.ts`
```typescript
import { ClaudeService } from '@/lib/services/claude-service'

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { stage, context, message } = await request.json()
  
  const claude = new ClaudeService()
  const content = await claude.generateRunOfShowContent(
    stage,
    context,
    message
  )

  // Save conversation to database
  await prisma.runOfShowConversation.upsert({
    where: { documentId: context.documentId },
    update: {
      messages: {
        push: [
          { role: 'user', content: message },
          { role: 'assistant', content: content.message }
        ]
      },
      context,
      stage
    },
    create: {
      documentId: context.documentId,
      messages: [
        { role: 'user', content: message },
        { role: 'assistant', content: content.message }
      ],
      context,
      stage
    }
  })

  return NextResponse.json({
    content: content.data,
    message: content.message
  })
}
```

### 2.4 Integration with Builder Stages
Update each stage component to include conversational option:
- StakeholderMapper.tsx
- WorkflowCanvas.tsx
- ProcessTimeline.tsx
- QualityManager.tsx

### 2.5 Validation Milestones - Phase 2
1. **Claude API Connected:** Successfully call Claude API with test prompts
2. **Conversation Flow:** Can have multi-turn conversations about process
3. **Content Generation:** AI generates valid stakeholders, steps, timeline
4. **Context Preservation:** Conversation maintains context across stages
5. **Error Handling:** Graceful fallback when API fails

---

## PHASE 3: Export & Polish (Week 3)
**Objective:** Complete export functionality and polish user experience

### 3.1 PDF Export Service
**File:** `/Users/ronjohnson/Desktop/Playbook Builder/Consulting-Doc-Tool/lib/services/pdf-export-service.ts`
```typescript
import { jsPDF } from 'jspdf'
import html2canvas from 'html2canvas'

export class PDFExportService {
  async exportRunOfShow(content: RunOfShowContent): Promise<Blob> {
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    })

    // Title Page
    pdf.setFontSize(24)
    pdf.text(content.overview.title, 20, 30)
    
    pdf.setFontSize(12)
    pdf.text(content.overview.description, 20, 50, {
      maxWidth: 170
    })

    // Stakeholders Section
    pdf.addPage()
    pdf.setFontSize(18)
    pdf.text('Stakeholders', 20, 20)
    
    let y = 35
    content.stakeholders.forEach(stakeholder => {
      pdf.setFontSize(14)
      pdf.text(stakeholder.name, 20, y)
      pdf.setFontSize(10)
      pdf.text(stakeholder.role, 20, y + 5)
      y += 15
    })

    // Workflow Section
    pdf.addPage()
    pdf.setFontSize(18)
    pdf.text('Process Workflow', 20, 20)
    
    // Generate workflow diagram
    const workflowCanvas = await this.generateWorkflowDiagram(content.workflow)
    pdf.addImage(workflowCanvas, 'PNG', 20, 35, 170, 100)

    // Timeline Section
    pdf.addPage()
    pdf.setFontSize(18)
    pdf.text('Timeline', 20, 20)
    
    // Add timeline visualization
    
    return pdf.output('blob')
  }

  private async generateWorkflowDiagram(workflow: any): Promise<string> {
    // Create canvas representation of workflow
    // Return base64 image
  }
}
```

### 3.2 Export API Endpoint
**File:** `/Users/ronjohnson/Desktop/Playbook Builder/Consulting-Doc-Tool/app/api/run-of-show/[id]/export/route.ts`
```typescript
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const { format = 'PDF' } = await request.json()
  
  // Get document
  const document = await prisma.runOfShowDocument.findUnique({
    where: { id: params.id }
  })

  if (!document) {
    return NextResponse.json({ error: 'Document not found' }, { status: 404 })
  }

  // Create export record
  const exportRecord = await prisma.runOfShowExport.create({
    data: {
      documentId: params.id,
      format,
      status: 'PROCESSING'
    }
  })

  // Queue export job
  await exportQueue.add('export-run-of-show', {
    exportId: exportRecord.id,
    documentId: params.id,
    format
  })

  return NextResponse.json({ 
    exportId: exportRecord.id,
    status: 'PROCESSING'
  })
}
```

### 3.3 Share Functionality
**File:** `/Users/ronjohnson/Desktop/Playbook Builder/Consulting-Doc-Tool/app/api/run-of-show/[id]/share/route.ts`
```typescript
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const { isPublic = true } = await request.json()
  
  const shareToken = crypto.randomBytes(16).toString('hex')
  
  const document = await prisma.runOfShowDocument.update({
    where: { id: params.id },
    data: {
      isPublic,
      shareToken
    }
  })

  const shareUrl = `${process.env.NEXT_PUBLIC_APP_URL}/run-of-show/share/${shareToken}`
  
  return NextResponse.json({ shareUrl, shareToken })
}
```

### 3.4 Polish & UX Improvements

#### Auto-save Implementation
**File:** `/Users/ronjohnson/Desktop/Playbook Builder/Consulting-Doc-Tool/features/run-of-show/hooks/useAutoSave.ts`
```typescript
export function useAutoSave(
  documentId: string,
  content: RunOfShowContent,
  delay: number = 3000
) {
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle')
  
  useEffect(() => {
    const timer = setTimeout(async () => {
      setSaveState('saving')
      
      await fetch(`/api/run-of-show/${documentId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content })
      })
      
      setSaveState('saved')
      setTimeout(() => setSaveState('idle'), 2000)
    }, delay)

    return () => clearTimeout(timer)
  }, [content, documentId, delay])

  return saveState
}
```

#### Progress Tracking
**File:** `/Users/ronjohnson/Desktop/Playbook Builder/Consulting-Doc-Tool/features/run-of-show/components/ProgressTracker.tsx`
```typescript
export function ProgressTracker({ stages, currentStage }: ProgressTrackerProps) {
  const progress = calculateProgress(stages, currentStage)
  
  return (
    <div className="fixed bottom-4 right-4 bg-white rounded-lg shadow-lg p-4">
      <div className="text-sm text-gray-600 mb-2">
        Document Progress
      </div>
      <div className="flex items-center gap-2">
        <Progress value={progress} className="w-32" />
        <span className="text-sm font-medium">{progress}%</span>
      </div>
      <div className="mt-2 text-xs text-gray-500">
        {getEstimatedTimeRemaining(stages, currentStage)} remaining
      </div>
    </div>
  )
}
```

### 3.5 Validation Milestones - Phase 3
1. **PDF Export:** Successfully generate and download PDF documents
2. **Share Links:** Generate and access public share links
3. **Auto-save:** Changes automatically saved every 3 seconds
4. **Progress Tracking:** Visual progress indicator updates correctly
5. **Error Recovery:** Graceful handling of export/share failures

---

## Integration Points

### Component Integration Map
```
Dashboard (DashboardClient.tsx)
├── RunOfShowList.tsx
│   └── Fetches from /api/run-of-show/list
│
├── Create Button → /run-of-show/create
│   └── RunOfShowCreateClient.tsx
│       └── RunOfShowBuilder.tsx
│           ├── ConversationalBuilder.tsx (NEW)
│           ├── StakeholderMapper.tsx
│           ├── WorkflowCanvas.tsx
│           ├── ProcessTimeline.tsx
│           └── QualityManager.tsx
│
└── View Document → /run-of-show/[id]
    └── RunOfShowViewerClient.tsx
        └── RunOfShowDocument.tsx
            ├── Export Manager
            └── Share Manager
```

### API Integration Flow
```
Frontend Action → API Endpoint → Service Layer → Database
                                      ↓
                              External Services
                              ├── Claude API
                              ├── PDF Generator
                              └── Email Service
```

---

## Testing Strategy

### Phase 1 Tests
1. Database CRUD operations
2. API endpoint responses
3. Authentication/authorization
4. Data validation

### Phase 2 Tests
1. Claude API integration
2. Conversation context management
3. Content generation quality
4. Error handling

### Phase 3 Tests
1. PDF generation
2. Share link access
3. Auto-save functionality
4. Export queue processing

---

## Success Metrics

### Technical Metrics
- API response time < 500ms
- Auto-save success rate > 99%
- PDF generation < 10 seconds
- Zero data loss incidents

### User Experience Metrics
- Time to complete first Run of Show < 15 minutes
- Conversation satisfaction score > 4.5/5
- Export success rate > 95%
- Share link access rate > 80%

---

## Risk Mitigation

### Identified Risks
1. **Claude API Rate Limits**
   - Solution: Implement caching and rate limiting
   - Fallback: Queue requests and retry

2. **Large Document Performance**
   - Solution: Pagination and lazy loading
   - Optimization: Database indexing

3. **PDF Generation Memory**
   - Solution: Stream processing
   - Alternative: Background job queue

4. **Data Loss**
   - Solution: Auto-save every 3 seconds
   - Backup: Version history

---

## Timeline Summary

**Week 1 (Phase 1):** Database, APIs, Basic CRUD
- Days 1-2: Database schema and migration
- Days 3-4: API endpoints
- Day 5: Frontend integration

**Week 2 (Phase 2):** AI Integration
- Days 1-2: Claude service setup
- Days 3-4: Conversational components
- Day 5: Testing and refinement

**Week 3 (Phase 3):** Export & Polish
- Days 1-2: PDF export
- Day 3: Share functionality
- Days 4-5: Polish and testing

**Total Estimated Time:** 15 working days

---

## Next Immediate Steps

1. Run database migration with new schema
2. Create API endpoints for CRUD operations
3. Update RunOfShowList to use real API
4. Test end-to-end document creation flow
5. Begin Claude API integration

This plan provides a clear path from 75% to 100% completion with specific technical implementation details, validation milestones, and integration points.