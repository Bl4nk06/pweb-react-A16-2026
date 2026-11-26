import { CalendarDays, Clock, FileText, Ghost, ListChecks, Trash2, TimerReset, Wallet } from "lucide-react";
import type { Application } from "../../types/internship";
import { computeSkillMatch } from "../../utils/skillMatch";
import { isGhostingRisk } from "../../utils/ghostingHelper";
import { STATUS_LABELS } from "../../utils/stateMachine";
import { daysSince, formatDateTimeID, formatRupiah } from "../../utils/format";

/**
 * ============================================================
 * PipelineCard — 1 LAMARAN di War Room (Fitur 3, bagian Anggota B / Rido)
 * ============================================================
 * Menampilkan: status, versi CV, progress checklist (X/Y), Skill Match %,
 * badge "Rawan Ghosting" (derived via isGhostingRisk), jadwal interview,
 * nominal offer, dan tombol:
 *  - Detail  → buka modal detail (state machine, checklist, log, timer)
 *  - Simulasi +15 Hari → HANYA untuk status APPLIED/SCREENING (kunci TC 6);
 *    memundurkan lastUpdatedAt 15 hari lewat handler App agar badge
 *    Rawan Ghosting bisa diuji tanpa menunggu 2 minggu.
 *  - Hapus   → memicu alur Undo 5 detik (Fitur 6).
 *
 * Kepemilikan file: Anggota B (Rido).
 */
interface PipelineCardProps {
  app: Application;
  kaptenSkills: string[];
  onOpenDetail: (appId: string) => void;
  onDelete: (appId: string) => void;
  onSimulateGhosting: (appId: string) => void;
}

export function PipelineCard({
  app,
  kaptenSkills,
  onOpenDetail,
  onDelete,
  onSimulateGhosting,
}: PipelineCardProps) {
  const match = computeSkillMatch(kaptenSkills, app.requiredSkills);
  const ghosting = isGhostingRisk(app);
  const doneCount = app.checklist.filter((item) => item.done).length;
  const totalCount = app.checklist.length;
  const progressPercent = totalCount === 0 ? 0 : Math.round((doneCount / totalCount) * 100);
  // Aturan soal: tombol simulasi hanya untuk APPLIED / SCREENING
  const canSimulate = app.status === "APPLIED" || app.status === "SCREENING";

  return (
    <article className={`pipeline-card${ghosting ? " ghosting" : ""}`}>
      <header className="pipeline-head">
        <div>
          <h3 className="pipeline-company">{app.company}</h3>
          <p className="pipeline-role">{app.role}</p>
        </div>
        <span className={`status-badge status-${app.status}`}>{STATUS_LABELS[app.status]}</span>
      </header>

      <div className="pipeline-facts">
        <span className="fact">
          <FileText size={13} /> CV: {app.cvVersion ?? "—"}
        </span>
        <span className="fact">
          <ListChecks size={13} /> Checklist {doneCount}/{totalCount}
        </span>
        <span
          className={`match-pill ${match.score >= 70 ? "green" : match.score >= 40 ? "yellow" : "red"}`}
        >
          {match.score}% match
        </span>
      </div>

      {app.interviewDateTime !== undefined && (
        <p className="pipeline-note">
          <CalendarDays size={13} /> Interview: {formatDateTimeID(app.interviewDateTime)}
        </p>
      )}

      {app.status === "OFFER" && typeof app.salaryOffer === "number" && (
        <p className="pipeline-note offer">
          <Wallet size={13} /> Offer: {formatRupiah(app.salaryOffer)}
        </p>
      )}

      {ghosting && (
        <div className="ghosting-badge">
          <Ghost size={14} /> Rawan Ghosting — {daysSince(app.lastUpdatedAt)} hari tanpa kabar
        </div>
      )}

      <p className="pipeline-updated">
        <Clock size={12} /> Terakhir update: {formatDateTimeID(app.lastUpdatedAt)}
      </p>

      <div
        className="progress-bar"
        role="progressbar"
        aria-valuenow={doneCount}
        aria-valuemin={0}
        aria-valuemax={totalCount}
        aria-label={`Progress checklist ${doneCount} dari ${totalCount}`}
      >
        <div className="progress-fill" style={{ width: `${progressPercent}%` }} />
      </div>

      <footer className="pipeline-actions">
        <button
          type="button"
          className="btn btn-secondary btn-small"
          onClick={() => onOpenDetail(app.id)}
        >
          Detail
        </button>
        {canSimulate && (
          <button
            type="button"
            className="btn btn-ghost btn-small"
            onClick={() => onSimulateGhosting(app.id)}
            title="Mundurkan lastUpdatedAt 15 hari untuk menguji deteksi ghosting"
          >
            <TimerReset size={14} /> Simulasi +15 Hari
          </button>
        )}
        <button
          type="button"
          className="btn btn-danger btn-small"
          onClick={() => onDelete(app.id)}
        >
          <Trash2 size={14} /> Hapus
        </button>
      </footer>
    </article>
  );
}
