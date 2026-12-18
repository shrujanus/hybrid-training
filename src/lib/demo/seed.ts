"use client";

import { addDays, format, subDays } from "date-fns";
import { estimateFromSet } from "@/lib/calc/strength";
import { generatePlan } from "@/lib/plan/generator";
import { saveState } from "@/lib/storage/store";
import {
  RACE_DATE,
  planFromGenerated,
  type AppState,
  type AthleteProfile,
  type LiftAssessment,
  type WorkoutLog,
} from "@/lib/storage/types";
import { DEFAULT_PREFERRED } from "@/lib/exercises/catalog";
import { kmToMi, lbsToKg } from "@/lib/units";

function lift(
  exerciseId: string,
  exerciseName: string,
  weightLbs: number,
  reps: number
): LiftAssessment {
  const est = estimateFromSet(weightLbs, reps);
  return {
    id: crypto.randomUUID(),
    exerciseId,
    exerciseName,
    weight: weightLbs,
    reps,
    true1RM: est.true1RM,
    training1RM: est.training1RM,
    unit: "lbs",
    testedAt: new Date().toISOString(),
  };
}

/** Populate localStorage with demo athlete using km + lbs. */
export function seedDemoData(): AppState {
  const now = new Date();
  const today = format(now, "yyyy-MM-dd");

  const weeklyKm = 35;
  const longestKm = 19;

  const athlete: AthleteProfile = {
    id: crypto.randomUUID(),
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    name: "Alex Demo",
    age: 32,
    sex: "male",
    heightCm: 178,
    weightKg: lbsToKg(175),
    targetWeightKg: lbsToKg(168),
    bodyFatPct: 14,
    trainingYears: 6,
    runningYears: 3,
    strengthYears: 5,
    athleticBackground: "Powerlifting base + recreational 10Ks. First marathon June 2027.",
    unitsWeight: "lbs",
    unitsDistance: "km",
    weeklyMileageMi: kmToMi(weeklyKm),
    longestRecentRunMi: kmToMi(longestKm),
    runFrequencyPerWeek: 4,
    trainingAgeBand: "intermediate",
    vvo2DistanceMiles: kmToMi(2.45),
    vvo2Mph: 9.12,
    vvo2PaceMinPerMile: 6.58,
    thresholdMph: 8.03,
    thresholdPaceMinPerMile: 7.47,
    vt1PaceMinPerMile: 9.4,
    vt1HeartRate: 148,
    maxHeartRate: 186,
    restingHeartRate: 52,
    ftpWatts: 242,
    fteNote:
      "FTE is not defined in The Ultimate Hybrid Athlete (2025). Demo uses zones + training maxes.",
    availableDays: [1, 2, 3, 4, 5, 6],
    minutesPerDay: 90,
    preferredRestDay: 0,
    gymAccess: true,
    equipment: ["barbell", "rack", "bench", "dumbbell", "pullup_bar", "cable", "sled"],
    sleepHours: 7.5,
    recoveryNotes: "Good sleep; foam roll calves after long runs.",
    injuryHistory: "Mild left Achilles flare 2025 — resolved.",
    exerciseLimitations: "Avoid deep ATG if knees ache; prefer high-bar squat.",
    preferredExercises: DEFAULT_PREFERRED,
    excludedExercises: ["good_morning"],
    onboardingComplete: true,
    raceDate: RACE_DATE,
  };

  const lifts = [
    lift("back_squat", "Back Squat", 255, 5),
    lift("conventional_dl", "Conventional Deadlift", 315, 5),
    lift("bench_press", "Bench Press", 185, 5),
    lift("ohp", "Overhead Press", 115, 5),
    lift("barb_row", "Barbell Row", 175, 6),
    lift("rdl", "Romanian Deadlift", 225, 6),
    lift("pullup", "Pull-Up", 45, 6),
  ];

  const generated = generatePlan({
    startDate: today,
    raceDate: RACE_DATE,
    weeklyMileageMi: athlete.weeklyMileageMi!,
    longestRecentRunMi: athlete.longestRecentRunMi!,
    availableDays: athlete.availableDays,
    preferredRestDay: athlete.preferredRestDay,
    minutesPerDay: athlete.minutesPerDay!,
    weightUnit: "lbs",
    distanceUnit: "km",
    thresholdPaceMinPerMile: athlete.thresholdPaceMinPerMile,
    vvo2PaceMinPerMile: athlete.vvo2PaceMinPerMile,
    vt1PaceMinPerMile: athlete.vt1PaceMinPerMile,
    vt1HeartRate: athlete.vt1HeartRate,
    lifts: lifts.map((l) => ({ exerciseId: l.exerciseId, training1RM: l.training1RM })),
    preferredExerciseIds: athlete.preferredExercises,
    excludedExerciseIds: athlete.excludedExercises,
  });

  const planDays = planFromGenerated(generated);

  const workoutLogs: WorkoutLog[] = [];
  for (let i = 14; i >= 1; i--) {
    const d = subDays(now, i);
    const pace = 8.1 + (i % 5) * 0.12;
    workoutLogs.push({
      id: crypto.randomUUID(),
      sessionIndex: 0,
      completedAt: d.toISOString(),
      actualDistanceMi: kmToMi(6 + (i % 4) * 2),
      actualPaceMinPerMile: pace,
      actualDurationMin: 35 + i,
      avgHeartRate: 140 + (i % 10),
      rpe: 5 + (i % 4),
      notes: i % 3 === 0 ? "Felt strong on hills." : undefined,
    });
  }

  for (let i = 0; i < Math.min(3, planDays.length); i++) {
    planDays[i].status = "completed";
    workoutLogs.unshift({
      id: crypto.randomUUID(),
      planDayId: planDays[i].id,
      sessionIndex: 0,
      completedAt: addDays(now, i).toISOString(),
      actualDistanceMi: planDays[i].sessions.find((s) => s.run)?.run?.distanceMi ?? kmToMi(8),
      actualPaceMinPerMile: 8.2,
      actualDurationMin: 45,
      avgHeartRate: 152,
      rpe: 6,
      notes: "Demo completion",
    });
  }
  if (planDays[4]) planDays[4].status = "missed";

  const state: AppState = {
    athlete,
    lifts,
    planDays,
    workoutLogs,
    weightLogs: [
      { id: crypto.randomUUID(), date: format(subDays(now, 21), "yyyy-MM-dd"), weightKg: lbsToKg(179) },
      { id: crypto.randomUUID(), date: format(subDays(now, 14), "yyyy-MM-dd"), weightKg: lbsToKg(177) },
      { id: crypto.randomUUID(), date: format(subDays(now, 7), "yyyy-MM-dd"), weightKg: lbsToKg(176) },
      { id: crypto.randomUUID(), date: today, weightKg: lbsToKg(175) },
    ],
  };

  saveState(state);
  return state;
}
