import { afterEach, describe, expect, it, vi } from "vitest";
import { repairSavedRdlDuplicates } from "./repair";
import { loadState } from "@/lib/storage/store";
import { emptyState, STORAGE_KEY, type AthleteProfile, type PlanDayRecord } from "@/lib/storage/types";
import type { StrengthSetPrescription } from "@/lib/plan/types";

const rdl = (effort: "ME" | "DE", objective: string): StrengthSetPrescription => ({
  exerciseId: "rdl", exerciseName: "Romanian Deadlift", effort, objective,
  instructions: "Hinge at the hips.", sets: effort === "ME" ? 1 : 4, reps: 3,
  weight: 100, weightUnit: "lbs", pctTraining1RM: 0.7, restSec: 90,
});
function fixture() {
  const state = emptyState();
  state.athlete = { unitsWeight: "lbs", excludedExercises: [] } as unknown as AthleteProfile;
  state.lifts = [{ exerciseId: "hip_thrust", training1RM: 100, unit: "kg" } as never];
  const day: PlanDayRecord = { id: "day-1", date: "2026-12-22", status: "scheduled", weekNumber: 1, phase: "foundation", title: "ME Lower", sessions: [{ kind: "strength", title: "ME Lower", strength: [rdl("ME", "Primary lower lift; alternate hinge and push"), rdl("DE", "Braced lower hinge")] }] };
  state.planDays = [day];
  state.workoutLogs = [{ id: "log-1", planDayId: "other-day", sessionIndex: 0, completedAt: "2026-12-21T08:00:00Z", actualDistanceMi: 3 }];
  return state;
}

afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

describe("saved plan duplicate repair", () => {
  it("replaces the duplicate without changing day IDs, status, or workout logs", () => {
    const state = fixture();
    const updated = repairSavedRdlDuplicates(state, "2026-12-22");
    const lines = updated.planDays[0].sessions[0].strength!;
    expect(lines.map((line) => line.exerciseId)).toEqual(["rdl", "hip_thrust"]);
    expect(lines[1]).toMatchObject({ weight: 155, weightUnit: "lbs", sets: 4, reps: 3 });
    expect(updated.planDays[0]).toMatchObject({ id: "day-1", status: "scheduled" });
    expect(updated.workoutLogs).toEqual(state.workoutLogs);
    expect(state.planDays[0].sessions[0].strength![1].exerciseId).toBe("rdl");
    expect(repairSavedRdlDuplicates(updated, "2026-12-22")).toBe(updated);
  });

  it("respects exclusions and leaves completed or past workouts untouched", () => {
    const state = fixture();
    state.athlete!.excludedExercises = ["hip_thrust"];
    const updated = repairSavedRdlDuplicates(state, "2026-12-22");
    expect(updated.planDays[0].sessions[0].strength!.map((line) => line.exerciseId)).toEqual(["rdl"]);
    expect(updated.planDays[0].sessions[0].notes).toContain("choose another");
    state.planDays[0].status = "completed";
    expect(repairSavedRdlDuplicates(state, "2026-12-22")).toBe(state);
    state.planDays[0].status = "scheduled";
    expect(repairSavedRdlDuplicates(state, "2026-12-23")).toBe(state);
  });

  it("migrates future saved workouts and preserves their IDs and logs", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-22T12:00:00"));
    let saved = JSON.stringify(fixture());
    vi.stubGlobal("window", {});
    vi.stubGlobal("localStorage", { getItem: (key: string) => key === STORAGE_KEY ? saved : null, setItem: (_key: string, value: string) => { saved = value; } });
    const loaded = loadState();
    const ids = loaded.planDays[0].sessions[0].strength!.map((line) => line.exerciseId);
    expect(ids).not.toContain("rdl");
    expect(new Set(ids).size).toBe(ids.length);
    expect(loaded.planDays[0]).toMatchObject({ id: "day-1", status: "scheduled" });
    expect(JSON.parse(saved).planVersion).toBe(2);
    expect(JSON.parse(saved).workoutLogs[0].id).toBe("log-1");
  });
});
