"use client";

import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatPace, formatPaceLabel } from "@/lib/calc/running";
import { getAthlete, getProgress } from "@/lib/services/athlete";
import { miToKm, minPerMileToMinPerKm } from "@/lib/units";

type ProgressData = Exclude<ReturnType<typeof getProgress>, { empty: true }>;

export default function ProgressPage() {
  const [data, setData] = useState<ProgressData | { empty: true } | null>(null);
  const [distanceUnit, setDistanceUnit] = useState<"mi" | "km">("km");

  useEffect(() => {
    setData(getProgress());
    setDistanceUnit(getAthlete()?.unitsDistance ?? "km");
  }, []);

  if (!data) return <div className="p-6">Loading…</div>;
  if (data.empty) {
    return <div className="p-6">No progress data yet. Complete onboarding and log workouts.</div>;
  }

  const volumeSeries = data.mileageByWeek.map((row) => ({
    week: row.week,
    km: distanceUnit === "km" ? miToKm(row.miles) : row.miles,
  }));
  const paceSeries = data.paceSeries.map((row) => ({
    ...row,
    pace: distanceUnit === "km" ? minPerMileToMinPerKm(row.pace) : row.pace,
  }));

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
      <h1 className="display text-3xl font-bold">Progress</h1>

      <div className="grid md:grid-cols-3 gap-3">
        <Stat label="Completed" value={String(data.consistency.completed)} />
        <Stat label="Missed" value={String(data.consistency.missed)} />
        <Stat label="Consistency" value={`${Math.round(data.consistency.rate * 100)}%`} />
      </div>

      <div className="bg-base-200 rounded-box p-4">
        <h2 className="font-semibold mb-3">Weekly distance ({distanceUnit})</h2>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={volumeSeries}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis dataKey="week" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="km" fill="oklch(0.7 0.15 200)" radius={4} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-base-200 rounded-box p-4">
        <h2 className="font-semibold mb-3">Logged pace (min/{distanceUnit})</h2>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={paceSeries}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} reversed domain={["auto", "auto"]} />
              <Tooltip
                formatter={(v) =>
                  typeof v === "number" ? `${formatPace(v)}/${distanceUnit}` : String(v)
                }
              />
              <Line type="monotone" dataKey="pace" stroke="oklch(0.75 0.18 145)" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-base-200 rounded-box p-4">
        <h2 className="font-semibold mb-3">Strength training maxes</h2>
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Lift</th>
                <th>True 1RM</th>
                <th>Training 1RM</th>
              </tr>
            </thead>
            <tbody>
              {data.lifts.map((l) => (
                <tr key={l.exerciseName}>
                  <td>{l.exerciseName}</td>
                  <td>
                    {l.true1RM.toFixed(1)} {l.unit}
                  </td>
                  <td>
                    {l.training1RM.toFixed(1)} {l.unit}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-base-200 rounded-box p-4 text-sm space-y-1">
        <h2 className="font-semibold mb-2">Assessment anchors</h2>
        <p>
          Threshold pace:{" "}
          {data.assessments.thresholdPaceMinPerMile
            ? formatPaceLabel(data.assessments.thresholdPaceMinPerMile, distanceUnit)
            : "—"}
        </p>
        <p>
          vVO2 pace:{" "}
          {data.assessments.vvo2PaceMinPerMile
            ? formatPaceLabel(data.assessments.vvo2PaceMinPerMile, distanceUnit)
            : "—"}
        </p>
        <p>
          VT1 pace:{" "}
          {data.assessments.vt1PaceMinPerMile
            ? formatPaceLabel(data.assessments.vt1PaceMinPerMile, distanceUnit)
            : "—"}
        </p>
        <p>VT1 HR: {data.assessments.vt1HeartRate ?? "—"}</p>
        <p>FTP: {data.assessments.ftpWatts ?? "—"} W</p>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-base-200 rounded-box p-4">
      <div className="text-xs uppercase opacity-60">{label}</div>
      <div className="text-2xl font-semibold mt-1">{value}</div>
    </div>
  );
}
