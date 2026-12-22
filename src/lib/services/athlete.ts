"use client";

import { format } from "date-fns";
import { estimateFromSet, roundLoad } from "@/lib/calc/strength";
import { isBodyweightAssessment } from "@/lib/exercises/catalog";
import { generatePlan } from "@/lib/plan/generator";
import { planInputFromState } from "@/lib/plan/input";
import type { Session } from "@/lib/plan/types";
import { loadState, updateState } from "@/lib/storage/store";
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
  if (isBodyweightAssessment(input.exerciseId)) throw new Error("Bodyweight exercises cannot use this external-load assessment.");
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
  const lifts = loadState().lifts;
  if (!Array.isArray(lifts)) return [];
  return lifts.filter((lift) => lift && !isBodyweightAssessment(lift.exerciseId)
    && Number.isFinite(lift.weight) && lift.weight > 0 && Number.isInteger(lift.reps) && lift.reps >= 1 && lift.reps <= 10
    && Number.isFinite(lift.training1RM) && lift.training1RM > 0);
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
  const input = planInputFromState(state, startDate);
  if (!input) throw new Error("Complete onboarding first.");
  input.raceDate = raceDate;
  const days = generatePlan(input);

  const generated = planFromGenerated(days);
  const existing = state.planDays ?? [];
  const oldByDate = new Map(existing.map((day) => [day.date, day]));
  const loggedDayIds = new Set((state.workoutLogs ?? []).map((log) => log.planDayId).filter((id): id is string => Boolean(id)));
  const planDays = generated.map((next) => {
    const old = oldByDate.get(next.date);
    if (!old) return next;
    if (old.status !== "scheduled" || loggedDayIds.has(old.id)) return old;
    return { ...next, id: old.id, notes: old.notes };
  });
  const generatedDates = new Set(generated.map((day) => day.date));
  const history = existing.filter((old) => !generatedDates.has(old.date)
    && (old.date < startDate || old.status !== "scheduled" || loggedDayIds.has(old.id)));

  updateState((prev) => ({
    ...prev,
    athlete: prev.athlete ? { ...prev.athlete, onboardingComplete: true, updatedAt: new Date().toISOString() } : prev.athlete,
    planDays: [...history, ...planDays].sort((a, b) => a.date.localeCompare(b.date)),
    planVersion: 2,
  }));

  return { days: days.length, startDate, raceDate };
}

export function getNextScheduledSession(afterDate = format(new Date(), "yyyy-MM-dd")): { day: PlanDayRecord; sessionIndex: number; session: Session } | null {
  const upcoming = getPlanDays().filter((day) => day.date > afterDate && day.status === "scheduled");
  for (const day of upcoming) {
    const sessionIndex = day.sessions.findIndex((session) => session.kind !== "rest" && !(session.kind === "run" && session.run?.workoutType === "MP"));
    if (sessionIndex >= 0) return { day, sessionIndex, session: day.sessions[sessionIndex] };
  }
  return null;
}

/** Apply a user-approved one-session recovery adjustment after a very hard workout. */
export function applyEasierSession(planDayId: string, sessionIndex: number): void {
  updateState((state) => ({
    ...state,
    planDays: state.planDays.map((day) => {
      if (day.id !== planDayId || day.status !== "scheduled") return day;
      const session = day.sessions[sessionIndex];
      if (!session || session.kind === "rest") return day;
      let updated = session;
      if (session.kind === "run" && session.run) {
        const prescribedMain = session.run.main;
        const run = { ...session.run, workoutType: "VT1" as const, paceLabel: "Easy, conversational effort", hrTarget: undefined,
          distanceMi: session.run.distanceMi == null ? undefined : Math.round(session.run.distanceMi * 0.8 * 100) / 100,
          durationMin: session.run.durationMin == null ? undefined : Math.round(session.run.durationMin * 0.8),
          main: session.run.distanceMi != null ? "Run the adjusted distance shown above at an easy conversational effort. Stop early if you still feel unusually fatigued."
            : `Easier option: reduce this workout by about 20% (${prescribedMain}) and keep all running at an easy conversational effort. Skip hard intervals.`,
          objective: "Recovery-focused aerobic running." };
        updated = { ...session, title: "Easier recovery run", run, notes: [session.notes, "Recovery suggestion accepted after a very hard session."].filter(Boolean).join(" ") };
      } else if (session.kind === "strength" && session.strength) {
        const strength = session.strength.map((line) => {
          const next = { ...line };
          if (typeof next.sets === "number" && next.sets > 1) next.sets -= 1;
          if (next.effort === "PLYO" && typeof next.sets === "string") next.sets = "1–3 quality rounds";
          if (next.weight != null) {
            const reduced = roundLoad(next.weight * 0.95, next.weightUnit ?? "lbs");
            if (reduced > 0 && reduced < next.weight) {
              next.weight = reduced;
              if (next.pctTraining1RM != null) next.pctTraining1RM *= 0.95;
            }
          }
          next.instructions = `${next.instructions} For this recovery-adjusted session, use a lighter load if available and stop well before strain or technique loss.`;
          return next;
        });
        updated = { ...session, title: `Easier ${session.title}`, strength, notes: [session.notes, "Recovery suggestion accepted: fewer sets or rounds where possible, with a lighter and comfortable effort."].filter(Boolean).join(" ") };
      }
      const sessions = [...day.sessions];
      sessions[sessionIndex] = updated;
      return { ...day, sessions, title: sessions.map((item) => item.title).join(" + ") };
    }),
  }));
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
  const validLifts = (Array.isArray(state.lifts) ? state.lifts : []).filter((lift) => lift && !isBodyweightAssessment(lift.exerciseId)
    && Number.isFinite(lift.weight) && lift.weight > 0 && Number.isInteger(lift.reps) && lift.reps >= 1 && lift.reps <= 10
    && Number.isFinite(lift.training1RM) && lift.training1RM > 0);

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
    lifts: validLifts,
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
