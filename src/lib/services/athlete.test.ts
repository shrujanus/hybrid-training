import { afterEach, describe, expect, it, vi } from "vitest";
import { generateAndSavePlan, logWorkout, saveAthlete } from "./athlete";
import { generatePlan } from "@/lib/plan/generator";
import { loadState, updateState } from "@/lib/storage/store";
import { emptyState, type AthleteProfile } from "@/lib/storage/types";

vi.mock("@/lib/plan/generator", () => ({ generatePlan: vi.fn(() => []) }));
vi.mock("@/lib/storage/store", () => ({ loadState: vi.fn(), updateState: vi.fn() }));

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

describe("generateAndSavePlan", () => {
  it("preserves seven-day availability and converts lift assessments to the selected unit", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-21T12:00:00"));
    const state = emptyState();
    state.athlete = {
      raceDate: "2027-06-06", unitsWeight: "kg", unitsDistance: "km",
      availableDays: [0, 1, 2, 3, 4, 5, 6], preferredRestDay: -1,
    } as AthleteProfile;
    state.lifts = [{ exerciseId: "bench_press", weight: 200, reps: 5, true1RM: 240, training1RM: 220.46226218, unit: "lbs" } as never];
    vi.mocked(loadState).mockReturnValue(state);
    vi.mocked(updateState).mockImplementation((fn) => fn(state));

    generateAndSavePlan();

    expect(generatePlan).toHaveBeenCalledWith(expect.objectContaining({
      availableDays: [0, 1, 2, 3, 4, 5, 6], preferredRestDay: -1,
      lifts: [{ exerciseId: "bench_press", training1RM: expect.closeTo(100, 5) }],
    }));
  });

  it("does not replace the existing plan if the race date has passed", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2027-06-07T12:00:00"));
    vi.mocked(loadState).mockReturnValue({
      ...emptyState(), athlete: { raceDate: "2027-06-06" } as AthleteProfile,
    });

    expect(() => generateAndSavePlan()).toThrow("race date after today");
    expect(updateState).not.toHaveBeenCalled();
  });
});

it("clears an optional profile field when the athlete removes its value", () => {
  const state = emptyState();
  state.athlete = { id: "a", createdAt: "2026-01-01", raceDate: "2027-06-06", goalMarathonMinutes: 250 } as AthleteProfile;
  vi.mocked(updateState).mockImplementation((fn) => fn(state));

  const updated = saveAthlete({ goalMarathonMinutes: null });

  expect(updated.goalMarathonMinutes).toBeUndefined();
});

it("updates a logged workout without counting its distance twice", () => {
  vi.stubGlobal("crypto", { randomUUID: () => "new-log" });
  const state = emptyState();
  state.workoutLogs = [{ id: "old-log", planDayId: "day-1", sessionIndex: 0, completedAt: "2026-12-21T12:00:00Z", actualDistanceMi: 3 }];
  let saved = state;
  vi.mocked(updateState).mockImplementation((fn) => { saved = fn(state); return saved; });

  logWorkout({ planDayId: "day-1", replaceExisting: true, actualDistanceMi: 4 });

  expect(saved.workoutLogs).toHaveLength(1);
  expect(saved.workoutLogs[0]).toMatchObject({ id: "old-log", actualDistanceMi: 4 });
});
