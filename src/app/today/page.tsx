"use client";

import { useEffect, useState } from "react";
import { format } from "date-fns";
import { WorkoutCard } from "@/components/WorkoutCard";
import { getAthlete, getPlanDays, logWorkout } from "@/lib/services/athlete";
import type { PlanDayRecord } from "@/lib/storage/types";
import { kmToMi, minPerKmToMinPerMile } from "@/lib/units";

export default function TodayPage() {
  const [day, setDay] = useState<PlanDayRecord | null>(null);
  const athlete = typeof window !== "undefined" ? getAthlete() : null;
  const distanceUnit = athlete?.unitsDistance ?? "km";
  const weightUnit = athlete?.unitsWeight ?? "lbs";
  const [checked, setChecked] = useState<Record<number, boolean[]>>({});
  const [log, setLog] = useState({
    actualDistanceMi: "",
    actualPaceMinPerMile: "",
    actualDurationMin: "",
    avgHeartRate: "",
    rpe: "",
    notes: "",
  });
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    const from = format(new Date(), "yyyy-MM-dd");
    setDay(getPlanDays(from, from)[0] ?? null);
  }, []);

  function complete(missed = false) {
    if (!day) return;
    const exerciseLogs = day.sessions.flatMap((s, si) =>
      (s.strength ?? []).map((ex, ei) => ({
        sessionIndex: si,
        exerciseId: ex.exerciseId,
        completed: checked[si]?.[ei] ?? false,
        prescribedWeight: ex.weight,
        prescribedReps: ex.reps,
      }))
    );
    const distEntered = log.actualDistanceMi ? Number(log.actualDistanceMi) : undefined;
    const paceEntered = log.actualPaceMinPerMile ? Number(log.actualPaceMinPerMile) : undefined;
    logWorkout({
      planDayId: day.id,
      missed,
      actualDistanceMi:
        distEntered == null ? undefined : distanceUnit === "km" ? kmToMi(distEntered) : distEntered,
      actualPaceMinPerMile:
        paceEntered == null
          ? undefined
          : distanceUnit === "km"
            ? minPerKmToMinPerMile(paceEntered)
            : paceEntered,
      actualDurationMin: log.actualDurationMin ? Number(log.actualDurationMin) : undefined,
      avgHeartRate: log.avgHeartRate ? Number(log.avgHeartRate) : undefined,
      rpe: log.rpe ? Number(log.rpe) : undefined,
      notes: log.notes,
      exerciseLogs,
    });
    setMsg(missed ? "Marked missed" : "Workout saved");
    setDay({ ...day, status: missed ? "missed" : "completed" });
  }

  if (!day) {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <div className="alert">No workout scheduled today. Finish onboarding to generate your plan.</div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-4">
      <div>
        <p className="text-xs uppercase tracking-wide opacity-60">
          {day.date} · {day.phase} · {day.status}
        </p>
        <h1 className="display text-3xl font-bold mt-1">{day.title}</h1>
      </div>

      {day.sessions.map((s, si) => (
        <WorkoutCard
          key={si}
          session={s}
          distanceUnit={distanceUnit}
          weightUnit={weightUnit}
          checked={checked[si]}
          onToggleExercise={
            s.kind === "strength"
              ? (ei) =>
                  setChecked((c) => {
                    const arr = [...(c[si] ?? s.strength!.map(() => false))];
                    arr[ei] = !arr[ei];
                    return { ...c, [si]: arr };
                  })
              : undefined
          }
        />
      ))}

      <div className="bg-base-200 rounded-box p-4 space-y-3">
        <h2 className="font-semibold">Log performance</h2>
        <div className="grid grid-cols-2 gap-2">
          <input className="input input-bordered input-sm" placeholder={`Distance (${distanceUnit})`} value={log.actualDistanceMi} onChange={(e) => setLog({ ...log, actualDistanceMi: e.target.value })} />
          <input className="input input-bordered input-sm" placeholder={`Pace min/${distanceUnit}`} value={log.actualPaceMinPerMile} onChange={(e) => setLog({ ...log, actualPaceMinPerMile: e.target.value })} />
          <input className="input input-bordered input-sm" placeholder="Duration (min)" value={log.actualDurationMin} onChange={(e) => setLog({ ...log, actualDurationMin: e.target.value })} />
          <input className="input input-bordered input-sm" placeholder="Avg HR" value={log.avgHeartRate} onChange={(e) => setLog({ ...log, avgHeartRate: e.target.value })} />
          <input className="input input-bordered input-sm" placeholder="RPE 1–10" value={log.rpe} onChange={(e) => setLog({ ...log, rpe: e.target.value })} />
        </div>
        <textarea className="textarea textarea-bordered w-full" placeholder="Notes" value={log.notes} onChange={(e) => setLog({ ...log, notes: e.target.value })} />
        <div className="flex gap-2">
          <button className="btn btn-primary flex-1" onClick={() => complete(false)}>
            Complete workout
          </button>
          <button className="btn btn-ghost" onClick={() => complete(true)}>
            Missed
          </button>
        </div>
        {msg && <p className="text-success text-sm">{msg}</p>}
      </div>
    </div>
  );
}
