export type ApplicationStatus =
  | "WISHLIST"
  | "APPLIED"
  | "SCREENING"
  | "INTERVIEW"
  | "OFFER"
  | "REJECTED"
  | "GHOSTED";

export type WorkMode = "Remote" | "Hybrid" | "Onsite";

export type InitialStatus = "WISHLIST" | "APPLIED";

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  message: string;
}

export interface Application {
  id: string;
  company: string;
  role: string;
  workMode: WorkMode;
  status: ApplicationStatus;
  requiredSkills: string[];
  cvVersion?: string;
  appliedDate?: string;
  interviewDateTime?: string;
  salaryOffer?: number;
  lastUpdatedAt: string;
  checklist: ChecklistItem[];
  activityLogs: ActivityLog[];
}

export interface JobListing {
  id: number;
  title: string;
  company_name: string;
  category: string;
  candidate_required_location: string;
  salary: string;
  tags: string[];
}

export type DataSource = "remotive" | "local";

export interface SkillMatchResult {
  score: number;
  matched: string[];
  missing: string[];
}

export interface NewApplicationInput {
  company: string;
  role: string;
  workMode: WorkMode;
  status: InitialStatus;
  requiredSkills: string[];
  cvVersion?: string;
  appliedDate?: string;
}

export interface OperationResult {
  ok: boolean;
  error?: string;
}

export type SortOption = "newest" | "interview" | "offer";
