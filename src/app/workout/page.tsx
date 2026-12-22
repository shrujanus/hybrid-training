"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { friendlyTitle } from "@/lib/presentation";
import { WorkoutCard } from "@/components/WorkoutCard";
import { getAthlete, getPlanDays } from "@/lib/services/athlete";
import type { PlanDayRecord } from "@/lib/storage/types";

function WorkoutInner() {
  const params = useSearchParams();
  const date = params.get("date");
  const [loaded, setLoaded] = useState(false);
  const [day, setDay] = useState<PlanDayRecord | null>(null);
  const [distanceUnit, setDistanceUnit] = useState<"mi" | "km">("km");
  const [weightUnit, setWeightUnit] = useState<"kg" | "lbs">("lbs");

  useEffect(() => {
    const athlete = getAthlete();
    setDistanceUnit(athlete?.unitsDistance ?? "km");
    setWeightUnit(athlete?.unitsWeight ?? "lbs");
    if (date) {
      setDay(getPlanDays(date, date)[0] ?? null);
    }
    setLoaded(true);
  }, [date]);

  if (!date) {
    return (
      <div className="p-6 max-w-2xl mx-auto space-y-4">
        <div className="alert bg-base-200 border border-base-300">Pick a day from the calendar.</div>
        <Link href="/calendar" className="btn btn-primary btn-sm">
          Open calendar
        </Link>
      </div>
    );
  }

  if (!loaded) return <div className="p-6 max-w-2xl mx-auto opacity-60">Loading…</div>;

  if (!day) {
    return (
      <div className="p-6 max-w-2xl mx-auto space-y-4">
        <p className="opacity-70">No workout scheduled for {date}.</p>
        <Link href="/calendar" className="btn btn-outline btn-sm">
          Back to calendar
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-4">
      <Link href="/calendar" className="link link-hover text-xs opacity-60">
        ← Back to calendar
      </Link>
      <div className="flex flex-wrap justify-between items-start gap-2">
        <div>
          <p className="text-xs uppercase tracking-wide opacity-60">
            {day.date} · {day.phase}
          </p>
          <h1 className="display text-3xl font-bold mt-1">{friendlyTitle(day.title)}</h1>
        </div>
        <span
          className={`badge ${
            day.status === "completed"
              ? "badge-success"
              : day.status === "missed"
                ? "badge-error"
                : "badge-ghost"
          }`}
        >
          {day.status}
        </span>
      </div>
      {day.sessions.map((s, i) => (
        <WorkoutCard key={i} session={s} distanceUnit={distanceUnit} weightUnit={weightUnit} />
      ))}
    </div>
  );
}

export default function WorkoutPage() {
  return (
    <Suspense fallback={<div className="p-6 max-w-2xl mx-auto opacity-60">Loading…</div>}>
      <WorkoutInner />
    </Suspense>
  );
}
