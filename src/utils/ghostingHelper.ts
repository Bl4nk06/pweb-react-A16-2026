import type { Application } from "../types/internship";

export const GHOSTING_THRESHOLD_DAYS = 14;
const GHOSTING_THRESHOLD_MS = GHOSTING_THRESHOLD_DAYS * 24 * 60 * 60 * 1000;

function isGhostableStatus(status: Application["status"]): boolean {
  return status === "APPLIED" || status === "SCREENING";
}

export function isGhostingRisk(app: Application, now: Date = new Date()): boolean {
  if (!isGhostableStatus(app.status)) {
    return false;
  }

  const updatedMs = new Date(app.lastUpdatedAt).getTime();
  if (Number.isNaN(updatedMs)) {
    return false;
  }

  return now.getTime() - updatedMs > GHOSTING_THRESHOLD_MS;
}

export function countGhostingRisk(
  applications: Application[],
  now: Date = new Date(),
): number {
  return applications.filter((app) => isGhostingRisk(app, now)).length;
}