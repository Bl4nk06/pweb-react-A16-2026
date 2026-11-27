import type { DataSource, JobListing } from "../types/internship";

/**
 * ============================================================
 * Service Fetch Lowongan (bagian Anggota A / Rafi)
 * ============================================================
 * Satu-satunya tempat aplikasi menyentuh jaringan (Fitur 1).
 * - Sumber UTAMA : Remotive API (gratis, tanpa API key, mendukung CORS)
 *   https://remotive.com/api/remote-jobs?category=software-dev&limit=30
 * - Sumber CADANGAN : /magang-fallback.json (15 lowongan magang Indonesia)
 *
 * Semua fungsi menerima `AbortSignal` opsional supaya komponen bisa
 * membatalkan request lewat AbortController saat unmount / ganti sumber
 * (mencegah race condition dan memory leak).
 * Kepemilikan file: Anggota A (Rafi).
 */

export const REMOTIVE_API_URL =
  "https://remotive.com/api/remote-jobs?category=software-dev&limit=30";
export const FALLBACK_JSON_URL = "/magang-fallback.json";

/** Bentuk mentahan satu job dari Remotive API (field bisa null) */
interface RemotiveJob {
  id: number;
  title: string;
  company_name?: string;
  category?: string;
  candidate_required_location?: string;
  salary?: string | null;
  tags?: string[] | null;
}

interface RemotiveApiResponse {
  jobs?: RemotiveJob[] | null;
}

/**
 * Memetakan job mentahan Remotive → JobListing kontrak kita.
 * Field opsional/null diberi nilai default agar UI tidak crash.
 */
function mapRemotiveJob(job: RemotiveJob): JobListing {
  return {
    id: job.id,
    title: job.title,
    company_name: job.company_name ?? "Tanpa Nama Perusahaan",
    category: job.category ?? "Software Development",
    candidate_required_location: job.candidate_required_location ?? "Remote",
    salary: job.salary ?? "",
    tags: job.tags ?? [],
  };
}

export async function fetchRemotiveJobs(signal?: AbortSignal): Promise<JobListing[]> {
  const response = await fetch(REMOTIVE_API_URL, { signal });
  if (!response.ok) {
    throw new Error(`Remotive API menolak request (HTTP ${response.status}).`);
  }
  const data = (await response.json()) as RemotiveApiResponse;
  return (data.jobs ?? []).map(mapRemotiveJob);
}

export async function fetchLocalJobs(signal?: AbortSignal): Promise<JobListing[]> {
  const response = await fetch(FALLBACK_JSON_URL, { signal });
  if (!response.ok) {
    throw new Error(`Dataset lokal gagal dimuat (HTTP ${response.status}).`);
  }
  return (await response.json()) as JobListing[];
}

/**
 * Fungsi gerbang: ambil lowongan sesuai sumber data yang dipilih user
 * (toggle di SkillSidebar). Error sengaja DILEMPAR, bukan ditelan,
 * agar komponen bisa menampilkan state Error + tombol Coba Lagi/Fallback.
 */
export async function fetchJobs(
  source: DataSource,
  signal?: AbortSignal,
): Promise<JobListing[]> {
  if (source === "remotive") {
    return fetchRemotiveJobs(signal);
  }
  return fetchLocalJobs(signal);
}
