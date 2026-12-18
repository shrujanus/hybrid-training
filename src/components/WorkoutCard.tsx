"use client";

import { formatPaceLabel } from "@/lib/calc/running";
import { formatDistance } from "@/lib/units";
import type { Session } from "@/lib/plan/types";

export function WorkoutCard({
  session,
  onToggleExercise,
  checked,
  distanceUnit = "km",
  weightUnit = "lbs",
}: {
  session: Session;
  onToggleExercise?: (idx: number) => void;
  checked?: boolean[];
  distanceUnit?: "mi" | "km";
  weightUnit?: "kg" | "lbs";
}) {
  if (session.kind === "rest" || session.kind === "mobility") {
    return (
      <div className="bg-base-200 rounded-box p-4">
        <h3 className="font-semibold">{session.title}</h3>
        {session.notes && <p className="text-sm opacity-70 mt-1">{session.notes}</p>}
      </div>
    );
  }

  if (session.kind === "run" && session.run) {
    const r = session.run;
    const pace =
      r.paceLabel ??
      (r.paceMinPerMileLow
        ? r.paceMinPerMileHigh && r.paceMinPerMileHigh !== r.paceMinPerMileLow
          ? `${formatPaceLabel(r.paceMinPerMileLow, distanceUnit).replace(/\/(km|mi)$/, "")}–${formatPaceLabel(r.paceMinPerMileHigh, distanceUnit)}`
          : formatPaceLabel(r.paceMinPerMileLow, distanceUnit)
        : "—");
    return (
      <div className="bg-base-200 rounded-box p-4 space-y-3 border-l-4 border-info">
        <div className="flex justify-between gap-2 items-start">
          <div>
            <p className="text-xs uppercase tracking-wide opacity-60">Running · {r.workoutType}</p>
            <h3 className="font-semibold text-lg">{session.title}</h3>
          </div>
          {r.distanceMi != null && (
            <div className="badge badge-info badge-outline">{formatDistance(r.distanceMi, distanceUnit)}</div>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div>
            <div className="opacity-60">Pace</div>
            <div className="font-medium">{pace}</div>
          </div>
          <div>
            <div className="opacity-60">HR</div>
            <div className="font-medium">{r.hrTarget ?? "—"}</div>
          </div>
        </div>
        <div className="text-sm space-y-2">
          <p>
            <span className="opacity-60">Warm-up: </span>
            {r.warmup}
          </p>
          <p>
            <span className="opacity-60">Main: </span>
            {r.main}
          </p>
          <p>
            <span className="opacity-60">Cooldown: </span>
            {r.cooldown}
          </p>
          <p className="text-primary text-xs font-medium">{r.objective}</p>
        </div>
      </div>
    );
  }

  if (session.kind === "strength" && session.strength) {
    return (
      <div className="bg-base-200 rounded-box p-4 space-y-3 border-l-4 border-warning">
        <div>
          <p className="text-xs uppercase tracking-wide opacity-60">Strength</p>
          <h3 className="font-semibold text-lg">{session.title}</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="table table-sm">
            <thead>
              <tr>
                <th></th>
                <th>Exercise</th>
                <th>Sets</th>
                <th>Reps</th>
                <th>Weight</th>
                <th>Rest</th>
              </tr>
            </thead>
            <tbody>
              {session.strength.map((ex, i) => (
                <tr key={`${ex.exerciseId}-${i}`}>
                  <td>
                    {onToggleExercise && (
                      <input
                        type="checkbox"
                        className="checkbox checkbox-sm checkbox-success"
                        checked={checked?.[i] ?? false}
                        onChange={() => onToggleExercise(i)}
                      />
                    )}
                  </td>
                  <td>
                    <div className="font-medium">{ex.exerciseName}</div>
                    <div className="text-xs opacity-50">
                      {ex.effort}
                      {ex.pctTraining1RM != null ? ` · ${Math.round(ex.pctTraining1RM * 100)}% TM` : ""}
                    </div>
                  </td>
                  <td>{ex.sets}</td>
                  <td>{ex.reps}</td>
                  <td className="font-semibold">
                    {ex.weight != null ? `${ex.weight} ${ex.weightUnit ?? weightUnit}` : "—"}
                  </td>
                  <td>{ex.restSec ? `${ex.restSec}s` : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {session.notes && <p className="text-xs opacity-60">{session.notes}</p>}
      </div>
    );
  }

  return null;
}
