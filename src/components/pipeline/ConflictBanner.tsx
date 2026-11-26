import { AlertTriangle } from "lucide-react";
import type { ConflictPair } from "../../utils/scheduleConflict";
import { formatDateTimeID } from "../../utils/format";

/**
 * ============================================================
 * ConflictBanner — PERINGATAN BENTROK JADWAL (Fitur 3, bagian Anggota B / Rido)
 * ============================================================
 * Aturan soal: jika ada >= 2 lamaran berstatus INTERVIEW berselisih
 * < 60 menit → tampilkan peringatan di ATAS HALaman meskipun filter aktif.
 *
 * Bagaimana jaminan "tetap tampil meski filter aktif"?
 * - Data pasangan bentrok dihitung di App.tsx dari SELURUH `applications`
 *   (bukan dari daftar yang sudah difilter di PipelineBoard).
 * - Banner ini dirender langsung oleh App di atas konten tab — di luar
 *   toolbar filter, jadi status filter apapun tidak mempengaruhi render.
 *
 * Kepemilikan file: Anggota B (Rido).
 */
interface ConflictBannerProps {
  conflicts: ConflictPair[];
  onOpenDetail: (appId: string) => void;
}

export function ConflictBanner({ conflicts, onOpenDetail }: ConflictBannerProps) {
  // Tidak ada bentrok → banner tidak dirender sama sekali
  if (conflicts.length === 0) return null;

  return (
    <div className="conflict-banner" role="alert">
      <div className="conflict-banner-head">
        <AlertTriangle size={20} />
        <strong>Peringatan Bentrok Jadwal Interview ({conflicts.length} pasangan)</strong>
      </div>

      <ul className="conflict-list">
        {conflicts.map((pair, index) => (
          <li
            key={`${pair.appA.id}-${pair.appB.id}-${index}`}
            className="conflict-item"
          >
            <button
              type="button"
              className="conflict-link"
              onClick={() => onOpenDetail(pair.appA.id)}
            >
              {pair.appA.company} — {pair.appA.role}
            </button>
            <span className="conflict-vs">({formatDateTimeID(pair.appA.interviewDateTime)})</span>
            <span className="conflict-vs vs">vs</span>
            <button
              type="button"
              className="conflict-link"
              onClick={() => onOpenDetail(pair.appB.id)}
            >
              {pair.appB.company} — {pair.appB.role}
            </button>
            <span className="conflict-vs">({formatDateTimeID(pair.appB.interviewDateTime)})</span>
            <span className="conflict-diff">
              selisih {pair.minutesDiff} menit (&lt; 60 menit)
            </span>
          </li>
        ))}
      </ul>

      <p className="conflict-note">
        Banner ini dihitung dari SELURUH data lamaran — tetap tampil meskipun filter di War Room
        sedang aktif.
      </p>
    </div>
  );
}
