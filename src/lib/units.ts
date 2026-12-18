/** Display/storage helpers. Book formulas stay mile-based; convert at UI boundaries. */

export const KM_PER_MI = 1.609344;
export const LBS_PER_KG = 2.2046226218;

export function miToKm(mi: number): number {
  return mi * KM_PER_MI;
}

export function kmToMi(km: number): number {
  return km / KM_PER_MI;
}

export function kgToLbs(kg: number): number {
  return kg * LBS_PER_KG;
}

export function lbsToKg(lbs: number): number {
  return lbs / LBS_PER_KG;
}

/** min/mile → min/km */
export function minPerMileToMinPerKm(minPerMile: number): number {
  return minPerMile / KM_PER_MI;
}

/** min/km → min/mile */
export function minPerKmToMinPerMile(minPerKm: number): number {
  return minPerKm * KM_PER_MI;
}

export function formatDistance(mi: number, unit: "mi" | "km" = "km", digits = 1): string {
  if (unit === "km") return `${miToKm(mi).toFixed(digits)} km`;
  return `${mi.toFixed(digits)} mi`;
}

export function formatWeight(kg: number, unit: "kg" | "lbs" = "lbs", digits = 1): string {
  if (unit === "lbs") return `${Math.round(kgToLbs(kg))} lbs`;
  return `${kg.toFixed(digits)} kg`;
}

export function roundKm(km: number, digits = 1): number {
  const f = 10 ** digits;
  return Math.round(km * f) / f;
}
