import { isBodyweightAssessment } from "@/lib/exercises/catalog";
import { kgToLbs, lbsToKg } from "@/lib/units";
import { RACE_DATE, type AppState } from "@/lib/storage/types";
import type { AthletePlanInput, MovementRestriction } from "./types";

/** Build a sanitized plan input from saved local profile data. */
export function planInputFromState(state: AppState, startDate: string): AthletePlanInput | null {
  const athlete = state.athlete;
  if (!athlete) return null;
  const weightUnit = athlete.unitsWeight ?? "lbs";
  const validRestrictions: MovementRestriction[] = ["upper_push", "upper_pull", "lower_push", "hinge", "plyometrics", "running"];
  const restrictedPatterns = Array.isArray(athlete.restrictedPatterns)
    ? athlete.restrictedPatterns.filter((pattern): pattern is MovementRestriction => validRestrictions.includes(pattern))
    : [];
  const lifts = (Array.isArray(state.lifts) ? state.lifts : [])
    .filter((lift) => lift && typeof lift.exerciseId === "string" && !isBodyweightAssessment(lift.exerciseId)
      && Number.isFinite(lift.weight) && lift.weight > 0 && Number.isInteger(lift.reps) && lift.reps >= 1 && lift.reps <= 10
      && Number.isFinite(lift.training1RM) && lift.training1RM > 0)
    .map((lift) => ({
      exerciseId: lift.exerciseId,
      training1RM: lift.unit === weightUnit ? lift.training1RM
        : lift.unit === "kg" && weightUnit === "lbs" ? kgToLbs(lift.training1RM)
          : lift.unit === "lbs" && weightUnit === "kg" ? lbsToKg(lift.training1RM)
            : lift.training1RM,
    }));

  return {
    startDate,
    raceDate: athlete.raceDate || RACE_DATE,
    weeklyMileageMi: athlete.weeklyMileageMi ?? 15,
    longestRecentRunMi: athlete.longestRecentRunMi ?? 6,
    availableDays: Array.isArray(athlete.availableDays) ? athlete.availableDays.filter((day) => Number.isInteger(day) && day >= 0 && day <= 6) : [0, 1, 2, 3, 4, 5, 6],
    preferredRestDay: athlete.preferredRestDay ?? -1,
    minutesPerDay: athlete.minutesPerDay ?? 75,
    weightUnit,
    distanceUnit: athlete.unitsDistance ?? "km",
    thresholdPaceMinPerMile: athlete.thresholdPaceMinPerMile,
    vvo2PaceMinPerMile: athlete.vvo2PaceMinPerMile,
    vt1PaceMinPerMile: athlete.vt1PaceMinPerMile,
    vt1HeartRate: athlete.vt1HeartRate,
    lifts,
    preferredExerciseIds: Array.isArray(athlete.preferredExercises) ? athlete.preferredExercises.filter((id): id is string => typeof id === "string") : [],
    excludedExerciseIds: Array.isArray(athlete.excludedExercises) ? athlete.excludedExercises.filter((id): id is string => typeof id === "string") : [],
    equipment: Array.isArray(athlete.equipment) ? athlete.equipment.filter((item): item is string => typeof item === "string") : athlete.gymAccess === false ? [] : ["barbell", "rack", "bench", "dumbbell", "pullup_bar", "cable"],
    restrictedPatterns,
  };
}
