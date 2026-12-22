import { describe, expect, it } from "vitest";
import { generatePlan } from "./generator";
import type { AthletePlanInput } from "./types";

const athlete: AthletePlanInput = {
  startDate: "2026-12-21", // Monday
  raceDate: "2027-06-06", // Sunday
  weeklyMileageMi: 20,
  longestRecentRunMi: 8,
  availableDays: [0, 1, 2, 3, 4, 5, 6],
  preferredRestDay: -1,
  minutesPerDay: 90,
  weightUnit: "lbs",
  distanceUnit: "km",
  thresholdPaceMinPerMile: 8.5,
  vt1PaceMinPerMile: 10,
  vt1HeartRate: 145,
  lifts: [{ exerciseId: "bench_press", training1RM: 80 }],
  preferredExerciseIds: ["bench_press", "back_squat", "rdl", "pullup"],
  excludedExerciseIds: [],
};

describe("Strength + Half-Marathon adapted for a marathon", () => {
  it("uses the book's seven-day standard skeleton, including two hard runs and four lifting days", () => {
    const days = generatePlan(athlete);
    expect(days.slice(0, 7).map((d) => d.sessions.map((s) => s.run?.workoutType ?? s.title))).toEqual([
      ["ME Upper", "Plyometrics (1 drill)", "MLSS+"],
      ["ME Lower"],
      ["Plyometrics (2 drills)", "NT"],
      ["DE Upper", "VT1"],
      ["DE Lower"],
      ["Plyometrics (1 drill)", "LSD"],
      ["VT1"],
    ]);
    expect(days[0].sessions[0].strength?.find((x) => x.exerciseId === "bench_press")?.weight).toBeGreaterThan(0);
    expect(days[0].sessions.at(-1)?.run?.main).toContain("15 seconds at 130%");
    expect(days[2].sessions.at(-1)?.run?.main).toContain("6 rounds of 4 minutes");
    expect(days[days.length - 1].phase).toBe("race");
  });

  it("uses the book's deload schedule on an explicitly app-chosen fourth week", () => {
    const days = generatePlan(athlete).slice(21, 28);
    expect(days.map((d) => d.sessions.map((s) => s.run?.workoutType ?? s.title))).toEqual([
      ["ME Upper", "NT"],
      ["ME Lower"],
      ["Plyometrics (2 drills)", "VT1"],
      ["DE Upper"],
      ["DE Lower"],
      ["Plyometrics (1 drill)", "VT1"],
      ["Rest Day"],
    ]);
    expect(days[0].sessions[0].notes).toContain("Recovery week");
  });

  it("starts long-run guidance at recent distance without phase-transition jumps", () => {
    const days = generatePlan(athlete);
    const longRuns = days.flatMap((d) => d.sessions.flatMap((s) => s.run?.workoutType === "LSD" ? [s.run] : []));
    expect(longRuns[0].distanceMi).toBe(8);
    for (let i = 1; i < longRuns.length; i++) {
      expect(longRuns[i].distanceMi! - longRuns[i - 1].distanceMi!).toBeLessThanOrEqual(1.1);
    }
    expect(longRuns[0].main).toContain("based on your recent long run");
    expect(longRuns[0].main).toContain("3 hours");
    expect(days[0].sessions.at(-1)?.run?.distanceMi).toBeUndefined();
  });

  it("keeps primary, secondary and focused hinge movements in their correct slots", () => {
    const days = generatePlan({ ...athlete, preferredExerciseIds: ["rdl", "back_squat", "leg_curl", "bench_press"] });
    const lower = days[1].sessions.find((session) => session.title === "ME Lower")!;
    expect(lower.strength?.some((exercise) => exercise.exerciseId === "conventional_dl" && exercise.objective.startsWith("Primary"))).toBe(true);
    expect(lower.strength?.some((exercise) => exercise.exerciseId === "rdl" && exercise.objective === "Secondary hinge technique")).toBe(false);
    const deLower = days[4].sessions.find((session) => session.title === "DE Lower")!;
    expect(deLower.strength?.some((exercise) => exercise.exerciseId === "rdl" && exercise.objective === "Secondary hinge technique")).toBe(true);
    expect(deLower.strength?.some((exercise) => exercise.exerciseId === "hip_thrust" && exercise.objective === "Focused hinge")).toBe(true);
    for (const session of days.flatMap((day) => day.sessions)) {
      const ids = session.strength?.map((exercise) => exercise.exerciseId) ?? [];
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it("omits the focused hinge when it is excluded without substituting another category", () => {
    const days = generatePlan({ ...athlete, preferredExerciseIds: ["rdl", "back_squat"], excludedExerciseIds: ["hip_thrust"] });
    const lower = days[4].sessions.find((session) => session.title === "DE Lower")!;
    expect(lower.strength?.some((exercise) => exercise.exerciseId === "rdl" && exercise.objective === "Secondary hinge technique")).toBe(true);
    expect(lower.strength?.some((exercise) => exercise.exerciseId === "hip_thrust")).toBe(false);
    expect(lower.notes).toContain("Some movements were left out");
  });

  it("does not schedule excluded exercises, including when every candidate is excluded", () => {
    const excluded = ["bench_press", "ohp", "incline_press", "db_press", "pogo_hops", "ab_skips", "skater_hops", "single_leg_hop"];
    const firstDay = generatePlan({ ...athlete, excludedExerciseIds: excluded })[0];
    const exercises = firstDay.sessions.flatMap((s) => s.strength ?? []);
    expect(exercises.every((x) => !excluded.includes(x.exerciseId))).toBe(true);
    expect(firstDay.sessions[0].notes).toContain("Some movements were left out");
  });

  it("shows missing workouts on unavailable days instead of claiming to reschedule them", () => {
    const day = generatePlan({ ...athlete, availableDays: [1, 2, 3, 4, 5], preferredRestDay: -1 })[5];
    expect(day.title).toBe("Unavailable / Rest");
    expect(day.sessions[0].notes).toContain("omitted rather than moved");
    expect(generatePlan({ ...athlete, availableDays: [] })[0].title).toBe("Unavailable / Rest");
  });

  it("makes the extra race-week freshness adjustment explicit", () => {
    const finalWeek = generatePlan(athlete).slice(-7, -1);
    expect(finalWeek.every((day) => day.sessions.every((session) => session.kind !== "strength"))).toBe(true);
    expect(finalWeek[0].sessions[0].notes).toContain("Taper week");
    expect(finalWeek[1].sessions[0].notes).toContain("Rest up for race day");
  });

  it("rejects dates after the race", () => {
    expect(() => generatePlan({ ...athlete, startDate: "2027-06-07" })).toThrow("Race date must be today or later");
  });
});
