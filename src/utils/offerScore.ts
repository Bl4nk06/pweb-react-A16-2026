import type { WorkMode } from "../types/internship";

/**
 * ============================================================
 * Skor Offer Comparator — util murni (bagian Anggota C / Rehan)
 * ============================================================
 * Rumus wajib dari soal:
 *   Total = (Normalisasi Gaji × 50%) + (Skor Mode Kerja × 25%) + (Skill Match % × 25%)
 *   Skor Mode Kerja: Remote = 100, Hybrid = 75, Onsite = 50
 *
 * Normalisasi gaji = (gaji / gaji TERTINGGI di antara dua offer yang
 * dibandingkan) × 100, supaya hasilnya selalu skala 0–100 yang adil
 * dan mudah dijelaskan saat demo.
 * Kepemilikan file: Anggota C (Rehan).
 */
export const WORK_MODE_SCORE: Record<WorkMode, number> = {
  Remote: 100,
  Hybrid: 75,
  Onsite: 50,
};

export const BOBOT_GAJI = 0.5;
export const BOBOT_MODE = 0.25;
export const BOBOT_SKILL = 0.25;

export function getWorkModeScore(mode: WorkMode): number {
  return WORK_MODE_SCORE[mode];
}

/** Normalisasi gaji ke skala 0–100 terhadap gaji tertinggi yang dibandingkan */
export function normalizeSalary(salary: number, maxSalary: number): number {
  if (maxSalary <= 0) {
    return 0;
  }
  return (salary / maxSalary) * 100;
}

export interface OfferScoreResult {
  /** Total skor berbobot (dibulatkan 2 desimal) */
  total: number;
  /** Kontribusi komponen gaji (untuk ditampilkan di tabel comparator) */
  salaryPart: number;
  /** Kontribusi komponen mode kerja */
  modePart: number;
  /** Kontribusi komponen skill match */
  skillPart: number;
  salaryNormalized: number;
  modeScore: number;
}

export interface OfferScoreInput {
  salaryOffer: number;
  workMode: WorkMode;
  /** Skill Match % milik lamaran tersebut (dari utils/skillMatch.ts) */
  skillScore: number;
  /** Gaji tertinggi di antara dua offer yang dibandingkan */
  maxSalary: number;
}

export function computeOfferScore(input: OfferScoreInput): OfferScoreResult {
  const salaryNormalized = normalizeSalary(input.salaryOffer, input.maxSalary);
  const modeScore = getWorkModeScore(input.workMode);

  const salaryPart = salaryNormalized * BOBOT_GAJI;
  const modePart = modeScore * BOBOT_MODE;
  const skillPart = input.skillScore * BOBOT_SKILL;

  const total = Math.round((salaryPart + modePart + skillPart) * 100) / 100;

  return { total, salaryPart, modePart, skillPart, salaryNormalized, modeScore };
}
