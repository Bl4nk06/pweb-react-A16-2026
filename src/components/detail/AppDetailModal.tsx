import { useState } from "react";
import type { FormEvent } from "react";
import {
  AlertTriangle,
  Check,
  ListChecks,
  NotebookPen,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import type { Application, ApplicationStatus, OperationResult, WorkMode } from "../../types/internship";
import {
  FINAL_STATUSES,
  STATUS_LABELS,
  getValidTargets,
  validateTransitionRequirements,
} from "../../utils/stateMachine";
import type { TransitionData } from "../../utils/stateMachine";
import { computeSkillMatch } from "../../utils/skillMatch";
import { formatDateID, formatDateTimeID, formatRupiah } from "../../utils/format";
import { InterviewTimer } from "./InterviewTimer";

/**
 * ============================================================
 * AppDetailModal — DETAIL LAMARAN (Fitur 4 + 5, bagian Anggota C / Rehan)
 * ============================================================
 * Modal dengan 4 tab:
 * 1. Status  → transisi hanya ke tujuan yang SAH menurut state machine
 *              (utils/stateMachine.ts), input kondisional muncul hanya untuk
 *              APPLIED / INTERVIEW / OFFER, ditambah tombol hapus lamaran.
 * 2. Checklist → nested checklist (array di dalam array). SEMUA perubahan
 *              dilakukan IMMUTABLE lewat handler App (map/filter/spread —
 *              DILARANG .push() atau mengubah properti objek langsung).
 * 3. Latihan Interview → InterviewTimer (cleanup clearInterval, TC 9).
 * 4. Log     → activity log otomatis (dibuat & perpindahan status) + catatan
 *              manual Kapten.
 *
 * Kepemilikan file: Anggota C (Rehan).
 */
type DetailTab = "status" | "checklist" | "timer" | "log";

interface AppDetailModalProps {
  /** Objek Application TERKINI dari App — setiap perubahan langsung terlihat */
  app: Application;
  kaptenSkills: string[];
  onClose: () => void;
  /** Validasi state machine + syarat dilakukan dua lapis (di sini & di App) */
  onMoveStatus: (to: ApplicationStatus, data: TransitionData) => OperationResult;
  onAddChecklist: (text: string) => OperationResult;
  onToggleChecklist: (itemId: string) => void;
  onDeleteChecklist: (itemId: string) => void;
  onAddNote: (message: string) => OperationResult;
  onDelete: () => void;
}

const WORK_MODES: WorkMode[] = ["Remote", "Hybrid", "Onsite"];

/** Petunjuk syarat per status tujuan (aturan "Syarat pindah status" dari soal) */
function requirementHint(target: ApplicationStatus): string {
  if (target === "APPLIED") return " — wajib isi Versi CV & Tanggal Lamar.";
  if (target === "INTERVIEW") return " — wajib isi Jadwal Interview (tanggal & jam).";
  if (target === "OFFER") return " — wajib isi Gaji (> 0) & Mode Kerja.";
  return "";
}

export function AppDetailModal({
  app,
  kaptenSkills,
  onClose,
  onMoveStatus,
  onAddChecklist,
  onToggleChecklist,
  onDeleteChecklist,
  onAddNote,
  onDelete,
}: AppDetailModalProps) {
  const [tab, setTab] = useState<DetailTab>("status");

  // --- State form transisi status ---
  const [targetStatus, setTargetStatus] = useState<ApplicationStatus | null>(null);
  const [cvVersion, setCvVersion] = useState("");
  const [appliedDate, setAppliedDate] = useState("");
  const [interviewDateTime, setInterviewDateTime] = useState("");
  const [salaryInput, setSalaryInput] = useState("");
  const [offerWorkMode, setOfferWorkMode] = useState<WorkMode>(app.workMode);
  const [transitionErrors, setTransitionErrors] = useState<string[]>([]);

  // --- State form checklist & catatan ---
  const [checklistText, setChecklistText] = useState("");
  const [checklistError, setChecklistError] = useState<string | null>(null);
  const [noteText, setNoteText] = useState("");
  const [noteError, setNoteError] = useState<string | null>(null);

  // --- Derived ---
  const match = computeSkillMatch(kaptenSkills, app.requiredSkills);
  const doneCount = app.checklist.filter((item) => item.done).length;
  const totalCount = app.checklist.length;
  const progressPercent = totalCount === 0 ? 0 : Math.round((doneCount / totalCount) * 100);
  const isFinal = FINAL_STATUSES.includes(app.status);
  const validTargets = getValidTargets(app.status);
  const sortedLogs = [...app.activityLogs].reverse(); // salinan dulu — .reverse() bersifat mutable!

  const pickTarget = (target: ApplicationStatus) => {
    setTargetStatus(target);
    setTransitionErrors([]);
    setCvVersion("");
    setAppliedDate("");
    setInterviewDateTime("");
    setSalaryInput("");
    setOfferWorkMode(app.workMode);
  };

  const buildTransitionData = (): TransitionData => ({
    cvVersion,
    appliedDate,
    interviewDateTime,
    salaryOffer: salaryInput.trim() === "" ? undefined : Number(salaryInput),
    workMode: offerWorkMode,
  });

  const handleMoveStatus = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (targetStatus === null) return;

    const data = buildTransitionData();

    // LAPIS 1: validasi syarat (inline error), LAPIS 2 ada di App.moveStatus
    const localErrors = validateTransitionRequirements(targetStatus, data);
    if (localErrors.length > 0) {
      setTransitionErrors(localErrors);
      return;
    }

    const result = onMoveStatus(targetStatus, data);
    if (!result.ok) {
      setTransitionErrors([result.error ?? "Perpindahan status gagal."]);
      return;
    }

    // Sukses → tutup form transisi
    setTargetStatus(null);
    setTransitionErrors([]);
  };

  const handleAddChecklist = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = onAddChecklist(checklistText);
    if (result.ok) {
      setChecklistText("");
      setChecklistError(null);
    } else {
      setChecklistError(result.error ?? "Item checklist tidak valid.");
    }
  };

  const handleAddNote = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = onAddNote(noteText);
    if (result.ok) {
      setNoteText("");
      setNoteError(null);
    } else {
      setNoteError(result.error ?? "Catatan tidak valid.");
    }
  };

  const tabs: { key: DetailTab; label: string }[] = [
    { key: "status", label: "Status" },
    { key: "checklist", label: `Checklist (${doneCount}/${totalCount})` },
    { key: "timer", label: "Latihan Interview" },
    { key: "log", label: `Log (${app.activityLogs.length})` },
  ];

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal detail-modal"
        role="dialog"
        aria-modal="true"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="modal-head">
          <div>
            <h2>{app.company}</h2>
            <p className="modal-subtitle">
              {app.role} · <span className={`status-badge status-${app.status}`}>{STATUS_LABELS[app.status]}</span>
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Tutup detail">
            <X size={18} />
          </button>
        </header>

        <nav className="modal-tabs">
          {tabs.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`modal-tab${tab === item.key ? " active" : ""}`}
              onClick={() => setTab(item.key)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="modal-body">
          {/* ================= TAB 1: STATUS / STATE MACHINE ================= */}
          {tab === "status" && (
            <section>
              <div className="detail-summary">
                <span>
                  Mode kerja: <strong>{app.workMode}</strong>
                </span>
                <span>
                  CV: <strong>{app.cvVersion ?? "—"}</strong>
                </span>
                <span>
                  Tgl lamar: <strong>{app.appliedDate ? formatDateID(app.appliedDate) : "—"}</strong>
                </span>
                <span>
                  Interview:{" "}
                  <strong>
                    {app.interviewDateTime ? formatDateTimeID(app.interviewDateTime) : "—"}
                  </strong>
                </span>
                <span>
                  Offer:{" "}
                  <strong>
                    {typeof app.salaryOffer === "number" ? formatRupiah(app.salaryOffer) : "—"}
                  </strong>
                </span>
                <span>
                  Skill match: <strong>{match.score}%</strong>
                </span>
              </div>

              <h3 className="section-title">Transisi Status (State Machine)</h3>
              <p className="section-hint">
                Hanya tujuan yang sah dari diagram yang ditampilkan. OFFER &amp; REJECTED final;
                hanya GHOSTED boleh kembali ke SCREENING.
              </p>

              {isFinal ? (
                <p className="final-note">
                  <AlertTriangle size={14} /> Status {STATUS_LABELS[app.status]} bersifat FINAL —
                  tidak bisa dipindah lagi.
                </p>
              ) : (
                <>
                  <div className="target-buttons">
                    {validTargets.map((target) => (
                      <button
                        key={target}
                        type="button"
                        className={`btn btn-small ${targetStatus === target ? "btn-primary" : "btn-secondary"}`}
                        onClick={() => pickTarget(target)}
                      >
                        → {STATUS_LABELS[target]}
                      </button>
                    ))}
                  </div>

                  {targetStatus !== null && (
                    <form className="transition-form" onSubmit={handleMoveStatus}>
                      <p className="transition-hint">
                        Pindah ke <strong>{STATUS_LABELS[targetStatus]}</strong>
                        {requirementHint(targetStatus)}
                      </p>

                      {targetStatus === "APPLIED" && (
                        <div className="field-row">
                          <label className="field">
                            Versi CV *
                            <input
                              className="input"
                              value={cvVersion}
                              onChange={(event) => setCvVersion(event.target.value)}
                              placeholder="Contoh: CV_Frontend_v3.pdf"
                            />
                          </label>
                          <label className="field">
                            Tanggal Lamar *
                            <input
                              className="input"
                              type="date"
                              value={appliedDate}
                              onChange={(event) => setAppliedDate(event.target.value)}
                            />
                          </label>
                        </div>
                      )}

                      {targetStatus === "INTERVIEW" && (
                        <label className="field">
                          Jadwal Interview *
                          <input
                            className="input"
                            type="datetime-local"
                            value={interviewDateTime}
                            onChange={(event) => setInterviewDateTime(event.target.value)}
                          />
                        </label>
                      )}

                      {targetStatus === "OFFER" && (
                        <div className="field-row">
                          <label className="field">
                            Uang Saku / Gaji (Rp) *
                            <input
                              className="input"
                              type="number"
                              min={1}
                              value={salaryInput}
                              onChange={(event) => setSalaryInput(event.target.value)}
                              placeholder="Contoh: 4500000"
                            />
                          </label>
                          <label className="field">
                            Mode Kerja *
                            <select
                              className="input"
                              value={offerWorkMode}
                              onChange={(event) => setOfferWorkMode(event.target.value as WorkMode)}
                            >
                              {WORK_MODES.map((mode) => (
                                <option key={mode} value={mode}>
                                  {mode}
                                </option>
                              ))}
                            </select>
                          </label>
                        </div>
                      )}

                      {transitionErrors.length > 0 && (
                        <ul className="error-list">
                          {transitionErrors.map((error) => (
                            <li key={error}>
                              <AlertTriangle size={13} /> {error}
                            </li>
                          ))}
                        </ul>
                      )}

                      <div className="form-actions">
                        <button type="submit" className="btn btn-primary">
                          <Check size={15} /> Konfirmasi Pindah Status
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          onClick={() => {
                            setTargetStatus(null);
                            setTransitionErrors([]);
                          }}
                        >
                          Batal
                        </button>
                      </div>
                    </form>
                  )}
                </>
              )}

              <div className="danger-zone">
                <button type="button" className="btn btn-danger" onClick={onDelete}>
                  <Trash2 size={15} /> Hapus Lamaran
                </button>
                <span className="danger-hint">Terhapus bisa di-Undo selama 5 detik.</span>
              </div>
            </section>
          )}

          {/* ================= TAB 2: NESTED CHECKLIST ================= */}
          {tab === "checklist" && (
            <section>
              <div className="progress-header">
                <strong>
                  <ListChecks size={15} /> Progress: {doneCount}/{totalCount} selesai
                </strong>
                <span>{progressPercent}%</span>
              </div>
              <div className="progress-bar big">
                <div className="progress-fill" style={{ width: `${progressPercent}%` }} />
              </div>

              <form className="checklist-form" onSubmit={handleAddChecklist}>
                <input
                  className="input"
                  value={checklistText}
                  onChange={(event) => {
                    setChecklistText(event.target.value);
                    if (checklistError !== null) setChecklistError(null);
                  }}
                  placeholder="Contoh: Riset rentang gaji posisi ini"
                />
                <button type="submit" className="btn btn-primary btn-small">
                  <Plus size={15} /> Tambah
                </button>
              </form>
              {checklistError !== null && <p className="error-text">{checklistError}</p>}

              {totalCount === 0 ? (
                <p className="empty-note">
                  Belum ada item checklist. Tambahkan langkah persiapan pertamamu.
                </p>
              ) : (
                <ul className="checklist-list">
                  {app.checklist.map((item) => (
                    <li key={item.id} className={item.done ? "done" : undefined}>
                      <label>
                        <input
                          type="checkbox"
                          checked={item.done}
                          onChange={() => onToggleChecklist(item.id)}
                        />
                        <span>{item.text}</span>
                      </label>
                      <button
                        type="button"
                        className="icon-btn danger"
                        onClick={() => onDeleteChecklist(item.id)}
                        aria-label={`Hapus item ${item.text}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <p className="section-hint">
                Update checklist dilakukan secara immutable (map/filter/spread) — data asli tidak
                pernah dimutasi, sehingga localStorage &amp; Undo Delete tetap aman.
              </p>
            </section>
          )}

          {/* ================= TAB 3: LATIHAN INTERVIEW (TIMER) ================= */}
          {tab === "timer" && <InterviewTimer />}

          {/* ================= TAB 4: ACTIVITY LOG ================= */}
          {tab === "log" && (
            <section>
              <form className="note-form" onSubmit={handleAddNote}>
                <textarea
                  className="input"
                  rows={2}
                  value={noteText}
                  onChange={(event) => {
                    setNoteText(event.target.value);
                    if (noteError !== null) setNoteError(null);
                  }}
                  placeholder="Tulis catatan manual, misal: HRD bilang hasil diumumkan minggu depan"
                />
                <button type="submit" className="btn btn-primary btn-small">
                  <NotebookPen size={15} /> Tambah Catatan
                </button>
              </form>
              {noteError !== null && <p className="error-text">{noteError}</p>}

              {app.activityLogs.length === 0 ? (
                <p className="empty-note">Belum ada aktivitas.</p>
              ) : (
                <ul className="log-list">
                  {sortedLogs.map((log) => (
                    <li key={log.id}>
                      <span className="log-time">{formatDateTimeID(log.timestamp)}</span>
                      <span className="log-msg">{log.message}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
