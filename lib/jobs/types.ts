export type JobAlertFrequency = 'instant' | 'daily';
export type WorkScope = 'local' | 'national' | 'international';
export type JobCvSource = 'library' | 'uploaded';

export const JOB_DAILY_CAP = 5;
export const JOB_MAX_INBOX = 20;
export const JOB_EXPIRY_DAYS = 7;

export interface JobAlertPreferencesDto {
  userId: string;
  enabled: boolean;
  emailNotifications: boolean;
  inAppNotifications: boolean;
  activeCvId: string | null;
  cvSource: JobCvSource;
  uploadedCvName: string | null;
  hasUploadedCv: boolean;
  frequency: JobAlertFrequency;
  workScope: WorkScope;
  openToRelocate: boolean;
  openToRemote: boolean;
  minMatchScore: number;
  dailyCap: number;
  preferredLocation: string | null;
  preferredRole: string | null;
  remoteOnly: boolean;
  lastFetchedAt: string | null;
  lastEmailedAt: string | null;
}

export interface ExtractedCvProfile {
  cvId: string;
  cvTitle: string;
  cvSource: JobCvSource;
  role: string;
  location: string;
  locationTokens: string[];
  cityTokens: string[];
  countryTokens: string[];
  skills: string[];
  keywords: string[];
  searchQuery: string;
  remotePreferred: boolean;
  workScope: WorkScope;
  openToRelocate: boolean;
  openToRemote: boolean;
  minMatchScore: number;
}

export interface RawExternalJob {
  externalId: string;
  source: 'remotive' | 'arbeitnow' | 'remoteok' | 'themuse' | 'jsearch' | 'adzuna';
  title: string;
  company: string;
  location: string;
  isRemote: boolean;
  jobType: string | null;
  salary: string | null;
  description: string;
  applyUrl: string;
  companyLogo: string | null;
  tags: string[];
  postedAt: Date;
}

export interface ScoredJobCandidate extends RawExternalJob {
  matchScore: number;
  matchedSkills: string[];
  matchReason: string;
}

export interface MatchedJobDto {
  id: string;
  cvId: string | null;
  externalId: string;
  source: string;
  title: string;
  company: string;
  location: string;
  isRemote: boolean;
  jobType: string | null;
  salary: string | null;
  description: string;
  applyUrl: string;
  companyLogo: string | null;
  tags: string[];
  matchedSkills: string[];
  matchScore: number;
  matchReason: string | null;
  isRead: boolean;
  isSaved: boolean;
  postedAt: string;
  createdAt: string;
}

export interface UserNotificationDto {
  id: string;
  type: string;
  title: string;
  message: string;
  actionUrl: string | null;
  jobId: string | null;
  isRead: boolean;
  createdAt: string;
}
