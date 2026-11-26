import type { Application } from "../types/internship";

/**
 * ============================================================
 * Deteksi Rawan Ghosting — util murni (bagian Anggota B / Rido)
 * ============================================================
 * Aturan soal: lamaran berstatus APPLIED atau SCREENING yang TIDAK
 * berubah > 14 hari otomatis berstatus "Rawan Ghosting".
 *
 * WAJIB dihitung sebagai DERIVED STATE: fungsi ini dipanggil langsung
 * dari komponen setiap render (bukan disimpan ke useState terpisah),
 * sehingga badge selalu konsisten dengan data + waktu sekarang.
 *
 * Kepemilikan file: Anggota B (Rido).
 */
export const GHOSTING_THRESHOLD_DAYS = 14;
const GHOSTING_THRESHOLD_MS = GHOSTING_THRESHOLD_DAYS * 24 * 60 * 60 * 1000;

/** Hanya dua status ini yang rawan ghosting menurut aturan soal */
function isGhostableStatus(status: Application["status"]): boolean {
  return status === "APPLIED" || status === "SCREENING";
}

/**
 * true jika lamaran sedang rawan ghosting.
 * @param app  lamaran yang dicek
 * @param now  waktu pembanding (default = sekarang; bisa di-inject untuk test)
 */
export function isGhostingRisk(app: Application, now: Date = new Date()): boolean {
  if (!isGhostableStatus(app.status)) {
    return false;
  }
  const diffMs = now.getTime() - new Date(app.lastUpdatedAt).getTime();
  return diffMs > GHOSTING_THRESHOLD_MS;
}

/** Helper derived untuk kartu statistik "Rawan Ghosting" (Fitur 7) */
export function countGhostingRisk(applications: Application[]): number {
  return applications.filter((app) => isGhostingRisk(app)).length;
}
