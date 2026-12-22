import type { GeneratedDay, Session } from "@/lib/plan/types";
import type { MovementRestriction } from "@/lib/plan/types";

export const RACE_DATE = "2027-06-06";
export const STORAGE_KEY = "hybrid-marathon-v1";

export interface LiftAssessment {
  id: string;
  exerciseId: string;
  exerciseName: string;
  weight: number;
  reps: number;
  true1RM: number;
  training1RM: number;
  unit: string;
  experience?: string;
  testedAt: string;
}

export interface WorkoutLog {
  id: string;
  planDayId?: string;
  sessionIndex: number;
  completedAt: string;
  actualDistanceMi?: number;
  actualPaceMinPerMile?: number;
  actualDurationMin?: number;
  avgHeartRate?: number;
  rpe?: number;
  notes?: string;
  exerciseLogsJson?: string;
}

export interface WeightLog {
  id: string;
  date: string;
  weightKg: number;
}

export interface AthleteProfile {
  id: string;
  createdAt: string;
  updatedAt: string;
  name: string;
  age?: number;
  sex?: string;
  heightCm?: number;
  weightKg?: number;
  targetWeightKg?: number;
  bodyFatPct?: number;
  trainingYears?: number;
  runningYears?: number;
  strengthYears?: number;
  athleticBackground?: string;
  unitsWeight: "kg" | "lbs";
  unitsDistance: "mi" | "km";
  weeklyMileageMi?: number;
  longestRecentRunMi?: number;
  goalMarathonMinutes?: number;
  recentHalfMarathonMinutes?: number;
  runFrequencyPerWeek?: number;
  trainingAgeBand?: string;
  vvo2DistanceMiles?: number;
  vvo2Mph?: number;
  vvo2PaceMinPerMile?: number;
  thresholdMph?: number;
  thresholdPaceMinPerMile?: number;
  vt1PaceMinPerMile?: number;
  vt1HeartRate?: number;
  maxHeartRate?: number;
  restingHeartRate?: number;
  ftpWatts?: number;
  fteNote?: string;
  availableDays: number[];
  minutesPerDay?: number;
  preferredRestDay: number;
  gymAccess: boolean;
  equipment: string[];
  sleepHours?: number;
  recoveryNotes?: string;
  injuryHistory?: string;
  exerciseLimitations?: string;
  restrictedPatterns?: MovementRestriction[];
  preferredExercises: string[];
  excludedExercises: string[];
  onboardingComplete: boolean;
  raceDate: string;
}

export interface PlanDayRecord {
  id: string;
  date: string;
  weekNumber: number;
  phase: string;
  title: string;
  sessions: Session[];
  status: "scheduled" | "completed" | "missed" | "skipped";
  notes?: string;
}

export interface AppState {
  athlete: AthleteProfile | null;
  lifts: LiftAssessment[];
  planDays: PlanDayRecord[];
  workoutLogs: WorkoutLog[];
  weightLogs: WeightLog[];
  planVersion?: number;
}

export function emptyState(): AppState {
  return {
    athlete: null,
    lifts: [],
    planDays: [],
    workoutLogs: [],
    weightLogs: [],
  };
}

export function planFromGenerated(days: GeneratedDay[]): PlanDayRecord[] {
  return days.map((d) => ({
    id: crypto.randomUUID(),
    date: d.date,
    weekNumber: d.weekNumber,
    phase: d.phase,
    title: d.title,
    sessions: d.sessions,
    status: "scheduled" as const,
  }));
}
