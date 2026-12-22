/**
 * Strength calculations from The Ultimate Hybrid Athlete (Viada, 2025)
 * Book refs: PDF pp. 325–328 (1RM protocol), ~333 (ME/DE/SKILL/HYP %), ~181–182 (Brzycki example)
 */

export type EffortType = "ME" | "DE" | "SKILL" | "HYP";

export const EFFORT_PRESCRIPTION: Record<
  EffortType,
  { repsMin: number; repsMax: number; pctMin: number; pctMax: number; rir?: string }
> = {
  ME: { repsMin: 1, repsMax: 5, pctMin: 0.9, pctMax: 1.0, rir: "no RIR target" },
  DE: { repsMin: 2, repsMax: 4, pctMin: 0.7, pctMax: 0.8 },
  SKILL: { repsMin: 3, repsMax: 5, pctMin: 0.75, pctMax: 0.85 },
  HYP: { repsMin: 6, repsMax: 12, pctMin: 0.65, pctMax: 0.75, rir: "0–2 RIR" },
};

/** Epley: E × (1 + 0.0333 × F) — PDF p.327 */
export function epley1RM(weight: number, reps: number): number {
  if (reps <= 0) throw new Error("reps must be > 0");
  if (reps === 1) return weight;
  return weight * (1 + 0.0333 * reps);
}

/** Brzycki: E × [36/(37 − F)] — PDF p.327; also weight/(1.0278−0.0278×reps) p.182 */
export function brzycki1RM(weight: number, reps: number): number {
  if (reps <= 0) throw new Error("reps must be > 0");
  if (reps >= 37) throw new Error("Brzycki undefined for reps >= 37");
  if (reps === 1) return weight;
  return weight * (36 / (37 - reps));
}

/** Alternate Brzycki form from programming chapter example */
export function brzycki1RMAlt(weight: number, reps: number): number {
  if (reps <= 0) throw new Error("reps must be > 0");
  if (reps === 1) return weight;
  return weight / (1.0278 - 0.0278 * reps);
}

/** True 1RM = average of Epley and Brzycki — PDF p.327–328 */
export function true1RM(weight: number, reps: number): number {
  return (epley1RM(weight, reps) + brzycki1RM(weight, reps)) / 2;
}

/** Training 1RM = true 1RM × 0.96 — PDF p.325, 328 */
export function training1RM(trueMax: number): number {
  return trueMax * 0.96;
}

export function estimateFromSet(weight: number, reps: number) {
  if (!Number.isFinite(weight) || weight <= 0) throw new Error("Enter a positive weight for each assessed lift.");
  if (!Number.isInteger(reps) || reps < 1 || reps > 10) {
    throw new Error("Enter a whole number of repetitions from 1 to 10; 5–6 is preferred.");
  }
  const trueMax = true1RM(weight, reps);
  const training = training1RM(trueMax);
  return {
    epley: epley1RM(weight, reps),
    brzycki: brzycki1RM(weight, reps),
    true1RM: trueMax,
    training1RM: training,
  };
}

export function roundLoad(weight: number, unit: "kg" | "lbs"): number {
  if (unit === "kg") return Math.round(weight / 2.5) * 2.5;
  return Math.round(weight / 5) * 5;
}

export function workingWeight(
  trainingMax: number,
  effort: EffortType,
  unit: "kg" | "lbs" = "lbs",
  prefer: "low" | "mid" | "high" = "mid"
): { weight: number; reps: number; pct: number; sets: number; restSec: number } {
  const p = EFFORT_PRESCRIPTION[effort];
  const pct =
    prefer === "low" ? p.pctMin : prefer === "high" ? p.pctMax : (p.pctMin + p.pctMax) / 2;
  const reps =
    prefer === "low" ? p.repsMax : prefer === "high" ? p.repsMin : Math.round((p.repsMin + p.repsMax) / 2);
  const sets = effort === "ME" ? 3 : effort === "HYP" ? 3 : 4;
  const restSec = effort === "ME" ? 180 : effort === "DE" ? 90 : effort === "SKILL" ? 120 : 90;
  return {
    weight: roundLoad(trainingMax * pct, unit),
    reps,
    pct,
    sets,
    restSec,
  };
}

/** Circle-of-maxes style bump: ~1–2% every 3 weeks when succeeding — program notes */
export function progressTrainingMax(current: number, weeksSinceIncrease: number, succeeding: boolean): number {
  if (!succeeding || weeksSinceIncrease < 3) return current;
  return current * 1.015;
}
