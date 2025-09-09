-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "public"."DocumentType" AS ENUM ('PLAYBOOK', 'WORKSTREAM', 'POLICY', 'STRATEGY');

-- CreateEnum
CREATE TYPE "public"."DocumentStatus" AS ENUM ('DRAFT', 'REVIEW', 'ACTIVE', 'PUBLISHED', 'UPDATING', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "public"."WorkstreamStatus" AS ENUM ('DRAFT', 'ACTIVE', 'COMPLETED', 'ON_HOLD');

-- CreateEnum
CREATE TYPE "public"."CollaborationRole" AS ENUM ('OWNER', 'EDITOR', 'VIEWER');

-- CreateEnum
CREATE TYPE "public"."OrgRole" AS ENUM ('OWNER', 'ADMIN', 'MEMBER');

-- CreateEnum
CREATE TYPE "public"."DocPermission" AS ENUM ('OWNER', 'EDITOR', 'COMMENTER', 'VIEWER');

-- CreateEnum
CREATE TYPE "public"."QuestionType" AS ENUM ('TEXT', 'SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'SCALE', 'BOOLEAN', 'DATE', 'NUMBER', 'FILE_UPLOAD', 'MATRIX', 'RANKING');

-- CreateEnum
CREATE TYPE "public"."SessionStatus" AS ENUM ('IN_PROGRESS', 'PAUSED', 'COMPLETED', 'ABANDONED', 'ERROR');

-- CreateEnum
CREATE TYPE "public"."OnboardingFlowType" AS ENUM ('STANDARD', 'EXECUTIVE', 'TECHNICAL', 'QUICK_START', 'GUIDED_DEMO');

-- CreateEnum
CREATE TYPE "public"."PersonaType" AS ENUM ('PROCESS_OPTIMIZER', 'TEAM_BUILDER', 'COMPLIANCE_MANAGER', 'GROWTH_SCALER', 'EFFICIENCY_SEEKER', 'INNOVATION_DRIVER');

-- CreateEnum
CREATE TYPE "public"."OnboardingEventType" AS ENUM ('STEP_VIEWED', 'STEP_STARTED', 'STEP_COMPLETED', 'STEP_SKIPPED', 'FLOW_STARTED', 'FLOW_COMPLETED', 'FLOW_ABANDONED', 'ERROR_ENCOUNTERED', 'HELP_REQUESTED', 'FEEDBACK_SUBMITTED', 'CTA_CLICKED', 'TEMPLATE_SELECTED', 'PREFERENCE_SET', 'MILESTONE_ACHIEVED');

-- CreateEnum
CREATE TYPE "public"."MilestoneType" AS ENUM ('FIRST_LOGIN', 'PROFILE_COMPLETED', 'FIRST_DOCUMENT_CREATED', 'FIRST_DOCUMENT_PUBLISHED', 'FIRST_COLLABORATION', 'FIRST_TEMPLATE_USED', 'FIRST_WORKFLOW_COMPLETED', 'TEAM_INVITED', 'INTEGRATION_CONNECTED', 'VALUE_REALIZED');

-- CreateEnum
CREATE TYPE "public"."ProcessMaturityLevel" AS ENUM ('AD_HOC', 'BASIC_DOCUMENTATION', 'STANDARDIZED', 'OPTIMIZED', 'ADAPTIVE');

-- CreateEnum
CREATE TYPE "public"."CommunicationStyle" AS ENUM ('DIRECT', 'DETAILED', 'VISUAL', 'COLLABORATIVE');

-- CreateEnum
CREATE TYPE "public"."LearningPreference" AS ENUM ('HANDS_ON', 'GUIDED_TUTORIAL', 'SELF_EXPLORATION', 'VIDEO_BASED', 'DOCUMENTATION');

-- CreateTable
CREATE TABLE "public"."users" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT,
    "password" TEXT,
    "image" TEXT,
    "emailVerified" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."organizations" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "ownerId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "organizations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."organization_members" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "role" "public"."OrgRole" NOT NULL DEFAULT 'MEMBER',
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "organization_members_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."document_permissions" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "documentId" UUID NOT NULL,
    "permission" "public"."DocPermission" NOT NULL DEFAULT 'VIEWER',
    "grantedBy" UUID NOT NULL,
    "grantedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "document_permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."documents" (
    "id" UUID NOT NULL,
    "title" VARCHAR(500) NOT NULL,
    "description" TEXT,
    "slug" VARCHAR(100),
    "type" "public"."DocumentType" NOT NULL,
    "status" "public"."DocumentStatus" NOT NULL DEFAULT 'DRAFT',
    "isPublic" BOOLEAN NOT NULL DEFAULT false,
    "content" JSONB,
    "progress" INTEGER NOT NULL DEFAULT 0,
    "ownerId" UUID NOT NULL,
    "organizationId" UUID,
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."collaborations" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "documentId" UUID NOT NULL,
    "role" "public"."CollaborationRole" NOT NULL DEFAULT 'VIEWER',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "collaborations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."document_versions" (
    "id" UUID NOT NULL,
    "documentId" UUID NOT NULL,
    "version" INTEGER NOT NULL,
    "content" JSONB NOT NULL,
    "changes" TEXT,
    "createdBy" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "document_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."workstreams" (
    "id" UUID NOT NULL,
    "title" VARCHAR(500) NOT NULL,
    "description" TEXT,
    "status" "public"."WorkstreamStatus" NOT NULL DEFAULT 'DRAFT',
    "steps" JSONB NOT NULL DEFAULT '[]',
    "progress" INTEGER NOT NULL DEFAULT 0,
    "ownerId" UUID NOT NULL,
    "organizationId" UUID,
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "workstreams_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."accounts" (
    "id" TEXT NOT NULL,
    "userId" UUID NOT NULL,
    "type" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "providerAccountId" TEXT NOT NULL,
    "refresh_token" TEXT,
    "access_token" TEXT,
    "expires_at" INTEGER,
    "token_type" TEXT,
    "scope" TEXT,
    "id_token" TEXT,
    "session_state" TEXT,

    CONSTRAINT "accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."sessions" (
    "id" TEXT NOT NULL,
    "sessionToken" TEXT NOT NULL,
    "userId" UUID NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."verificationtokens" (
    "identifier" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL
);

-- CreateTable
CREATE TABLE "public"."audit_logs" (
    "id" UUID NOT NULL,
    "userId" UUID,
    "action" VARCHAR(100) NOT NULL,
    "resource" VARCHAR(100) NOT NULL,
    "resourceId" UUID,
    "ip" VARCHAR(45),
    "userAgent" TEXT,
    "success" BOOLEAN NOT NULL DEFAULT true,
    "error" TEXT,
    "metadata" JSONB,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."user_profiles" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "industry" VARCHAR(100),
    "role" VARCHAR(100),
    "organizationSize" VARCHAR(50),
    "techComfortLevel" INTEGER,
    "riskTolerance" INTEGER,
    "primaryGoals" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "challenges" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "preferences" JSONB,
    "motivation" TEXT,
    "currentPainPoint" TEXT,
    "successMetrics" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "teamSize" INTEGER,
    "processMaturity" "public"."ProcessMaturityLevel",
    "communicationStyle" "public"."CommunicationStyle",
    "learningPreference" "public"."LearningPreference",
    "visualPreferences" JSONB,
    "notificationSettings" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."questions" (
    "id" UUID NOT NULL,
    "text" TEXT NOT NULL,
    "type" "public"."QuestionType" NOT NULL,
    "category" VARCHAR(100),
    "aiPrompt" TEXT,
    "dependencies" JSONB,
    "metadata" JSONB,
    "order" INTEGER,
    "required" BOOLEAN NOT NULL DEFAULT false,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."questionnaire_sessions" (
    "id" UUID NOT NULL,
    "userProfileId" UUID NOT NULL,
    "documentId" UUID,
    "status" "public"."SessionStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "currentQuestionIndex" INTEGER NOT NULL DEFAULT 0,
    "totalQuestions" INTEGER,
    "completionRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "aiContext" JSONB NOT NULL,
    "sessionMetadata" JSONB,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "questionnaire_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."question_responses" (
    "id" UUID NOT NULL,
    "sessionId" UUID NOT NULL,
    "questionId" UUID NOT NULL,
    "response" JSONB NOT NULL,
    "confidence" DOUBLE PRECISION,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "question_responses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ai_prompt_templates" (
    "id" UUID NOT NULL,
    "name" VARCHAR(200) NOT NULL,
    "category" VARCHAR(100) NOT NULL,
    "template" TEXT NOT NULL,
    "variables" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "conditions" JSONB,
    "version" VARCHAR(20) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "testGroup" VARCHAR(50),
    "performance" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ai_prompt_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."template_questions" (
    "id" UUID NOT NULL,
    "templateId" UUID NOT NULL,
    "questionId" UUID NOT NULL,
    "order" INTEGER NOT NULL,

    CONSTRAINT "template_questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ai_interactions" (
    "id" UUID NOT NULL,
    "sessionId" UUID NOT NULL,
    "templateId" UUID,
    "prompt" TEXT NOT NULL,
    "response" TEXT NOT NULL,
    "model" VARCHAR(50) NOT NULL,
    "tokens" INTEGER,
    "latencyMs" INTEGER,
    "cost" DOUBLE PRECISION,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_interactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."onboarding_states" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "flowType" "public"."OnboardingFlowType" NOT NULL DEFAULT 'STANDARD',
    "currentStep" VARCHAR(100) NOT NULL,
    "stepOrder" INTEGER NOT NULL DEFAULT 0,
    "totalSteps" INTEGER NOT NULL DEFAULT 0,
    "isCompleted" BOOLEAN NOT NULL DEFAULT false,
    "completedSteps" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "skippedSteps" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "progressPercent" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "timeSpentSeconds" INTEGER NOT NULL DEFAULT 0,
    "lastActiveAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "personaType" "public"."PersonaType",
    "flowMetadata" JSONB NOT NULL DEFAULT '{}',
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "onboarding_states_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."onboarding_events" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "onboardingStateId" UUID,
    "eventType" "public"."OnboardingEventType" NOT NULL,
    "stepId" VARCHAR(100) NOT NULL,
    "action" VARCHAR(100) NOT NULL,
    "pagePath" VARCHAR(500),
    "referrer" VARCHAR(500),
    "userAgent" TEXT,
    "sessionId" VARCHAR(100),
    "loadTimeMs" INTEGER,
    "interactionDelay" INTEGER,
    "errorMessage" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "onboarding_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."template_preferences" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "category" VARCHAR(100) NOT NULL,
    "subcategory" VARCHAR(100),
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "interestLevel" INTEGER NOT NULL DEFAULT 5,
    "usageCount" INTEGER NOT NULL DEFAULT 0,
    "lastUsedAt" TIMESTAMP(3),
    "templateData" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "template_preferences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."milestone_achievements" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "milestoneType" "public"."MilestoneType" NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "description" TEXT,
    "value" DOUBLE PRECISION,
    "relatedEntityId" UUID,
    "relatedEntityType" VARCHAR(50),
    "timeToAchieve" INTEGER,
    "stepCount" INTEGER,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "achievedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "milestone_achievements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."onboarding_variants" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "testName" VARCHAR(100) NOT NULL,
    "variantName" VARCHAR(100) NOT NULL,
    "variantConfig" JSONB NOT NULL,
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "conversionEvents" TEXT[] DEFAULT ARRAY[]::TEXT[],

    CONSTRAINT "onboarding_variants_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "public"."users"("email");

-- CreateIndex
CREATE INDEX "idx_users_email" ON "public"."users"("email");

-- CreateIndex
CREATE INDEX "idx_users_created" ON "public"."users"("createdAt");

-- CreateIndex
CREATE INDEX "idx_users_updated" ON "public"."users"("updatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "organization_members_userId_organizationId_key" ON "public"."organization_members"("userId", "organizationId");

-- CreateIndex
CREATE INDEX "document_permissions_userId_idx" ON "public"."document_permissions"("userId");

-- CreateIndex
CREATE INDEX "document_permissions_documentId_idx" ON "public"."document_permissions"("documentId");

-- CreateIndex
CREATE UNIQUE INDEX "document_permissions_userId_documentId_key" ON "public"."document_permissions"("userId", "documentId");

-- CreateIndex
CREATE UNIQUE INDEX "documents_slug_key" ON "public"."documents"("slug");

-- CreateIndex
CREATE INDEX "documents_ownerId_idx" ON "public"."documents"("ownerId");

-- CreateIndex
CREATE INDEX "documents_organizationId_idx" ON "public"."documents"("organizationId");

-- CreateIndex
CREATE INDEX "idx_documents_status" ON "public"."documents"("status");

-- CreateIndex
CREATE INDEX "idx_documents_type" ON "public"."documents"("type");

-- CreateIndex
CREATE INDEX "idx_documents_public_status" ON "public"."documents"("isPublic", "status");

-- CreateIndex
CREATE INDEX "idx_documents_slug" ON "public"."documents"("slug");

-- CreateIndex
CREATE INDEX "idx_documents_created" ON "public"."documents"("createdAt");

-- CreateIndex
CREATE INDEX "idx_documents_updated" ON "public"."documents"("updatedAt");

-- CreateIndex
CREATE INDEX "idx_documents_org_status" ON "public"."documents"("organizationId", "status");

-- CreateIndex
CREATE INDEX "idx_documents_owner_status" ON "public"."documents"("ownerId", "status");

-- CreateIndex
CREATE INDEX "idx_documents_public_updated" ON "public"."documents"("isPublic", "updatedAt");

-- CreateIndex
CREATE INDEX "collaborations_userId_idx" ON "public"."collaborations"("userId");

-- CreateIndex
CREATE INDEX "collaborations_documentId_idx" ON "public"."collaborations"("documentId");

-- CreateIndex
CREATE UNIQUE INDEX "collaborations_userId_documentId_key" ON "public"."collaborations"("userId", "documentId");

-- CreateIndex
CREATE UNIQUE INDEX "document_versions_documentId_version_key" ON "public"."document_versions"("documentId", "version");

-- CreateIndex
CREATE INDEX "workstreams_ownerId_idx" ON "public"."workstreams"("ownerId");

-- CreateIndex
CREATE INDEX "workstreams_organizationId_idx" ON "public"."workstreams"("organizationId");

-- CreateIndex
CREATE UNIQUE INDEX "accounts_provider_providerAccountId_key" ON "public"."accounts"("provider", "providerAccountId");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_sessionToken_key" ON "public"."sessions"("sessionToken");

-- CreateIndex
CREATE UNIQUE INDEX "verificationtokens_token_key" ON "public"."verificationtokens"("token");

-- CreateIndex
CREATE UNIQUE INDEX "verificationtokens_identifier_token_key" ON "public"."verificationtokens"("identifier", "token");

-- CreateIndex
CREATE INDEX "audit_logs_userId_idx" ON "public"."audit_logs"("userId");

-- CreateIndex
CREATE INDEX "audit_logs_action_idx" ON "public"."audit_logs"("action");

-- CreateIndex
CREATE INDEX "audit_logs_timestamp_idx" ON "public"."audit_logs"("timestamp");

-- CreateIndex
CREATE INDEX "audit_logs_success_idx" ON "public"."audit_logs"("success");

-- CreateIndex
CREATE UNIQUE INDEX "user_profiles_userId_key" ON "public"."user_profiles"("userId");

-- CreateIndex
CREATE INDEX "user_profiles_userId_idx" ON "public"."user_profiles"("userId");

-- CreateIndex
CREATE INDEX "questions_type_idx" ON "public"."questions"("type");

-- CreateIndex
CREATE INDEX "questions_category_idx" ON "public"."questions"("category");

-- CreateIndex
CREATE INDEX "questions_active_idx" ON "public"."questions"("active");

-- CreateIndex
CREATE INDEX "questionnaire_sessions_userProfileId_idx" ON "public"."questionnaire_sessions"("userProfileId");

-- CreateIndex
CREATE INDEX "questionnaire_sessions_status_idx" ON "public"."questionnaire_sessions"("status");

-- CreateIndex
CREATE INDEX "questionnaire_sessions_startedAt_idx" ON "public"."questionnaire_sessions"("startedAt");

-- CreateIndex
CREATE INDEX "question_responses_sessionId_idx" ON "public"."question_responses"("sessionId");

-- CreateIndex
CREATE INDEX "question_responses_questionId_idx" ON "public"."question_responses"("questionId");

-- CreateIndex
CREATE UNIQUE INDEX "question_responses_sessionId_questionId_key" ON "public"."question_responses"("sessionId", "questionId");

-- CreateIndex
CREATE UNIQUE INDEX "ai_prompt_templates_name_key" ON "public"."ai_prompt_templates"("name");

-- CreateIndex
CREATE INDEX "ai_prompt_templates_name_idx" ON "public"."ai_prompt_templates"("name");

-- CreateIndex
CREATE INDEX "ai_prompt_templates_category_idx" ON "public"."ai_prompt_templates"("category");

-- CreateIndex
CREATE INDEX "ai_prompt_templates_isActive_idx" ON "public"."ai_prompt_templates"("isActive");

-- CreateIndex
CREATE INDEX "ai_prompt_templates_testGroup_idx" ON "public"."ai_prompt_templates"("testGroup");

-- CreateIndex
CREATE INDEX "template_questions_templateId_idx" ON "public"."template_questions"("templateId");

-- CreateIndex
CREATE INDEX "template_questions_questionId_idx" ON "public"."template_questions"("questionId");

-- CreateIndex
CREATE UNIQUE INDEX "template_questions_templateId_questionId_key" ON "public"."template_questions"("templateId", "questionId");

-- CreateIndex
CREATE INDEX "ai_interactions_sessionId_idx" ON "public"."ai_interactions"("sessionId");

-- CreateIndex
CREATE INDEX "ai_interactions_templateId_idx" ON "public"."ai_interactions"("templateId");

-- CreateIndex
CREATE INDEX "ai_interactions_createdAt_idx" ON "public"."ai_interactions"("createdAt");

-- CreateIndex
CREATE INDEX "onboarding_states_userId_idx" ON "public"."onboarding_states"("userId");

-- CreateIndex
CREATE INDEX "onboarding_states_flowType_idx" ON "public"."onboarding_states"("flowType");

-- CreateIndex
CREATE INDEX "onboarding_states_currentStep_idx" ON "public"."onboarding_states"("currentStep");

-- CreateIndex
CREATE INDEX "onboarding_states_isCompleted_idx" ON "public"."onboarding_states"("isCompleted");

-- CreateIndex
CREATE INDEX "onboarding_states_personaType_idx" ON "public"."onboarding_states"("personaType");

-- CreateIndex
CREATE INDEX "onboarding_states_lastActiveAt_idx" ON "public"."onboarding_states"("lastActiveAt");

-- CreateIndex
CREATE UNIQUE INDEX "onboarding_states_userId_flowType_key" ON "public"."onboarding_states"("userId", "flowType");

-- CreateIndex
CREATE INDEX "onboarding_events_userId_idx" ON "public"."onboarding_events"("userId");

-- CreateIndex
CREATE INDEX "onboarding_events_eventType_idx" ON "public"."onboarding_events"("eventType");

-- CreateIndex
CREATE INDEX "onboarding_events_stepId_idx" ON "public"."onboarding_events"("stepId");

-- CreateIndex
CREATE INDEX "onboarding_events_timestamp_idx" ON "public"."onboarding_events"("timestamp");

-- CreateIndex
CREATE INDEX "onboarding_events_onboardingStateId_idx" ON "public"."onboarding_events"("onboardingStateId");

-- CreateIndex
CREATE INDEX "onboarding_events_userId_eventType_idx" ON "public"."onboarding_events"("userId", "eventType");

-- CreateIndex
CREATE INDEX "onboarding_events_stepId_action_idx" ON "public"."onboarding_events"("stepId", "action");

-- CreateIndex
CREATE INDEX "template_preferences_userId_idx" ON "public"."template_preferences"("userId");

-- CreateIndex
CREATE INDEX "template_preferences_category_idx" ON "public"."template_preferences"("category");

-- CreateIndex
CREATE INDEX "template_preferences_interestLevel_idx" ON "public"."template_preferences"("interestLevel");

-- CreateIndex
CREATE UNIQUE INDEX "template_preferences_userId_category_subcategory_key" ON "public"."template_preferences"("userId", "category", "subcategory");

-- CreateIndex
CREATE INDEX "milestone_achievements_userId_idx" ON "public"."milestone_achievements"("userId");

-- CreateIndex
CREATE INDEX "milestone_achievements_milestoneType_idx" ON "public"."milestone_achievements"("milestoneType");

-- CreateIndex
CREATE INDEX "milestone_achievements_achievedAt_idx" ON "public"."milestone_achievements"("achievedAt");

-- CreateIndex
CREATE INDEX "milestone_achievements_userId_milestoneType_idx" ON "public"."milestone_achievements"("userId", "milestoneType");

-- CreateIndex
CREATE INDEX "onboarding_variants_testName_idx" ON "public"."onboarding_variants"("testName");

-- CreateIndex
CREATE INDEX "onboarding_variants_variantName_idx" ON "public"."onboarding_variants"("variantName");

-- CreateIndex
CREATE INDEX "onboarding_variants_assignedAt_idx" ON "public"."onboarding_variants"("assignedAt");

-- CreateIndex
CREATE UNIQUE INDEX "onboarding_variants_userId_testName_key" ON "public"."onboarding_variants"("userId", "testName");

-- AddForeignKey
ALTER TABLE "public"."organizations" ADD CONSTRAINT "organizations_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."organization_members" ADD CONSTRAINT "organization_members_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."organization_members" ADD CONSTRAINT "organization_members_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "public"."organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."document_permissions" ADD CONSTRAINT "document_permissions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."document_permissions" ADD CONSTRAINT "document_permissions_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "public"."documents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."document_permissions" ADD CONSTRAINT "document_permissions_grantedBy_fkey" FOREIGN KEY ("grantedBy") REFERENCES "public"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."documents" ADD CONSTRAINT "documents_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."documents" ADD CONSTRAINT "documents_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "public"."organizations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."collaborations" ADD CONSTRAINT "collaborations_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."collaborations" ADD CONSTRAINT "collaborations_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "public"."documents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."document_versions" ADD CONSTRAINT "document_versions_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "public"."documents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."document_versions" ADD CONSTRAINT "document_versions_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "public"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."workstreams" ADD CONSTRAINT "workstreams_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."workstreams" ADD CONSTRAINT "workstreams_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "public"."organizations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."accounts" ADD CONSTRAINT "accounts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."sessions" ADD CONSTRAINT "sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."audit_logs" ADD CONSTRAINT "audit_logs_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_profiles" ADD CONSTRAINT "user_profiles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."questionnaire_sessions" ADD CONSTRAINT "questionnaire_sessions_userProfileId_fkey" FOREIGN KEY ("userProfileId") REFERENCES "public"."user_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."questionnaire_sessions" ADD CONSTRAINT "questionnaire_sessions_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "public"."documents"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."question_responses" ADD CONSTRAINT "question_responses_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "public"."questionnaire_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."question_responses" ADD CONSTRAINT "question_responses_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "public"."questions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."template_questions" ADD CONSTRAINT "template_questions_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "public"."ai_prompt_templates"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."template_questions" ADD CONSTRAINT "template_questions_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "public"."questions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ai_interactions" ADD CONSTRAINT "ai_interactions_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "public"."questionnaire_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ai_interactions" ADD CONSTRAINT "ai_interactions_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "public"."ai_prompt_templates"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."onboarding_states" ADD CONSTRAINT "onboarding_states_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."onboarding_events" ADD CONSTRAINT "onboarding_events_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."onboarding_events" ADD CONSTRAINT "onboarding_events_onboardingStateId_fkey" FOREIGN KEY ("onboardingStateId") REFERENCES "public"."onboarding_states"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."template_preferences" ADD CONSTRAINT "template_preferences_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."milestone_achievements" ADD CONSTRAINT "milestone_achievements_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."onboarding_variants" ADD CONSTRAINT "onboarding_variants_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

