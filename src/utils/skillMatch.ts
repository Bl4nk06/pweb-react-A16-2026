import type { SkillMatchResult } from "../types/internship";

export function computeSkillMatch(
  kaptenSkills: string[],
  requiredSkills: string[],
): SkillMatchResult {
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
  const score = totalRequired === 0 ? 0 : Math.round((matched.length / totalRequired) * 100);

  return { score, matched, missing };
}
