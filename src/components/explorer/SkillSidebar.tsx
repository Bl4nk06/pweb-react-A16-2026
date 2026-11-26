import { useState } from "react";
import type { FormEvent } from "react";
import { Plus, Sparkles, X } from "lucide-react";
import type { DataSource, OperationResult } from "../../types/internship";

/**
 * ============================================================
 * SkillSidebar — PROFIL SKILL KAPTEN (Fitur 1, bagian Anggota A / Rafi)
 * ============================================================
 * - Kapten bisa tambah & hapus skill (default awal: React, TypeScript, CSS
 *   — diinisialisasi di App.tsx).
 * - Skill DUPLIKAT (case-insensitive) dan input kosong DITOLAK dengan
 *   pesan inline; validasi duplikat dilakukan di handler App.addSkill().
 * - Data skill disimpan di localStorage via App (useLocalStorage) —
 *   kunci Testcase 2: menambah skill langsung mengubah Match Score.
 * - Toggle sumber data: Remotive API (live) vs Dataset Magang ID (lokal).
 *
 * Kepemilikan file: Anggota A (Rafi).
 */
interface SkillSidebarProps {
  skills: string[];
  /** Dilempar ke App untuk validasi duplikat & persistensi; hasilnya dikembalikan */
  onAddSkill: (skill: string) => OperationResult;
  onRemoveSkill: (skill: string) => void;
  dataSource: DataSource;
  onDataSourceChange: (source: DataSource) => void;
}

export function SkillSidebar({
  skills,
  onAddSkill,
  onRemoveSkill,
  dataSource,
  onDataSourceChange,
}: SkillSidebarProps) {
  const [skillInput, setSkillInput] = useState("");
  const [skillError, setSkillError] = useState<string | null>(null);

  const handleAddSkill = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = onAddSkill(skillInput);
    if (!result.ok) {
      setSkillError(result.error ?? "Gagal menambahkan skill.");
      return;
    }
    setSkillError(null);
    setSkillInput("");
  };

  return (
    <aside className="panel skill-sidebar">
      <h2 className="panel-title">
        <Sparkles size={18} /> Profil Skill Kapten
      </h2>
      <p className="panel-subtitle">
        Skill di sini dipakai untuk menghitung Match Score setiap lowongan.
      </p>

      <form className="skill-add-form" onSubmit={handleAddSkill}>
        <input
          className="input"
          value={skillInput}
          onChange={(event) => {
            setSkillInput(event.target.value);
            if (skillError !== null) setSkillError(null);
          }}
          placeholder="Contoh: Docker"
          aria-label="Tambah skill baru"
        />
        <button type="submit" className="btn btn-primary btn-small">
          <Plus size={16} /> Tambah
        </button>
      </form>
      {skillError !== null && <p className="error-text">{skillError}</p>}

      {skills.length === 0 ? (
        <p className="empty-note">Belum ada skill. Tambahkan minimal satu skill.</p>
      ) : (
        <ul className="skill-list">
          {skills.map((skill) => (
            <li key={skill} className="skill-chip">
              {skill}
              <button
                type="button"
                className="chip-remove"
                onClick={() => onRemoveSkill(skill)}
                aria-label={`Hapus skill ${skill}`}
              >
                <X size={13} />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="source-toggle">
        <h3 className="toggle-title">Sumber Data Lowongan</h3>
        <label className="radio-row">
          <input
            type="radio"
            name="data-source"
            checked={dataSource === "remotive"}
            onChange={() => onDataSourceChange("remotive")}
          />
          <span>Remotive API (Live)</span>
        </label>
        <label className="radio-row">
          <input
            type="radio"
            name="data-source"
            checked={dataSource === "local"}
            onChange={() => onDataSourceChange("local")}
          />
          <span>Dataset Magang ID (Lokal)</span>
        </label>
        <p className="toggle-hint">
          Live API butuh internet. Kalau error, pakai fallback lokal — tanpa buka file.
        </p>
      </div>
    </aside>
  );
}
