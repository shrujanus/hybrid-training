import {
  buildPaceChart,
  computeVvo2AndThreshold,
  describeZones,
  estimateFromSet,
  formatPaceLabel,
  nearThresholdPaceRange,
  type TrainingAgeBand,
} from "@/lib/calc";
import {
  ftpFrom20MinCalories,
  ftpFrom20MinWatts,
  ftpFromRampComplex,
  ftpFromRampSimple,
} from "@/lib/calc/ftp";

export function calculateStrength(weight: number, reps: number) {
  return estimateFromSet(weight, reps);
}

export function calculateVvo2(distanceMiles: number, band: TrainingAgeBand) {
  const result = computeVvo2AndThreshold(distanceMiles, band);
  return {
    ...result,
    vvo2PaceLabel: formatPaceLabel(result.vvo2PaceMinPerMile, "km"),
    thresholdPaceLabel: formatPaceLabel(result.thresholdPaceMinPerMile, "km"),
    chart: buildPaceChart(result.thresholdPaceMinPerMile, result.vvo2PaceMinPerMile),
    nearThreshold: nearThresholdPaceRange(result.thresholdPaceMinPerMile),
  };
}

export function calculateZones(input: Parameters<typeof describeZones>[0]) {
  return describeZones(input);
}

export function calculateFtp(input: {
  method: "20min_watts" | "20min_cal" | "ramp_simple" | "ramp_complex";
  value?: number;
  values?: number[];
}) {
  let ftp = 0;
  if (input.method === "20min_watts") ftp = ftpFrom20MinWatts(Number(input.value));
  else if (input.method === "20min_cal") ftp = ftpFrom20MinCalories(Number(input.value));
  else if (input.method === "ramp_simple") ftp = ftpFromRampSimple(Number(input.value));
  else if (input.method === "ramp_complex") ftp = ftpFromRampComplex(input.values ?? []);
  return { ftpWatts: ftp };
}

export function calculateFteStatus() {
  return {
    available: false,
    message:
      "FTE is not defined in The Ultimate Hybrid Athlete (2025). Load is managed via zones, training maxes, and weekly volume landmarks instead.",
    bookSource: "Victory Belt 2025 edition — exhaustive extract found no FTE definition",
  };
}
