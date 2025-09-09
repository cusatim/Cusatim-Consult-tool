# Playbook Builder: Your Strategic Thinking Operating System

**Transform your organization from consultant-dependent to strategically self-sufficient through AI-powered documentation that teaches first-principles thinking.**

[![Journey Stage](https://img.shields.io/badge/Journey%20Stage-2%20Building-yellow?style=for-the-badge)](docs/active/User_Journey_Mapping.md)
[![Vision Document](https://img.shields.io/badge/Vision-Active%20Docs-blue?style=for-the-badge)](docs/active/Product_Vision_Document.md)
[![Live Platform](https://img.shields.io/badge/Try%20It-Live%20Demo-green?style=for-the-badge)](https://playbook-builder-am9ou9as8-jgswitzer.vercel.app)

---

## The Vision: Strategic Intelligence for Every Organization

**We're not building another documentation tool.** We're creating the platform where organizations develop strategic thinking capabilities, solve complex problems with ABCQ methodology, and turn tribal knowledge into competitive advantage.

Imagine if your team could:
- Create strategic documents in 8 minutes that consultants charge $5K for
- Solve problems using the same frameworks that top-tier consultants use
- Build a living knowledge system that gets smarter with every interaction
- Transform from "we need a consultant" to "we got this" in 90 days

**That's what we're building. And we're doing it transparently, one user journey stage at a time.**

---

## What We're Actually Building (Not Marketing BS)

### The Three-Tool Transformation Journey

#### 🧬 **Tool 1: Company DNA Builder**
*"Tell us who you are so we can give you strategic tools that actually work for your unique context"*

**Current Stage**: ✅ MVP Complete | Profile Management Enhancement Next
- Intelligent organizational profiling through conversational onboarding
- Creates personalized experiences across all tools based on your DNA
- No generic templates—everything adapts to your industry, culture, and readiness

[→ See Implementation Details](docs/active/User_Journey_Mapping.md#stage-1-discovery--trust--dna-building--mvp-complete)

#### 📋 **Tool 2: Strategy Toolkit (Featuring Run of Show Builder)**
*"All your strategic documents in one intelligent system that makes complex business thinking accessible"*

**Current Stage**: 🚧 Stage 2 Foundation Complete | Implementation Underway
- **Run of Show**: Process workflows that combine SOPs with strategic context
- **Playbooks**: Strategic frameworks and methodologies
- **Policies**: Company rules that actually make sense

**The Revolution**: Create comprehensive Run of Show documents through natural conversation with AI, not forms. Watch your workflow build visually as you talk.

[→ See Run of Show Implementation](docs/active/Stage_2_RunOfShow_Builder_Implementation.md)

#### 🔧 **Tool 3: Problem Solver (Queue)**
*"Your strategic thinking partner who helps optimize existing strategies using ABCQ methodology + first principles + transparent research"*

**Current Stage**: 📅 Stage 3 Planned | Foundation Ready

Our formula: `((Input Problem × (First Principle Thinking + Multiple Perspectives)) / (Love + Fun)) × ABCQ Problem Solving = 🤯🧘`

- A-Level: Obvious solutions
- B-Level: Better approaches
- C-Level: Creative breakthroughs
- Q-Level: Quantum leaps

[→ See Problem Solving Design](docs/active/Stage_3_Problem_Solving_Implementation.md)

---

## The User Journey: From Chaos to Strategic Mastery

We're building features in the order users actually need them. Here's the journey:

```
🎯 Stage 1: Discovery + DNA    →    🎬 Stage 2: First Run of Show    →    🔧 Stage 3: Problem Solving    →    💪 Stage 4: Mastery
    (MVP COMPLETE)                      (ACTIVE DEVELOPMENT)                   (FOUNDATION READY)                  (VISION)
```

### Your Journey Through the Platform

**Stage 1: Trust Building (2 minutes)** ✅
- Create account, complete conversational onboarding
- Platform learns your company DNA
- Get personalized recommendations

**Stage 2: First Value Creation (8 minutes)** 🚧
- Foundation built with comprehensive data models and UI framework
- Interactive workflow creation components in development
- Conversational AI creation flow currently in implementation

**Stage 3: Strategic Optimization (ongoing)** 📅
- Queue analyzes your documents
- Provides ABCQ optimization suggestions
- Teaches you strategic thinking frameworks

**Stage 4: Platform Mastery (30+ days)** 🔮
- Create multiple document types
- Collaborate with your team
- Become your own strategic consultant

[→ Full Journey Mapping Document](docs/active/User_Journey_Mapping.md)

---

## For Contributors: Help Us Build This Vision

### We Need Different Types of Contributors

#### 🎨 **Product & Design Contributors**
- Help design conversational UI patterns for Run of Show creation
- Create intuitive visualizations for complex workflows
- Design the Queue personality and interaction patterns
- **Start Here**: [Product Vision Document](docs/active/Product_Vision_Document.md)

#### 💻 **Engineering Contributors**
- Implement conversational workflow builder with Claude AI
- Build real-time visual process mapping with ReactFlow
- Create the ABCQ problem-solving engine
- **Start Here**: [Stage 2 Implementation Plan](docs/active/Stage_2_RunOfShow_Builder_Implementation.md)

#### 📚 **Content & Strategy Contributors**
- Develop industry-specific templates and frameworks
- Create strategic thinking educational content
- Build the research database for Queue
- **Start Here**: [ABCQ Methodology Framework](docs/frameworks)

#### 🧪 **Testing & Feedback Contributors**
- Test the conversational creation experience
- Provide feedback on AI-generated content quality
- Validate strategic frameworks in real scenarios
- **Try It Now**: [Live Platform](https://playbook-builder-am9ou9as8-jgswitzer.vercel.app)

---

## Current Development Reality (Transparency First)

### What's Working Now ✅
- **Authentication & Onboarding**: 3-phase DNA collection operational
- **Database**: Enterprise-grade schema with 85% features ready
- **AI Integration**: Claude API connected and operational
- **Deployment**: Live on Vercel with monitoring

### What We're Building Next 🚧
- **Stage 1**: Profile Management & Team Invitations (completion phase)
- **Stage 2**: Interactive Run of Show creation with real-time visualization (primary focus)
- **Stage 3**: Queue Problem Solver AI integration (foundation ready)

### What's Honestly Not Ready Yet 📅
- Real-time collaboration (database ready, UI not built)
- Advanced analytics (tracking ready, dashboards not built)
- Mobile experience (responsive works, native app future)
- White-label enterprise (architecture ready, features not exposed)

[→ See Technical Priorities](docs/active/Technical_Implementation_Priorities.md)

---

## Technical Foundation

### Architecture That Scales
```typescript
// Journey-based architecture on enterprise foundation
app/                    // Next.js 15 App Router
features/              // Feature modules (85% complete)
journeys/              // NEW: User journey orchestration
├── onboarding/        // DNA Builder flow ✅
├── creation/          // Run of Show builder 🚧
└── optimization/      // Queue workflows 📅
```

### Tech Stack
- **Frontend**: Next.js 15, TypeScript, Tailwind CSS v4
- **Backend**: Prisma, PostgreSQL (Neon), NextAuth
- **AI**: Claude API with transparent prompt engineering
- **Deployment**: Vercel with edge optimization

### Development Philosophy
- **Journey-First**: Build what users need when they need it
- **Progressive Disclosure**: Complexity revealed gradually
- **Transparent AI**: Always show sources and reasoning
- **Living Documents**: Documentation that evolves with use

---

## Quick Start for Developers

### Setup (5 minutes)
```bash
# Clone and setup
git clone https://github.com/ronjon760/Consulting-Doc-Tool.git
cd Consulting-Doc-Tool
npm install --force

# Configure environment (minimum required for local development)
cp .env.production.template .env.local
# Edit .env.local - you only need these for local development:
# - DATABASE_URL (get a free PostgreSQL from Neon.tech or Railway)
# - ANTHROPIC_API_KEY (get from console.anthropic.com)
# - NEXTAUTH_SECRET (generate with: openssl rand -base64 32)
# - NEXTAUTH_URL="http://localhost:3000"

# Initialize database
npx prisma generate
npx prisma db push

# Start development
npm run dev
```

### Key Development Commands
```bash
npm run dev          # Start development server
npm run build        # Production build (includes prisma generate)
npm run test         # Run tests
npm run lint         # Run linter
npx prisma db push   # Update database schema
npx prisma studio    # Visual database browser
```

### Troubleshooting Setup
**Common Issues:**
- **Database connection fails**: Ensure your `DATABASE_URL` is correct and the database exists
- **Auth errors**: Make sure `NEXTAUTH_SECRET` is set and `NEXTAUTH_URL` matches your dev server
- **AI features not working**: Verify your `ANTHROPIC_API_KEY` is valid
- **Build fails**: Try `npm install --force` then `npx prisma generate`

### Git Workflow & Contributing
- **Active Branch**: `ron-branch` (current development)
- **Feature Workflow**: 
  1. Create feature branch from `ron-branch`: `git checkout -b feature/your-feature-name ron-branch`
  2. Make your changes and commit with clear messages
  3. Push feature branch and create PR to `ron-branch`
  4. After review, merge to `ron-branch`
- **Production**: Stable releases deploy from `main`
- **Commit Style**: Use conventional commits (feat:, fix:, docs:, etc.)

---

## Success Metrics We're Building Toward

### User Journey Metrics
- **Trust Building** (2 min): 85% click "Let's build this"
- **First Value** (8 min): 75% complete first Run of Show
- **Return Engagement**: 60% return within 7 days
- **Power User Activation**: 40% create 3+ documents in 30 days

### Platform Impact Goals
- **Time Savings**: 20+ hours saved per strategic initiative
- **Cost Avoidance**: $50k+ saved vs. traditional consulting
- **Strategic Development**: 60% report improved strategic thinking after 90 days
- **Consultant Independence**: 70% reduced dependency on external consultants

[→ Full Success Metrics](docs/active/Product_Vision_Document.md#success-metrics)

---

## The Journey Ahead

### Phase 1: Foundation (Current) 🏗️
Building the core journey from DNA to first Run of Show creation

### Phase 2: Intelligence (Q1 2025) 🧠
Queue problem-solving and strategic optimization

### Phase 3: Collaboration (Q2 2025) 👥
Team features and real-time document collaboration

### Phase 4: Ecosystem (Q3 2025) 🌍
API, integrations, and partner enablement

---

## Join Us in Building the Future of Strategic Thinking

This isn't just another SaaS product. We're building the platform that transforms organizations from document collectors into strategic thinking machines. Every feature we build teaches users to think better, solve problems more creatively, and become self-sufficient.

### Ways to Contribute
1. **Try the Platform**: [Live Demo](https://playbook-builder-am9ou9as8-jgswitzer.vercel.app) - Your feedback shapes our direction
2. **Review the Vision**: [Product Vision Document](docs/active/Product_Vision_Document.md) - Understand where we're going
3. **Pick a Stage**: Choose from Stage 2 (Run of Show) or Stage 3 (Queue) development
4. **Submit PRs**: Follow git workflow above - feature branches from `ron-branch`
5. **Share Ideas**: Open issues for enhancements

### Core Team Philosophy
- **User Impact Over Feature Count**: Every line of code must deliver user value
- **Journey Over Features**: Build in the order users need, not what's technically interesting
- **Transparency Over Hype**: Show real progress, acknowledge what's not ready
- **Teaching Over Telling**: Help users become strategic thinkers, not dependent users

---

## Resources & Documentation

### Essential Reading
- 📋 [Product Vision Document](docs/active/Product_Vision_Document.md) - Complete vision and strategy
- 🗺️ [User Journey Mapping](docs/active/User_Journey_Mapping.md) - Development roadmap by user stage
- 🚀 [Stage 2 Implementation](docs/active/Stage_2_RunOfShow_Builder_Implementation.md) - Current development focus
- 📚 [Master Document Index](docs/MASTER_DOCUMENT_INDEX.md) - All documentation

### Development Guides
- [Project Rules Reference](docs/development/PROJECT_RULES_REFERENCE.md) - Coding standards
- [Claude AI Instructions](docs/development/CLAUDE.md) - AI configuration
- [Deployment Guide](docs/setup/DEPLOYMENT.md) - Production deployment

---

## Contact & Support

- **GitHub Issues**: [Report bugs or request features](https://github.com/ronjon760/Consulting-Doc-Tool/issues)
- **Discussions**: [Join the conversation](https://github.com/ronjon760/Consulting-Doc-Tool/discussions)
- **Live Platform**: [Try it yourself](https://playbook-builder-am9ou9as8-jgswitzer.vercel.app)

---

**Remember**: We're not just building software. We're building the platform that makes strategic thinking accessible to every organization. The best consultants teach you to fish—we're building the entire fishing academy.

*"The best documentation is the documentation that actually gets used. The best platform is one that makes you better at thinking."*

---

Built with transparency and first-principles thinking in California 🌉

**Last Updated**: January 2025 | **Current Stage**: 2 - Run of Show Builder Implementation