import type { WorkMode } from "../types/internship";

export function formatRupiah(value: number): string {
  return `Rp ${value.toLocaleString("id-ID")}`;
}

export function formatDateTimeID(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDateID(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleDateString("id-ID", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function daysSince(iso: string, now: Date = new Date()): number {
  const diffMs = now.getTime() - new Date(iso).getTime();
  return Math.floor(diffMs / (24 * 60 * 60 * 1000));
}

export function deriveWorkMode(location: string): WorkMode {
  const text = location.toLowerCase();
  if (text.includes("remote")) {
    return "Remote";
  }
  if (text.includes("hybrid")) {
    return "Hybrid";
  }
  return "Onsite";
}
