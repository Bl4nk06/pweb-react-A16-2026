import type { WorkMode } from "../types/internship";

/**
 * ============================================================
 * Helper format & konversi kecil — util bersama
 * ============================================================
 * Semua fungsi di sini MURNI dan dipakai lintas anggota:
 * - formatRupiah / formatDateTimeID / formatDateID → tampilan UI
 * - daysSince → jumlah hari sejak lastUpdatedAt (badge ghosting)
 * - deriveWorkMode → menerjemahkan teks lokasi lowongan menjadi WorkMode
 *   saat menyimpan lowongan dari Eksplorasi ke Wishlist
 */

export function formatRupiah(value: number): string {
  return `Rp ${value.toLocaleString("id-ID")}`;
}

export function formatDateTimeID(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso; // fallback: tampilkan mentah jika format tak dikenal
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

/** Jumlah hari penuh sejak `iso` sampai `now` (default sekarang) */
export function daysSince(iso: string, now: Date = new Date()): number {
  const diffMs = now.getTime() - new Date(iso).getTime();
  return Math.floor(diffMs / (24 * 60 * 60 * 1000));
}

/**
 * Menerjemahkan string lokasi lowongan (contoh: "Surabaya (Hybrid)",
 * "Remote — Worldwide") menjadi WorkMode untuk diisi otomatis saat
 * Kapten menyimpan lowongan ke Wishlist.
 */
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
