import type { WorkMode } from "../types/internship";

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

export function normalizeSalary(salary: number, maxSalary: number): number {
  if (maxSalary <= 0) {
    return 0;
  }
  return (salary / maxSalary) * 100;
}

export interface OfferScoreResult {
  total: number;
  salaryPart: number;
  modePart: number;
  skillPart: number;
  salaryNormalized: number;
  modeScore: number;
}

export interface OfferScoreInput {
  salaryOffer: number;
  workMode: WorkMode;
  skillScore: number;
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
