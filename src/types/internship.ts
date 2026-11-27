/**
 * ============================================================
 * KONTRAK TIPE — "Aku Mw Magang" (Fase 0)
 * ============================================================
 * Seluruh interface & type aplikasi didefinisikan SEKALI di file ini
 * agar Anggota A (Rafi), B (Rido), dan C (Rehan) bisa bekerja paralel
 * tanpa konflik. DILARANG mendefinisikan tipe domain ganda di file lain.
 *
 * Aturan main yang dikunci oleh tipe-tipe ini:
 * - ApplicationStatus hanya 7 nilai sah (state machine di utils/stateMachine.ts)
 * - WorkMode hanya 3 nilai (dipakai juga di Offer Comparator)
 * - checklist & activityLogs SELALU ada di setiap Application (nested array)
 */

/** Status lamaran — urutan transisinya diatur ketat oleh utils/stateMachine.ts */
export type ApplicationStatus =
  | "WISHLIST"
  | "APPLIED"
  | "SCREENING"
  | "INTERVIEW"
  | "OFFER"
  | "REJECTED"
  | "GHOSTED";

/** Mode kerja — dipakai di Application, dan di scoring Offer Comparator */
export type WorkMode = "Remote" | "Hybrid" | "Onsite";

/** Status awal yang boleh dipilih saat membuat lamaran manual (Fitur 2) */
export type InitialStatus = "WISHLIST" | "APPLIED";

/** Item checklist yang tersarang (nested) di dalam satu Application */
export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

/** Riwayat perubahan status / catatan manual Kapten */
export interface ActivityLog {
  id: string;
  /** ISO string, contoh: 2026-11-26T10:30:00.000Z */
  timestamp: string;
  message: string;
}

/**
 * Objek utama yang disimpan di state App + localStorage.
 * Syarat field opsional divalidasi oleh utils/stateMachine.ts:
 * - ke APPLIED   → wajib cvVersion & appliedDate
 * - ke INTERVIEW → wajib interviewDateTime (YYYY-MM-DDTHH:mm)
 * - ke OFFER     → wajib salaryOffer > 0 & workMode
 */
export interface Application {
  id: string;
  company: string;
  role: string;
  workMode: WorkMode;
  status: ApplicationStatus;
  /** Daftar skill yang diminta lowongan (bahan hitung Skill Match %) */
  requiredSkills: string[];
  /** Wajib terisi saat status berpindah ke APPLIED */
  cvVersion?: string;
  /** Format YYYY-MM-DD, wajib terisi saat pindah ke APPLIED */
  appliedDate?: string;
  /** Format YYYY-MM-DDTHH:mm, wajib saat pindah ke INTERVIEW */
  interviewDateTime?: string;
  /** Nominal uang saku/gaji (Rp), wajib > 0 saat pindah ke OFFER */
  salaryOffer?: number;
  /** ISO string — dasar perhitungan badge "Rawan Ghosting" (> 14 hari) */
  lastUpdatedAt: string;
  checklist: ChecklistItem[];
  activityLogs: ActivityLog[];
}

/** Format 1 lowongan — SAMA untuk Remotive API & fallback lokal (public/magang-fallback.json) */
export interface JobListing {
  id: number;
  title: string;
  company_name: string;
  category: string;
  candidate_required_location: string;
  /** Contoh: "Rp 4.500.000" — sering null/"" di Remotive */
  salary: string;
  /** tags Remotive = requiredSkills lowongan */
  tags: string[];
}

/** Sumber data lowongan: Remotive (live) atau dataset magang lokal */
export type DataSource = "remotive" | "local";

/** Hasil perhitungan Skill Match (utils/skillMatch.ts) */
export interface SkillMatchResult {
  /** 0–100, Math.round((jumlahCocok / totalRequired) * 100) */
  score: number;
  /** Skill yang dimiliki Kapten dan diminta lowongan */
  matched: string[];
  /** Skill yang diminta lowongan tapi belum dimiliki Kapten */
  missing: string[];
}

/** Input hasil Form Tambah Lamaran Manual (Fitur 2) */
export interface NewApplicationInput {
  company: string;
  role: string;
  workMode: WorkMode;
  status: InitialStatus;
  requiredSkills: string[];
  cvVersion?: string;
  appliedDate?: string;
}

/** Kontrak hasil operasi yang bisa gagal (anti-duplikat, validasi, dsb.) */
export interface OperationResult {
  ok: boolean;
  error?: string;
}

/** Opsi sorting di War Room (Fitur 3) */
export type SortOption = "newest" | "interview" | "offer";
