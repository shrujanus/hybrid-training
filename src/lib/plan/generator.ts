/**
 * Strength + Half-Marathon (Viada, PDF pp. 400–403), with the book's
 * marathon notes. The weekly skeleton and workout examples are from the book;
 * the long-run progression, four-week recovery rhythm and two-week taper are
 * application choices, not prescriptions printed by the author.
 */
import { addDays, differenceInCalendarDays, format, parseISO, startOfWeek } from "date-fns";
import { formatPaceLabel, paceAtThresholdPercent } from "@/lib/calc/running";
import { workingWeight, type EffortType } from "@/lib/calc/strength";
import { DEFAULT_PREFERRED, getExercise } from "@/lib/exercises/catalog";
import { formatDistance, kmToMi, miToKm, roundKm } from "@/lib/units";
import type { AthletePlanInput, GeneratedDay, Phase, Session, StrengthSetPrescription } from "./types";

type LiftFocus = "meUpper" | "meLower" | "deUpper" | "deLower";
type ExerciseSpec = { ids: string[]; effort: EffortType; objective: string };

function phaseForDay(daysToRace: number, totalDays: number): Phase {
  if (daysToRace === 0) return "race";
  // The book gives a taper/deload column, not a universal taper length.
  if (daysToRace <= 14) return "taper";
  const fraction = (totalDays - daysToRace) / Math.max(1, totalDays - 14);
  return fraction < 0.3 ? "foundation" : fraction < 0.6 ? "build" : "specific";
}

function pickExercise(ids: string[], input: AthletePlanInput, used: ReadonlySet<string>): string | undefined {
  const allowed = ids.filter((id) => !input.excludedExerciseIds.includes(id) && !used.has(id));
  const preferred = input.preferredExerciseIds.length ? input.preferredExerciseIds : DEFAULT_PREFERRED;
  return allowed.find((id) => preferred.includes(id)) ?? allowed[0];
}

function strengthLine(input: AthletePlanInput, id: string, effort: EffortType | "PLYO", objective: string): StrengthSetPrescription {
  const ex = getExercise(id);
  const common = { exerciseId: id, exerciseName: ex?.name ?? id, effort, instructions: ex?.instructions ?? "Use controlled technique.", objective };
  if (effort === "PLYO") return { ...common, sets: 3, reps: "4–6 quality reps", restSec: 60 };
  const defaults = {
    ME: { sets: 1, reps: 3, restSec: 180 },
    DE: { sets: 4, reps: 3, restSec: 90 },
    SKILL: { sets: 3, reps: 4, restSec: 120 },
    HYP: { sets: 3, reps: 8, restSec: 90 },
  }[effort];
  const tm = input.lifts.find((lift) => lift.exerciseId === id)?.training1RM;
  // HYP is prescribed by reps in reserve in the book, not a fixed percentage.
  if (tm && tm > 0 && effort !== "HYP") {
    const weight = workingWeight(tm, effort, input.weightUnit, "low");
    return { ...common, ...defaults, weight: weight.weight, weightUnit: input.weightUnit, pctTraining1RM: weight.pct };
  }
  return { ...common, ...defaults, instructions: `${common.instructions} ${effort === "HYP" ? "Choose a load with 0–2 reps in reserve." : "Choose the load using the effort guidance; use the low end when starting."}` };
}

function strengthSession(input: AthletePlanInput, focus: LiftFocus, recovery: boolean, weekIndex: number): Session {
  const hingeFirst = weekIndex % 2 === 0;
  const hinge = ["conventional_dl", "trap_bar_dl", "rdl", "hip_thrust"];
  const squat = ["back_squat", "front_squat", "goblet_squat"];
  const specs: Record<LiftFocus, ExerciseSpec[]> = {
    meUpper: [
      { ids: ["bench_press", "ohp", "incline_press", "db_press"], effort: "ME", objective: "Primary upper push" },
      { ids: ["pullup", "barb_row", "chinup", "seated_row"], effort: "SKILL", objective: "Primary upper pull" },
      ...(!recovery ? [{ ids: ["db_press", "incline_press", "ohp"], effort: "DE" as const, objective: "Braced upper push" }] : []),
      { ids: ["face_pull", "lat_pulldown", "seated_row"], effort: "HYP", objective: "Focused upper pull" },
      { ids: ["dip", "db_press", "incline_press"], effort: "HYP", objective: "Focused upper push" },
    ],
    meLower: [
      { ids: hingeFirst ? hinge : squat, effort: "ME", objective: "Primary lower lift; alternate hinge and push" },
      { ids: hingeFirst ? squat : hinge, effort: "SKILL", objective: "Opposing primary lower pattern" },
      ...(!recovery ? [{ ids: ["rdl", "hip_thrust"], effort: "DE" as const, objective: "Braced lower hinge" }] : []),
      { ids: ["leg_curl", "leg_extension", "calf_raise"], effort: "HYP", objective: "Lower accessory" },
    ],
    deUpper: [
      { ids: ["bench_press", "ohp", "incline_press", "db_press"], effort: "DE", objective: "Primary upper push" },
      { ids: ["seated_row", "barb_row", "pullup", "lat_pulldown"], effort: recovery ? "SKILL" : "DE", objective: "Upper pull" },
      ...(!recovery ? [{ ids: ["incline_press", "db_press", "ohp"], effort: "HYP" as const, objective: "Secondary upper push" }] : []),
      { ids: ["face_pull", "lat_pulldown", "seated_row"], effort: "HYP", objective: "Focused upper pull" },
      { ids: ["dip", "db_press", "incline_press"], effort: "HYP", objective: "Focused upper push" },
    ],
    deLower: [
      { ids: hingeFirst ? squat : hinge, effort: "DE", objective: "Primary lower push/hinge, rotated against day 2" },
      { ids: hingeFirst ? ["rdl", "hip_thrust", "leg_curl"] : ["leg_press", "goblet_squat", "back_squat"], effort: "SKILL", objective: "Opposing lower pattern" },
      { ids: ["leg_press", "goblet_squat", "back_squat"], effort: "HYP", objective: "Secondary lower push" },
      ...(!recovery ? [{ ids: ["leg_extension", "calf_raise"], effort: "HYP" as const, objective: "Focused lower push" }] : []),
    ],
  };
  const used = new Set<string>();
  const lines = specs[focus].flatMap((spec) => {
    const id = pickExercise(spec.ids, input, used);
    if (!id) return [];
    used.add(id);
    return [strengthLine(input, id, spec.effort, spec.objective)];
  });
  const titles: Record<LiftFocus, string> = { meUpper: "ME Upper", meLower: "ME Lower", deUpper: "DE Upper", deLower: "DE Lower" };
  return {
    kind: "strength", title: titles[focus], strength: lines,
    notes: lines.length < specs[focus].length
      ? "Some movements have no selected exercise; choose an appropriate alternative. Start with lighter sets."
      : "Start with lighter sets. Choose loads you can control and progress as recovery allows.",
  };
}

function plyoSession(input: AthletePlanInput, count: 1 | 2): Session | null {
  const ids = ["pogo_hops", "ab_skips", "skater_hops", "single_leg_hop"].filter((id) => !input.excludedExerciseIds.includes(id));
  const preferred = input.preferredExerciseIds;
  ids.sort((a, b) => Number(preferred.includes(b)) - Number(preferred.includes(a)));
  const lines = ids.slice(0, count).map((id) => strengthLine(input, id, "PLYO", "Plyometric drill"));
  if (!lines.length) return null;
  return { kind: "strength", title: `Plyometrics (${count} drill${count === 1 ? "" : "s"})`, strength: lines,
    notes: lines.length < count ? "Choose another allowed plyometric drill for the remaining slot." : "Prioritize movement quality; stop if fatigued." };
}

function paceLabel(input: AthletePlanInput, pct: number): string | undefined {
  return input.thresholdPaceMinPerMile ? formatPaceLabel(paceAtThresholdPercent(input.thresholdPaceMinPerMile, pct), input.distanceUnit) : undefined;
}

function runSession(input: AthletePlanInput, type: "VT1" | "LSD" | "NT" | "MLSS+", level: 1 | 2 | 3, longGuideMi?: number, raceSpecific = false): Session {
  const vt1 = input.vt1PaceMinPerMile;
  const hr = input.vt1HeartRate ? `At or below ${input.vt1HeartRate} bpm (VT1)` : undefined;
  const easyPace = vt1 ? `At or slower than ${formatPaceLabel(vt1, input.distanceUnit)}` : "Conversational / talk test";
  if (type === "VT1") {
    const duration = level === 1 ? "25–30" : level === 2 ? "45–60" : "80–90";
    return { kind: "run", title: `VT1 Easy (Level ${level})`, run: {
      name: "VT1", workoutType: "VT1", paceLabel: easyPace, hrTarget: hr,
      warmup: "Ease into the run.", main: `${duration} minutes at or below VT1; use the talk test.`, cooldown: "Easy walk as needed.", objective: "Easy aerobic running.",
    } };
  }
  if (type === "LSD") {
    return { kind: "run", title: "Long Run LSD (Level 3)", run: {
      name: "Long slow distance", workoutType: "LSD", distanceMi: longGuideMi,
      paceLabel: easyPace, hrTarget: hr, warmup: "Start very easy; walking breaks are fine.",
      main: `Suggested upper distance guide: ${formatDistance(longGuideMi ?? 0, input.distanceUnit)}. Mostly at or below VT1; shorten for fatigue or injury symptoms and stop by 3 hours. This guide is based on your recent long run. Practice race food and drink.`,
      cooldown: "Walk and refuel.", objective: "Practice hydration and fueling on longer runs.",
    } };
  }
  if (type === "MLSS+") {
    return { kind: "run", title: "MLSS+ Intervals (Level 2)", run: {
      name: "MLSS+", workoutType: "MLSS+", paceLabel: "105–130% of tested threshold speed on work intervals",
      warmup: "10-minute easy jog; 3 × 20 m walking lunges; 2 × 10 per side Cossack squats.",
      main: "2 sets of 4 rounds: 15 seconds at 130% threshold speed, 45 seconds at 105%, then 1 minute at VT1. Recover with 2 minutes walking/jogging between sets.",
      cooldown: "8-minute easy jog.", objective: "Build up to faster running gradually.",
    } };
  }
  const work = raceSpecific && level === 2
    ? "2 × 20 minutes at 92% of threshold speed, with 3–5 minutes easy walk/jog between."
    : level === 1
      ? "5 rounds of 3 minutes 30 seconds at 90% threshold speed, then 1 minute at VT1."
      : "6 rounds of 4 minutes at 90% threshold speed, then 1 minute at VT1.";
  const pace = paceLabel(input, raceSpecific && level === 2 ? 0.92 : 0.90);
  return { kind: "run", title: `Near Threshold (Level ${level})`, run: {
    name: "Near threshold", workoutType: "NT", paceLabel: pace ?? "Use a tested threshold; percentage of speed",
    warmup: "10-minute easy jog; 3 × 20 m walking lunges; 2 × 10 per side Cossack squats.", main: work,
    cooldown: "8-minute easy jog.", objective: "Stay controlled rather than exhausted.",
  } };
}

/** App-only guide: 0.5 mile per loading week, step back every fourth week.
 * Actual mileage depends on VT1 pace and the chosen timed workouts; the book
 * does not mandate this progression. The 3-hour long-run ceiling still applies. */
function longRunGuide(input: AthletePlanInput, weekIndex: number, recovery: boolean): number {
  const baseline = input.longestRecentRunMi > 0 ? input.longestRecentRunMi : Math.min(6, Math.max(1, input.weeklyMileageMi * 0.35));
  const completedLoadWeeks = weekIndex - Math.floor(weekIndex / 4);
  const progression = Math.min(kmToMi(30), baseline + completedLoadWeeks * 0.5);
  return Math.round((recovery ? progression * 0.8 : progression) * 10) / 10;
}

function dayTemplate(input: AthletePlanInput, dow: number, weekIndex: number, recovery: boolean, taper: boolean, daysToRace: number): Session[] {
  const sessions: Session[] = [];
  const addPlyo = (count: 1 | 2) => { const plyo = plyoSession(input, count); if (plyo) sessions.push(plyo); };
  // Race week needs additional freshness; this is an app adaptation, not the
  // printed deload column. Avoid heavy lifting and hard workouts that week.
  if (taper && daysToRace <= 6) {
    if (daysToRace === 1) return [{ kind: "run", title: "Pre-race easy shakeout (optional)", notes: "Race-week adjustment: prioritize recovery.", run: { name: "Shakeout", workoutType: "VT1", paceLabel: "Very easy", warmup: "Start gently.", main: "Optional 15–20 minutes very easy, or rest. App race-week adjustment.", cooldown: "Walk as needed.", objective: "Arrive rested for race day." } }];
    if (daysToRace === 6 || daysToRace === 4) return [{ ...runSession(input, "VT1", 1), notes: "Race-week adjustment: prioritize recovery." }];
    return [{ kind: "rest", title: "Race-week rest", notes: "Rest up for race day." }];
  }
  switch (dow) {
    case 1:
      sessions.push(strengthSession(input, "meUpper", recovery, weekIndex));
      if (!recovery) addPlyo(1);
      sessions.push(runSession(input, recovery ? "NT" : "MLSS+", recovery ? 1 : 2));
      break;
    case 2: sessions.push(strengthSession(input, "meLower", recovery, weekIndex)); break;
    case 3:
      addPlyo(2);
      sessions.push(runSession(input, recovery ? "VT1" : "NT", recovery ? 1 : 2, undefined, !recovery && daysToRace < 70 && weekIndex % 2 === 0));
      break;
    case 4:
      sessions.push(strengthSession(input, "deUpper", recovery, weekIndex));
      if (!recovery) sessions.push(runSession(input, "VT1", 2));
      break;
    case 5: sessions.push(strengthSession(input, "deLower", recovery, weekIndex)); break;
    case 6:
      addPlyo(1);
      sessions.push(recovery ? runSession(input, "VT1", 2) : runSession(input, "LSD", 3, longRunGuide(input, weekIndex, false)));
      break;
    case 0:
      sessions.push(recovery ? { kind: "rest", title: "Rest Day", notes: "A day to recover." } : runSession(input, "VT1", 1));
  }
  return sessions;
}

export function generatePlan(input: AthletePlanInput): GeneratedDay[] {
  const start = parseISO(input.startDate);
  const race = parseISO(input.raceDate);
  const totalDays = differenceInCalendarDays(race, start);
  if (!Number.isFinite(totalDays) || totalDays < 0) throw new Error("Race date must be today or later.");
  const firstMonday = startOfWeek(start, { weekStartsOn: 1 });
  const days: GeneratedDay[] = [];
  for (let i = 0; i <= totalDays; i++) {
    const date = addDays(start, i);
    const daysToRace = differenceInCalendarDays(race, date);
    const phase = phaseForDay(daysToRace, totalDays);
    const weekIndex = Math.floor(differenceInCalendarDays(date, firstMonday) / 7);
    const taper = phase === "taper";
    const recovery = taper || weekIndex % 4 === 3;
    const dow = date.getDay();
    let sessions: Session[];
    if (phase === "race") {
      sessions = [{ kind: "run", title: "Race Day — Marathon", run: {
        name: "Marathon", workoutType: "MP", distanceMi: 26.21875, paceLabel: "Race-day pacing plan", warmup: "Gentle warm-up as practiced.",
        main: `${roundKm(miToKm(26.21875))} km marathon. Execute your practiced fueling and pacing plan.`, cooldown: "Walk, refuel, and recover.", objective: "Race day",
      } }];
    } else if (!input.availableDays.includes(dow) || (input.preferredRestDay >= 0 && input.preferredRestDay === dow)) {
      sessions = [{ kind: "rest", title: "Unavailable / Rest", notes: "This day is unavailable, so its workout was omitted rather than moved." }];
    } else {
      sessions = dayTemplate(input, dow, weekIndex, recovery, taper, daysToRace);
      if (recovery && !taper) sessions = sessions.map((session) => ({ ...session, notes: `Recovery week: take it easy. ${session.notes ?? ""}` }));
      if (taper) sessions = sessions.map((session) => ({ ...session, notes: `Taper week: prioritize recovery. ${session.notes ?? ""}` }));
      if (weekIndex === 0 && !taper) sessions = sessions.map((session) => session.kind === "run" ? {
        ...session,
        notes: `This week's running may exceed your recent volume. If this is a step up, scale in gradually with a coach instead of forcing the full schedule. ${session.notes ?? ""}`,
      } : session);
    }
    days.push({ date: format(date, "yyyy-MM-dd"), weekNumber: weekIndex + 1, phase,
      title: sessions.map((session) => session.title).join(" + "), sessions });
  }
  return days;
}
