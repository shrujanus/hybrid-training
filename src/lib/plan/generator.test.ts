import { describe, expect, it } from "vitest";
import { generatePlan } from "./generator";

describe("generatePlan", () => {
  it("builds days through race date with calculated strength weights", () => {
    const days = generatePlan({
      startDate: "2026-12-16",
      raceDate: "2027-06-06",
      weeklyMileageMi: 20,
      longestRecentRunMi: 10,
      availableDays: [0, 1, 2, 3, 4, 5, 6],
      preferredRestDay: 0,
      minutesPerDay: 90,
      weightUnit: "lbs",
      distanceUnit: "km",
      thresholdPaceMinPerMile: 8.5,
      vvo2PaceMinPerMile: 7.5,
      vt1PaceMinPerMile: 10,
      vt1HeartRate: 145,
      lifts: [
        { exerciseId: "back_squat", training1RM: 120 },
        { exerciseId: "bench_press", training1RM: 80 },
      ],
      preferredExerciseIds: ["back_squat", "bench_press", "rdl", "pullup", "pogo_hops", "ab_wheel"],
      excludedExerciseIds: [],
    });

    expect(days.length).toBeGreaterThan(150);
    expect(days[days.length - 1].phase).toBe("race");
    expect(days.some((d) => d.phase === "taper")).toBe(true);
    expect(days.some((d) => d.phase === "foundation")).toBe(true);

    const strength = days.flatMap((d) => d.sessions).find((s) => s.kind === "strength" && s.strength?.some((e) => e.weight));
    expect(strength?.strength?.some((e) => typeof e.weight === "number" && e.weight > 0)).toBe(true);
  });
});
