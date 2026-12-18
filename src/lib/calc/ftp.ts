/**
 * FTP test calculations — The Ultimate Hybrid Athlete PDF pp. 321–324
 */

export type FtpSexExperience = "female" | "male_high" | "male_rec";

export function ftpFrom20MinWatts(avgWatts: number): number {
  return avgWatts * 0.95;
}

/** calories burned in 20 min × 0.79 → FTP watts */
export function ftpFrom20MinCalories(caloriesIn20Min: number): number {
  return caloriesIn20Min * 0.79;
}

export function wattsToCaloriesPerHour(watts: number): number {
  return watts * 3.6;
}

/** Ramp simple: highest completed 1-min stage × 0.78 */
export function ftpFromRampSimple(peakCompletedMinuteWatts: number): number {
  return peakCompletedMinuteWatts * 0.78;
}

/** Ramp complex: average of last four successful steps × 0.74 */
export function ftpFromRampComplex(lastFourStepWatts: number[]): number {
  if (lastFourStepWatts.length !== 4) throw new Error("Need exactly 4 step watt values");
  const mean = lastFourStepWatts.reduce((a, b) => a + b, 0) / 4;
  return mean * 0.74;
}

export function rampStepWatts(kind: "simple" | "complex", profile: FtpSexExperience): number {
  if (kind === "simple") {
    if (profile === "female") return 15;
    if (profile === "male_high") return 20;
    return 25;
  }
  if (profile === "female") return 4;
  if (profile === "male_high") return 5;
  return 6;
}
