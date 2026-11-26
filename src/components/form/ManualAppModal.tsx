import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { AlertCircle, X } from "lucide-react";
import type {
  Application,
  InitialStatus,
  NewApplicationInput,
  OperationResult,
  WorkMode,
} from "../../types/internship";

/**
 * ============================================================
 * ManualAppModal — FORM TAMBAH LAMARAN MANUAL (Fitur 2, bagian Anggota A / Rafi)
 * ============================================================
 * - Form TERKONTROL PENUH: setiap input punya `value` + `onChange`.
 * - Input: Perusahaan, Posisi/Role, Mode Kerja, Status Awal (WISHLIST/APPLIED),
 *   Required Skills (dipisah koma).
 * - KONDISIONAL: jika Status Awal = APPLIED, field cvVersion & appliedDate
 *   muncul otomatis dan WAJIB diisi (aturan soal).
 * - VALIDASI: tolak input kosong & duplikat company + role (case-insensitive).
 * - AUTO-FOCUS useRef: jika submit gagal, kursor otomatis lompat ke
 *   INPUT PERTAMA yang error (kunci Testcase 4).
 *
 * Kepemilikan file: Anggota A (Rafi).
 */
interface ManualAppModalProps {
  open: boolean;
  /** Dipakai untuk cek duplikat company + role sebelum submit */
  applications: Application[];
  onClose: () => void;
  onSubmit: (input: NewApplicationInput) => OperationResult;
}

/** Peta pesan error per field (general = error lintas field, mis. duplikat) */
interface FormErrors {
  company?: string;
  role?: string;
  requiredSkills?: string;
  cvVersion?: string;
  appliedDate?: string;
  general?: string;
}

const WORK_MODES: WorkMode[] = ["Remote", "Hybrid", "Onsite"];
const INITIAL_STATUSES: InitialStatus[] = ["WISHLIST", "APPLIED"];

export function ManualAppModal({ open, applications, onClose, onSubmit }: ManualAppModalProps) {
  // --- Nilai form (terkontrol penuh) ---
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [workMode, setWorkMode] = useState<WorkMode>("Remote");
  const [status, setStatus] = useState<InitialStatus>("WISHLIST");
  const [skillsText, setSkillsText] = useState("");
  const [cvVersion, setCvVersion] = useState("");
  const [appliedDate, setAppliedDate] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});

  // --- useRef per input untuk auto-focus ke field error pertama ---
  const companyRef = useRef<HTMLInputElement | null>(null);
  const roleRef = useRef<HTMLInputElement | null>(null);
  const skillsRef = useRef<HTMLInputElement | null>(null);
  const cvRef = useRef<HTMLInputElement | null>(null);
  const dateRef = useRef<HTMLInputElement | null>(null);

  // Semua hook di atas early-return — urutan hook selalu konsisten antar render.
  if (!open) return null;

  /** Lompat ke input pertama yang error — INTI dari penggunaan useRef di fitur ini */
  const focusFirstError = (errorObject: FormErrors) => {
    if (errorObject.company !== undefined) {
      companyRef.current?.focus();
      return;
    }
    if (errorObject.role !== undefined) {
      roleRef.current?.focus();
      return;
    }
    if (errorObject.requiredSkills !== undefined) {
      skillsRef.current?.focus();
      return;
    }
    if (errorObject.cvVersion !== undefined) {
      cvRef.current?.focus();
      return;
    }
    if (errorObject.appliedDate !== undefined) {
      dateRef.current?.focus();
      return;
    }
    if (errorObject.general !== undefined) {
      companyRef.current?.focus();
    }
  };

  const resetForm = () => {
    setCompany("");
    setRole("");
    setWorkMode("Remote");
    setStatus("WISHLIST");
    setSkillsText("");
    setCvVersion("");
    setAppliedDate("");
    setErrors({});
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: FormErrors = {};

    // 1) Tolak input kosong
    if (company.trim() === "") nextErrors.company = "Nama perusahaan wajib diisi.";
    if (role.trim() === "") nextErrors.role = "Posisi/role wajib diisi.";
    const parsedSkills = skillsText
      .split(",")
      .map((skill) => skill.trim())
      .filter((skill) => skill !== "");
    if (parsedSkills.length === 0) {
      nextErrors.requiredSkills = "Isi minimal satu skill (pisahkan dengan koma).";
    }

    // 2) Syarat kondisional status awal = APPLIED
    if (status === "APPLIED") {
      if (cvVersion.trim() === "") {
        nextErrors.cvVersion = "Versi CV wajib diisi karena status awal Applied.";
      }
      if (appliedDate.trim() === "") {
        nextErrors.appliedDate = "Tanggal lamar wajib diisi karena status awal Applied.";
      }
    }

    // 3) Tolak duplikat company + role (case-insensitive — aturan anti-duplikat soal)
    if (Object.keys(nextErrors).length === 0) {
      const isDuplicate = applications.some(
        (app) =>
          app.company.trim().toLowerCase() === company.trim().toLowerCase() &&
          app.role.trim().toLowerCase() === role.trim().toLowerCase(),
      );
      if (isDuplicate) {
        nextErrors.general = `Duplikat ditolak: "${role}" @ "${company}" sudah ada di daftar lamaran.`;
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      focusFirstError(nextErrors);
      return;
    }

    // Validasi lolos → simpan lewat handler App (yang juga memvalidasi ulang,
    // pola belt & suspenders agar aturan anti-duplikat tak bisa ditembus).
    const result = onSubmit({
      company,
      role,
      workMode,
      status,
      requiredSkills: parsedSkills,
      cvVersion: status === "APPLIED" ? cvVersion.trim() : undefined,
      appliedDate: status === "APPLIED" ? appliedDate : undefined,
    });

    if (!result.ok) {
      setErrors({ general: result.error ?? "Gagal menyimpan lamaran." });
      companyRef.current?.focus();
      return;
    }

    resetForm();
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal form-modal"
        role="dialog"
        aria-modal="true"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="modal-head">
          <div>
            <h2>Tambah Lamaran Manual</h2>
            <p className="modal-subtitle">Untuk lowongan yang tidak ada di daftar eksplorasi.</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Tutup form">
            <X size={18} />
          </button>
        </header>

        <form className="modal-body" onSubmit={handleSubmit} noValidate>
          {errors.general !== undefined && (
            <p className="error-text general-error">
              <AlertCircle size={14} /> {errors.general}
            </p>
          )}

          <label className="field">
            Nama Perusahaan *
            <input
              ref={companyRef}
              className="input"
              value={company}
              onChange={(event) => {
                setCompany(event.target.value);
                setErrors((prev) => ({ ...prev, company: undefined, general: undefined }));
              }}
              placeholder="Contoh: Nusantara Cloud"
            />
            {errors.company !== undefined && <span className="error-text">{errors.company}</span>}
          </label>

          <label className="field">
            Posisi / Role *
            <input
              ref={roleRef}
              className="input"
              value={role}
              onChange={(event) => {
                setRole(event.target.value);
                setErrors((prev) => ({ ...prev, role: undefined, general: undefined }));
              }}
              placeholder="Contoh: Frontend Intern"
            />
            {errors.role !== undefined && <span className="error-text">{errors.role}</span>}
          </label>

          <div className="field-row">
            <label className="field">
              Mode Kerja
              <select
                className="input"
                value={workMode}
                onChange={(event) => setWorkMode(event.target.value as WorkMode)}
              >
                {WORK_MODES.map((mode) => (
                  <option key={mode} value={mode}>
                    {mode}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              Status Awal
              <select
                className="input"
                value={status}
                onChange={(event) => setStatus(event.target.value as InitialStatus)}
              >
                {INITIAL_STATUSES.map((item) => (
                  <option key={item} value={item}>
                    {item === "WISHLIST" ? "Wishlist" : "Applied"}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="field">
            Required Skills * <span className="field-hint">(pisahkan dengan koma)</span>
            <input
              ref={skillsRef}
              className="input"
              value={skillsText}
              onChange={(event) => {
                setSkillsText(event.target.value);
                setErrors((prev) => ({ ...prev, requiredSkills: undefined }));
              }}
              placeholder="Contoh: React, TypeScript, CSS"
            />
            {errors.requiredSkills !== undefined && (
              <span className="error-text">{errors.requiredSkills}</span>
            )}
          </label>

          {/* Input kondisional: hanya muncul saat Status Awal = APPLIED */}
          {status === "APPLIED" && (
            <div className="field-row conditional-block">
              <label className="field">
                Versi CV *
                <input
                  ref={cvRef}
                  className="input"
                  value={cvVersion}
                  onChange={(event) => {
                    setCvVersion(event.target.value);
                    setErrors((prev) => ({ ...prev, cvVersion: undefined }));
                  }}
                  placeholder="Contoh: CV_Frontend_v2.pdf"
                />
                {errors.cvVersion !== undefined && (
                  <span className="error-text">{errors.cvVersion}</span>
                )}
              </label>

              <label className="field">
                Tanggal Lamar *
                <input
                  ref={dateRef}
                  className="input"
                  type="date"
                  value={appliedDate}
                  onChange={(event) => {
                    setAppliedDate(event.target.value);
                    setErrors((prev) => ({ ...prev, appliedDate: undefined }));
                  }}
                />
                {errors.appliedDate !== undefined && (
                  <span className="error-text">{errors.appliedDate}</span>
                )}
              </label>
            </div>
          )}

          <div className="form-actions">
            <button type="submit" className="btn btn-primary">
              Simpan Lamaran
            </button>
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Batal
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
