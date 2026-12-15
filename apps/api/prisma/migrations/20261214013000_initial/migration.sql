CREATE TYPE "Section" AS ENUM ('MEN', 'WOMEN');
CREATE TYPE "Role" AS ENUM ('STUDENT', 'TEACHER', 'REVIEWER', 'ADMIN');
CREATE TYPE "ApplicationStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'IN_REVIEW', 'CHANGES_REQUESTED', 'APPROVED', 'REJECTED', 'SUSPENDED');
CREATE TYPE "RecitationStatus" AS ENUM ('DRAFT', 'UPLOADING', 'PENDING', 'OPENED', 'IN_REVIEW', 'REVIEWED', 'NEEDS_RESUBMISSION', 'CANCELLED');
CREATE TYPE "ServiceType" AS ENUM ('TASMEE', 'INDIVIDUAL_TAJWEED');
CREATE TYPE "SlotStatus" AS ENUM ('OPEN', 'BOOKED', 'CANCELLED');
CREATE TYPE "BookingStatus" AS ENUM ('CONFIRMED', 'CANCELLED', 'COMPLETED');

CREATE TABLE "User" (
  "id" TEXT PRIMARY KEY,
  "phone" TEXT NOT NULL UNIQUE,
  "name" TEXT,
  "section" "Section" NOT NULL,
  "isAdult" BOOLEAN NOT NULL DEFAULT false,
  "roles" "Role"[] NOT NULL,
  "accountStatus" TEXT NOT NULL DEFAULT 'ACTIVE',
  "sectionLockedAt" TIMESTAMP(3),
  "lastSeenAt" TIMESTAMP(3),
  "timeZone" TEXT NOT NULL DEFAULT 'Africa/Cairo',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);

CREATE TABLE "OtpChallenge" (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT,
  "phone" TEXT NOT NULL,
  "codeHash" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "consumedAt" TIMESTAMP(3),
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "OtpChallenge_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE
);
CREATE INDEX "OtpChallenge_phone_createdAt_idx" ON "OtpChallenge"("phone","createdAt");

CREATE TABLE "StudentProfile" (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL UNIQUE,
  "dailyGoalMinutes" INTEGER NOT NULL DEFAULT 15,
  "lastMemorizedSurah" INTEGER,
  "lastMemorizedAyah" INTEGER,
  CONSTRAINT "StudentProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE
);

CREATE TABLE "TeacherProfile" (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL UNIQUE,
  "displayName" TEXT NOT NULL,
  "bio" TEXT,
  "yearsOfExperience" INTEGER,
  "narrations" TEXT[] NOT NULL,
  "acceptsTasmee" BOOLEAN NOT NULL DEFAULT false,
  "acceptsTajweed" BOOLEAN NOT NULL DEFAULT false,
  "approvalStatus" "ApplicationStatus" NOT NULL DEFAULT 'DRAFT',
  "availabilityStatus" TEXT NOT NULL DEFAULT 'UNAVAILABLE',
  "acceptsAsyncRecitations" BOOLEAN NOT NULL DEFAULT true,
  "approvalExpiresAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "TeacherProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE
);

CREATE TABLE "TeacherApplication" (
  "id" TEXT PRIMARY KEY,
  "teacherId" TEXT NOT NULL,
  "applicantUserId" TEXT NOT NULL,
  "status" "ApplicationStatus" NOT NULL DEFAULT 'DRAFT',
  "submittedAt" TIMESTAMP(3),
  "reviewerId" TEXT,
  "decisionAt" TIMESTAMP(3),
  "decisionReason" TEXT,
  "revision" INTEGER NOT NULL DEFAULT 1,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "TeacherApplication_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "TeacherProfile"("id") ON DELETE CASCADE,
  CONSTRAINT "TeacherApplication_applicantUserId_fkey" FOREIGN KEY ("applicantUserId") REFERENCES "User"("id")
);

CREATE TABLE "TeacherCredential" (
  "id" TEXT PRIMARY KEY,
  "applicationId" TEXT NOT NULL,
  "credentialType" TEXT NOT NULL,
  "issuer" TEXT,
  "storageKey" TEXT NOT NULL,
  "verified" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "TeacherCredential_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "TeacherApplication"("id") ON DELETE CASCADE
);

CREATE TABLE "ApplicationAudioSample" (
  "id" TEXT PRIMARY KEY,
  "applicationId" TEXT NOT NULL,
  "sampleType" TEXT NOT NULL,
  "storageKey" TEXT NOT NULL,
  "duration" INTEGER,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ApplicationAudioSample_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "TeacherApplication"("id") ON DELETE CASCADE
);

CREATE TABLE "TeacherSchedule" (
  "id" TEXT PRIMARY KEY,
  "teacherId" TEXT NOT NULL,
  "serviceType" "ServiceType" NOT NULL,
  "startsAt" TIMESTAMP(3) NOT NULL,
  "endsAt" TIMESTAMP(3) NOT NULL,
  "status" "SlotStatus" NOT NULL DEFAULT 'OPEN',
  "version" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "TeacherSchedule_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "TeacherProfile"("id") ON DELETE CASCADE
);
CREATE INDEX "TeacherSchedule_teacherId_startsAt_status_idx" ON "TeacherSchedule"("teacherId","startsAt","status");

CREATE TABLE "Booking" (
  "id" TEXT PRIMARY KEY,
  "studentId" TEXT NOT NULL,
  "teacherId" TEXT NOT NULL,
  "slotId" TEXT NOT NULL UNIQUE,
  "serviceType" "ServiceType" NOT NULL,
  "section" "Section" NOT NULL,
  "status" "BookingStatus" NOT NULL DEFAULT 'CONFIRMED',
  "cancellationReason" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Booking_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "User"("id"),
  CONSTRAINT "Booking_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "User"("id"),
  CONSTRAINT "Booking_slotId_fkey" FOREIGN KEY ("slotId") REFERENCES "TeacherSchedule"("id")
);
CREATE INDEX "Booking_studentId_createdAt_idx" ON "Booking"("studentId","createdAt");

CREATE TABLE "AudioSession" (
  "id" TEXT PRIMARY KEY,
  "bookingId" TEXT NOT NULL UNIQUE,
  "providerRoomId" TEXT NOT NULL,
  "startedAt" TIMESTAMP(3),
  "endedAt" TIMESTAMP(3),
  "status" TEXT NOT NULL DEFAULT 'CREATED',
  CONSTRAINT "AudioSession_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE
);

CREATE TABLE "Recitation" (
  "id" TEXT PRIMARY KEY,
  "studentId" TEXT NOT NULL,
  "teacherId" TEXT NOT NULL,
  "section" "Section" NOT NULL,
  "surahFrom" INTEGER NOT NULL,
  "surahTo" INTEGER NOT NULL,
  "ayahFrom" INTEGER NOT NULL,
  "ayahTo" INTEGER NOT NULL,
  "storageKey" TEXT NOT NULL,
  "duration" INTEGER,
  "mimeType" TEXT NOT NULL,
  "status" "RecitationStatus" NOT NULL DEFAULT 'PENDING',
  "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "openedAt" TIMESTAMP(3),
  "reviewedAt" TIMESTAMP(3),
  CONSTRAINT "Recitation_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "User"("id"),
  CONSTRAINT "Recitation_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "User"("id")
);
CREATE INDEX "Recitation_teacherId_status_submittedAt_idx" ON "Recitation"("teacherId","status","submittedAt");
CREATE INDEX "Recitation_studentId_submittedAt_idx" ON "Recitation"("studentId","submittedAt");

CREATE TABLE "RecitationFeedback" (
  "id" TEXT PRIMARY KEY,
  "recitationId" TEXT NOT NULL,
  "teacherId" TEXT NOT NULL,
  "ayahSurah" INTEGER NOT NULL,
  "ayahNumber" INTEGER NOT NULL,
  "startMs" INTEGER,
  "endMs" INTEGER,
  "note" TEXT,
  "audioKey" TEXT,
  "verdict" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RecitationFeedback_recitationId_fkey" FOREIGN KEY ("recitationId") REFERENCES "Recitation"("id") ON DELETE CASCADE,
  CONSTRAINT "RecitationFeedback_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "User"("id")
);

CREATE TABLE "TajweedGroup" (
  "id" TEXT PRIMARY KEY,
  "teacherId" TEXT NOT NULL,
  "section" "Section" NOT NULL,
  "title" TEXT NOT NULL,
  "level" TEXT NOT NULL,
  "topic" TEXT,
  "capacity" INTEGER NOT NULL,
  "weekday" INTEGER NOT NULL,
  "startsAtLocal" TEXT NOT NULL,
  "durationMinutes" INTEGER NOT NULL,
  "timeZone" TEXT NOT NULL,
  "startsOn" TIMESTAMP(3) NOT NULL,
  "endsOn" TIMESTAMP(3),
  "status" TEXT NOT NULL DEFAULT 'OPEN',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "TajweedGroup_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "TeacherProfile"("id")
);

CREATE TABLE "GroupMember" (
  "id" TEXT PRIMARY KEY,
  "groupId" TEXT NOT NULL,
  "studentId" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'ACTIVE',
  "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "GroupMember_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "TajweedGroup"("id") ON DELETE CASCADE,
  CONSTRAINT "GroupMember_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "User"("id"),
  CONSTRAINT "GroupMember_groupId_studentId_key" UNIQUE ("groupId","studentId")
);

CREATE TABLE "GroupSession" (
  "id" TEXT PRIMARY KEY,
  "groupId" TEXT NOT NULL,
  "startsAt" TIMESTAMP(3) NOT NULL,
  "endsAt" TIMESTAMP(3) NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'SCHEDULED',
  CONSTRAINT "GroupSession_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "TajweedGroup"("id") ON DELETE CASCADE,
  CONSTRAINT "GroupSession_groupId_startsAt_key" UNIQUE ("groupId","startsAt")
);

CREATE TABLE "Notification" (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "payload" JSONB NOT NULL,
  "readAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE
);
CREATE INDEX "Notification_userId_createdAt_idx" ON "Notification"("userId","createdAt");

CREATE TABLE "Conversation" (
  "id" TEXT PRIMARY KEY,
  "studentId" TEXT NOT NULL,
  "teacherId" TEXT NOT NULL,
  "section" "Section" NOT NULL,
  "recitationId" TEXT,
  "bookingId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Conversation_studentId_teacherId_key" UNIQUE ("studentId","teacherId")
);
CREATE INDEX "Conversation_studentId_updatedAt_idx" ON "Conversation"("studentId","updatedAt");
CREATE INDEX "Conversation_teacherId_updatedAt_idx" ON "Conversation"("teacherId","updatedAt");

CREATE TABLE "Message" (
  "id" TEXT PRIMARY KEY,
  "conversationId" TEXT NOT NULL,
  "senderId" TEXT NOT NULL,
  "recipientId" TEXT NOT NULL,
  "body" TEXT,
  "audioKey" TEXT,
  "readAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Message_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE CASCADE,
  CONSTRAINT "Message_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User"("id"),
  CONSTRAINT "Message_recipientId_fkey" FOREIGN KEY ("recipientId") REFERENCES "User"("id")
);
CREATE INDEX "Message_conversationId_createdAt_idx" ON "Message"("conversationId","createdAt");
CREATE INDEX "Message_recipientId_readAt_idx" ON "Message"("recipientId","readAt");

CREATE TABLE "QuranPosition" (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL UNIQUE,
  "surahNumber" INTEGER NOT NULL,
  "ayahNumber" INTEGER NOT NULL,
  "pageNumber" INTEGER NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "QuranPosition_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE
);

CREATE TABLE "DeviceToken" (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL,
  "token" TEXT NOT NULL UNIQUE,
  "platform" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "DeviceToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE
);

CREATE TABLE "Report" (
  "id" TEXT PRIMARY KEY,
  "reporterId" TEXT NOT NULL,
  "targetType" TEXT NOT NULL,
  "targetId" TEXT NOT NULL,
  "reason" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'OPEN',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "ImmediateRecitationRequest" (
  "id" TEXT PRIMARY KEY,
  "studentId" TEXT NOT NULL,
  "teacherId" TEXT NOT NULL,
  "section" "Section" NOT NULL,
  "surahNumber" INTEGER NOT NULL,
  "ayahFrom" INTEGER NOT NULL,
  "ayahTo" INTEGER NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "acceptedAt" TIMESTAMP(3),
  "completedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ImmediateRecitationRequest_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "User"("id"),
  CONSTRAINT "ImmediateRecitationRequest_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "User"("id")
);
CREATE INDEX "ImmediateRecitationRequest_teacherId_status_createdAt_idx" ON "ImmediateRecitationRequest"("teacherId","status","createdAt");
CREATE INDEX "ImmediateRecitationRequest_studentId_createdAt_idx" ON "ImmediateRecitationRequest"("studentId","createdAt");

CREATE TABLE "AuditLog" (
  "id" TEXT PRIMARY KEY,
  "actorId" TEXT,
  "action" TEXT NOT NULL,
  "targetType" TEXT NOT NULL,
  "targetId" TEXT NOT NULL,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id")
);
CREATE INDEX "AuditLog_targetType_targetId_idx" ON "AuditLog"("targetType","targetId");
