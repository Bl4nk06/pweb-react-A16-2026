import type { Application } from "../types/internship";

export const CONFLICT_THRESHOLD_MINUTES = 60;

function hasInterviewSchedule(
  app: Application,
): app is Application & { interviewDateTime: string } {
  return (
    app.status === "INTERVIEW" &&
    typeof app.interviewDateTime === "string" &&
    app.interviewDateTime.length > 0 &&
    !Number.isNaN(new Date(app.interviewDateTime).getTime())
  );
}

export interface ConflictPair {
  appA: Application & { interviewDateTime: string };
  appB: Application & { interviewDateTime: string };
  minutesDiff: number;
}

export function findScheduleConflicts(
  applications: Application[],
  thresholdMinutes: number = CONFLICT_THRESHOLD_MINUTES,
): ConflictPair[] {
  const interviews = applications.filter(hasInterviewSchedule);
  const thresholdMs = thresholdMinutes * 60 * 1000;

  return interviews.flatMap((appA, index) => {
    const timeA = new Date(appA.interviewDateTime).getTime();

    return interviews.slice(index + 1).flatMap((appB) => {
      const timeB = new Date(appB.interviewDateTime).getTime();
      const diffMs = Math.abs(timeB - timeA);

      if (diffMs >= thresholdMs) {
        return [];
      }

      return [
        {
          appA,
          appB,
          minutesDiff: Math.round(diffMs / 60000),
        },
      ];
    });
  });
}

export function hasScheduleConflict(applications: Application[]): boolean {
  return findScheduleConflicts(applications).length > 0;
}