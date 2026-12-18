import { describe, expect, it } from "vitest";
import {
  brzycki1RM,
  epley1RM,
  estimateFromSet,
  training1RM,
  workingWeight,
} from "./strength";

describe("Viada 1RM protocol (PDF pp.325–328 example)", () => {
  it("matches book bench example at 190×6", () => {
    // Book: Epley 227.9, Brzycki 220.6, avg 224.25, training 215.52
    const e = epley1RM(190, 6);
    const b = brzycki1RM(190, 6);
    expect(e).toBeCloseTo(227.9, 0);
    expect(b).toBeCloseTo(220.6, 0);
    const est = estimateFromSet(190, 6);
    expect(est.true1RM).toBeCloseTo(224.25, 0);
    expect(training1RM(est.true1RM)).toBeCloseTo(215.28, 0);
  });

  it("training max is 96% of true", () => {
    expect(training1RM(100)).toBeCloseTo(96);
  });

  it("ME working weight uses 90–100% band", () => {
    const w = workingWeight(200, "ME", "kg", "mid");
    expect(w.weight).toBeGreaterThanOrEqual(180);
    expect(w.weight).toBeLessThanOrEqual(200);
    expect(w.reps).toBeGreaterThanOrEqual(1);
    expect(w.reps).toBeLessThanOrEqual(5);
  });

  it("DE uses 70–80%", () => {
    const w = workingWeight(200, "DE", "kg", "mid");
    expect(w.pct).toBeGreaterThanOrEqual(0.7);
    expect(w.pct).toBeLessThanOrEqual(0.8);
  });
});
