# Playbook Builder: File Types & Project Structure Guide
*A Non-Technical Developer's Guide to Understanding Your Project*

## 🎯 Quick Overview

Your Playbook Builder project is a **Next.js web application** built with **TypeScript**. Think of it like a well-organized digital workspace where different types of files have specific jobs, just like different tools in a workshop.

---

## 📁 Main Project Structure

```
Playbook Builder/
├── 📂 app/                    # Main application pages & API routes
├── 📂 components/             # Reusable UI building blocks  
├── 📂 features/              # Business logic (playbook creation, etc.)
├── 📂 lib/                   # Core utilities (database, auth, AI)
├── 📂 prisma/                # Database structure & management
├── 📂 public/                # Static files (images, icons)
├── 📂 __tests__/             # All your test files (now organized!)
├── 📂 docs/                  # Documentation & guides
├── 📂 scripts/               # Helper scripts & utilities
├── 📄 package.json           # Project dependencies & settings
└── 📄 README.md              # Project overview
```

---

## 🔍 File Types Explained (Simple Terms)

### **TypeScript Files (.ts, .tsx)**
**What they are**: Like JavaScript but with extra safety features
**Think of them as**: Recipe cards with very detailed instructions
**Examples**: `middleware.ts`, `auth.ts`, `PlaybookCreator.tsx`
**Why important**: These contain your app's main functionality and logic

### **Configuration Files (.json, .js, .mjs)**
**What they are**: Settings files that tell your app how to behave
**Think of them as**: The control panel for your application
**Key files**:
- `package.json` - Lists all the tools your app needs
- `next.config.mjs` - How your web app should build and run
- `tsconfig.json` - TypeScript language settings

### **Database Files (.prisma, .sql)**
**What they are**: Blueprints for how your data is organized
**Think of them as**: Filing cabinet organization system
**Key files**:
- `schema.prisma` - Defines all your data tables and relationships
- Migration files - Instructions for updating your database safely

### **Style Files (.css, .scss)**
**What they are**: Make your app look good (colors, fonts, layouts)
**Think of them as**: Interior design instructions for your app
**Examples**: `globals.css`, `tailwind.config.js`

### **Documentation Files (.md)**
**What they are**: Human-readable guides and explanations
**Think of them as**: User manuals and project notes
**Examples**: `README.md`, `PRODUCTION_STATUS.md`

### **Environment Files (.env)**
**What they are**: Secret settings and passwords for your app
**Think of them as**: Private configuration that shouldn't be shared publicly
**Examples**: `.env.local`, `.env.production`

---

## 🗂️ Directory Deep Dive

### **📂 /app** (The Heart of Your Application)
```
app/
├── 📂 api/           # Backend endpoints (like mini-programs that handle requests)
├── 📂 auth/          # Login/signup pages  
├── 📂 dashboard/     # Main user dashboard
├── 📂 playbook/      # Playbook creation workflow
└── 📄 layout.tsx     # Common layout for all pages
```
**Role**: This is where users actually interact with your app

### **📂 /components** (UI Building Blocks)
```
components/
├── 📂 ui/            # Basic building blocks (buttons, forms, etc.)
├── 📂 auth/          # Authentication-related components
└── 📂 providers/     # App-wide services (Apollo, Sessions)
```
**Role**: Reusable pieces that make up your user interface

### **📂 /features** (Business Logic)
```
features/
├── 📂 playbook-creation/    # Everything about creating playbooks
├── 📂 onboarding/          # New user setup process
└── 📂 profile-management/   # User account management
```
**Role**: The core business functionality of your app

### **📂 /lib** (Core Utilities)
```
lib/
├── 📄 auth.ts              # User authentication system
├── 📄 prisma.ts            # Database connection
├── 📄 apollo-client.ts     # GraphQL client setup
└── 📂 ai/                  # AI integration (Claude API)
```
**Role**: Essential services that power your entire application

### **📂 /prisma** (Database Management)
```
prisma/
├── 📄 schema.prisma        # Database structure definition
└── 📂 migrations/          # Database update history
```
**Role**: Manages how your data is stored and organized

---

## ⚠️ Files You Should NEVER Delete

### **Critical Configuration Files**
- `package.json` - Your app will break without this
- `next.config.mjs` - Controls how your app builds
- `middleware.ts` - Handles authentication and security
- `.env` files - Contains passwords and API keys

### **Core Application Files**
- Everything in `/app` directory
- Everything in `/components` directory  
- Everything in `/lib` directory
- `schema.prisma` - Your database blueprint

### **Build & Deployment Files**
- `tsconfig.json` - TypeScript settings
- `tailwind.config.js` - Styling configuration
- `vercel.json` - Deployment settings

---

## ✅ Files You CAN Safely Delete/Move

### **Safe to Delete**
- Build caches (`.next/`, `tsconfig.tsbuildinfo`)
- Log files (`*.log`)
- Test reports (`*report.json`, `*report.md`)
- Temporary files (`cookies.txt`)

### **Safe to Reorganize**
- Test files (`*.test.js`, `*.py`)
- Documentation files (`*.md` - except README.md)
- Screenshots and test assets
- Shell scripts (`*.sh`)

---

## 🔧 Understanding Your Tech Stack

### **Frontend (What Users See)**
- **Next.js 15**: The framework that builds your web app
- **React**: Creates interactive user interfaces
- **TypeScript**: JavaScript with extra safety features
- **Tailwind CSS**: Makes your app look professional

### **Backend (What Happens Behind Scenes)**
- **Prisma**: Manages your database safely
- **PostgreSQL**: Where your data is stored
- **NextAuth.js**: Handles user login/signup
- **GraphQL/Apollo**: Manages data requests efficiently

### **AI Integration**
- **Anthropic Claude**: Powers your AI content generation
- **Custom Prompt Templates**: Controls AI responses

### **Deployment & Hosting**
- **Vercel**: Hosts your live application
- **Neon Database**: Cloud PostgreSQL hosting

---

## 🎯 What You Have vs. What You Need

### **✅ You Already Have (Production-Ready)**
- Complete authentication system
- Database with advanced schema
- AI integration with Claude
- Professional UI components
- Deployment infrastructure

### **⚠️ Areas That Need Attention**
- User onboarding flow reliability
- Multi-document creation UI
- Template marketplace activation
- Visual workflow builder interface

### **🔮 Future Enhancements Ready to Activate**
- Real-time collaboration features
- Advanced analytics dashboard
- Integration with external tools
- Mobile-responsive improvements

---

## 🚀 Next Steps for Organization

### **Phase 1: Understanding (COMPLETE ✅)**
- File cleanup and organization ✅
- Project structure documentation ✅
- File type education ✅

### **Phase 2: Maintenance Best Practices**
- Regular cleanup of test files and logs
- Document new features as you add them
- Keep configuration files backed up
- Review and update dependencies monthly

### **Phase 3: Growth Planning**
- Plan folder structure for new features
- Document team onboarding process
- Set up automated testing organization
- Create development workflow documentation

---

## 💡 Tips for Non-Technical Management

### **Daily Operations**
- Focus on `/app` and `/components` for UI changes
- Use `/features` to understand business logic
- Check `/docs` for project documentation
- Monitor `/lib` for core functionality

### **When Working with Developers**
- Share this guide for project orientation
- Point them to specific directories for features
- Use file structure to estimate development effort
- Organize feature requests by directory structure

### **Red Flags to Watch For**
- Files appearing in root directory (sign of disorganization)
- Multiple configuration files doing the same thing
- Missing documentation for new features
- Build failures due to missing dependencies

---

## 📞 Getting Help

### **For File Organization Issues**
1. Check if files belong in existing directories
2. Reference this guide for proper placement
3. Ask developers to maintain clean structure

### **For Technical Issues**
1. Check configuration files first
2. Look in relevant feature directory
3. Review recent changes in that area
4. Test in development environment

### **For Understanding Code**
1. Start with the file structure
2. Read documentation in `/docs`
3. Look at the main entry points in `/app`
4. Follow the data flow through `/features`

---

*This guide grows with your project. Update it as you add new features or change the structure!*