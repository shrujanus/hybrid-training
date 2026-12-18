"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import {
  generateAndSavePlan,
  getPlanDays,
  logWorkout,
  setPlanDayStatus,
} from "@/lib/services/athlete";
import type { PlanDayRecord } from "@/lib/storage/types";

export default function PlanPage() {
  const [days, setDays] = useState<PlanDayRecord[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  function load() {
    const from = format(new Date(), "yyyy-MM-dd");
    const toDate = new Date();
    toDate.setDate(toDate.getDate() + 28);
    setDays(getPlanDays(from, format(toDate, "yyyy-MM-dd")));
  }

  useEffect(() => {
    load();
  }, []);

  function regenerate() {
    setBusy(true);
    setMsg(null);
    try {
      const result = generateAndSavePlan();
      setMsg(`Regenerated ${result.days} days through ${result.raceDate}`);
      load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  }

  function mark(id: string, status: "completed" | "missed") {
    if (status === "missed") logWorkout({ planDayId: id, missed: true });
    else {
      setPlanDayStatus(id, "completed");
      logWorkout({ planDayId: id, markComplete: true });
    }
    load();
  }

  const byWeek = days.reduce<Record<number, PlanDayRecord[]>>((acc, d) => {
    (acc[d.weekNumber] ??= []).push(d);
    return acc;
  }, {});

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-4">
      <div className="flex flex-wrap justify-between gap-3 items-center">
        <h1 className="display text-3xl font-bold">Training plan</h1>
        <button className="btn btn-primary btn-sm" disabled={busy} onClick={regenerate}>
          {busy ? <span className="loading loading-spinner loading-sm" /> : "Regenerate from assessments"}
        </button>
      </div>
      {msg && <div className="alert alert-info text-sm">{msg}</div>}
      <p className="text-sm opacity-70">
        Data is stored in this browser (localStorage) so GitHub Pages can host the app with no backend.
        Export a backup from Profile if you switch devices.
      </p>

      {Object.entries(byWeek).map(([week, weekDays]) => (
        <div key={week} className="space-y-2">
          <h2 className="font-semibold text-lg">
            Week {week}{" "}
            <span className="text-sm font-normal opacity-60 capitalize">· {weekDays[0]?.phase}</span>
          </h2>
          {weekDays.map((d) => (
            <div key={d.id} className="bg-base-200 rounded-box px-4 py-3 flex flex-wrap gap-3 justify-between items-center">
              <div>
                <Link href={`/workout?date=${d.date}`} className="font-medium link link-hover">
                  {d.date} — {d.title}
                </Link>
                <div className="text-xs opacity-50 mt-1">
                  {d.sessions.map((s) => s.kind).join(" + ")} · {d.status}
                </div>
              </div>
              <div className="join">
                <button className="btn btn-xs join-item btn-success" onClick={() => mark(d.id, "completed")}>
                  Done
                </button>
                <button className="btn btn-xs join-item" onClick={() => mark(d.id, "missed")}>
                  Missed
                </button>
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
