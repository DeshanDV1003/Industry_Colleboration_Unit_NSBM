-- CreateTable
CREATE TABLE "Users" (
    "id" VARCHAR(450) NOT NULL,
    "email" VARCHAR(256) NOT NULL,
    "normalizedEmail" VARCHAR(256) NOT NULL,
    "firstName" VARCHAR(100) NOT NULL,
    "lastName" VARCHAR(100) NOT NULL,
    "role" VARCHAR(20) NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "securityStamp" VARCHAR(64) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Companies" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "sector" VARCHAR(100) NOT NULL,
    "location" VARCHAR(150) NOT NULL,
    "description" VARCHAR(2000),
    "website" VARCHAR(300),
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT,
    "updatedAt" TIMESTAMP(3),
    "updatedBy" TEXT,

    CONSTRAINT "Companies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PartnerEnquiries" (
    "id" SERIAL NOT NULL,
    "organisationName" VARCHAR(150) NOT NULL,
    "contactName" VARCHAR(120) NOT NULL,
    "email" VARCHAR(200) NOT NULL,
    "phone" VARCHAR(30),
    "interest" VARCHAR(20) NOT NULL,
    "message" VARCHAR(2000) NOT NULL,
    "submittedAt" TIMESTAMP(3) NOT NULL,
    "isHandled" BOOLEAN NOT NULL DEFAULT false,
    "handledAt" TIMESTAMP(3),
    "handledBy" VARCHAR(200),

    CONSTRAINT "PartnerEnquiries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Administrators" (
    "id" SERIAL NOT NULL,
    "userId" VARCHAR(450) NOT NULL,
    "firstName" VARCHAR(100) NOT NULL,
    "lastName" VARCHAR(100) NOT NULL,
    "email" VARCHAR(256) NOT NULL,
    "designation" VARCHAR(150) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT,
    "updatedAt" TIMESTAMP(3),
    "updatedBy" TEXT,

    CONSTRAINT "Administrators_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Lecturers" (
    "id" SERIAL NOT NULL,
    "userId" VARCHAR(450) NOT NULL,
    "firstName" VARCHAR(100) NOT NULL,
    "lastName" VARCHAR(100) NOT NULL,
    "email" VARCHAR(256) NOT NULL,
    "staffNo" VARCHAR(30) NOT NULL,
    "designation" VARCHAR(100) NOT NULL,
    "department" VARCHAR(150) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT,
    "updatedAt" TIMESTAMP(3),
    "updatedBy" TEXT,

    CONSTRAINT "Lecturers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IndustryPartners" (
    "id" SERIAL NOT NULL,
    "userId" VARCHAR(450) NOT NULL,
    "firstName" VARCHAR(100) NOT NULL,
    "lastName" VARCHAR(100) NOT NULL,
    "email" VARCHAR(256) NOT NULL,
    "companyId" INTEGER NOT NULL,
    "jobTitle" VARCHAR(100) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT,
    "updatedAt" TIMESTAMP(3),
    "updatedBy" TEXT,

    CONSTRAINT "IndustryPartners_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Registrars" (
    "id" SERIAL NOT NULL,
    "userId" VARCHAR(450) NOT NULL,
    "firstName" VARCHAR(100) NOT NULL,
    "lastName" VARCHAR(100) NOT NULL,
    "email" VARCHAR(256) NOT NULL,
    "designation" VARCHAR(150) NOT NULL,
    "office" VARCHAR(150) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT,
    "updatedAt" TIMESTAMP(3),
    "updatedBy" TEXT,

    CONSTRAINT "Registrars_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Students" (
    "id" SERIAL NOT NULL,
    "userId" VARCHAR(450) NOT NULL,
    "firstName" VARCHAR(100) NOT NULL,
    "lastName" VARCHAR(100) NOT NULL,
    "email" VARCHAR(256) NOT NULL,
    "studentNo" VARCHAR(30) NOT NULL,
    "programme" VARCHAR(150) NOT NULL,
    "batch" VARCHAR(50) NOT NULL,
    "academicYear" INTEGER NOT NULL,
    "shareProfileWithPartners" BOOLEAN NOT NULL DEFAULT false,
    "shareProfileCard" BOOLEAN NOT NULL DEFAULT false,
    "profileCardSlug" VARCHAR(32),
    "careerPathId" INTEGER,
    "careerPathSelectedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT,
    "updatedAt" TIMESTAMP(3),
    "updatedBy" TEXT,

    CONSTRAINT "Students_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudentSkills" (
    "id" SERIAL NOT NULL,
    "studentId" INTEGER NOT NULL,
    "skillId" INTEGER NOT NULL,
    "addedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StudentSkills_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CvProfiles" (
    "id" SERIAL NOT NULL,
    "studentId" INTEGER NOT NULL,
    "headline" VARCHAR(150) NOT NULL,
    "summary" VARCHAR(2000) NOT NULL,
    "education" VARCHAR(2000) NOT NULL,
    "projects" VARCHAR(4000) NOT NULL,
    "gitHubUrl" VARCHAR(300),
    "linkedInUrl" VARCHAR(300),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT,
    "updatedAt" TIMESTAMP(3),
    "updatedBy" TEXT,

    CONSTRAINT "CvProfiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SkillBadges" (
    "id" SERIAL NOT NULL,
    "studentId" INTEGER NOT NULL,
    "skillId" INTEGER NOT NULL,
    "evidenceSummary" VARCHAR(2000) NOT NULL,
    "studentNote" VARCHAR(500),
    "requestedAt" TIMESTAMP(3) NOT NULL,
    "status" VARCHAR(20) NOT NULL,
    "reviewerName" VARCHAR(200),
    "reviewNote" VARCHAR(1000),
    "reviewedAt" TIMESTAMP(3),
    "verificationCode" VARCHAR(20),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT,
    "updatedAt" TIMESTAMP(3),
    "updatedBy" TEXT,

    CONSTRAINT "SkillBadges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlannerItems" (
    "id" SERIAL NOT NULL,
    "studentId" INTEGER NOT NULL,
    "kind" VARCHAR(20) NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "notes" VARCHAR(1000),
    "dueDate" DATE,
    "isDone" BOOLEAN NOT NULL DEFAULT false,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT,
    "updatedAt" TIMESTAMP(3),
    "updatedBy" TEXT,

    CONSTRAINT "PlannerItems_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Skills" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "category" VARCHAR(30) NOT NULL,
    "description" VARCHAR(500),

    CONSTRAINT "Skills_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CareerPaths" (
    "id" SERIAL NOT NULL,
    "slug" VARCHAR(50) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "tagline" VARCHAR(200) NOT NULL,
    "description" VARCHAR(2000) NOT NULL,
    "entryRoles" VARCHAR(500) NOT NULL,
    "sortOrder" INTEGER NOT NULL,

    CONSTRAINT "CareerPaths_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CareerPathSkills" (
    "id" SERIAL NOT NULL,
    "careerPathId" INTEGER NOT NULL,
    "skillId" INTEGER NOT NULL,
    "importance" VARCHAR(20) NOT NULL,

    CONSTRAINT "CareerPathSkills_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RoadmapSteps" (
    "id" SERIAL NOT NULL,
    "careerPathId" INTEGER NOT NULL,
    "stage" VARCHAR(20) NOT NULL,
    "sortOrder" INTEGER NOT NULL,
    "title" VARCHAR(150) NOT NULL,
    "description" VARCHAR(1000) NOT NULL,
    "outcome" VARCHAR(500),
    "skillId" INTEGER,

    CONSTRAINT "RoadmapSteps_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BaselineQuestions" (
    "id" SERIAL NOT NULL,
    "careerPathId" INTEGER NOT NULL,
    "skillId" INTEGER NOT NULL,
    "prompt" VARCHAR(500) NOT NULL,
    "explanation" VARCHAR(1000),
    "sortOrder" INTEGER NOT NULL,

    CONSTRAINT "BaselineQuestions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BaselineOptions" (
    "id" SERIAL NOT NULL,
    "questionId" INTEGER NOT NULL,
    "text" VARCHAR(300) NOT NULL,
    "isCorrect" BOOLEAN NOT NULL,
    "sortOrder" INTEGER NOT NULL,

    CONSTRAINT "BaselineOptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BaselineAttempts" (
    "id" SERIAL NOT NULL,
    "studentId" INTEGER NOT NULL,
    "careerPathId" INTEGER NOT NULL,
    "completedAt" TIMESTAMP(3) NOT NULL,
    "questionCount" INTEGER NOT NULL,
    "correctCount" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT,
    "updatedAt" TIMESTAMP(3),
    "updatedBy" TEXT,

    CONSTRAINT "BaselineAttempts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BaselineAnswers" (
    "id" SERIAL NOT NULL,
    "attemptId" INTEGER NOT NULL,
    "questionId" INTEGER NOT NULL,
    "selectedOptionId" INTEGER NOT NULL,
    "isCorrect" BOOLEAN NOT NULL,

    CONSTRAINT "BaselineAnswers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RoadmapStepCompletions" (
    "id" SERIAL NOT NULL,
    "studentId" INTEGER NOT NULL,
    "roadmapStepId" INTEGER NOT NULL,
    "completedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RoadmapStepCompletions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TaskAttempts" (
    "id" SERIAL NOT NULL,
    "studentId" INTEGER NOT NULL,
    "taskId" INTEGER NOT NULL,
    "attemptNumber" INTEGER NOT NULL,
    "code" VARCHAR(20000) NOT NULL,
    "submittedAt" TIMESTAMP(3) NOT NULL,
    "passedChecks" INTEGER NOT NULL,
    "totalChecks" INTEGER NOT NULL,

    CONSTRAINT "TaskAttempts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TaskCheckResults" (
    "id" SERIAL NOT NULL,
    "attemptId" INTEGER NOT NULL,
    "checkId" INTEGER NOT NULL,
    "passed" BOOLEAN NOT NULL,

    CONSTRAINT "TaskCheckResults_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TaskAttemptReviews" (
    "id" SERIAL NOT NULL,
    "attemptId" INTEGER NOT NULL,
    "reviewerPartnerId" INTEGER NOT NULL,
    "reviewerName" VARCHAR(200) NOT NULL,
    "comment" VARCHAR(2000) NOT NULL,
    "improvements" VARCHAR(2000),
    "reviewedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TaskAttemptReviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KnowledgeCheckSubmissions" (
    "id" SERIAL NOT NULL,
    "studentId" INTEGER NOT NULL,
    "taskId" INTEGER NOT NULL,
    "submittedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KnowledgeCheckSubmissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KnowledgeAnswers" (
    "id" SERIAL NOT NULL,
    "submissionId" INTEGER NOT NULL,
    "questionId" INTEGER NOT NULL,
    "text" VARCHAR(4000) NOT NULL,

    CONSTRAINT "KnowledgeAnswers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InterviewAnswers" (
    "id" SERIAL NOT NULL,
    "studentId" INTEGER NOT NULL,
    "questionId" INTEGER NOT NULL,
    "text" VARCHAR(4000) NOT NULL,
    "inputMode" VARCHAR(10) NOT NULL,
    "matchedKeywords" VARCHAR(500) NOT NULL,
    "wordCount" INTEGER NOT NULL,
    "answeredAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InterviewAnswers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SprintWorkItems" (
    "id" SERIAL NOT NULL,
    "key" VARCHAR(20) NOT NULL,
    "careerPathId" INTEGER NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "description" VARCHAR(1000) NOT NULL,
    "storyPoints" INTEGER NOT NULL,
    "teammateName" VARCHAR(100) NOT NULL,
    "teammateStatus" VARCHAR(20) NOT NULL,
    "sortOrder" INTEGER NOT NULL,

    CONSTRAINT "SprintWorkItems_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SprintItemProgress" (
    "id" SERIAL NOT NULL,
    "studentId" INTEGER NOT NULL,
    "workItemId" INTEGER NOT NULL,
    "status" VARCHAR(20) NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SprintItemProgress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MentorQuestions" (
    "id" SERIAL NOT NULL,
    "studentId" INTEGER NOT NULL,
    "careerPathId" INTEGER,
    "title" VARCHAR(200) NOT NULL,
    "body" VARCHAR(4000) NOT NULL,
    "askedAt" TIMESTAMP(3) NOT NULL,
    "reply" VARCHAR(4000),
    "repliedBy" VARCHAR(200),
    "repliedByCompany" VARCHAR(150),
    "repliedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT,
    "updatedAt" TIMESTAMP(3),
    "updatedBy" TEXT,

    CONSTRAINT "MentorQuestions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupportNotes" (
    "id" SERIAL NOT NULL,
    "studentId" INTEGER NOT NULL,
    "lecturerId" INTEGER NOT NULL,
    "lecturerName" VARCHAR(200) NOT NULL,
    "text" VARCHAR(2000) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SupportNotes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TaskAssignments" (
    "id" SERIAL NOT NULL,
    "studentId" INTEGER NOT NULL,
    "taskId" INTEGER NOT NULL,
    "lecturerId" INTEGER NOT NULL,
    "lecturerName" VARCHAR(200) NOT NULL,
    "note" VARCHAR(500),
    "assignedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TaskAssignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InterviewQuestions" (
    "id" SERIAL NOT NULL,
    "stage" VARCHAR(20) NOT NULL,
    "careerPathId" INTEGER,
    "parentQuestionId" INTEGER,
    "topic" VARCHAR(100) NOT NULL,
    "prompt" VARCHAR(500) NOT NULL,
    "tip" VARCHAR(500) NOT NULL,
    "keywords" VARCHAR(500) NOT NULL,
    "sortOrder" INTEGER NOT NULL,

    CONSTRAINT "InterviewQuestions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AiInterviewSessions" (
    "id" SERIAL NOT NULL,
    "studentId" INTEGER NOT NULL,
    "stage" VARCHAR(20) NOT NULL,
    "targetRole" VARCHAR(150) NOT NULL,
    "focusSkills" VARCHAR(500) NOT NULL,
    "status" VARCHAR(20) NOT NULL,
    "consentedAt" TIMESTAMP(3) NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL,
    "completedAt" TIMESTAMP(3),
    "feedbackSummary" VARCHAR(2000),
    "strengths" VARCHAR(2000),
    "improvements" VARCHAR(2000),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT,
    "updatedAt" TIMESTAMP(3),
    "updatedBy" TEXT,

    CONSTRAINT "AiInterviewSessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AiInterviewTurns" (
    "id" SERIAL NOT NULL,
    "sessionId" INTEGER NOT NULL,
    "order" INTEGER NOT NULL,
    "speaker" VARCHAR(20) NOT NULL,
    "text" VARCHAR(4000) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AiInterviewTurns_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AiInterviewScores" (
    "id" SERIAL NOT NULL,
    "sessionId" INTEGER NOT NULL,
    "criterion" VARCHAR(100) NOT NULL,
    "score" INTEGER NOT NULL,
    "comment" VARCHAR(1000) NOT NULL,

    CONSTRAINT "AiInterviewScores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IndustryTasks" (
    "id" SERIAL NOT NULL,
    "companyId" INTEGER NOT NULL,
    "authorPartnerId" INTEGER NOT NULL,
    "careerPathId" INTEGER NOT NULL,
    "title" VARCHAR(150) NOT NULL,
    "summary" VARCHAR(500) NOT NULL,
    "instructions" VARCHAR(8000) NOT NULL,
    "level" VARCHAR(20) NOT NULL,
    "situation" VARCHAR(30) NOT NULL,
    "estimatedMinutes" INTEGER NOT NULL,
    "starterCode" VARCHAR(20000),
    "starterLanguage" VARCHAR(30),
    "status" VARCHAR(20) NOT NULL,
    "reviewedBy" VARCHAR(200),
    "reviewNote" VARCHAR(1000),
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT,
    "updatedAt" TIMESTAMP(3),
    "updatedBy" TEXT,

    CONSTRAINT "IndustryTasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TaskSkills" (
    "id" SERIAL NOT NULL,
    "taskId" INTEGER NOT NULL,
    "skillId" INTEGER NOT NULL,

    CONSTRAINT "TaskSkills_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TaskChecks" (
    "id" SERIAL NOT NULL,
    "taskId" INTEGER NOT NULL,
    "description" VARCHAR(300) NOT NULL,
    "pattern" VARCHAR(500) NOT NULL,
    "shouldMatch" BOOLEAN NOT NULL,
    "hint" VARCHAR(500),
    "sortOrder" INTEGER NOT NULL,

    CONSTRAINT "TaskChecks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KnowledgeQuestions" (
    "id" SERIAL NOT NULL,
    "taskId" INTEGER NOT NULL,
    "prompt" VARCHAR(500) NOT NULL,
    "sortOrder" INTEGER NOT NULL,

    CONSTRAINT "KnowledgeQuestions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Vacancies" (
    "id" SERIAL NOT NULL,
    "companyId" INTEGER NOT NULL,
    "authorPartnerId" INTEGER NOT NULL,
    "careerPathId" INTEGER NOT NULL,
    "title" VARCHAR(150) NOT NULL,
    "description" VARCHAR(4000) NOT NULL,
    "workMode" VARCHAR(20) NOT NULL,
    "location" VARCHAR(150) NOT NULL,
    "durationMonths" INTEGER NOT NULL,
    "closingDate" DATE NOT NULL,
    "status" VARCHAR(20) NOT NULL,
    "reviewedBy" VARCHAR(200),
    "reviewNote" VARCHAR(1000),
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT,
    "updatedAt" TIMESTAMP(3),
    "updatedBy" TEXT,

    CONSTRAINT "Vacancies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VacancySkills" (
    "id" SERIAL NOT NULL,
    "vacancyId" INTEGER NOT NULL,
    "skillId" INTEGER NOT NULL,
    "isRequired" BOOLEAN NOT NULL,

    CONSTRAINT "VacancySkills_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InternshipApplications" (
    "id" SERIAL NOT NULL,
    "vacancyId" INTEGER NOT NULL,
    "studentId" INTEGER NOT NULL,
    "coverNote" VARCHAR(2000) NOT NULL,
    "submittedAt" TIMESTAMP(3) NOT NULL,
    "matchPercentAtSubmission" INTEGER NOT NULL,
    "status" VARCHAR(30) NOT NULL,
    "statusChangedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT,
    "updatedAt" TIMESTAMP(3),
    "updatedBy" TEXT,

    CONSTRAINT "InternshipApplications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CalendarEvents" (
    "id" SERIAL NOT NULL,
    "title" VARCHAR(150) NOT NULL,
    "description" VARCHAR(2000),
    "type" VARCHAR(30) NOT NULL,
    "audience" VARCHAR(20) NOT NULL,
    "startDate" DATE NOT NULL,
    "endDate" DATE NOT NULL,
    "location" VARCHAR(150),
    "careerPathId" INTEGER,
    "industryTaskId" INTEGER,
    "vacancyId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT,
    "updatedAt" TIMESTAMP(3),
    "updatedBy" TEXT,

    CONSTRAINT "CalendarEvents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IndustryEvents" (
    "id" SERIAL NOT NULL,
    "companyId" INTEGER NOT NULL,
    "authorPartnerId" INTEGER NOT NULL,
    "title" VARCHAR(150) NOT NULL,
    "description" VARCHAR(4000) NOT NULL,
    "format" VARCHAR(20) NOT NULL,
    "startDate" DATE NOT NULL,
    "endDate" DATE NOT NULL,
    "location" VARCHAR(150) NOT NULL,
    "capacity" INTEGER NOT NULL,
    "registrationClosesOn" DATE NOT NULL,
    "minTeamSize" INTEGER,
    "maxTeamSize" INTEGER,
    "status" VARCHAR(20) NOT NULL,
    "reviewedBy" VARCHAR(200),
    "reviewNote" VARCHAR(1000),
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT,
    "updatedAt" TIMESTAMP(3),
    "updatedBy" TEXT,

    CONSTRAINT "IndustryEvents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EventTeams" (
    "id" SERIAL NOT NULL,
    "eventId" INTEGER NOT NULL,
    "name" VARCHAR(60) NOT NULL,
    "joinCode" VARCHAR(10) NOT NULL,
    "captainStudentId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EventTeams_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EventRegistrations" (
    "id" SERIAL NOT NULL,
    "eventId" INTEGER NOT NULL,
    "studentId" INTEGER NOT NULL,
    "registeredAt" TIMESTAMP(3) NOT NULL,
    "teamId" INTEGER,
    "attended" BOOLEAN NOT NULL DEFAULT false,
    "certificateCode" VARCHAR(20),
    "certificateIssuedAt" TIMESTAMP(3),

    CONSTRAINT "EventRegistrations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Venues" (
    "id" SERIAL NOT NULL,
    "code" VARCHAR(20) NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "building" VARCHAR(120) NOT NULL,
    "type" VARCHAR(20) NOT NULL,
    "capacity" INTEGER NOT NULL,
    "facilities" VARCHAR(300),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT,
    "updatedAt" TIMESTAMP(3),
    "updatedBy" TEXT,

    CONSTRAINT "Venues_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VenueBookings" (
    "id" SERIAL NOT NULL,
    "venueId" INTEGER NOT NULL,
    "purpose" VARCHAR(20) NOT NULL,
    "title" VARCHAR(150) NOT NULL,
    "date" DATE NOT NULL,
    "startTime" TIME(0) NOT NULL,
    "endTime" TIME(0) NOT NULL,
    "programme" VARCHAR(150),
    "academicYear" INTEGER,
    "industryEventId" INTEGER,
    "calendarEventId" INTEGER,
    "attendees" INTEGER NOT NULL,
    "note" VARCHAR(500),
    "bookedByName" VARCHAR(200) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT,
    "updatedAt" TIMESTAMP(3),
    "updatedBy" TEXT,

    CONSTRAINT "VenueBookings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notifications" (
    "id" SERIAL NOT NULL,
    "recipientUserId" VARCHAR(450) NOT NULL,
    "kind" VARCHAR(30) NOT NULL,
    "title" VARCHAR(150) NOT NULL,
    "body" VARCHAR(500) NOT NULL,
    "link" VARCHAR(200),
    "createdAt" TIMESTAMP(3) NOT NULL,
    "readAt" TIMESTAMP(3),
    "emailHandledAt" TIMESTAMP(3),

    CONSTRAINT "Notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EmailPreferences" (
    "userId" VARCHAR(450) NOT NULL,
    "notificationsByEmail" BOOLEAN NOT NULL DEFAULT true,
    "weeklyDigestByEmail" BOOLEAN NOT NULL DEFAULT true,
    "lastDigestSentAt" TIMESTAMP(3),

    CONSTRAINT "EmailPreferences_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "Announcements" (
    "id" SERIAL NOT NULL,
    "audience" VARCHAR(20) NOT NULL,
    "title" VARCHAR(150) NOT NULL,
    "message" VARCHAR(500) NOT NULL,
    "sentByName" VARCHAR(200) NOT NULL,
    "sentAt" TIMESTAMP(3) NOT NULL,
    "recipientCount" INTEGER NOT NULL,

    CONSTRAINT "Announcements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditEntries" (
    "id" SERIAL NOT NULL,
    "at" TIMESTAMP(3) NOT NULL,
    "actorUserId" VARCHAR(450),
    "actorName" VARCHAR(200) NOT NULL,
    "actorRole" VARCHAR(20),
    "category" VARCHAR(20) NOT NULL,
    "action" VARCHAR(60) NOT NULL,
    "summary" VARCHAR(500) NOT NULL,
    "subjectType" VARCHAR(40),
    "subjectId" VARCHAR(256),

    CONSTRAINT "AuditEntries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Users_normalizedEmail_key" ON "Users"("normalizedEmail");

-- CreateIndex
CREATE UNIQUE INDEX "Companies_name_key" ON "Companies"("name");

-- CreateIndex
CREATE INDEX "PartnerEnquiries_isHandled_submittedAt_idx" ON "PartnerEnquiries"("isHandled", "submittedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Administrators_userId_key" ON "Administrators"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Lecturers_userId_key" ON "Lecturers"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Lecturers_staffNo_key" ON "Lecturers"("staffNo");

-- CreateIndex
CREATE UNIQUE INDEX "IndustryPartners_userId_key" ON "IndustryPartners"("userId");

-- CreateIndex
CREATE INDEX "IndustryPartners_companyId_idx" ON "IndustryPartners"("companyId");

-- CreateIndex
CREATE UNIQUE INDEX "Registrars_userId_key" ON "Registrars"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Students_userId_key" ON "Students"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Students_studentNo_key" ON "Students"("studentNo");

-- CreateIndex
CREATE UNIQUE INDEX "Students_profileCardSlug_key" ON "Students"("profileCardSlug");

-- CreateIndex
CREATE INDEX "Students_careerPathId_idx" ON "Students"("careerPathId");

-- CreateIndex
CREATE INDEX "StudentSkills_skillId_idx" ON "StudentSkills"("skillId");

-- CreateIndex
CREATE UNIQUE INDEX "StudentSkills_studentId_skillId_key" ON "StudentSkills"("studentId", "skillId");

-- CreateIndex
CREATE UNIQUE INDEX "CvProfiles_studentId_key" ON "CvProfiles"("studentId");

-- CreateIndex
CREATE UNIQUE INDEX "SkillBadges_verificationCode_key" ON "SkillBadges"("verificationCode");

-- CreateIndex
CREATE INDEX "SkillBadges_skillId_idx" ON "SkillBadges"("skillId");

-- CreateIndex
CREATE INDEX "SkillBadges_status_requestedAt_idx" ON "SkillBadges"("status", "requestedAt");

-- CreateIndex
CREATE UNIQUE INDEX "SkillBadges_studentId_skillId_key" ON "SkillBadges"("studentId", "skillId");

-- CreateIndex
CREATE INDEX "PlannerItems_studentId_isDone_dueDate_idx" ON "PlannerItems"("studentId", "isDone", "dueDate");

-- CreateIndex
CREATE UNIQUE INDEX "Skills_name_key" ON "Skills"("name");

-- CreateIndex
CREATE UNIQUE INDEX "CareerPaths_slug_key" ON "CareerPaths"("slug");

-- CreateIndex
CREATE INDEX "CareerPathSkills_skillId_idx" ON "CareerPathSkills"("skillId");

-- CreateIndex
CREATE UNIQUE INDEX "CareerPathSkills_careerPathId_skillId_key" ON "CareerPathSkills"("careerPathId", "skillId");

-- CreateIndex
CREATE INDEX "RoadmapSteps_skillId_idx" ON "RoadmapSteps"("skillId");

-- CreateIndex
CREATE UNIQUE INDEX "RoadmapSteps_careerPathId_sortOrder_key" ON "RoadmapSteps"("careerPathId", "sortOrder");

-- CreateIndex
CREATE INDEX "BaselineQuestions_careerPathId_idx" ON "BaselineQuestions"("careerPathId");

-- CreateIndex
CREATE INDEX "BaselineQuestions_skillId_idx" ON "BaselineQuestions"("skillId");

-- CreateIndex
CREATE INDEX "BaselineOptions_questionId_idx" ON "BaselineOptions"("questionId");

-- CreateIndex
CREATE INDEX "BaselineAttempts_careerPathId_idx" ON "BaselineAttempts"("careerPathId");

-- CreateIndex
CREATE INDEX "BaselineAttempts_studentId_careerPathId_completedAt_idx" ON "BaselineAttempts"("studentId", "careerPathId", "completedAt");

-- CreateIndex
CREATE INDEX "BaselineAnswers_questionId_idx" ON "BaselineAnswers"("questionId");

-- CreateIndex
CREATE INDEX "BaselineAnswers_selectedOptionId_idx" ON "BaselineAnswers"("selectedOptionId");

-- CreateIndex
CREATE UNIQUE INDEX "BaselineAnswers_attemptId_questionId_key" ON "BaselineAnswers"("attemptId", "questionId");

-- CreateIndex
CREATE INDEX "RoadmapStepCompletions_roadmapStepId_idx" ON "RoadmapStepCompletions"("roadmapStepId");

-- CreateIndex
CREATE UNIQUE INDEX "RoadmapStepCompletions_studentId_roadmapStepId_key" ON "RoadmapStepCompletions"("studentId", "roadmapStepId");

-- CreateIndex
CREATE INDEX "TaskAttempts_taskId_idx" ON "TaskAttempts"("taskId");

-- CreateIndex
CREATE UNIQUE INDEX "TaskAttempts_studentId_taskId_attemptNumber_key" ON "TaskAttempts"("studentId", "taskId", "attemptNumber");

-- CreateIndex
CREATE INDEX "TaskCheckResults_checkId_idx" ON "TaskCheckResults"("checkId");

-- CreateIndex
CREATE UNIQUE INDEX "TaskCheckResults_attemptId_checkId_key" ON "TaskCheckResults"("attemptId", "checkId");

-- CreateIndex
CREATE INDEX "TaskAttemptReviews_attemptId_idx" ON "TaskAttemptReviews"("attemptId");

-- CreateIndex
CREATE INDEX "TaskAttemptReviews_reviewerPartnerId_idx" ON "TaskAttemptReviews"("reviewerPartnerId");

-- CreateIndex
CREATE INDEX "KnowledgeCheckSubmissions_taskId_idx" ON "KnowledgeCheckSubmissions"("taskId");

-- CreateIndex
CREATE UNIQUE INDEX "KnowledgeCheckSubmissions_studentId_taskId_key" ON "KnowledgeCheckSubmissions"("studentId", "taskId");

-- CreateIndex
CREATE INDEX "KnowledgeAnswers_questionId_idx" ON "KnowledgeAnswers"("questionId");

-- CreateIndex
CREATE UNIQUE INDEX "KnowledgeAnswers_submissionId_questionId_key" ON "KnowledgeAnswers"("submissionId", "questionId");

-- CreateIndex
CREATE INDEX "InterviewAnswers_questionId_idx" ON "InterviewAnswers"("questionId");

-- CreateIndex
CREATE INDEX "InterviewAnswers_studentId_questionId_answeredAt_idx" ON "InterviewAnswers"("studentId", "questionId", "answeredAt");

-- CreateIndex
CREATE UNIQUE INDEX "SprintWorkItems_key_key" ON "SprintWorkItems"("key");

-- CreateIndex
CREATE INDEX "SprintWorkItems_careerPathId_idx" ON "SprintWorkItems"("careerPathId");

-- CreateIndex
CREATE INDEX "SprintItemProgress_workItemId_idx" ON "SprintItemProgress"("workItemId");

-- CreateIndex
CREATE UNIQUE INDEX "SprintItemProgress_studentId_workItemId_key" ON "SprintItemProgress"("studentId", "workItemId");

-- CreateIndex
CREATE INDEX "MentorQuestions_careerPathId_idx" ON "MentorQuestions"("careerPathId");

-- CreateIndex
CREATE INDEX "MentorQuestions_studentId_askedAt_idx" ON "MentorQuestions"("studentId", "askedAt");

-- CreateIndex
CREATE INDEX "SupportNotes_lecturerId_idx" ON "SupportNotes"("lecturerId");

-- CreateIndex
CREATE INDEX "SupportNotes_studentId_createdAt_idx" ON "SupportNotes"("studentId", "createdAt");

-- CreateIndex
CREATE INDEX "TaskAssignments_lecturerId_idx" ON "TaskAssignments"("lecturerId");

-- CreateIndex
CREATE INDEX "TaskAssignments_taskId_idx" ON "TaskAssignments"("taskId");

-- CreateIndex
CREATE UNIQUE INDEX "TaskAssignments_studentId_taskId_key" ON "TaskAssignments"("studentId", "taskId");

-- CreateIndex
CREATE INDEX "InterviewQuestions_careerPathId_idx" ON "InterviewQuestions"("careerPathId");

-- CreateIndex
CREATE INDEX "InterviewQuestions_parentQuestionId_idx" ON "InterviewQuestions"("parentQuestionId");

-- CreateIndex
CREATE INDEX "InterviewQuestions_stage_careerPathId_idx" ON "InterviewQuestions"("stage", "careerPathId");

-- CreateIndex
CREATE INDEX "AiInterviewSessions_studentId_startedAt_idx" ON "AiInterviewSessions"("studentId", "startedAt");

-- CreateIndex
CREATE UNIQUE INDEX "AiInterviewTurns_sessionId_order_key" ON "AiInterviewTurns"("sessionId", "order");

-- CreateIndex
CREATE UNIQUE INDEX "AiInterviewScores_sessionId_criterion_key" ON "AiInterviewScores"("sessionId", "criterion");

-- CreateIndex
CREATE INDEX "IndustryTasks_authorPartnerId_idx" ON "IndustryTasks"("authorPartnerId");

-- CreateIndex
CREATE INDEX "IndustryTasks_careerPathId_idx" ON "IndustryTasks"("careerPathId");

-- CreateIndex
CREATE INDEX "IndustryTasks_companyId_idx" ON "IndustryTasks"("companyId");

-- CreateIndex
CREATE INDEX "IndustryTasks_status_careerPathId_idx" ON "IndustryTasks"("status", "careerPathId");

-- CreateIndex
CREATE INDEX "TaskSkills_skillId_idx" ON "TaskSkills"("skillId");

-- CreateIndex
CREATE UNIQUE INDEX "TaskSkills_taskId_skillId_key" ON "TaskSkills"("taskId", "skillId");

-- CreateIndex
CREATE INDEX "TaskChecks_taskId_idx" ON "TaskChecks"("taskId");

-- CreateIndex
CREATE INDEX "KnowledgeQuestions_taskId_idx" ON "KnowledgeQuestions"("taskId");

-- CreateIndex
CREATE INDEX "Vacancies_authorPartnerId_idx" ON "Vacancies"("authorPartnerId");

-- CreateIndex
CREATE INDEX "Vacancies_careerPathId_idx" ON "Vacancies"("careerPathId");

-- CreateIndex
CREATE INDEX "Vacancies_companyId_idx" ON "Vacancies"("companyId");

-- CreateIndex
CREATE INDEX "Vacancies_status_careerPathId_idx" ON "Vacancies"("status", "careerPathId");

-- CreateIndex
CREATE INDEX "VacancySkills_skillId_idx" ON "VacancySkills"("skillId");

-- CreateIndex
CREATE UNIQUE INDEX "VacancySkills_vacancyId_skillId_key" ON "VacancySkills"("vacancyId", "skillId");

-- CreateIndex
CREATE INDEX "InternshipApplications_studentId_idx" ON "InternshipApplications"("studentId");

-- CreateIndex
CREATE UNIQUE INDEX "InternshipApplications_vacancyId_studentId_key" ON "InternshipApplications"("vacancyId", "studentId");

-- CreateIndex
CREATE INDEX "CalendarEvents_careerPathId_idx" ON "CalendarEvents"("careerPathId");

-- CreateIndex
CREATE INDEX "CalendarEvents_industryTaskId_idx" ON "CalendarEvents"("industryTaskId");

-- CreateIndex
CREATE INDEX "CalendarEvents_vacancyId_idx" ON "CalendarEvents"("vacancyId");

-- CreateIndex
CREATE INDEX "CalendarEvents_startDate_endDate_idx" ON "CalendarEvents"("startDate", "endDate");

-- CreateIndex
CREATE INDEX "IndustryEvents_authorPartnerId_idx" ON "IndustryEvents"("authorPartnerId");

-- CreateIndex
CREATE INDEX "IndustryEvents_companyId_idx" ON "IndustryEvents"("companyId");

-- CreateIndex
CREATE INDEX "IndustryEvents_status_startDate_idx" ON "IndustryEvents"("status", "startDate");

-- CreateIndex
CREATE UNIQUE INDEX "EventTeams_eventId_joinCode_key" ON "EventTeams"("eventId", "joinCode");

-- CreateIndex
CREATE UNIQUE INDEX "EventRegistrations_certificateCode_key" ON "EventRegistrations"("certificateCode");

-- CreateIndex
CREATE INDEX "EventRegistrations_studentId_idx" ON "EventRegistrations"("studentId");

-- CreateIndex
CREATE INDEX "EventRegistrations_teamId_idx" ON "EventRegistrations"("teamId");

-- CreateIndex
CREATE UNIQUE INDEX "EventRegistrations_eventId_studentId_key" ON "EventRegistrations"("eventId", "studentId");

-- CreateIndex
CREATE UNIQUE INDEX "Venues_code_key" ON "Venues"("code");

-- CreateIndex
CREATE INDEX "VenueBookings_calendarEventId_idx" ON "VenueBookings"("calendarEventId");

-- CreateIndex
CREATE INDEX "VenueBookings_industryEventId_idx" ON "VenueBookings"("industryEventId");

-- CreateIndex
CREATE INDEX "VenueBookings_venueId_date_idx" ON "VenueBookings"("venueId", "date");

-- CreateIndex
CREATE INDEX "VenueBookings_programme_academicYear_date_idx" ON "VenueBookings"("programme", "academicYear", "date");

-- CreateIndex
CREATE INDEX "Notifications_recipientUserId_readAt_createdAt_idx" ON "Notifications"("recipientUserId", "readAt", "createdAt");

-- CreateIndex
CREATE INDEX "Notifications_emailHandledAt_createdAt_idx" ON "Notifications"("emailHandledAt", "createdAt");

-- CreateIndex
CREATE INDEX "Announcements_sentAt_idx" ON "Announcements"("sentAt");

-- CreateIndex
CREATE INDEX "AuditEntries_at_idx" ON "AuditEntries"("at");

-- CreateIndex
CREATE INDEX "AuditEntries_category_at_idx" ON "AuditEntries"("category", "at");

-- AddForeignKey
ALTER TABLE "Administrators" ADD CONSTRAINT "Administrators_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Lecturers" ADD CONSTRAINT "Lecturers_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IndustryPartners" ADD CONSTRAINT "IndustryPartners_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IndustryPartners" ADD CONSTRAINT "IndustryPartners_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Companies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Registrars" ADD CONSTRAINT "Registrars_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Students" ADD CONSTRAINT "Students_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Students" ADD CONSTRAINT "Students_careerPathId_fkey" FOREIGN KEY ("careerPathId") REFERENCES "CareerPaths"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentSkills" ADD CONSTRAINT "StudentSkills_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentSkills" ADD CONSTRAINT "StudentSkills_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skills"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CvProfiles" ADD CONSTRAINT "CvProfiles_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SkillBadges" ADD CONSTRAINT "SkillBadges_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SkillBadges" ADD CONSTRAINT "SkillBadges_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skills"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlannerItems" ADD CONSTRAINT "PlannerItems_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CareerPathSkills" ADD CONSTRAINT "CareerPathSkills_careerPathId_fkey" FOREIGN KEY ("careerPathId") REFERENCES "CareerPaths"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CareerPathSkills" ADD CONSTRAINT "CareerPathSkills_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skills"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoadmapSteps" ADD CONSTRAINT "RoadmapSteps_careerPathId_fkey" FOREIGN KEY ("careerPathId") REFERENCES "CareerPaths"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoadmapSteps" ADD CONSTRAINT "RoadmapSteps_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skills"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BaselineQuestions" ADD CONSTRAINT "BaselineQuestions_careerPathId_fkey" FOREIGN KEY ("careerPathId") REFERENCES "CareerPaths"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BaselineQuestions" ADD CONSTRAINT "BaselineQuestions_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skills"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BaselineOptions" ADD CONSTRAINT "BaselineOptions_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "BaselineQuestions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BaselineAttempts" ADD CONSTRAINT "BaselineAttempts_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BaselineAttempts" ADD CONSTRAINT "BaselineAttempts_careerPathId_fkey" FOREIGN KEY ("careerPathId") REFERENCES "CareerPaths"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BaselineAnswers" ADD CONSTRAINT "BaselineAnswers_attemptId_fkey" FOREIGN KEY ("attemptId") REFERENCES "BaselineAttempts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BaselineAnswers" ADD CONSTRAINT "BaselineAnswers_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "BaselineQuestions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BaselineAnswers" ADD CONSTRAINT "BaselineAnswers_selectedOptionId_fkey" FOREIGN KEY ("selectedOptionId") REFERENCES "BaselineOptions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoadmapStepCompletions" ADD CONSTRAINT "RoadmapStepCompletions_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoadmapStepCompletions" ADD CONSTRAINT "RoadmapStepCompletions_roadmapStepId_fkey" FOREIGN KEY ("roadmapStepId") REFERENCES "RoadmapSteps"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskAttempts" ADD CONSTRAINT "TaskAttempts_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskAttempts" ADD CONSTRAINT "TaskAttempts_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "IndustryTasks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskCheckResults" ADD CONSTRAINT "TaskCheckResults_attemptId_fkey" FOREIGN KEY ("attemptId") REFERENCES "TaskAttempts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskCheckResults" ADD CONSTRAINT "TaskCheckResults_checkId_fkey" FOREIGN KEY ("checkId") REFERENCES "TaskChecks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskAttemptReviews" ADD CONSTRAINT "TaskAttemptReviews_attemptId_fkey" FOREIGN KEY ("attemptId") REFERENCES "TaskAttempts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskAttemptReviews" ADD CONSTRAINT "TaskAttemptReviews_reviewerPartnerId_fkey" FOREIGN KEY ("reviewerPartnerId") REFERENCES "IndustryPartners"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KnowledgeCheckSubmissions" ADD CONSTRAINT "KnowledgeCheckSubmissions_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KnowledgeCheckSubmissions" ADD CONSTRAINT "KnowledgeCheckSubmissions_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "IndustryTasks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KnowledgeAnswers" ADD CONSTRAINT "KnowledgeAnswers_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "KnowledgeCheckSubmissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KnowledgeAnswers" ADD CONSTRAINT "KnowledgeAnswers_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "KnowledgeQuestions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InterviewAnswers" ADD CONSTRAINT "InterviewAnswers_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InterviewAnswers" ADD CONSTRAINT "InterviewAnswers_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "InterviewQuestions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SprintWorkItems" ADD CONSTRAINT "SprintWorkItems_careerPathId_fkey" FOREIGN KEY ("careerPathId") REFERENCES "CareerPaths"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SprintItemProgress" ADD CONSTRAINT "SprintItemProgress_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SprintItemProgress" ADD CONSTRAINT "SprintItemProgress_workItemId_fkey" FOREIGN KEY ("workItemId") REFERENCES "SprintWorkItems"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MentorQuestions" ADD CONSTRAINT "MentorQuestions_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MentorQuestions" ADD CONSTRAINT "MentorQuestions_careerPathId_fkey" FOREIGN KEY ("careerPathId") REFERENCES "CareerPaths"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupportNotes" ADD CONSTRAINT "SupportNotes_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupportNotes" ADD CONSTRAINT "SupportNotes_lecturerId_fkey" FOREIGN KEY ("lecturerId") REFERENCES "Lecturers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskAssignments" ADD CONSTRAINT "TaskAssignments_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskAssignments" ADD CONSTRAINT "TaskAssignments_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "IndustryTasks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskAssignments" ADD CONSTRAINT "TaskAssignments_lecturerId_fkey" FOREIGN KEY ("lecturerId") REFERENCES "Lecturers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InterviewQuestions" ADD CONSTRAINT "InterviewQuestions_careerPathId_fkey" FOREIGN KEY ("careerPathId") REFERENCES "CareerPaths"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InterviewQuestions" ADD CONSTRAINT "InterviewQuestions_parentQuestionId_fkey" FOREIGN KEY ("parentQuestionId") REFERENCES "InterviewQuestions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AiInterviewSessions" ADD CONSTRAINT "AiInterviewSessions_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AiInterviewTurns" ADD CONSTRAINT "AiInterviewTurns_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "AiInterviewSessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AiInterviewScores" ADD CONSTRAINT "AiInterviewScores_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "AiInterviewSessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IndustryTasks" ADD CONSTRAINT "IndustryTasks_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Companies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IndustryTasks" ADD CONSTRAINT "IndustryTasks_authorPartnerId_fkey" FOREIGN KEY ("authorPartnerId") REFERENCES "IndustryPartners"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IndustryTasks" ADD CONSTRAINT "IndustryTasks_careerPathId_fkey" FOREIGN KEY ("careerPathId") REFERENCES "CareerPaths"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskSkills" ADD CONSTRAINT "TaskSkills_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "IndustryTasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskSkills" ADD CONSTRAINT "TaskSkills_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skills"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskChecks" ADD CONSTRAINT "TaskChecks_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "IndustryTasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KnowledgeQuestions" ADD CONSTRAINT "KnowledgeQuestions_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "IndustryTasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Vacancies" ADD CONSTRAINT "Vacancies_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Companies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Vacancies" ADD CONSTRAINT "Vacancies_authorPartnerId_fkey" FOREIGN KEY ("authorPartnerId") REFERENCES "IndustryPartners"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Vacancies" ADD CONSTRAINT "Vacancies_careerPathId_fkey" FOREIGN KEY ("careerPathId") REFERENCES "CareerPaths"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VacancySkills" ADD CONSTRAINT "VacancySkills_vacancyId_fkey" FOREIGN KEY ("vacancyId") REFERENCES "Vacancies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VacancySkills" ADD CONSTRAINT "VacancySkills_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skills"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InternshipApplications" ADD CONSTRAINT "InternshipApplications_vacancyId_fkey" FOREIGN KEY ("vacancyId") REFERENCES "Vacancies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InternshipApplications" ADD CONSTRAINT "InternshipApplications_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CalendarEvents" ADD CONSTRAINT "CalendarEvents_careerPathId_fkey" FOREIGN KEY ("careerPathId") REFERENCES "CareerPaths"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CalendarEvents" ADD CONSTRAINT "CalendarEvents_industryTaskId_fkey" FOREIGN KEY ("industryTaskId") REFERENCES "IndustryTasks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CalendarEvents" ADD CONSTRAINT "CalendarEvents_vacancyId_fkey" FOREIGN KEY ("vacancyId") REFERENCES "Vacancies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IndustryEvents" ADD CONSTRAINT "IndustryEvents_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Companies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IndustryEvents" ADD CONSTRAINT "IndustryEvents_authorPartnerId_fkey" FOREIGN KEY ("authorPartnerId") REFERENCES "IndustryPartners"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventTeams" ADD CONSTRAINT "EventTeams_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "IndustryEvents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventRegistrations" ADD CONSTRAINT "EventRegistrations_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "IndustryEvents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventRegistrations" ADD CONSTRAINT "EventRegistrations_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventRegistrations" ADD CONSTRAINT "EventRegistrations_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "EventTeams"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VenueBookings" ADD CONSTRAINT "VenueBookings_venueId_fkey" FOREIGN KEY ("venueId") REFERENCES "Venues"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VenueBookings" ADD CONSTRAINT "VenueBookings_industryEventId_fkey" FOREIGN KEY ("industryEventId") REFERENCES "IndustryEvents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VenueBookings" ADD CONSTRAINT "VenueBookings_calendarEventId_fkey" FOREIGN KEY ("calendarEventId") REFERENCES "CalendarEvents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notifications" ADD CONSTRAINT "Notifications_recipientUserId_fkey" FOREIGN KEY ("recipientUserId") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EmailPreferences" ADD CONSTRAINT "EmailPreferences_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
