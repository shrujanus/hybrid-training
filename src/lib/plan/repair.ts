import { workingWeight } from "@/lib/calc/strength";
import { getExercise } from "@/lib/exercises/catalog";
import { generatePlan } from "@/lib/plan/generator";
import { planInputFromState } from "@/lib/plan/input";
import type { StrengthSetPrescription } from "@/lib/plan/types";
import type { AppState } from "@/lib/storage/types";
import { kgToLbs, lbsToKg } from "@/lib/units";

/** Repair only the known duplicated RDL slot in future, uncompleted saved sessions. */
export function repairSavedRdlDuplicates(state: AppState, today: string): AppState {
  if (!state.athlete || !Array.isArray(state.planDays)) return state;
  const athlete = state.athlete;
  let changed = false;
  const planDays = state.planDays.map((day) => {
    if (day.status !== "scheduled" || day.date < today || !Array.isArray(day.sessions)) return day;
    let dayChanged = false;
    const sessions = day.sessions.map((session) => {
      if (session.kind !== "strength" || !Array.isArray(session.strength)) return session;
      const existingIds = new Set(session.strength.map((line) => line.exerciseId));
      let sawRdl = false;
      let replacement: "replaced" | "removed" | undefined;
      const lines: StrengthSetPrescription[] = [];
      for (const line of session.strength) {
        if (line.exerciseId !== "rdl") { lines.push(line); continue; }
        if (!sawRdl) { sawRdl = true; lines.push(line); continue; }
        if (line.objective !== "Braced lower hinge" || line.effort !== "DE") { lines.push(line); continue; }
        dayChanged = true;
        if (athlete.gymAccess === false || (athlete.excludedExercises ?? []).includes("hip_thrust") || existingIds.has("hip_thrust")) {
          replacement = "removed";
          continue;
        }
        const exercise = getExercise("hip_thrust")!;
        const lift = (Array.isArray(state.lifts) ? state.lifts : []).find((item) => item.exerciseId === "hip_thrust");
        const unit = athlete.unitsWeight ?? "lbs";
        const trainingMax = !lift || lift.training1RM <= 0 ? undefined
          : lift.unit === unit ? lift.training1RM
          : lift.unit === "kg" && unit === "lbs" ? kgToLbs(lift.training1RM)
          : lift.unit === "lbs" && unit === "kg" ? lbsToKg(lift.training1RM)
          : undefined;
        const load = trainingMax ? workingWeight(trainingMax, "DE", unit, "low") : undefined;
        const updatedLine: StrengthSetPrescription = { ...line, exerciseId: exercise.id, exerciseName: exercise.name,
          instructions: exercise.instructions + (load ? "" : " Choose a load you can move with control.") };
        delete updatedLine.weight;
        delete updatedLine.weightUnit;
        delete updatedLine.pctTraining1RM;
        if (load) Object.assign(updatedLine, { weight: load.weight, weightUnit: unit, pctTraining1RM: load.pct });
        lines.push(updatedLine);
        existingIds.add("hip_thrust");
        replacement = "replaced";
      }
      if (!replacement) return session;
      const note = replacement === "replaced"
        ? "The repeated Romanian deadlift was replaced with a hip thrust."
        : "A repeated Romanian deadlift was removed; choose another suitable hinge exercise.";
      return { ...session, strength: lines, notes: [session.notes, note].filter(Boolean).join(" ") };
    });
    if (!dayChanged) return day;
    changed = true;
    return { ...day, sessions };
  });
  return changed ? { ...state, planDays } : state;
}

/** Rebuild only future, scheduled, unlogged days once; keep every recorded day and log intact. */
export function repairSavedPlan(state: AppState, today: string): AppState {
  if (!state.athlete || !Array.isArray(state.planDays) || !state.planDays.length || (state.planVersion ?? 0) >= 2) return state;
  const input = planInputFromState(state, today);
  if (!input || !/^\d{4}-\d{2}-\d{2}$/.test(input.raceDate) || input.raceDate < today) return state;
  try {
    const generated = new Map(generatePlan(input).map((day) => [day.date, day]));
    const loggedDayIds = new Set((Array.isArray(state.workoutLogs) ? state.workoutLogs : [])
      .map((log) => log.planDayId).filter((id): id is string => Boolean(id)));
    const planDays = state.planDays.map((day) => {
      if (day.status !== "scheduled" || day.date < today || loggedDayIds.has(day.id)) return day;
      const fresh = generated.get(day.date);
      if (!fresh) return day;
      return { ...day, weekNumber: fresh.weekNumber, phase: fresh.phase, title: fresh.title, sessions: fresh.sessions };
    });
    return { ...state, planDays, planVersion: 2 };
  } catch {
    // Retain the original saved data if a legacy profile cannot generate safely.
    return state;
  }
}
