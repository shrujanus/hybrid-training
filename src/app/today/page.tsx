"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { friendlyTitle } from "@/lib/presentation";
import { format, parseISO } from "date-fns";
import { WorkoutCard } from "@/components/WorkoutCard";
import { applyEasierSession, getAthlete, getNextScheduledSession, getPlanDays, logWorkout } from "@/lib/services/athlete";
import type { PlanDayRecord } from "@/lib/storage/types";
import { kmToMi, miToKm, minPerKmToMinPerMile, minPerMileToMinPerKm } from "@/lib/units";
import { formatPace } from "@/lib/calc/running";
import { loadState } from "@/lib/storage/store";

function parsePace(raw: string): number | undefined {
  const value = raw.trim();
  if (!value) return undefined;
  if (value.includes(":")) { const [m, s] = value.split(":").map(Number); return Number.isFinite(m) && Number.isFinite(s) && m >= 0 && s >= 0 && s < 60 && m + s > 0 ? m + s / 60 : NaN; }
  const pace = Number(value); return Number.isFinite(pace) && pace > 0 ? pace : NaN;
}
export default function TodayPage() {
  const [loaded, setLoaded] = useState(false);
  const [day, setDay] = useState<PlanDayRecord | null>(null);
  const [unit, setUnit] = useState<"mi" | "km">("km");
  const [weightUnit, setWeightUnit] = useState<"kg" | "lbs">("lbs");
  const [checked, setChecked] = useState<Record<number, boolean[]>>({});
  const [log, setLog] = useState({ distance:"", pace:"", duration:"", heartRate:"", rpe:"", notes:"" });
  const [feedback, setFeedback] = useState("");
  const [recoverySuggestion, setRecoverySuggestion] = useState<ReturnType<typeof getNextScheduledSession>>(null);
  useEffect(() => { Promise.resolve().then(() => {
    const athlete = getAthlete(); const today = format(new Date(), "yyyy-MM-dd");
    const distanceUnit = athlete?.unitsDistance ?? "km"; const planDay = getPlanDays(today, today)[0] ?? null;
    setUnit(distanceUnit); setWeightUnit(athlete?.unitsWeight ?? "lbs"); setDay(planDay);
    const previous = planDay && loadState().workoutLogs.find((entry) => entry.planDayId === planDay.id && entry.sessionIndex === 0);
    if (previous) {
      setLog({ distance: previous.actualDistanceMi == null ? "" : String(Math.round((distanceUnit === "km" ? miToKm(previous.actualDistanceMi) : previous.actualDistanceMi) * 100) / 100), pace: previous.actualPaceMinPerMile == null ? "" : formatPace(distanceUnit === "km" ? minPerMileToMinPerKm(previous.actualPaceMinPerMile) : previous.actualPaceMinPerMile), duration: previous.actualDurationMin?.toString() ?? "", heartRate: previous.avgHeartRate?.toString() ?? "", rpe: previous.rpe?.toString() ?? "", notes: previous.notes ?? "" });
      if (previous.exerciseLogsJson) try {
        const saved = JSON.parse(previous.exerciseLogsJson) as { sessionIndex: number; exerciseId: string; completed: boolean }[];
        const states: Record<number, boolean[]> = {};
        planDay.sessions.forEach((session, si) => { states[si] = (session.strength ?? []).map((exercise) => saved.some((item) => item.sessionIndex === si && item.exerciseId === exercise.exerciseId && item.completed)); });
        setChecked(states);
      } catch { /* Older logs may not include exercise details. */ }
    }
    setLoaded(true);
  }); }, []);
  function complete(missed = false) {
    if (!day) return;
    const pace = parsePace(log.pace); const distance = log.distance.trim() ? Number(log.distance) : undefined;
    const effort = log.rpe.trim() ? Number(log.rpe) : undefined;
    const duration = log.duration.trim() ? Number(log.duration) : undefined;
    const heartRate = log.heartRate.trim() ? Number(log.heartRate) : undefined;
    if (pace !== undefined && !Number.isFinite(pace)) { setFeedback("Enter pace as mm:ss, for example 6:30."); return; }
    if (distance !== undefined && (!Number.isFinite(distance) || distance < 0)) { setFeedback("Enter a valid distance."); return; }
    if (effort !== undefined && (!Number.isInteger(effort) || effort < 1 || effort > 10)) { setFeedback("Effort must be a whole number from 1 to 10."); return; }
    if (duration !== undefined && (!Number.isFinite(duration) || duration <= 0)) { setFeedback("Enter a positive duration."); return; }
    if (heartRate !== undefined && (!Number.isFinite(heartRate) || heartRate <= 0 || heartRate > 240)) { setFeedback("Enter a valid heart rate."); return; }
    const exerciseLogs = day.sessions.flatMap((s, si) => (s.strength ?? []).map((ex, ei) => ({ sessionIndex: si, exerciseId: ex.exerciseId, completed: checked[si]?.[ei] ?? false, prescribedWeight: ex.weight, prescribedReps: ex.reps })));
    logWorkout({ planDayId: day.id, missed, replaceExisting: true, actualDistanceMi: distance == null ? undefined : unit === "km" ? kmToMi(distance) : distance, actualPaceMinPerMile: pace == null ? undefined : unit === "km" ? minPerKmToMinPerMile(pace) : pace, actualDurationMin: duration, avgHeartRate: heartRate, rpe: effort, notes: log.notes, exerciseLogs });
    if (!missed && effort != null && effort >= 9) setRecoverySuggestion(getNextScheduledSession(day.date));
    else setRecoverySuggestion(null);
    setFeedback(missed ? "Marked as missed." : "Workout saved. Nice work!"); setDay({ ...day, status: missed ? "missed" : "completed" });
  }
  if (!loaded) return <div className="p-8 text-[#89968d]">Loading your workout…</div>;
  if (!day) return <div className="mx-auto max-w-xl px-6 py-20 text-center"><h1 className="display text-3xl font-bold">Nothing on the schedule today.</h1><p className="mt-3 text-sm text-[#95a398]">Check your plan to see what’s coming up.</p><Link href="/plan" className="app-button mt-6">View my plan ↗</Link></div>;
  const hasRun = day.sessions.some((s) => s.kind === "run");
  return <div className="mx-auto max-w-3xl px-5 py-8 sm:px-8 lg:py-10"><Link href="/dashboard" className="app-link">← Dashboard</Link><div className="mt-6 flex flex-wrap items-start justify-between gap-3"><div><p className="app-eyebrow">{format(parseISO(day.date), "EEEE, MMMM d")} · Week {day.weekNumber}</p><h1 className="display mt-2 text-3xl font-bold sm:text-4xl">Today’s workout<span className="text-[#c8f16a]">.</span></h1><p className="mt-2 text-sm text-[#96a49a]">{friendlyTitle(day.title)}</p></div><span className="rounded-full bg-[#293427] px-3 py-1.5 text-xs font-bold capitalize text-[#c7d9bd]">{day.status}</span></div>
    <div className="mt-7 space-y-4">{day.sessions.map((s, si) => <WorkoutCard key={si} session={s} distanceUnit={unit} weightUnit={weightUnit} checked={checked[si]} onToggleExercise={s.kind === "strength" ? (ei) => setChecked((current) => { const values = [...(current[si] ?? s.strength!.map(() => false))]; values[ei] = !values[ei]; return { ...current, [si]: values }; }) : undefined}/>)}</div>
    <section className="app-card mt-5 p-5 sm:p-6"><p className="app-eyebrow">Done for today?</p><h2 className="display mt-2 text-xl font-bold">Log your session</h2><p className="mt-1 text-xs text-[#93a296]">Everything here is optional.</p><div className="mt-4 grid grid-cols-2 gap-3">{hasRun && <Field label={`Distance (${unit})`} value={log.distance} placeholder="0.0" onChange={(v) => setLog({ ...log, distance:v })}/>}<Field label="Duration (min)" value={log.duration} placeholder="45" onChange={(v) => setLog({ ...log, duration:v })}/></div><details className="mt-4"><summary className="cursor-pointer text-xs font-bold text-[#a6b7a8]">Add pace, heart rate or notes +</summary><div className="mt-4 grid grid-cols-2 gap-3">{hasRun && <Field label={`Pace (min/${unit})`} value={log.pace} placeholder="6:30" onChange={(v) => setLog({ ...log, pace:v })}/>}<Field label="Avg heart rate" value={log.heartRate} placeholder="145" onChange={(v) => setLog({ ...log, heartRate:v })}/><Field label="Effort (1–10)" value={log.rpe} placeholder="7" onChange={(v) => setLog({ ...log, rpe:v })}/></div><label className="mt-3 block text-xs text-[#9baa9e]">Notes<textarea className="textarea mt-1 w-full" rows={2} placeholder="How did it feel?" value={log.notes} onChange={(e) => setLog({ ...log, notes:e.target.value })}/></label></details><div className="mt-5 flex flex-wrap items-center gap-3"><button className="app-button" onClick={() => complete()}>{day.status === "completed" ? "Update workout ✓" : "Complete workout ✓"}</button><button className="px-3 py-2 text-xs font-semibold text-[#94a397] disabled:opacity-50" disabled={day.status === "missed" || day.status === "completed"} onClick={() => complete(true)}>Mark missed</button></div>{feedback && <p role="status" className="mt-3 text-sm text-[#c8f16a]">{feedback}</p>}
      {recoverySuggestion && <div className="mt-5 rounded-2xl border border-[#63753e] bg-[#222b1e] p-4"><p className="app-eyebrow text-[#c8f16a]">Recovery suggestion</p><h3 className="mt-2 font-bold">Make the next workout easier?</h3><p className="mt-1 text-sm text-[#c2cec2]">Your effort was 9–10. Next up: {friendlyTitle(recoverySuggestion.session.title)} on {format(parseISO(recoverySuggestion.day.date), "EEEE, MMMM d")}.</p><p className="mt-2 text-xs leading-5 text-[#9eaf9f]">{recoverySuggestion.session.kind === "run" ? "Suggested change: about 20% shorter at an easy conversational effort." : "Suggested change: fewer sets or rounds where possible and a lighter, comfortable effort."} Your plan only changes if you choose to apply this.</p><div className="mt-4 flex flex-wrap gap-2"><button className="app-button" onClick={() => { applyEasierSession(recoverySuggestion.day.id, recoverySuggestion.sessionIndex); setRecoverySuggestion(null); setFeedback("The easier version is saved for your next workout."); }}>Apply easier session</button><button className="rounded-xl px-3 py-2 text-sm text-[#b1beb2] hover:bg-[#30382c]" onClick={() => setRecoverySuggestion(null)}>Keep current plan</button></div></div>}
    </section>
  </div>;
}
function Field({label,value,placeholder,onChange}:{label:string;value:string;placeholder:string;onChange:(value:string)=>void}) { return <label className="block text-xs text-[#9baa9e]">{label}<input className="input mt-1 w-full" type="text" inputMode="decimal" value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)}/></label>; }
