import { Banknote, Building2, Check, MapPin, Plus, X } from "lucide-react";
import type { JobListing, SkillMatchResult } from "../../types/internship";
import { computeSkillMatch } from "../../utils/skillMatch";

/**
 * ============================================================
 * JobCard — 1 LOWONGAN di Eksplorasi (Fitur 1, bagian Anggota A / Rafi)
 * ============================================================
 * - Match Score % dengan badge berwarna:
 *     HIJAU  >= 70%   KUNING 40–69%   MERAH < 40%
 * - Skill cocok (hijau) vs missing skills (merah) — dihitung langsung
 *   oleh computeSkillMatch (derived, bukan disimpan di state).
 * - Tombol "Simpan ke Wishlist" otomatis disabled jadi "Sudah Dilamar"
 *   jika pasangan company + role sudah ada di daftar lamaran (TC 4).
 *
 * Kepemilikan file: Anggota A (Rafi).
 */
interface JobCardProps {
  job: JobListing;
  kaptenSkills: string[];
  saved: boolean;
  onSave: (job: JobListing) => void;
}

/** Pemetaan skor → kelas warna badge (aturan warna dari soal) */
function matchBadgeClass(score: number): string {
  if (score >= 70) return "badge-match green";
  if (score >= 40) return "badge-match yellow";
  return "badge-match red";
}

export function JobCard({ job, kaptenSkills, saved, onSave }: JobCardProps) {
  const match: SkillMatchResult = computeSkillMatch(kaptenSkills, job.tags);

  return (
    <article className="job-card">
      <header className="job-card-head">
        <div>
          <h3 className="job-title">{job.title}</h3>
          <p className="job-company">
            <Building2 size={14} /> {job.company_name}
          </p>
        </div>
        <span className={matchBadgeClass(match.score)}>{match.score}% match</span>
      </header>

      <div className="job-meta">
        <span className="meta-item">
          <MapPin size={13} /> {job.candidate_required_location || "Lokasi tidak disebutkan"}
        </span>
        <span className="meta-item">
          <Banknote size={13} /> {job.salary || "Gaji tidak disebutkan"}
        </span>
        <span className="meta-item category-chip">{job.category}</span>
      </div>

      <div className="skill-row">
        {job.tags.length === 0 && (
          <span className="empty-note">Lowongan ini tidak mencantumkan detail skill.</span>
        )}
        {match.matched.map((skill) => (
          <span key={`matched-${skill}`} className="tag matched">
            <Check size={12} /> {skill}
          </span>
        ))}
        {match.missing.map((skill) => (
          <span key={`missing-${skill}`} className="tag missing">
            <X size={12} /> {skill}
          </span>
        ))}
      </div>

      <footer className="job-card-foot">
        <button
          type="button"
          className="btn btn-primary"
          disabled={saved}
          onClick={() => onSave(job)}
        >
          {saved ? (
            <>
              <Check size={15} /> Sudah Dilamar
            </>
          ) : (
            <>
              <Plus size={15} /> Simpan ke Wishlist
            </>
          )}
        </button>
      </footer>
    </article>
  );
}
