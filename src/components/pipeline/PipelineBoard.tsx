import { useMemo, useState } from "react";
import type { ChangeEvent } from "react";
import { Inbox } from "lucide-react";
import type { Application, ApplicationStatus, SortOption } from "../../types/internship";
import { STATUS_LABELS } from "../../utils/stateMachine";
import { isGhostingRisk } from "../../utils/ghostingHelper";
import { PipelineCard } from "./PipelineCard";

/**
 * ============================================================
 * PipelineBoard — WAR ROOM LAMARAN (Fitur 3, bagian Anggota B / Rido)
 * ============================================================
 * Filter gabungan (semua kombinasi bisa dipakai bersamaan):
 * 1. Pencarian teks (perusahaan / role)
 * 2. Filter status
 * 3. Toggle "Hanya Rawan Ghosting"
 * 4. Sorting: Terbaru / Jadwal Interview Terdekat / Offer Tertinggi
 *
 * Semua hasil filter/sorting adalah DERIVED STATE via useMemo — data
 * asli `applications` tidak pernah diubah. Banner bentrok TIDAK dihitung
 * di sini (dihitung di App dari seluruh data) agar tetap tampil walau
 * filter aktif (kunci Testcase 7).
 *
 * Kepemilikan file: Anggota B (Rido).
 */
type StatusFilter = "ALL" | ApplicationStatus;

interface PipelineBoardProps {
  applications: Application[];
  kaptenSkills: string[];
  onOpenDetail: (appId: string) => void;
  onDelete: (appId: string) => void;
  onSimulateGhosting: (appId: string) => void;
}

export function PipelineBoard({
  applications,
  kaptenSkills,
  onOpenDetail,
  onDelete,
  onSimulateGhosting,
}: PipelineBoardProps) {
  const [searchText, setSearchText] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [ghostingOnly, setGhostingOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>("newest");

  const visibleApps = useMemo(() => {
    const query = searchText.trim().toLowerCase();

    // 1) Filter gabungan (AND)
    const filtered = applications.filter((app) => {
      if (query !== "" && !`${app.company} ${app.role}`.toLowerCase().includes(query)) {
        return false;
      }
      if (statusFilter !== "ALL" && app.status !== statusFilter) {
        return false;
      }
      if (ghostingOnly && !isGhostingRisk(app)) {
        return false;
      }
      return true;
    });

    // 2) Sorting (selalu pada SALINAN array — .sort() asli bersifat mutable!)
    const sorted = [...filtered];
    if (sortBy === "newest") {
      sorted.sort(
        (a, b) => new Date(b.lastUpdatedAt).getTime() - new Date(a.lastUpdatedAt).getTime(),
      );
    }
    if (sortBy === "interview") {
      // Jadwal terdekat dulu; lamaran tanpa jadwal diletakkan paling belakang
      sorted.sort((a, b) => {
        const timeA = a.interviewDateTime ? new Date(a.interviewDateTime).getTime() : Number.POSITIVE_INFINITY;
        const timeB = b.interviewDateTime ? new Date(b.interviewDateTime).getTime() : Number.POSITIVE_INFINITY;
        return timeA - timeB;
      });
    }
    if (sortBy === "offer") {
      // Offer tertinggi dulu; tanpa nominal dianggap paling belakang
      sorted.sort((a, b) => (b.salaryOffer ?? -1) - (a.salaryOffer ?? -1));
    }

    return sorted;
  }, [applications, searchText, statusFilter, ghostingOnly, sortBy]);

  return (
    <section className="pipeline-board">
      <div className="board-toolbar">
        <input
          className="input"
          value={searchText}
          onChange={(event: ChangeEvent<HTMLInputElement>) => setSearchText(event.target.value)}
          placeholder="Cari perusahaan / role…"
          aria-label="Cari lamaran"
        />
        <select
          className="input"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
          aria-label="Filter status"
        >
          <option value="ALL">Semua Status</option>
          {(Object.keys(STATUS_LABELS) as ApplicationStatus[]).map((status) => (
            <option key={status} value={status}>
              {STATUS_LABELS[status]}
            </option>
          ))}
        </select>
        <label className="toggle-row">
          <input
            type="checkbox"
            checked={ghostingOnly}
            onChange={(event) => setGhostingOnly(event.target.checked)}
          />
          Hanya Rawan Ghosting
        </label>
        <select
          className="input"
          value={sortBy}
          onChange={(event) => setSortBy(event.target.value as SortOption)}
          aria-label="Urutkan lamaran"
        >
          <option value="newest">Terbaru</option>
          <option value="interview">Jadwal Interview Terdekat</option>
          <option value="offer">Offer Tertinggi</option>
        </select>
      </div>

      {visibleApps.length === 0 ? (
        <div className="state-panel empty-state">
          <Inbox size={26} />
          <p>
            {applications.length === 0
              ? "Belum ada lamaran. Simpan lowongan dari tab Eksplorasi, atau tambah manual."
              : "Tidak ada lamaran yang cocok dengan filter saat ini."}
          </p>
        </div>
      ) : (
        <div className="pipeline-grid">
          {visibleApps.map((app) => (
            <PipelineCard
              key={app.id}
              app={app}
              kaptenSkills={kaptenSkills}
              onOpenDetail={onOpenDetail}
              onDelete={onDelete}
              onSimulateGhosting={onSimulateGhosting}
            />
          ))}
        </div>
      )}
    </section>
  );
}
