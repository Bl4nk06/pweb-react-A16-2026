import type { ApplicationStatus, WorkMode } from "../types/internship";

export const STATUS_TRANSITIONS: Record<ApplicationStatus, readonly ApplicationStatus[]> = {
  WISHLIST: ["APPLIED", "REJECTED"],
  APPLIED: ["SCREENING", "GHOSTED", "REJECTED"],
  SCREENING: ["INTERVIEW", "GHOSTED", "REJECTED"],
  INTERVIEW: ["OFFER", "GHOSTED", "REJECTED"],
  GHOSTED: ["SCREENING", "REJECTED"],
  OFFER: [],
  REJECTED: [],
};

export const STATUS_LABELS: Record<ApplicationStatus, string> = {
  WISHLIST: "Wishlist",
  APPLIED: "Applied",
  SCREENING: "Screening",
  INTERVIEW: "Interview",
  OFFER: "Offer",
  REJECTED: "Rejected",
  GHOSTED: "Ghosted",
};

export const FINAL_STATUSES: readonly ApplicationStatus[] = ["OFFER", "REJECTED"];

export function getValidTargets(status: ApplicationStatus): readonly ApplicationStatus[] {
  return STATUS_TRANSITIONS[status];
}

export function canTransition(from: ApplicationStatus, to: ApplicationStatus): boolean {
  return getValidTargets(from).includes(to);
}

export interface TransitionData {
  cvVersion?: string;
  appliedDate?: string;
  interviewDateTime?: string;
  salaryOffer?: number;
  workMode?: WorkMode;
}

const VALID_WORK_MODES: readonly WorkMode[] = ["Remote", "Hybrid", "Onsite"];

export function validateTransitionRequirements(
  to: ApplicationStatus,
  data: TransitionData,
): string[] {
  const errors: string[] = [];

  if (to === "APPLIED") {
    if (data.cvVersion === undefined || data.cvVersion.trim() === "") {
      errors.push("Versi CV wajib diisi untuk pindah ke Applied.");
    }
    if (data.appliedDate === undefined || data.appliedDate.trim() === "") {
      errors.push("Tanggal lamar wajib diisi untuk pindah ke Applied.");
    }
  }

  if (to === "INTERVIEW") {
    if (data.interviewDateTime === undefined || data.interviewDateTime.trim() === "") {
      errors.push("Jadwal interview (tanggal & jam) wajib diisi untuk pindah ke Interview.");
    }
  }

  if (to === "OFFER") {
    if (
      data.salaryOffer === undefined ||
      Number.isNaN(data.salaryOffer) ||
      data.salaryOffer <= 0
    ) {
      errors.push("Nominal uang saku/gaji wajib lebih dari 0 untuk pindah ke Offer.");
    }
    if (data.workMode === undefined || !VALID_WORK_MODES.includes(data.workMode)) {
      errors.push("Mode kerja wajib dipilih untuk pindah ke Offer.");
    }
  }

  return errors;
}
