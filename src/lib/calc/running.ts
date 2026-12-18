/**
 * Running / endurance calculations from The Ultimate Hybrid Athlete (Viada, 2025)
 * Book refs: PDF pp. 316–317 (vVO2 & threshold), 319–320 (VT1 talk test), 139–140 (zones),
 * 148–150 (near-threshold 90–94%, interval 4:1)
 */

import { minPerMileToMinPerKm } from "@/lib/units";

export type TrainingAgeBand = "beginner" | "intermediate" | "advanced";

/** Distance→mph factors for vVO2 time trial — PDF p.316 */
export const VVO2_DISTANCE_FACTOR: Record<TrainingAgeBand, number> = {
  beginner: 5, // <2 years, 12-min TT
  intermediate: 6, // 2–4 years, 10-min TT
  advanced: 7.5, // ≥4 years, 8-min TT
};

export const VVO2_TIME_TRIAL_MINUTES: Record<TrainingAgeBand, number> = {
  beginner: 12,
  intermediate: 10,
  advanced: 8,
};

/** Threshold speed = 88% of vVO2 speed — PDF p.317 */
export const THRESHOLD_PCT_OF_VVO2 = 0.88;

/** Hybrid near-threshold / sweet-spot band — PDF p.148 */
export const NEAR_THRESHOLD_PCT = { min: 0.9, max: 0.94 };

export function vvo2MphFromDistance(distanceMiles: number, band: TrainingAgeBand): number {
  return distanceMiles * VVO2_DISTANCE_FACTOR[band];
}

export function thresholdMphFromVvo2(vvo2Mph: number): number {
  return vvo2Mph * THRESHOLD_PCT_OF_VVO2;
}

/** Pace min/mile from mph — PDF p.317: 60/speed */
export function mphToPaceMinPerMile(mph: number): number {
  if (mph <= 0) throw new Error("mph must be > 0");
  return 60 / mph;
}

/**
 * Book note: fractional minutes use frac×0.6 for seconds display.
 * We store decimal minutes (e.g. 7.3) and format separately.
 */
export function formatPace(minPerUnit: number): string {
  const whole = Math.floor(minPerUnit);
  const frac = minPerUnit - whole;
  const seconds = Math.round(frac * 60);
  const s = seconds === 60 ? 0 : seconds;
  const m = seconds === 60 ? whole + 1 : whole;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/** Format stored min/mile for UI (default km). */
export function formatPaceLabel(minPerMile: number, distanceUnit: "mi" | "km" = "km"): string {
  if (distanceUnit === "km") {
    return `${formatPace(minPerMileToMinPerKm(minPerMile))}/km`;
  }
  return `${formatPace(minPerMile)}/mi`;
}

/** Book display conversion hint: decimal×0.6 for "chart" style — keep both helpers */
export function formatPaceBookDecimalStyle(minPerMile: number): string {
  const whole = Math.floor(minPerMile);
  const decimalTwo = Math.round((minPerMile - whole) * 100);
  const seconds = Math.round(decimalTwo * 0.6);
  return `${whole}:${seconds.toString().padStart(2, "0")}`;
}

export function paceToMph(minPerMile: number): number {
  return 60 / minPerMile;
}

export function computeVvo2AndThreshold(distanceMiles: number, band: TrainingAgeBand) {
  const vvo2Mph = vvo2MphFromDistance(distanceMiles, band);
  const thresholdMph = thresholdMphFromVvo2(vvo2Mph);
  return {
    vvo2Mph,
    thresholdMph,
    vvo2PaceMinPerMile: mphToPaceMinPerMile(vvo2Mph),
    thresholdPaceMinPerMile: mphToPaceMinPerMile(thresholdMph),
    timeTrialMinutes: VVO2_TIME_TRIAL_MINUTES[band],
  };
}

/** Pace at a % of threshold speed (100% = threshold) — PDF p.351 */
export function paceAtThresholdPercent(thresholdPaceMinPerMile: number, pctOfThreshold: number): number {
  const threshMph = paceToMph(thresholdPaceMinPerMile);
  const targetMph = threshMph * pctOfThreshold;
  return mphToPaceMinPerMile(targetMph);
}

/** Build 75–125% pace chart — PDF p.317 */
export function buildPaceChart(thresholdPaceMinPerMile: number, vvo2PaceMinPerMile: number) {
  const threshMph = paceToMph(thresholdPaceMinPerMile);
  const vvo2Mph = paceToMph(vvo2PaceMinPerMile);
  const rows: { pct: number; of: "threshold" | "vvo2"; paceMinPerMile: number; label: string }[] = [];
  for (let pct = 75; pct <= 125; pct += 5) {
    rows.push({
      pct,
      of: "threshold",
      paceMinPerMile: mphToPaceMinPerMile(threshMph * (pct / 100)),
      label: formatPace(mphToPaceMinPerMile(threshMph * (pct / 100))),
    });
  }
  for (let pct = 75; pct <= 125; pct += 5) {
    rows.push({
      pct,
      of: "vvo2",
      paceMinPerMile: mphToPaceMinPerMile(vvo2Mph * (pct / 100)),
      label: formatPace(mphToPaceMinPerMile(vvo2Mph * (pct / 100))),
    });
  }
  return rows;
}

export type ZoneId = 1 | 2 | 3 | 4 | 5 | 6;

export function describeZones(input: {
  vt1PaceMinPerMile?: number;
  vt1HeartRate?: number;
  thresholdPaceMinPerMile?: number;
  vvo2PaceMinPerMile?: number;
  maxHeartRate?: number;
}) {
  const zone1HrCap = input.maxHeartRate ? Math.round(input.maxHeartRate * 0.6) : undefined;
  return [
    {
      zone: 1 as ZoneId,
      name: "Non-training / mild",
      upperBound: zone1HrCap ? `~${zone1HrCap} bpm (60% HRmax)` : "~60% HRmax",
      cue: "Walking / recovery",
    },
    {
      zone: 2 as ZoneId,
      name: "Low aerobic / VT1",
      upperBound: input.vt1PaceMinPerMile
        ? `${formatPaceLabel(input.vt1PaceMinPerMile)}` + (input.vt1HeartRate ? ` @ ${input.vt1HeartRate} bpm` : "")
        : "Talk test / VT1",
      cue: "Easy conversation; base & LSD",
    },
    {
      zone: 3 as ZoneId,
      name: "Sub-threshold / sweet spot",
      upperBound: input.thresholdPaceMinPerMile
        ? `${formatPaceLabel(paceAtThresholdPercent(input.thresholdPaceMinPerMile, NEAR_THRESHOLD_PCT.max))} (≈90–94% thr)`
        : "Just under VT2",
      cue: "NT / controlled hard",
    },
    {
      zone: 4 as ZoneId,
      name: "Threshold → vVO2",
      upperBound: input.vvo2PaceMinPerMile ? formatPaceLabel(input.vvo2PaceMinPerMile) : "vVO2max",
      cue: "Hard intervals; short duration",
    },
    {
      zone: 5 as ZoneId,
      name: "Anaerobic power",
      upperBound: "Faster than vVO2",
      cue: "Mile → ~60s efforts",
    },
    {
      zone: 6 as ZoneId,
      name: "Sprint",
      upperBound: "Max sprint speed",
      cue: "Peak power / turnover",
    },
  ];
}

export function nearThresholdPaceRange(thresholdPaceMinPerMile: number) {
  return {
    slow: paceAtThresholdPercent(thresholdPaceMinPerMile, NEAR_THRESHOLD_PCT.min),
    fast: paceAtThresholdPercent(thresholdPaceMinPerMile, NEAR_THRESHOLD_PCT.max),
    label: `${formatPace(minPerMileToMinPerKm(paceAtThresholdPercent(thresholdPaceMinPerMile, NEAR_THRESHOLD_PCT.min)))}–${formatPace(minPerMileToMinPerKm(paceAtThresholdPercent(thresholdPaceMinPerMile, NEAR_THRESHOLD_PCT.max)))}/km`,
  };
}

/** Interval rest guidance: ~4:1 work:rest, rest 30s–2min — PDF p.150 */
export function intervalRestSeconds(workSeconds: number): number {
  const ideal = workSeconds / 4;
  return Math.min(120, Math.max(30, Math.round(ideal)));
}

export function estimateWeeklyMileageProgression(
  currentWeeklyMi: number,
  weekIndex: number,
  phase: "foundation" | "build" | "specific" | "taper"
): number {
  if (phase === "taper") {
    const taperFactor = weekIndex === 0 ? 0.7 : weekIndex === 1 ? 0.5 : 0.35;
    return Math.max(8, currentWeeklyMi * taperFactor);
  }
  const cap =
    phase === "foundation" ? currentWeeklyMi * 1.25 : phase === "build" ? currentWeeklyMi * 1.6 : currentWeeklyMi * 1.85;
  const bump = phase === "foundation" ? 0.05 : phase === "build" ? 0.07 : 0.06;
  const projected = currentWeeklyMi * (1 + bump * Math.min(weekIndex, 8));
  return Math.min(cap, Math.round(projected * 10) / 10);
}
