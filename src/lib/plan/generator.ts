/**
 * Marathon hybrid plan generator composed from Viada 2025 principles:
 * concurrent strength+endurance, VT1/NT/LSD/MLSS+ families, ME/DE/SKILL/HYP loads,
 * pivot/specificity toward race, taper/deload near event.
 * Race fixed: June 6, 2027 (caller passes raceDate).
 */

import { addDays, differenceInCalendarDays, format, parseISO } from "date-fns";
import {
  estimateWeeklyMileageProgression,
  formatPaceLabel,
  intervalRestSeconds,
  nearThresholdPaceRange,
  paceAtThresholdPercent,
} from "@/lib/calc/running";
import { workingWeight, type EffortType } from "@/lib/calc/strength";
import { getExercise, DEFAULT_PREFERRED } from "@/lib/exercises/catalog";
import { formatDistance, miToKm, roundKm } from "@/lib/units";
import type { AthletePlanInput, GeneratedDay, Phase, Session, StrengthSetPrescription } from "./types";

function distLabel(mi: number, input: AthletePlanInput): string {
  return formatDistance(mi, input.distanceUnit ?? "km");
}

function paceLbl(minPerMile: number, input: AthletePlanInput): string {
  return formatPaceLabel(minPerMile, input.distanceUnit ?? "km");
}

function phaseForDay(daysToRace: number, totalDays: number): Phase {
  if (daysToRace <= 0) return "race";
  if (daysToRace <= 16) return "taper";
  const elapsed = totalDays - daysToRace;
  const pct = elapsed / Math.max(1, totalDays - 16);
  if (pct < 0.28) return "foundation";
  if (pct < 0.58) return "build";
  return "specific";
}

function pickExercise(
  candidates: string[],
  preferred: string[],
  excluded: string[],
  fallback: string
): string {
  const pool = candidates.filter((id) => !excluded.includes(id));
  const pref = pool.filter((id) => preferred.includes(id));
  const use = pref[0] ?? pool[0] ?? fallback;
  return use;
}

function liftMax(lifts: AthletePlanInput["lifts"], exerciseId: string): number | undefined {
  return lifts.find((l) => l.exerciseId === exerciseId)?.training1RM;
}

function strengthLine(
  input: AthletePlanInput,
  exerciseId: string,
  effort: EffortType | "PLYO" | "CARRY" | "CORE",
  objective: string
): StrengthSetPrescription {
  const ex = getExercise(exerciseId);
  const name = ex?.name ?? exerciseId;
  const instructions = ex?.instructions ?? "Perform with controlled technique.";
  if (effort === "PLYO" || effort === "CARRY" || effort === "CORE") {
    return {
      exerciseId,
      exerciseName: name,
      effort,
      sets: effort === "PLYO" ? 3 : 3,
      reps: effort === "PLYO" ? "4–6 quality reps" : effort === "CARRY" ? "40–60m" : "8–12 / 30–45s",
      restSec: 60,
      instructions,
      objective,
    };
  }
  const tm = liftMax(input.lifts, exerciseId);
  if (tm && tm > 0) {
    const w = workingWeight(tm, effort, input.weightUnit, effort === "ME" ? "mid" : "mid");
    return {
      exerciseId,
      exerciseName: name,
      effort,
      sets: w.sets,
      reps: w.reps,
      weight: w.weight,
      weightUnit: input.weightUnit,
      pctTraining1RM: w.pct,
      restSec: w.restSec,
      instructions,
      objective,
    };
  }
  // No assessed 1RM — prescribe effort/reps only (athlete logs actuals)
  const defaults: Record<EffortType, { sets: number; reps: number; rest: number }> = {
    ME: { sets: 3, reps: 3, rest: 180 },
    DE: { sets: 4, reps: 3, rest: 90 },
    SKILL: { sets: 3, reps: 4, rest: 120 },
    HYP: { sets: 3, reps: 8, rest: 90 },
  };
  const d = defaults[effort];
  return {
    exerciseId,
    exerciseName: name,
    effort,
    sets: d.sets,
    reps: d.reps,
    restSec: d.rest,
    instructions: instructions + " Use RPE/RIR per effort type until 1RM is tested.",
    objective,
  };
}

function runSession(
  input: AthletePlanInput,
  type: NonNullable<Session["run"]>["workoutType"],
  distanceMi: number,
  level: 1 | 2 | 3
): Session {
  const thr = input.thresholdPaceMinPerMile;
  const vt1 = input.vt1PaceMinPerMile;
  const nt = thr ? nearThresholdPaceRange(thr) : undefined;
  const hr = input.vt1HeartRate ? `≤ ${input.vt1HeartRate} bpm (VT1)` : undefined;

  const baseWarm = "5–10 min easy jog + 2×100m strides";
  const cool = "5–10 min easy walk/jog + light mobility";

  if (type === "VT1") {
    const pace = vt1 ?? (thr ? paceAtThresholdPercent(thr, 0.78) : undefined);
    return {
      kind: "run",
      title: `VT1 Easy (L${level})`,
      run: {
        name: "VT1 / Zone 2",
        workoutType: "VT1",
        distanceMi,
        paceMinPerMileLow: pace,
        paceMinPerMileHigh: pace,
        paceLabel: pace ? paceLbl(pace, input) : "Talk-test easy",
        hrTarget: hr,
        warmup: "3–5 min walk → easy jog",
        main: `Continuous easy run ${distLabel(distanceMi, input)} staying at or under VT1 (full sentences possible).`,
        cooldown: cool,
        objective: "Aerobic base with minimal fatigue cost",
      },
    };
  }

  if (type === "LSD") {
    const pace = vt1 ?? (thr ? paceAtThresholdPercent(thr, 0.75) : undefined);
    return {
      kind: "run",
      title: `Long Run LSD (L${level})`,
      run: {
        name: "LSD",
        workoutType: "LSD",
        distanceMi,
        paceMinPerMileLow: pace,
        paceMinPerMileHigh: pace ? pace * 1.02 : undefined,
        paceLabel: pace ? `~${paceLbl(pace, input)} easy` : "Conversational",
        hrTarget: hr,
        warmup: "10 min walk/jog",
        main: `Long aerobic run ${distLabel(distanceMi, input)}. Last 20% may include brief marathon-pace strides if fresh (specific phase only).`,
        cooldown: cool,
        objective: "Durability and aerobic dose",
      },
    };
  }

  if (type === "NT") {
    const workMin = level === 1 ? 4 * 6 : level === 2 ? 5 * 7 : 4 * 8;
    const intervals = level === 1 ? 4 : level === 2 ? 5 : 4;
    const work = level === 1 ? 6 : level === 2 ? 7 : 8;
    const rest = intervalRestSeconds(work * 60);
    return {
      kind: "run",
      title: `Near Threshold (L${level})`,
      run: {
        name: "NT",
        workoutType: "NT",
        distanceMi,
        durationMin: 25 + workMin,
        paceMinPerMileLow: nt?.slow,
        paceMinPerMileHigh: nt?.fast,
        paceLabel: nt
          ? `${paceLbl(nt.slow, input).replace(/\/(km|mi)$/, "")}–${paceLbl(nt.fast, input)}`
          : "90–94% threshold",
        warmup: baseWarm,
        main: `${intervals} × ${work} min @ 90–94% threshold with ~${rest}s easy jog rest (≈4:1). Stay “worked not shattered.”`,
        cooldown: cool,
        objective: "Subthreshold stimulus with managed fatigue",
      },
    };
  }

  if (type === "MLSS+") {
    return {
      kind: "run",
      title: `MLSS+ Intervals (L${level})`,
      run: {
        name: "MLSS+",
        workoutType: "MLSS+",
        distanceMi,
        paceMinPerMileLow: thr ? paceAtThresholdPercent(thr, 1.0) : undefined,
        paceMinPerMileHigh: thr ? paceAtThresholdPercent(thr, 1.05) : undefined,
        paceLabel: thr
          ? `${paceLbl(paceAtThresholdPercent(thr, 1.0), input).replace(/\/(km|mi)$/, "")}–${paceLbl(paceAtThresholdPercent(thr, 1.05), input)}`
          : "At/slightly over threshold",
        warmup: baseWarm,
        main:
          level === 1
            ? "5 × 3 min just over threshold, walk/jog equal rest"
            : level === 2
              ? "6 × 3–4 min @ ~102–105% threshold, rest ≈50–75% of work"
              : "4 × 1200m @ ~90–100% threshold with rest ≈50% of run time",
        cooldown: cool,
        objective: "Time near/above threshold without destroying recovery",
      },
    };
  }

  if (type === "MP") {
    const mp = thr ? paceAtThresholdPercent(thr, 0.92) : undefined;
    return {
      kind: "run",
      title: "Marathon Pace Segment",
      run: {
        name: "Marathon Pace",
        workoutType: "MP",
        distanceMi,
        paceMinPerMileLow: mp,
        paceMinPerMileHigh: mp,
        paceLabel: mp ? `${paceLbl(mp, input)} (≈MP estimate from thr)` : "Goal MP",
        warmup: baseWarm,
        main: `${distLabel(distanceMi, input)} with middle portion at estimated marathon pace (anchored near sweet-spot/NT from threshold).`,
        cooldown: cool,
        objective: "Race-specific pacing practice",
      },
    };
  }

  if (type === "SPRINT") {
    return {
      kind: "run",
      title: `Sprint/Power (L${level})`,
      run: {
        name: "Sprint/Power",
        workoutType: "SPRINT",
        distanceMi: 2 + level,
        paceLabel: "Faster than vVO2; RPE-based",
        warmup: baseWarm + " + 3×30s fast / 1 min easy",
        main:
          level === 1
            ? "6–8 × 20–40s accelerations with full recovery"
            : "4–6 × 60–80m flying starts; walk back recover",
        cooldown: cool,
        objective: "Neuromuscular power & running economy",
      },
    };
  }

  return {
    kind: "rest",
    title: "Rest",
    run: {
      name: "Rest",
      workoutType: "REST",
      warmup: "—",
      main: "Full rest or optional easy walk/mobility.",
      cooldown: "—",
      objective: "Recovery",
    },
  };
}

function strengthSession(
  input: AthletePlanInput,
  focus: "upper_push" | "upper_pull" | "lower_push" | "hinge",
  phase: Phase
): Session {
  const pref = input.preferredExerciseIds.length ? input.preferredExerciseIds : DEFAULT_PREFERRED;
  const excl = input.excludedExerciseIds;

  const primaryMap: Record<typeof focus, string[]> = {
    lower_push: ["back_squat", "front_squat", "trap_bar_dl", "goblet_squat"],
    hinge: ["conventional_dl", "rdl", "trap_bar_dl", "hip_thrust"],
    upper_push: ["bench_press", "ohp", "incline_press", "db_press"],
    upper_pull: ["pullup", "barb_row", "chinup", "seated_row"],
  };

  const primary = pickExercise(primaryMap[focus], pref, excl, primaryMap[focus][0]);
  const secondary =
    focus === "lower_push" || focus === "hinge"
      ? pickExercise(["rdl", "split_squat", "leg_press", "good_morning"], pref, excl, "rdl")
      : pickExercise(["incline_press", "seated_row", "lat_pulldown", "face_pull"], pref, excl, "seated_row");
  const asym = pickExercise(["split_squat", "walking_lunge"], pref, excl, "split_squat");
  const plyo = pickExercise(["pogo_hops", "ab_skips", "skater_hops"], pref, excl, "pogo_hops");
  const core = pickExercise(["ab_wheel", "dead_bug", "side_plank"], pref, excl, "dead_bug");
  const carry = pickExercise(["farmers_carry", "sled_push"], pref, excl, "farmers_carry");

  const meEffort: EffortType = phase === "taper" ? "SKILL" : phase === "specific" ? "DE" : "ME";
  const lines: StrengthSetPrescription[] = [
    strengthLine(input, plyo, "PLYO", "Prep / economy"),
    strengthLine(
      input,
      primary,
      meEffort,
      meEffort === "ME" ? "Max effort primary" : "Speed/skill primary under fatigue management"
    ),
    strengthLine(input, secondary, phase === "foundation" ? "HYP" : "DE", "Secondary volume"),
  ];
  if (focus === "lower_push" || focus === "hinge") {
    lines.push(strengthLine(input, asym, "SKILL", "Asymmetrical braced lower work"));
    if (phase !== "taper") lines.push(strengthLine(input, carry, "CARRY", "Loaded locomotion"));
  } else {
    lines.push(
      strengthLine(
        input,
        pickExercise(["face_pull", "lat_pulldown"], pref, excl, "face_pull"),
        "HYP",
        "Upper accessory"
      )
    );
  }
  lines.push(strengthLine(input, core, "CORE", "Core after main work"));

  const titleMap = {
    lower_push: "Lower Push Strength",
    hinge: "Hinge / Posterior Strength",
    upper_push: "Upper Push Strength",
    upper_pull: "Upper Pull Strength",
  };

  return {
    kind: "strength",
    title: titleMap[focus],
    strength: lines,
    notes: "ME/DE/SKILL/HYP loads use training 1RM (96% of true 1RM) per book.",
  };
}

function dayTemplate(
  input: AthletePlanInput,
  phase: Phase,
  dow: number, // 0 Sun
  weekInPhase: number,
  weeklyMi: number,
  longRunMi: number
): Session[] {
  const rest = input.preferredRestDay;
  if (dow === rest) return [{ kind: "rest", title: "Rest Day", notes: "Preferred rest day" }];

  const level: 1 | 2 | 3 = phase === "foundation" ? 1 : phase === "build" ? 2 : phase === "specific" ? 3 : 1;
  const sessions: Session[] = [];

  // Hybrid weekly skeleton inspired by Hypertrophy+5K / Runner structures
  // Map training days relative to rest
  const strengthFocusCycle: Array<"upper_push" | "hinge" | "upper_pull" | "lower_push"> = [
    "upper_push",
    "hinge",
    "upper_pull",
    "lower_push",
  ];

  if (phase === "taper") {
    if (dow === (rest + 2) % 7) sessions.push(runSession(input, "NT", Math.max(3, weeklyMi * 0.15), 1));
    else if (dow === (rest + 4) % 7) sessions.push(runSession(input, "VT1", Math.max(3, weeklyMi * 0.2), 1));
    else if (dow === (rest + 6) % 7) sessions.push(runSession(input, "VT1", Math.max(4, longRunMi * 0.5), 1));
    else if ([1, 3].includes(dow)) sessions.push(strengthSession(input, strengthFocusCycle[dow % 4], phase));
    else sessions.push(runSession(input, "VT1", 3, 1));
    return sessions;
  }

  // Long run day: day before rest (or Sat if rest Sun)
  const longDow = (rest + 6) % 7;
  const ntDow = (rest + 3) % 7;
  const qualityDow = (rest + 1) % 7;
  const easyDow = (rest + 4) % 7;
  const strengthDays = [(rest + 2) % 7, (rest + 5) % 7, qualityDow];

  if (dow === longDow) {
    sessions.push(runSession(input, phase === "specific" && weekInPhase % 2 === 0 ? "MP" : "LSD", longRunMi, level));
    return sessions;
  }
  if (dow === ntDow) {
    sessions.push(runSession(input, "NT", Math.max(4, weeklyMi * 0.18), level));
    if (input.minutesPerDay >= 90) {
      sessions.push(strengthSession(input, "upper_pull", phase));
    }
    return sessions;
  }
  if (dow === qualityDow) {
    sessions.push(runSession(input, weekInPhase % 2 === 0 ? "MLSS+" : "SPRINT", Math.max(3, weeklyMi * 0.12), level));
    sessions.push(strengthSession(input, "upper_push", phase));
    return sessions;
  }
  if (dow === easyDow) {
    sessions.push(runSession(input, "VT1", Math.max(3, weeklyMi * 0.15), level));
    return sessions;
  }
  if (strengthDays.includes(dow)) {
    const focus = strengthFocusCycle[(dow + weekInPhase) % 4];
    sessions.push(strengthSession(input, focus, phase));
    if (phase !== "foundation" && input.minutesPerDay >= 75) {
      sessions.push(runSession(input, "VT1", Math.max(2.5, weeklyMi * 0.1), 1));
    }
    return sessions;
  }

  sessions.push(runSession(input, "VT1", Math.max(3, weeklyMi * 0.12), 1));
  return sessions;
}

export function generatePlan(input: AthletePlanInput): GeneratedDay[] {
  const start = parseISO(input.startDate);
  const race = parseISO(input.raceDate);
  const totalDays = Math.max(1, differenceInCalendarDays(race, start));
  const days: GeneratedDay[] = [];

  let phaseWeekCounters: Record<Phase, number> = {
    foundation: 0,
    build: 0,
    specific: 0,
    taper: 0,
    race: 0,
  };
  let lastPhase: Phase | null = null;
  let weekNumber = 1;
  let weekStart = start;

  for (let i = 0; i <= totalDays; i++) {
    const date = addDays(start, i);
    const daysToRace = differenceInCalendarDays(race, date);
    const phase = phaseForDay(daysToRace, totalDays);

    if (lastPhase && phase !== lastPhase) {
      phaseWeekCounters[phase] = 0;
    }
    if (differenceInCalendarDays(date, weekStart) >= 7) {
      weekNumber += 1;
      weekStart = date;
      if (phase !== "race") phaseWeekCounters[phase] += 1;
    }
    lastPhase = phase;

    const weeklyMi = estimateWeeklyMileageProgression(
      input.weeklyMileageMi || 15,
      phaseWeekCounters[phase],
      phase === "race" ? "taper" : phase
    );
    const longCap =
      phase === "foundation"
        ? Math.min(16, Math.max(input.longestRecentRunMi || 6, weeklyMi * 0.35))
        : phase === "build"
          ? Math.min(20, Math.max((input.longestRecentRunMi || 8) + 2, weeklyMi * 0.35))
          : phase === "specific"
            ? Math.min(22, Math.max(14, weeklyMi * 0.35))
            : Math.min(12, weeklyMi * 0.4);

    const dow = date.getDay();
    const sessions =
      phase === "race"
        ? [
            {
              kind: "run" as const,
              title: "Race Day — Marathon",
              run: {
                name: "Marathon",
                workoutType: "MP" as const,
                distanceMi: 26.2,
                paceLabel: "Goal race pace",
                warmup: "Easy jog + strides as practiced",
                main: `${roundKm(miToKm(26.2))} km (marathon) — execute fueling and pacing plan`,
                cooldown: "Walk, food, celebrate",
                objective: "Race",
              },
            },
          ]
        : dayTemplate(input, phase, dow, phaseWeekCounters[phase], weeklyMi, Math.round(longCap * 10) / 10);

    // Respect available days: if day not available and not race, force rest/mobility.
    // Preferred rest day stays a true Rest Day even if omitted from availableDays.
    if (phase !== "race" && input.availableDays.length && !input.availableDays.includes(dow)) {
      if (dow === input.preferredRestDay) {
        days.push({
          date: format(date, "yyyy-MM-dd"),
          weekNumber,
          phase,
          title: "Rest Day",
          sessions: [{ kind: "rest", title: "Rest Day", notes: "Preferred rest day" }],
        });
        continue;
      }
      days.push({
        date: format(date, "yyyy-MM-dd"),
        weekNumber,
        phase,
        title: "Unavailable / Mobility",
        sessions: [
          {
            kind: "mobility",
            title: "Optional Mobility",
            notes: "Day marked unavailable in onboarding",
          },
        ],
      });
      continue;
    }

    const title =
      sessions.length === 1
        ? sessions[0].title
        : sessions.map((s) => s.title).join(" + ");

    days.push({
      date: format(date, "yyyy-MM-dd"),
      weekNumber,
      phase,
      title,
      sessions,
    });
  }

  return days;
}
