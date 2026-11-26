import type { Application } from "../types/internship";

/**
 * ============================================================
 * Deteksi Bentrok Jadwal Interview — util murni (bagian Anggota B / Rido)
 * ============================================================
 * Aturan soal: jika ada >= 2 lamaran berstatus INTERVIEW yang jadwalnya
 * berselisih < 60 menit → wajib muncul peringatan bentrok.
 *
 * PENTING: cek dilakukan dari SELURUH data `applications` (bukan hasil
 * filter War Room). Dijamin secara arsitektur karena fungsi ini dipanggil
 * di App.tsx dari state mentah, lalu hasilnya dipakai ConflictBanner yang
 * dirender DI ATAS halaman — di luar komponen yang memegang filter.
 * Kepemilikan file: Anggota B (Rido).
 */
export const CONFLICT_THRESHOLD_MINUTES = 60;

/**
 * Type predicate (type guard): mempersempit tipe sekaligus memfilter,
 * sehingga TS tahu interviewDateTime pasti string di item hasil filter.
 */
function hasInterviewSchedule(
  app: Application,
): app is Application & { interviewDateTime: string } {
  return (
    app.status === "INTERVIEW" &&
    typeof app.interviewDateTime === "string" &&
    app.interviewDateTime.length > 0
  );
}

export interface ConflictPair {
  appA: Application & { interviewDateTime: string };
  appB: Application & { interviewDateTime: string };
  /** Selisih jadwal dalam menit (dibulatkan) — selalu < threshold */
  minutesDiff: number;
}

/**
 * Mencari SEMUA pasangan lamaran INTERVIEW yang bentrok (O(n²) — jumlah
 * lamaran kecil, performa bukan masalah).
 */
export function findScheduleConflicts(
  applications: Application[],
  thresholdMinutes: number = CONFLICT_THRESHOLD_MINUTES,
): ConflictPair[] {
  const interviews = applications.filter(hasInterviewSchedule);
  const conflicts: ConflictPair[] = [];
  const thresholdMs = thresholdMinutes * 60 * 1000;

  for (let i = 0; i < interviews.length; i++) {
    for (let j = i + 1; j < interviews.length; j++) {
      const appA = interviews[i];
      const appB = interviews[j];
      const timeA = new Date(appA.interviewDateTime).getTime();
      const timeB = new Date(appB.interviewDateTime).getTime();
      const diffMs = Math.abs(timeB - timeA);

      if (diffMs < thresholdMs) {
        conflicts.push({
          appA,
          appB,
          minutesDiff: Math.round(diffMs / 60000),
        });
      }
    }
  }

  return conflicts;
}

/** Helper boolean untuk banner */
export function hasScheduleConflict(applications: Application[]): boolean {
  return findScheduleConflicts(applications).length > 0;
}
