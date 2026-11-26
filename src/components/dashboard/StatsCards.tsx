import { useMemo } from "react";
import { CalendarCheck, Ghost, MessageCircle, Send, Trophy } from "lucide-react";
import type { Application, ApplicationStatus } from "../../types/internship";
import { countGhostingRisk } from "../../utils/ghostingHelper";

/**
 * ============================================================
 * StatsCards — 5 KARTU STATISTIK (Fitur 7, bagian Anggota C / Rehan)
 * ============================================================
 * SEMUA angka adalah DERIVED STATE: dihitung dari `applications`
 * (satu-satunya sumber data / single source of truth) setiap render
 * via useMemo. TIDAK ADA useState terpisah untuk statistik — jika
 * disimpan di useState, angka bisa tidak sinkron dengan data asli.
 *
 * Definisi (dipakai juga saat demo):
 * - Total Lamaran      : panjang array applications.
 * - Response Rate %    : dari lamaran yang benar-benar dikirim (≠ WISHLIST),
 *                        berapa yang sudah direspon HRD
 *                        (SCREENING / INTERVIEW / OFFER / REJECTED).
 * - Interview Rate %   : lamaran yang pernah masuk tahap interview
 *                        (INTERVIEW atau OFFER) dibagi total lamaran.
 * - Rawan Ghosting     : countGhostingRisk() (APPLIED/SCREENING > 14 hari).
 * - Total Offer        : jumlah lamaran berstatus OFFER.
 *
 * Kepemilikan file: Anggota C (Rehan).
 */
const RESPONDED_STATUSES: readonly ApplicationStatus[] = [
  "SCREENING",
  "INTERVIEW",
  "OFFER",
  "REJECTED",
];

interface StatsCardsProps {
  applications: Application[];
}

export function StatsCards({ applications }: StatsCardsProps) {
  const stats = useMemo(() => {
    const total = applications.length;

    // Response rate dihitung dari lamaran yang sudah dikirim (bukan wishlist)
    const submitted = applications.filter((app) => app.status !== "WISHLIST");
    const responded = submitted.filter((app) => RESPONDED_STATUSES.includes(app.status));
    const responseRate =
      submitted.length === 0 ? 0 : Math.round((responded.length / submitted.length) * 100);

    const interviewed = applications.filter(
      (app) => app.status === "INTERVIEW" || app.status === "OFFER",
    ).length;
    const interviewRate = total === 0 ? 0 : Math.round((interviewed / total) * 100);

    const ghosting = countGhostingRisk(applications);
    const offers = applications.filter((app) => app.status === "OFFER").length;

    return { total, responseRate, interviewRate, ghosting, offers };
  }, [applications]);

  const cards = [
    {
      icon: Send,
      label: "Total Lamaran",
      value: String(stats.total),
      hint: "semua status",
    },
    {
      icon: MessageCircle,
      label: "Response Rate",
      value: `${stats.responseRate}%`,
      hint: "direspon HRD (dari yang dikirim)",
    },
    {
      icon: CalendarCheck,
      label: "Interview Rate",
      value: `${stats.interviewRate}%`,
      hint: "pernah masuk interview/offer",
    },
    {
      icon: Ghost,
      label: "Rawan Ghosting",
      value: String(stats.ghosting),
      hint: "> 14 hari tanpa kabar",
    },
    {
      icon: Trophy,
      label: "Total Offer",
      value: String(stats.offers),
      hint: "status OFFER",
    },
  ];

  return (
    <section className="stats-grid" aria-label="Statistik lamaran">
      {cards.map((card) => (
        <article key={card.label} className="stat-card">
          <card.icon size={20} className="stat-icon" />
          <p className="stat-value">{card.value}</p>
          <p className="stat-label">{card.label}</p>
          <p className="stat-hint">{card.hint}</p>
        </article>
      ))}
    </section>
  );
}
