export const SECTION_VALUES = ['MEN', 'WOMEN'] as const;
export type Section = (typeof SECTION_VALUES)[number];

export const USER_ROLE_VALUES = ['STUDENT', 'TEACHER', 'REVIEWER', 'ADMIN'] as const;
export type UserRole = (typeof USER_ROLE_VALUES)[number];

export const TEACHER_APPLICATION_STATUSES = [
  'DRAFT',
  'SUBMITTED',
  'IN_REVIEW',
  'CHANGES_REQUESTED',
  'APPROVED',
  'REJECTED',
  'SUSPENDED'
] as const;
export type TeacherApplicationStatus = (typeof TEACHER_APPLICATION_STATUSES)[number];

export const RECITATION_STATUSES = [
  'DRAFT',
  'UPLOADING',
  'PENDING',
  'OPENED',
  'IN_REVIEW',
  'REVIEWED',
  'NEEDS_RESUBMISSION',
  'CANCELLED'
] as const;
export type RecitationStatus = (typeof RECITATION_STATUSES)[number];

export const SERVICE_TYPES = ['TASMEE', 'INDIVIDUAL_TAJWEED'] as const;
export type ServiceType = (typeof SERVICE_TYPES)[number];

export interface ApiEnvelope<T> {
  data: T;
  requestId: string;
}

export interface TeacherSummary {
  id: string;
  displayName: string;
  section: Section;
  services: ServiceType[];
  narrations: string[];
  availableNow: boolean;
  lastSeenAt: string | null;
}
