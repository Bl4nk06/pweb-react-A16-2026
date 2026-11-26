import type { ApplicationStatus, WorkMode } from "../types/internship";

/**
 * ============================================================
 * STATE MACHINE Status Lamaran — util murni (bagian Anggota C / Rehan)
 * ============================================================
 * Aturan "Transisi status ketat" dari soal. Hanya panah di bawah yang sah:
 *
 *   WISHLIST  → APPLIED, REJECTED
 *   APPLIED   → SCREENING, GHOSTED, REJECTED
 *   SCREENING → INTERVIEW, GHOSTED, REJECTED
 *   INTERVIEW → OFFER, GHOSTED, REJECTED
 *   GHOSTED   → SCREENING, REJECTED   (satu-satunya yang boleh "sembuh")
 *   OFFER     → (FINAL — tidak bisa pindah)
 *   REJECTED  → (FINAL — tidak bisa pindah)
 *
 * Dipakai oleh AppDetailModal untuk HANYA menampilkan opsi tujuan yang sah,
 * dan oleh App.moveStatus() sebagai validasi kedua (belt & suspenders).
 * Kepemilikan file: Anggota C (Rehan).
 */
export const STATUS_TRANSITIONS: Record<ApplicationStatus, readonly ApplicationStatus[]> = {
  WISHLIST: ["APPLIED", "REJECTED"],
  APPLIED: ["SCREENING", "GHOSTED", "REJECTED"],
  SCREENING: ["INTERVIEW", "GHOSTED", "REJECTED"],
  INTERVIEW: ["OFFER", "GHOSTED", "REJECTED"],
  GHOSTED: ["SCREENING", "REJECTED"],
  OFFER: [],
  REJECTED: [],
};

/** Label ramah manusia untuk tiap status (dipakai di badge UI) */
export const STATUS_LABELS: Record<ApplicationStatus, string> = {
  WISHLIST: "Wishlist",
  APPLIED: "Applied",
  SCREENING: "Screening",
  INTERVIEW: "Interview",
  OFFER: "Offer",
  REJECTED: "Rejected",
  GHOSTED: "Ghosted",
};

/** Status final menurut soal: tidak bisa dipindah lagi */
export const FINAL_STATUSES: readonly ApplicationStatus[] = ["OFFER", "REJECTED"];

/** Daftar tujuan yang SAH dari satu status */
export function getValidTargets(status: ApplicationStatus): readonly ApplicationStatus[] {
  return STATUS_TRANSITIONS[status];
}

/** Apakah perpindahan from → to sah menurut diagram state machine? */
export function canTransition(from: ApplicationStatus, to: ApplicationStatus): boolean {
  return getValidTargets(from).includes(to);
}

/**
 * Data tambahan yang dibawa saat perpindahan status.
 * Syarat wajibnya divalidasi oleh validateTransitionRequirements().
 */
export interface TransitionData {
  cvVersion?: string;
  appliedDate?: string;
  interviewDateTime?: string;
  salaryOffer?: number;
  workMode?: WorkMode;
}

const VALID_WORK_MODES: readonly WorkMode[] = ["Remote", "Hybrid", "Onsite"];

/**
 * Validasi "Syarat pindah status" dari soal:
 * - ke APPLIED   → wajib cvVersion & appliedDate
 * - ke INTERVIEW → wajib interviewDateTime
 * - ke OFFER     → wajib salaryOffer > 0 & workMode
 *
 * Mengembalikan DAFTAR pesan error (kosong = valid). Dipanggil dua lapis:
 * di modal (untuk menampilkan error inline) dan di App (validasi defensif).
 */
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
