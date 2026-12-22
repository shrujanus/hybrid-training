"use client";

import { format } from "date-fns";
import { estimateFromSet } from "@/lib/calc/strength";
import { generatePlan } from "@/lib/plan/generator";
import { loadState, updateState } from "@/lib/storage/store";
import { kgToLbs, lbsToKg } from "@/lib/units";
import {
  planFromGenerated,
  RACE_DATE,
  type AthleteProfile,
  type LiftAssessment,
  type PlanDayRecord,
} from "@/lib/storage/types";

export function getAthlete(): AthleteProfile | null {
  return loadState().athlete;
}

export function getRaceDate(): string {
  return loadState().athlete?.raceDate ?? RACE_DATE;
}

export function saveAthlete(partial: Record<string, unknown>): AthleteProfile {
  return updateState((state) => {
    const now = new Date().toISOString();
    const base: AthleteProfile =
      state.athlete ??
      ({
        id: crypto.randomUUID(),
        createdAt: now,
        updatedAt: now,
        name: "Athlete",
        unitsWeight: "lbs",
        unitsDistance: "km",
        availableDays: [0, 1, 2, 3, 4, 5, 6],
        preferredRestDay: -1,
        gymAccess: true,
        equipment: [],
        preferredExercises: [],
        excludedExercises: [],
        onboardingComplete: false,
        raceDate: RACE_DATE,
      } satisfies AthleteProfile);

    const next: AthleteProfile = {
      ...base,
      ...normalizeAthletePatch(partial),
      id: base.id,
      createdAt: base.createdAt,
      updatedAt: now,
      raceDate: String(partial.raceDate ?? base.raceDate ?? RACE_DATE).slice(0, 10),
    };

    return { ...state, athlete: next };
  }).athlete!;
}

function normalizeAthletePatch(partial: Record<string, unknown>): Partial<AthleteProfile> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(partial)) {
    if (k === "lifts" || k === "id" || k === "createdAt") continue;
    if (v === undefined) continue;
    // An explicitly blank optional field clears its previous value.
    out[k] = v === null ? undefined : v;
  }
  return out as Partial<AthleteProfile>;
}

export function upsertLift(input: {
  exerciseId: string;
  exerciseName: string;
  weight: number;
  reps: number;
  unit?: string;
  experience?: string;
}): LiftAssessment {
  const est = estimateFromSet(input.weight, input.reps);
  const lift: LiftAssessment = {
    id: crypto.randomUUID(),
    exerciseId: input.exerciseId,
    exerciseName: input.exerciseName,
    weight: input.weight,
    reps: input.reps,
    true1RM: est.true1RM,
    training1RM: est.training1RM,
    unit: input.unit ?? getAthlete()?.unitsWeight ?? "lbs",
    experience: input.experience,
    testedAt: new Date().toISOString(),
  };

  updateState((state) => ({
    ...state,
    lifts: [...state.lifts.filter((l) => l.exerciseId !== input.exerciseId), lift],
  }));

  return lift;
}

export function getLifts(): LiftAssessment[] {
  return loadState().lifts;
}

export function generateAndSavePlan(): { days: number; startDate: string; raceDate: string } {
  const state = loadState();
  const athlete = state.athlete;
  if (!athlete) throw new Error("Complete onboarding first");

  const startDate = format(new Date(), "yyyy-MM-dd");
  const raceDate = athlete.raceDate || RACE_DATE;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raceDate) || raceDate <= startDate) {
    throw new Error("Enter a race date after today before generating your plan.");
  }
  const weightUnit = athlete.unitsWeight ?? "lbs";

  const days = generatePlan({
    startDate,
    raceDate,
    weeklyMileageMi: athlete.weeklyMileageMi ?? 15,
    longestRecentRunMi: athlete.longestRecentRunMi ?? 6,
    availableDays: athlete.availableDays ?? [0, 1, 2, 3, 4, 5, 6],
    preferredRestDay: athlete.preferredRestDay ?? -1,
    minutesPerDay: athlete.minutesPerDay ?? 75,
    weightUnit,
    distanceUnit: athlete.unitsDistance ?? "km",
    thresholdPaceMinPerMile: athlete.thresholdPaceMinPerMile,
    vvo2PaceMinPerMile: athlete.vvo2PaceMinPerMile,
    vt1PaceMinPerMile: athlete.vt1PaceMinPerMile,
    vt1HeartRate: athlete.vt1HeartRate,
    lifts: state.lifts.map((l) => ({
      exerciseId: l.exerciseId,
      training1RM:
        l.unit === weightUnit ? l.training1RM :
        l.unit === "kg" && weightUnit === "lbs" ? kgToLbs(l.training1RM) :
        l.unit === "lbs" && weightUnit === "kg" ? lbsToKg(l.training1RM) : l.training1RM,
    })),
    preferredExerciseIds: athlete.preferredExercises ?? [],
    excludedExerciseIds: athlete.excludedExercises ?? [],
  });

  updateState((prev) => ({
    ...prev,
    athlete: prev.athlete ? { ...prev.athlete, onboardingComplete: true, updatedAt: new Date().toISOString() } : prev.athlete,
    planDays: planFromGenerated(days),
  }));

  return { days: days.length, startDate, raceDate };
}

export function getPlanDays(from?: string, to?: string): PlanDayRecord[] {
  let days = loadState().planDays;
  if (from) days = days.filter((d) => d.date >= from);
  if (to) days = days.filter((d) => d.date <= to);
  return [...days].sort((a, b) => a.date.localeCompare(b.date));
}

export function setPlanDayStatus(id: string, status: PlanDayRecord["status"], notes?: string): void {
  updateState((state) => ({
    ...state,
    planDays: state.planDays.map((d) => (d.id === id ? { ...d, status, notes: notes ?? d.notes } : d)),
  }));
}

export function logWorkout(input: {
  planDayId?: string;
  sessionIndex?: number;
  missed?: boolean;
  markComplete?: boolean;
  replaceExisting?: boolean;
  actualDistanceMi?: number;
  actualPaceMinPerMile?: number;
  actualDurationMin?: number;
  avgHeartRate?: number;
  rpe?: number;
  notes?: string;
  exerciseLogs?: unknown;
}): void {
  updateState((state) => {
    const log = {
      id: crypto.randomUUID(),
      planDayId: input.planDayId,
      sessionIndex: input.sessionIndex ?? 0,
      completedAt: new Date().toISOString(),
      actualDistanceMi: input.actualDistanceMi,
      actualPaceMinPerMile: input.actualPaceMinPerMile,
      actualDurationMin: input.actualDurationMin,
      avgHeartRate: input.avgHeartRate,
      rpe: input.rpe,
      notes: input.notes,
      exerciseLogsJson: input.exerciseLogs ? JSON.stringify(input.exerciseLogs) : undefined,
    };

    let planDays = state.planDays;
    if (input.planDayId) {
      const status = input.missed ? "missed" : input.markComplete === false ? undefined : "completed";
      if (status) {
        planDays = planDays.map((d) =>
          d.id === input.planDayId ? { ...d, status, notes: input.notes ?? d.notes } : d
        );
      }
    }

    const existingIndex = input.replaceExisting && input.planDayId
      ? state.workoutLogs.findIndex((entry) => entry.planDayId === input.planDayId && entry.sessionIndex === (input.sessionIndex ?? 0))
      : -1;
    const workoutLogs = existingIndex >= 0
      ? state.workoutLogs.map((entry, index) => index === existingIndex ? { ...log, id: entry.id, completedAt: entry.completedAt } : entry)
      : [log, ...state.workoutLogs].slice(0, 500);
    return {
      ...state,
      planDays,
      workoutLogs,
    };
  });
}

export function logWeight(weightKg: number): AthleteProfile {
  return updateState((state) => {
    if (!state.athlete) return state;
    const now = new Date();
    const today = format(now, "yyyy-MM-dd");
    const entry = { id: crypto.randomUUID(), date: today, weightKg };
    const existingIdx = state.weightLogs.findIndex((w) => w.date === today);
    const weightLogs =
      existingIdx >= 0
        ? state.weightLogs.map((w, i) => (i === existingIdx ? entry : w))
        : [...state.weightLogs, entry];
    return {
      ...state,
      athlete: { ...state.athlete, weightKg, updatedAt: now.toISOString() },
      weightLogs,
    };
  }).athlete!;
}

export function getProgress() {
  const state = loadState();
  if (!state.athlete) return { empty: true as const };

  const completed = state.planDays.filter((d) => d.status === "completed").length;
  const missed = state.planDays.filter((d) => d.status === "missed").length;
  const decided = completed + missed;
  const mileageByWeek: Record<string, number> = {};
  for (const log of state.workoutLogs) {
    if (!log.actualDistanceMi) continue;
    // ISO week key YYYY-Www for chart grouping
    const d = new Date(log.completedAt);
    const tmp = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    tmp.setUTCDate(tmp.getUTCDate() + 4 - (tmp.getUTCDay() || 7));
    const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil(((tmp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
    const key = `${tmp.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
    mileageByWeek[key] = (mileageByWeek[key] ?? 0) + log.actualDistanceMi;
  }

  return {
    empty: false as const,
    consistency: {
      completed,
      missed,
      scheduled: state.planDays.length,
      rate: decided > 0 ? completed / decided : 0,
    },
    mileageByWeek: Object.entries(mileageByWeek)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([week, miles]) => ({ week, miles })),
    paceSeries: state.workoutLogs
      .filter((l) => l.actualPaceMinPerMile)
      .map((l) => ({
        date: l.completedAt.slice(0, 10),
        pace: l.actualPaceMinPerMile!,
        distance: l.actualDistanceMi,
      }))
      .reverse(),
    lifts: state.lifts,
    weight: state.athlete.weightKg,
    weightLogs: state.weightLogs,
    assessments: {
      vvo2PaceMinPerMile: state.athlete.vvo2PaceMinPerMile ?? null,
      thresholdPaceMinPerMile: state.athlete.thresholdPaceMinPerMile ?? null,
      vt1PaceMinPerMile: state.athlete.vt1PaceMinPerMile ?? null,
      vt1HeartRate: state.athlete.vt1HeartRate ?? null,
      ftpWatts: state.athlete.ftpWatts ?? null,
    },
  };
}
