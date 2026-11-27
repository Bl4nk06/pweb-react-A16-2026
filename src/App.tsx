import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Briefcase,
  Compass,
  Download,
  LayoutDashboard,
  ListChecks,
  Moon,
  Plus,
  Sun,
  Upload,
} from "lucide-react";
import { JobExplorer } from "./components/explorer/JobExplorer";
import { ManualAppModal } from "./components/form/ManualAppModal";
import { PipelineBoard } from "./components/pipeline/PipelineBoard";
import { ConflictBanner } from "./components/pipeline/ConflictBanner";
import { UndoToast } from "./components/common/UndoToast";
import { AppDetailModal } from "./components/detail/AppDetailModal";
import { StatsCards } from "./components/dashboard/StatsCards";
import { OfferComparator } from "./components/offer/OfferComparator";
import { useLocalStorage } from "./hooks/useLocalStorage";
import { findScheduleConflicts } from "./utils/scheduleConflict";
import { canTransition, validateTransitionRequirements } from "./utils/stateMachine";
import type { TransitionData } from "./utils/stateMachine";
import { deriveWorkMode } from "./utils/format";
import type {
  ActivityLog,
  Application,
  ApplicationStatus,
  DataSource,
  JobListing,
  NewApplicationInput,
  OperationResult,
} from "./types/internship";

/**
 * ============================================================
 * App.tsx — PENGHUBUNG STATE UTAMA (kerangka modular, sesuai strategi kelompok)
 * ============================================================
 * App TIDAK berisi logika bisnis — semua aturan dititipkan ke utils murni:
 * - state machine        → utils/stateMachine.ts      (Anggota C / Rehan)
 * - skill match          → utils/skillMatch.ts        (Anggota A / Rafi)
 * - ghosting & bentrok   → utils/ghostingHelper.ts,
 *                          utils/scheduleConflict.ts  (Anggota B / Rido)
 * App hanya:
 * 1. Memiliki state utama `applications` & `kaptenSkills` via useLocalStorage
 *    (Fitur 6 — persisten setelah refresh, TC 8).
 * 2. Menyediakan handler IMMUTABLE (map/filter/spread, tanpa .push()) untuk
 *    komponen milik A, B, dan C.
 * 3. Merender ConflictBanner DI ATAS halaman dari SELURUH data (TC 7).
 * 4. Mengelola alur Undo Delete (state `lastDeleted`, timer 5 dtk ada di
 *    UndoToast dengan useRef — Fitur 6).
 */

type TabKey = "explorer" | "warroom" | "dashboard";

/** Entry untuk alur Undo Delete: objek utuh + posisi asli di array */
interface LastDeletedEntry {
  app: Application;
  index: number;
}

const DEFAULT_KAPTEN_SKILLS: string[] = ["React", "TypeScript", "CSS"];
const DEFAULT_CHECKLIST_TEXTS: string[] = [
  "Riset perusahaan & role",
  "Siapkan CV versi terbaru",
  "Tulis cover letter singkat",
  "Latihan jawab interview umum",
];
const GHOSTING_SIMULATION_DAYS = 15;

function createId(): string {
  return crypto.randomUUID();
}

function buildLog(message: string): ActivityLog {
  return { id: createId(), timestamp: new Date().toISOString(), message };
}

function createDefaultChecklist() {
  return DEFAULT_CHECKLIST_TEXTS.map((text) => ({ id: createId(), text, done: false }));
}

/** Type predicate untuk validasi file backup JSON (fitur bonus) */
function isValidBackupData(
  value: unknown,
): value is { kaptenSkills: string[]; applications: Application[] } {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as { kaptenSkills?: unknown; applications?: unknown };
  if (!Array.isArray(candidate.kaptenSkills) || !Array.isArray(candidate.applications)) {
    return false;
  }
  const skillsOk = (candidate.kaptenSkills as unknown[]).every(
    (skill) => typeof skill === "string",
  );
  const appsOk = (candidate.applications as unknown[]).every((item) => {
    if (typeof item !== "object" || item === null) return false;
    const app = item as Partial<Application>;
    return (
      typeof app.id === "string" &&
      typeof app.company === "string" &&
      typeof app.role === "string" &&
      Array.isArray(app.checklist) &&
      Array.isArray(app.activityLogs)
    );
  });
  return skillsOk && appsOk;
}

export default function App() {
  // ==================== STATE UTAMA (persisten — Fitur 6) ====================
  const [applications, setApplications] = useLocalStorage<Application[]>("amg-applications", []);
  const [kaptenSkills, setKaptenSkills] = useLocalStorage<string[]>(
    "amg-kapten-skills",
    DEFAULT_KAPTEN_SKILLS,
  );
  // BONUS: dark mode juga pakai useLocalStorage
  const [isDarkMode, setIsDarkMode] = useLocalStorage<boolean>("amg-dark-mode", false);

  // ==================== STATE UI (tidak perlu persisten) ====================
  const [activeTab, setActiveTab] = useState<TabKey>("explorer");
  const [dataSource, setDataSource] = useState<DataSource>("remotive");
  const [showManualForm, setShowManualForm] = useState(false);
  const [detailAppId, setDetailAppId] = useState<string | null>(null);
  const [lastDeleted, setLastDeleted] = useState<LastDeletedEntry | null>(null);

  // BONUS Dark Mode: sinkronkan class pada <html> dengan CSS variables
  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDarkMode);
  }, [isDarkMode]);

  // ==================== DERIVED STATE ====================
  // Bentrok jadwal dihitung dari SELURUH applications (bukan hasil filter) —
  // inilah yang membuat banner tetap tampil meski filter War Room aktif (TC 7).
  const conflicts = useMemo(() => findScheduleConflicts(applications), [applications]);
  const detailApp = applications.find((app) => app.id === detailAppId) ?? null;

  // ==================== SKILL KAPTEN (Fitur 1) ====================
  const addSkill = useCallback(
    (rawSkill: string): OperationResult => {
      const skill = rawSkill.trim();
      if (skill === "") {
        return { ok: false, error: "Skill tidak boleh kosong." };
      }
      // Anti-duplikat skill, case-insensitive (aturan soal)
      if (kaptenSkills.some((item) => item.toLowerCase() === skill.toLowerCase())) {
        return {
          ok: false,
          error: `Skill "${skill}" sudah ada di profil (tidak peduli huruf besar/kecil).`,
        };
      }
      setKaptenSkills((prev) => [...prev, skill]);
      return { ok: true };
    },
    [kaptenSkills, setKaptenSkills],
  );

  const removeSkill = useCallback(
    (skill: string) => {
      setKaptenSkills((prev) => prev.filter((item) => item !== skill));
    },
    [setKaptenSkills],
  );

  // ==================== ANTI-DUPLIKAT LAMARAN (aturan main soal) ====================
  const isDuplicateApplication = useCallback(
    (company: string, role: string): boolean => {
      return applications.some(
        (app) =>
          app.company.trim().toLowerCase() === company.trim().toLowerCase() &&
          app.role.trim().toLowerCase() === role.trim().toLowerCase(),
      );
    },
    [applications],
  );

  // ==================== BUAT LAMARAN (Fitur 1 & 2) ====================
  const addApplicationFromForm = useCallback(
    (input: NewApplicationInput): OperationResult => {
      // Validasi kedua di level App (pertama ada di modal) — belt & suspenders
      if (isDuplicateApplication(input.company, input.role)) {
        return {
          ok: false,
          error: `Duplikat ditolak: lamaran "${input.role}" @ "${input.company}" sudah ada di daftar.`,
        };
      }
      const newApp: Application = {
        id: createId(),
        company: input.company.trim(),
        role: input.role.trim(),
        workMode: input.workMode,
        status: input.status,
        requiredSkills: input.requiredSkills,
        cvVersion: input.cvVersion,
        appliedDate: input.appliedDate,
        lastUpdatedAt: new Date().toISOString(),
        checklist: createDefaultChecklist(),
        activityLogs: [
          buildLog(
            `Lamaran dibuat manual dengan status ${input.status}` +
              (input.cvVersion !== undefined ? ` (CV: ${input.cvVersion}` : "") +
              (input.appliedDate !== undefined ? `, tgl lamar: ${input.appliedDate})` : ")"),
          ),
        ],
      };
      setApplications((prev) => [...prev, newApp]);
      return { ok: true };
    },
    [isDuplicateApplication, setApplications],
  );

  const addApplicationFromJob = useCallback(
    (job: JobListing): OperationResult => {
      if (isDuplicateApplication(job.company_name, job.title)) {
        return {
          ok: false,
          error: `Sudah dilamar: "${job.title}" @ "${job.company_name}" ada di daftar lamaran.`,
        };
      }
      const workMode = deriveWorkMode(job.candidate_required_location);
      const newApp: Application = {
        id: createId(),
        company: job.company_name.trim(),
        role: job.title.trim(),
        workMode,
        status: "WISHLIST",
        requiredSkills: [...job.tags],
        lastUpdatedAt: new Date().toISOString(),
        checklist: createDefaultChecklist(),
        activityLogs: [
          buildLog(
            `Lamaran dibuat dari Eksplorasi Lowongan (status Wishlist) — mode kerja terdeteksi otomatis: ${workMode}.`,
          ),
        ],
      };
      setApplications((prev) => [...prev, newApp]);
      return { ok: true };
    },
    [isDuplicateApplication, setApplications],
  );

  // ==================== TRANSISI STATUS (Fitur 4 — dua lapis validasi) ====================
  const moveStatus = useCallback(
    (appId: string, to: ApplicationStatus, data: TransitionData): OperationResult => {
      const current = applications.find((app) => app.id === appId);
      if (current === undefined) {
        return { ok: false, error: "Lamaran tidak ditemukan." };
      }
      // LAPIS validasi ke-2: state machine (ke-1 ada di AppDetailModal)
      if (!canTransition(current.status, to)) {
        return {
          ok: false,
          error: `Transisi ${current.status} → ${to} TIDAK sah menurut state machine.`,
        };
      }
      const errors = validateTransitionRequirements(to, data);
      if (errors.length > 0) {
        return { ok: false, error: errors.join(" ") };
      }

      setApplications((prev) =>
        prev.map((app) => {
          if (app.id !== appId) return app;
          // IMMUTABLE: objek baru via spread, field kondisional hanya diisi
          // saat pindah ke status yang mensyaratkannya (aturan soal)
          return {
            ...app,
            status: to,
            cvVersion: to === "APPLIED" ? (data.cvVersion ?? app.cvVersion) : app.cvVersion,
            appliedDate:
              to === "APPLIED" ? (data.appliedDate ?? app.appliedDate) : app.appliedDate,
            interviewDateTime:
              to === "INTERVIEW"
                ? (data.interviewDateTime ?? app.interviewDateTime)
                : app.interviewDateTime,
            salaryOffer:
              to === "OFFER" ? (data.salaryOffer ?? app.salaryOffer) : app.salaryOffer,
            workMode:
              to === "OFFER" && data.workMode !== undefined ? data.workMode : app.workMode,
            lastUpdatedAt: new Date().toISOString(),
            // Activity log otomatis untuk setiap perpindahan status (Fitur 4)
            activityLogs: [
              ...app.activityLogs,
              buildLog(`Status berubah: ${current.status} → ${to}.`),
            ],
          };
        }),
      );
      return { ok: true };
    },
    [applications, setApplications],
  );

  // ==================== CHECKLIST (Fitur 4 — nested immutable) ====================
  const addChecklistItem = useCallback(
    (appId: string, rawText: string): OperationResult => {
      const text = rawText.trim();
      if (text === "") {
        return { ok: false, error: "Item checklist tidak boleh kosong." };
      }
      setApplications((prev) =>
        prev.map((app) =>
          app.id !== appId
            ? app
            : {
                ...app,
                // IMMUTABLE: spread array lama + item baru (DILARANG .push())
                checklist: [...app.checklist, { id: createId(), text, done: false }],
              },
        ),
      );
      return { ok: true };
    },
    [setApplications],
  );

  const toggleChecklistItem = useCallback(
    (appId: string, itemId: string) => {
      setApplications((prev) =>
        prev.map((app) =>
          app.id !== appId
            ? app
            : {
                ...app,
                // IMMUTABLE: map → objek item baru, properti asli tidak diubah langsung
                checklist: app.checklist.map((item) =>
                  item.id === itemId ? { ...item, done: !item.done } : item,
                ),
              },
        ),
      );
    },
    [setApplications],
  );

  const deleteChecklistItem = useCallback(
    (appId: string, itemId: string) => {
      setApplications((prev) =>
        prev.map((app) =>
          app.id !== appId
            ? app
            : { ...app, checklist: app.checklist.filter((item) => item.id !== itemId) },
        ),
      );
    },
    [setApplications],
  );

  // ==================== ACTIVITY LOG MANUAL & SIMULASI GHOSTING ====================
  const addManualNote = useCallback(
    (appId: string, rawMessage: string): OperationResult => {
      const message = rawMessage.trim();
      if (message === "") {
        return { ok: false, error: "Catatan tidak boleh kosong." };
      }
      setApplications((prev) =>
        prev.map((app) =>
          app.id !== appId
            ? app
            : {
                ...app,
                activityLogs: [
                  ...app.activityLogs,
                  buildLog(`Catatan Kapten: ${message}`),
                ],
              },
        ),
      );
      return { ok: true };
    },
    [setApplications],
  );

  const simulateGhosting = useCallback(
    (appId: string) => {
      setApplications((prev) =>
        prev.map((app) =>
          app.id !== appId
            ? app
            : {
                ...app,
                // Mundurkan lastUpdatedAt 15 hari → badge Rawan Ghosting muncul (TC 6)
                lastUpdatedAt: new Date(
                  Date.now() - GHOSTING_SIMULATION_DAYS * 24 * 60 * 60 * 1000,
                ).toISOString(),
                activityLogs: [
                  ...app.activityLogs,
                  buildLog(
                    `[Simulasi] lastUpdatedAt dimundurkan ${GHOSTING_SIMULATION_DAYS} hari untuk menguji badge Rawan Ghosting.`,
                  ),
                ],
              },
        ),
      );
    },
    [setApplications],
  );

  // ==================== HAPUS + UNDO DELETE (Fitur 6) ====================
  const deleteApplication = useCallback(
    (appId: string) => {
      const index = applications.findIndex((app) => app.id === appId);
      if (index === -1) return;
      const removed = applications[index];
      if (detailAppId === appId) {
        setDetailAppId(null);
      }
      // Objek utuh disimpan (checklist & activityLogs ikut) — Undo mengembalikan utuh
      setLastDeleted({ app: removed, index });
      setApplications((prev) => prev.filter((app) => app.id !== appId));
    },
    [applications, detailAppId, setApplications],
  );

  const undoDelete = useCallback(() => {
    if (lastDeleted === null) return;
    const restoreIndex = Math.min(lastDeleted.index, applications.length);
    setApplications((prev) => {
      const next = [...prev]; // salinan dulu, lalu sisipkan pada posisi asli
      next.splice(restoreIndex, 0, lastDeleted.app);
      return next;
    });
    setLastDeleted(null); // → UndoToast membersihkan timernya sendiri (cleanup)
  }, [lastDeleted, applications.length, setApplications]);

  const dismissUndo = useCallback(() => setLastDeleted(null), []);

  // ==================== BONUS: EXPORT / IMPORT BACKUP JSON ====================
  const exportBackup = useCallback(() => {
    const payload = {
      app: "Aku Mw Magang",
      exportedAt: new Date().toISOString(),
      kaptenSkills,
      applications,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `aku-mw-magang-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }, [applications, kaptenSkills]);

  const importBackup = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const parsed: unknown = JSON.parse(text);
        if (!isValidBackupData(parsed)) {
          window.alert("Import gagal: struktur file backup tidak dikenal.");
          return;
        }
        setApplications(parsed.applications);
        setKaptenSkills(parsed.kaptenSkills);
        window.alert(
          `Import sukses: ${parsed.applications.length} lamaran & ${parsed.kaptenSkills.length} skill.`,
        );
      } catch {
        window.alert("Import gagal: file bukan JSON yang valid.");
      }
    },
    [setApplications, setKaptenSkills],
  );

  const openDetail = useCallback((appId: string) => setDetailAppId(appId), []);

  // ==================== RENDER ====================
  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">
          <span className="brand-logo">
            <Briefcase size={22} />
          </span>
          <div>
            <div className="brand-heading">
              <h1 className="brand-title">Aku Mw Magang</h1>
              <span className="issue-tag">ISSUE #16 · WAR ROOM</span>
            </div>
            <p className="brand-subtitle">
              War Room lamaran Kapten — dari eksplorasi lowongan sampai offer.
            </p>
          </div>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="btn btn-primary btn-small"
            onClick={() => setShowManualForm(true)}
          >
            <Plus size={15} /> Tambah Manual
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-small"
            onClick={exportBackup}
            title="Bonus: export semua data ke file JSON"
          >
            <Download size={15} /> Export
          </button>
          <input
            id="import-backup"
            type="file"
            accept="application/json"
            className="hidden-file-input"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file !== undefined) {
                void importBackup(file);
              }
              event.target.value = ""; // reset agar file yang sama bisa diimpor ulang
            }}
          />
          <label htmlFor="import-backup" className="btn btn-ghost btn-small" title="Bonus: import backup JSON">
            <Upload size={15} /> Import
          </label>
          <button
            type="button"
            className="icon-btn theme-toggle"
            onClick={() => setIsDarkMode((prev) => !prev)}
            aria-label={isDarkMode ? "Aktifkan mode terang" : "Aktifkan mode gelap"}
            title="Bonus: dark mode (tersimpan otomatis)"
          >
            {isDarkMode ? <Sun size={17} /> : <Moon size={17} />}
          </button>
        </div>
      </header>

      <nav className="tab-bar" aria-label="Navigasi utama">
        <button
          type="button"
          className={`tab${activeTab === "explorer" ? " active" : ""}`}
          onClick={() => setActiveTab("explorer")}
        >
          <span className="tab-index">01</span>
          <Compass size={16} /> Eksplorasi
        </button>
        <button
          type="button"
          className={`tab${activeTab === "warroom" ? " active" : ""}`}
          onClick={() => setActiveTab("warroom")}
        >
          <span className="tab-index">02</span>
          <ListChecks size={16} /> War Room
          <span className="tab-badge">{applications.length}</span>
        </button>
        <button
          type="button"
          className={`tab${activeTab === "dashboard" ? " active" : ""}`}
          onClick={() => setActiveTab("dashboard")}
        >
          <span className="tab-index">03</span>
          <LayoutDashboard size={16} /> Dashboard
        </button>
      </nav>

      {/* Banner bentrok: dirender DI ATAS halaman & di luar filter (Fitur 3 / TC 7) */}
      <ConflictBanner conflicts={conflicts} onOpenDetail={openDetail} />

      <main className="main-content">
        {activeTab === "explorer" && (
          <JobExplorer
            kaptenSkills={kaptenSkills}
            applications={applications}
            dataSource={dataSource}
            onDataSourceChange={setDataSource}
            onAddSkill={addSkill}
            onRemoveSkill={removeSkill}
            onSaveJob={addApplicationFromJob}
          />
        )}

        {activeTab === "warroom" && (
          <PipelineBoard
            applications={applications}
            kaptenSkills={kaptenSkills}
            onOpenDetail={openDetail}
            onDelete={deleteApplication}
            onSimulateGhosting={simulateGhosting}
          />
        )}

        {activeTab === "dashboard" && (
          <div className="dashboard-stack">
            <StatsCards applications={applications} />
            <OfferComparator applications={applications} kaptenSkills={kaptenSkills} />
          </div>
        )}
      </main>

      <footer className="app-footer">
        <p>
          Kelompok A16 — Pemrograman Web · React 19 + TypeScript + Vite · Rafi (A) · Rido (B) ·
          Rehan (C)
        </p>
      </footer>

      {/* Toast Undo — timer 5 detik dikelola internal dengan useRef (Fitur 6) */}
      <UndoToast
        deletedApp={lastDeleted?.app ?? null}
        onUndo={undoDelete}
        onExpire={dismissUndo}
      />

      {/* Fitur 2: form tambah lamaran manual */}
      <ManualAppModal
        open={showManualForm}
        applications={applications}
        onClose={() => setShowManualForm(false)}
        onSubmit={addApplicationFromForm}
      />

      {/* Fitur 4 & 5: detail lamaran (state machine, checklist, log, timer) */}
      {detailApp !== null && (
        <AppDetailModal
          app={detailApp}
          kaptenSkills={kaptenSkills}
          onClose={() => setDetailAppId(null)}
          onMoveStatus={(to, data) => moveStatus(detailApp.id, to, data)}
          onAddChecklist={(text) => addChecklistItem(detailApp.id, text)}
          onToggleChecklist={(itemId) => toggleChecklistItem(detailApp.id, itemId)}
          onDeleteChecklist={(itemId) => deleteChecklistItem(detailApp.id, itemId)}
          onAddNote={(message) => addManualNote(detailApp.id, message)}
          onDelete={() => deleteApplication(detailApp.id)}
        />
      )}
    </div>
  );
}
