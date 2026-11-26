import type { SkillMatchResult } from "../types/internship";

/**
 * ============================================================
 * Skill Match Score — util murni (bagian Anggota A / Rafi)
 * ============================================================
 * Rumus wajib dari soal:
 *   Math.round((jumlahCocok / totalRequired) * 100)  → case-insensitive
 *
 * Contoh soal: Kapten punya [React, TypeScript, CSS], lowongan minta
 * [React, TypeScript, CSS, Docker] → 3/4 = 75%, Docker masuk missing.
 *
 * Fungsi ini MURNI (pure): input sama → output sama, tanpa side-effect,
 * sehingga mudah dites dan aman dipanggil di setiap render (derived state).
 * Kepemilikan file: Anggota A (Rafi).
 */
export function computeSkillMatch(
  kaptenSkills: string[],
  requiredSkills: string[],
): SkillMatchResult {
  // Normalisasi sekali di awal: lowercase + trim (case-insensitive sesuai soal)
  const ownedSkills = kaptenSkills
    .map((skill) => skill.trim().toLowerCase())
    .filter((skill) => skill !== "");

  const matched = requiredSkills.filter((skill) =>
    ownedSkills.includes(skill.trim().toLowerCase()),
  );
  const missing = requiredSkills.filter(
    (skill) => !ownedSkills.includes(skill.trim().toLowerCase()),
  );

  const totalRequired = requiredSkills.length;
  // Guard pembagian nol: lowongan tanpa detail skill → skor 0 (bukan NaN)
  const score = totalRequired === 0 ? 0 : Math.round((matched.length / totalRequired) * 100);

  return { score, matched, missing };
}
