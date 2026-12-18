import { describe, expect, it } from "vitest";
import {
  THRESHOLD_PCT_OF_VVO2,
  computeVvo2AndThreshold,
  formatPace,
  intervalRestSeconds,
  nearThresholdPaceRange,
  paceAtThresholdPercent,
} from "./running";
import { ftpFrom20MinWatts, ftpFromRampSimple, ftpFromRampComplex } from "./ftp";

describe("vVO2 and threshold (PDF pp.316–317)", () => {
  it("applies band factors and 88% threshold", () => {
    const r = computeVvo2AndThreshold(1.5, "intermediate");
    expect(r.vvo2Mph).toBeCloseTo(9); // 1.5 × 6
    expect(r.thresholdMph).toBeCloseTo(9 * THRESHOLD_PCT_OF_VVO2);
    expect(r.timeTrialMinutes).toBe(10);
  });

  it("formats pace", () => {
    expect(formatPace(7.5)).toBe("7:30");
  });

  it("near threshold is 90–94%", () => {
    const thr = 8; // min/mi
    const nt = nearThresholdPaceRange(thr);
    expect(nt.slow).toBeCloseTo(paceAtThresholdPercent(thr, 0.9));
    expect(nt.fast).toBeCloseTo(paceAtThresholdPercent(thr, 0.94));
  });

  it("caps interval rest at 2 minutes", () => {
    expect(intervalRestSeconds(15 * 60)).toBe(120);
    expect(intervalRestSeconds(60)).toBe(30); // floor
  });
});

describe("FTP (PDF pp.321–324)", () => {
  it("20-min × 0.95", () => {
    expect(ftpFrom20MinWatts(250)).toBeCloseTo(237.5);
  });
  it("ramp simple × 0.78", () => {
    expect(ftpFromRampSimple(300)).toBeCloseTo(234);
  });
  it("ramp complex × 0.74", () => {
    expect(ftpFromRampComplex([280, 285, 290, 295])).toBeCloseTo(((280 + 285 + 290 + 295) / 4) * 0.74);
  });
});
