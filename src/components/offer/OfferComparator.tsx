import { useMemo, useState } from "react";
import type { ChangeEvent } from "react";
import { Info, Scale, Trophy } from "lucide-react";
import type { Application } from "../../types/internship";
import { computeSkillMatch } from "../../utils/skillMatch";
import { computeOfferScore } from "../../utils/offerScore";
import { formatRupiah } from "../../utils/format";

/**
 * ============================================================
 * OfferComparator — BANDINGKAN 2 TAWARAN (Fitur 7, bagian Anggota C / Rehan)
 * ============================================================
 * Aturan soal:
 * - Syarat aktif: minimal 2 lamaran berstatus OFFER (dengan salaryOffer > 0).
 *   Jika < 2 → tampilkan EMPTY STATE yang jelas (bukan tabel kosong).
 * - Bandingkan: Gaji, Mode Kerja, Skill Match %, total skor berbobot, dan
 *   badge "Rekomendasi Terbaik" pada skor tertinggi.
 * - Rumus total (utils/offerScore.ts):
 *     (Normalisasi Gaji × 50%) + (Skor Mode × 25%) + (Skill Match × 25%)
 *     Normalisasi gaji = gaji / gaji tertinggi di antara dua offer × 100.
 *
 * Semua perhitungan adalah DERIVED (dihitung saat render, bukan disimpan).
 * Kepemilikan file: Anggota C (Rehan).
 */
interface OfferComparatorProps {
  applications: Application[];
  kaptenSkills: string[];
}

function offerLabel(app: Application): string {
  return `${app.company} — ${app.role}`;
}

export function OfferComparator({ applications, kaptenSkills }: OfferComparatorProps) {
  // Derived: hanya OFFER dengan gaji > 0 yang layak dibandingkan
  const offers = useMemo(
    () =>
      applications.filter(
        (app) =>
          app.status === "OFFER" &&
          typeof app.salaryOffer === "number" &&
          app.salaryOffer > 0,
      ),
    [applications],
  );

  // Pilihan user (null = otomatis pakai offer pertama/kedua)
  const [offerAId, setOfferAId] = useState<string | null>(null);
  const [offerBId, setOfferBId] = useState<string | null>(null);

  // Jaga pilihan tetap valid saat daftar offer berubah (hapus/import)
  const offerA = offers.find((offer) => offer.id === offerAId) ?? offers[0] ?? null;
  const offerB = offers.find((offer) => offer.id === offerBId) ?? offers[1] ?? null;

  // EMPTY STATE WAJIB: < 2 offer → pesan jelas, bukan tabel kosong
  if (offers.length < 2 || offerA === null || offerB === null) {
    return (
      <section className="panel comparator-panel">
        <h2 className="panel-title">
          <Scale size={18} /> Offer Comparator
        </h2>
        <div className="state-panel empty-state">
          <Info size={24} />
          <p>
            Butuh minimal <strong>2 lamaran berstatus OFFER</strong> untuk memakai comparator.
          </p>
          <p className="empty-note">
            Saat ini: {offers.length} offer. Buka Detail Lamaran → pindahkan lamaran ke status
            Offer (wajib isi gaji &amp; mode kerja), lalu kembali ke tab Dashboard.
          </p>
        </div>
      </section>
    );
  }

  // Semua perhitungan berikut derived dari dua offer terpilih
  const skillA = computeSkillMatch(kaptenSkills, offerA.requiredSkills);
  const skillB = computeSkillMatch(kaptenSkills, offerB.requiredSkills);
  const salaryA = offerA.salaryOffer ?? 0;
  const salaryB = offerB.salaryOffer ?? 0;
  const maxSalary = Math.max(salaryA, salaryB);

  const scoreA = computeOfferScore({
    salaryOffer: salaryA,
    workMode: offerA.workMode,
    skillScore: skillA.score,
    maxSalary,
  });
  const scoreB = computeOfferScore({
    salaryOffer: salaryB,
    workMode: offerB.workMode,
    skillScore: skillB.score,
    maxSalary,
  });

  const winner = scoreA.total === scoreB.total ? null : scoreA.total > scoreB.total ? offerA : offerB;

  const rows = [
    {
      label: "Gaji (Uang Saku)",
      valueA: formatRupiah(salaryA),
      valueB: formatRupiah(salaryB),
    },
    {
      label: "Mode Kerja",
      valueA: `${offerA.workMode} (skor ${scoreA.modeScore})`,
      valueB: `${offerB.workMode} (skor ${scoreB.modeScore})`,
    },
    {
      label: "Skill Match",
      valueA: `${skillA.score}% — ${skillA.matched.length} cocok, ${skillA.missing.length} kurang`,
      valueB: `${skillB.score}% — ${skillB.matched.length} cocok, ${skillB.missing.length} kurang`,
    },
    {
      label: "Skor Gaji (× 50%)",
      valueA: scoreA.salaryPart.toFixed(1),
      valueB: scoreB.salaryPart.toFixed(1),
    },
    {
      label: "Skor Mode (× 25%)",
      valueA: scoreA.modePart.toFixed(1),
      valueB: scoreB.modePart.toFixed(1),
    },
    {
      label: "Skor Skill (× 25%)",
      valueA: scoreA.skillPart.toFixed(1),
      valueB: scoreB.skillPart.toFixed(1),
    },
  ];

  return (
    <section className="panel comparator-panel">
      <h2 className="panel-title">
        <Scale size={18} /> Offer Comparator
      </h2>

      <div className="comparator-selects">
        <label className="filter-label">
          Offer A
          <select
            className="input"
            value={offerA.id}
            onChange={(event: ChangeEvent<HTMLSelectElement>) => setOfferAId(event.target.value)}
          >
            {offers.map((offer) => (
              <option key={offer.id} value={offer.id}>
                {offerLabel(offer)}
              </option>
            ))}
          </select>
        </label>
        <span className="vs">VS</span>
        <label className="filter-label">
          Offer B
          <select
            className="input"
            value={offerB.id}
            onChange={(event: ChangeEvent<HTMLSelectElement>) => setOfferBId(event.target.value)}
          >
            {offers.map((offer) => (
              <option key={offer.id} value={offer.id}>
                {offerLabel(offer)}
              </option>
            ))}
          </select>
        </label>
      </div>

      <table className="comparator-table">
        <thead>
          <tr>
            <th>Komponen</th>
            <th>Offer A</th>
            <th>Offer B</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label}>
              <td>{row.label}</td>
              <td>{row.valueA}</td>
              <td>{row.valueB}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td>
              <strong>Total Skor</strong>
            </td>
            <td className={winner === offerA ? "winner" : undefined}>
              <span className="total-score">{scoreA.total.toFixed(1)}</span>
              {winner === offerA && (
                <span className="recommend-badge">
                  <Trophy size={13} /> Rekomendasi Terbaik
                </span>
              )}
            </td>
            <td className={winner === offerB ? "winner" : undefined}>
              <span className="total-score">{scoreB.total.toFixed(1)}</span>
              {winner === offerB && (
                <span className="recommend-badge">
                  <Trophy size={13} /> Rekomendasi Terbaik
                </span>
              )}
            </td>
          </tr>
        </tfoot>
      </table>

      {winner === null && (
        <p className="tie-note">
          Kedua offer seri. Pertimbangkan juga faktor non-objektif: budaya tim, jarak tempuh, dan
          peluang jadi fulltime.
        </p>
      )}

      <p className="formula-note">
        Total = (Gaji ÷ Gaji tertinggi di antara keduanya × 100 × 50%) + (Skor Mode × 25%) + (Skill
        Match × 25%). Skor Mode: Remote 100 · Hybrid 75 · Onsite 50.
      </p>
    </section>
  );
}
