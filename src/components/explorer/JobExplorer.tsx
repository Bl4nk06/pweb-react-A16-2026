import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { FolderDown, Loader2, RefreshCw, Search, ServerCrash, Trash } from "lucide-react";
import type { Application, DataSource, JobListing, OperationResult } from "../../types/internship";
import { fetchJobs } from "../../services/jobService";
import { useDebounce } from "../../hooks/useDebounce";
import { computeSkillMatch } from "../../utils/skillMatch";
import { SkillSidebar } from "./SkillSidebar";
import { JobCard } from "./JobCard";

/**
 * ============================================================
 * JobExplorer — EKSPLORASI LOWONGAN (Fitur 1, bagian Anggota A / Rafi)
 * ============================================================
 * Poin-poin penting untuk demo:
 * 1. FETCH: useEffect + fetch() + AbortController. Cleanup `controller.abort()`
 *    mencegah setState pada komponen yang sudah unmount / race saat ganti
 *    sumber data (kunci Testcase 1).
 * 2. TIGA STATE WAJIB: Loading (spinner), Error (+ tombol Coba Lagi &
 *    Gunakan Fallback Lokal), dan Kosong (empty state).
 * 3. SEARCH DEBOUNCE: useDebounce(keyword, 400) — filter baru jalan setelah
 *    jeda ~400ms sejak berhenti mengetik (Testcase 3).
 * 4. Keyboard shortcut "/" (BONUS): useRef ke input pencarian + listener
 *    global di window dengan cleanup removeEventListener.
 *
 * Kepemilikan file: Anggota A (Rafi).
 */
type SortMode = "default" | "match";

interface JobExplorerProps {
  kaptenSkills: string[];
  applications: Application[];
  dataSource: DataSource;
  onDataSourceChange: (source: DataSource) => void;
  onAddSkill: (skill: string) => OperationResult;
  onRemoveSkill: (skill: string) => void;
  onSaveJob: (job: JobListing) => OperationResult;
}

export function JobExplorer({
  kaptenSkills,
  applications,
  dataSource,
  onDataSourceChange,
  onAddSkill,
  onRemoveSkill,
  onSaveJob,
}: JobExplorerProps) {
  // --- State hasil fetch ---
  const [jobs, setJobs] = useState<JobListing[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // --- State filter & pencarian ---
  const [keyword, setKeyword] = useState("");
  const [category, setCategory] = useState("ALL");
  const [sortMode, setSortMode] = useState<SortMode>("default");
  const [saveError, setSaveError] = useState<string | null>(null);

  // Custom hook WAJIB: keyword baru dipakai sebagai filter setelah 400ms
  const debouncedKeyword = useDebounce(keyword, 400);

  // useRef untuk shortcut "/" → fokus ke search bar (bonus)
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // --- FETCH dengan AbortController (dipanggil ulang saat sumber data / retry berubah) ---
  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setErrorMessage(null);

    fetchJobs(dataSource, controller.signal)
      .then((data) => {
        setJobs(data);
      })
      .catch((error: unknown) => {
        // Request yang sengaja dibatalkan (cleanup / ganti sumber) BUKAN error sungguhan
        if (error instanceof DOMException && error.name === "AbortError") return;
        setErrorMessage(
          error instanceof Error ? error.message : "Terjadi kesalahan saat memuat lowongan.",
        );
      })
      .finally(() => {
        // Jangan matikan spinner kalau request ini justru yang dibatalkan
        if (!controller.signal.aborted) setIsLoading(false);
      });

    // CLEANUP: batalkan request in-flight saat efek dibersihkan (unmount / ganti sumber)
    return () => controller.abort();
  }, [dataSource, reloadKey]);

  // --- BONUS: shortcut "/" fokus ke search bar (dengan cleanup listener) ---
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "/") return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName.toLowerCase();
      // Jangan "mencuri" fokus kalau user sedang mengetik di input lain
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      event.preventDefault();
      searchInputRef.current?.focus();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleSaveJob = (job: JobListing) => {
    const result = onSaveJob(job);
    if (!result.ok) {
      setSaveError(result.error ?? "Gagal menyimpan lamaran.");
    } else {
      setSaveError(null);
    }
  };

  // --- Derived state (useMemo): kategori unik, hasil filter, kunci "sudah dilamar" ---
  const categories = useMemo(
    () => Array.from(new Set(jobs.map((job) => job.category))).sort(),
    [jobs],
  );

  const filteredJobs = useMemo(() => {
    const query = debouncedKeyword.trim().toLowerCase();
    const result = jobs.filter((job) => {
      const matchesCategory = category === "ALL" || job.category === category;
      if (!matchesCategory) return false;
      if (query === "") return true;
      const haystack =
        [job.title, job.company_name, job.category, job.candidate_required_location, ...job.tags]
          .join(" ")
          .toLowerCase();
      return haystack.includes(query);
    });

    if (sortMode === "match") {
      // Urutkan berdasarkan Skill Match tertinggi (aturan soal)
      return [...result].sort(
        (a, b) =>
          computeSkillMatch(kaptenSkills, b.tags).score -
          computeSkillMatch(kaptenSkills, a.tags).score,
      );
    }
    return result;
  }, [jobs, debouncedKeyword, category, sortMode, kaptenSkills]);

  const savedKeys = useMemo(
    () =>
      new Set(
        applications.map(
          (app) => `${app.company.trim().toLowerCase()}|${app.role.trim().toLowerCase()}`,
        ),
      ),
    [applications],
  );

  const isSaved = (job: JobListing): boolean =>
    savedKeys.has(`${job.company_name.trim().toLowerCase()}|${job.title.trim().toLowerCase()}`);

  return (
    <div className="explorer-layout">
      <SkillSidebar
        skills={kaptenSkills}
        onAddSkill={onAddSkill}
        onRemoveSkill={onRemoveSkill}
        dataSource={dataSource}
        onDataSourceChange={onDataSourceChange}
      />

      <section className="explorer-main">
        <div className="search-bar">
          <div className="search-field">
            <Search size={17} className="search-icon" />
            <input
              ref={searchInputRef}
              className="input search-input"
              value={keyword}
              onChange={(event: ChangeEvent<HTMLInputElement>) => setKeyword(event.target.value)}
              placeholder="Cari posisi, perusahaan, atau skill…"
              aria-label="Cari lowongan"
            />
            {keyword === "" && (
              <kbd className="kbd-hint" aria-hidden="true">
                /
              </kbd>
            )}
          </div>
          {keyword !== "" && (
            <button
              type="button"
              className="btn btn-ghost btn-small"
              onClick={() => setKeyword("")}
            >
              <Trash size={14} /> Bersihkan
            </button>
          )}
        </div>

        <div className="filter-row">
          <label className="filter-label">
            Kategori
            <select
              className="input"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              <option value="ALL">Semua Kategori</option>
              {categories.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label className="filter-label">
            Urutkan
            <select
              className="input"
              value={sortMode}
              onChange={(event) => setSortMode(event.target.value as SortMode)}
            >
              <option value="default">Default (urutan sumber)</option>
              <option value="match">Skill Match Tertinggi</option>
            </select>
          </label>
          <span className="result-count">{filteredJobs.length} lowongan</span>
        </div>

        {saveError !== null && <p className="error-text">{saveError}</p>}

        {isLoading && (
          <div className="state-panel loading">
            <Loader2 size={26} className="spin" />
            <p>
              Memuat lowongan dari{" "}
              {dataSource === "remotive" ? "Remotive API…" : "dataset lokal…"}
            </p>
          </div>
        )}

        {!isLoading && errorMessage !== null && (
          <div className="state-panel error-panel">
            <ServerCrash size={26} />
            <p>
              <strong>Gagal memuat lowongan.</strong> {errorMessage}
            </p>
            <div className="state-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setReloadKey((key) => key + 1)}
              >
                <RefreshCw size={15} /> Coba Lagi
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => onDataSourceChange("local")}
              >
                <FolderDown size={15} /> Gunakan Fallback Lokal
              </button>
            </div>
          </div>
        )}

        {!isLoading && errorMessage === null && filteredJobs.length === 0 && (
          <div className="state-panel empty-state">
            <Search size={26} />
            <p>Tidak ada lowongan yang cocok dengan pencarian / filter saat ini.</p>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setKeyword("");
                setCategory("ALL");
              }}
            >
              Bersihkan Filter
            </button>
          </div>
        )}

        {!isLoading && errorMessage === null && filteredJobs.length > 0 && (
          <div className="job-grid">
            {filteredJobs.map((job) => (
              <JobCard
                key={job.id}
                job={job}
                kaptenSkills={kaptenSkills}
                saved={isSaved(job)}
                onSave={handleSaveJob}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
