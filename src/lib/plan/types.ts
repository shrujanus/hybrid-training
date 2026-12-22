import type { EffortType } from "@/lib/calc/strength";

export type Phase = "foundation" | "build" | "specific" | "taper" | "race";

export interface StrengthSetPrescription {
  exerciseId: string;
  exerciseName: string;
  effort: EffortType | "PLYO" | "CARRY" | "CORE";
  sets: number | string;
  reps: number | string;
  weight?: number;
  weightUnit?: "kg" | "lbs";
  pctTraining1RM?: number;
  restSec?: number;
  instructions: string;
  objective: string;
}

export interface RunPrescription {
  name: string;
  workoutType: "VT1" | "LSD" | "NT" | "MLSS+" | "SPRINT" | "MP" | "REST" | "MOBILITY";
  distanceMi?: number;
  durationMin?: number;
  paceMinPerMileLow?: number;
  paceMinPerMileHigh?: number;
  paceLabel?: string;
  hrTarget?: string;
  warmup: string;
  main: string;
  cooldown: string;
  objective: string;
}

export interface Session {
  kind: "run" | "strength" | "mobility" | "rest";
  title: string;
  run?: RunPrescription;
  strength?: StrengthSetPrescription[];
  notes?: string;
}

export interface GeneratedDay {
  date: string; // YYYY-MM-DD
  weekNumber: number;
  phase: Phase;
  title: string;
  sessions: Session[];
}

export interface AthletePlanInput {
  startDate: string;
  raceDate: string;
  weeklyMileageMi: number;
  longestRecentRunMi: number;
  availableDays: number[]; // 0=Sun..6=Sat
  preferredRestDay: number;
  minutesPerDay: number;
  weightUnit: "kg" | "lbs";
  distanceUnit: "mi" | "km";
  thresholdPaceMinPerMile?: number;
  vvo2PaceMinPerMile?: number;
  vt1PaceMinPerMile?: number;
  vt1HeartRate?: number;
  lifts: { exerciseId: string; training1RM: number }[];
  preferredExerciseIds: string[];
  excludedExerciseIds: string[];
  equipment?: string[];
  restrictedPatterns?: MovementRestriction[];
}

export type MovementRestriction = "upper_push" | "upper_pull" | "lower_push" | "hinge" | "plyometrics" | "running";
