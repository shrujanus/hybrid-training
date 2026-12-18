"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { WorkoutCard } from "@/components/WorkoutCard";
import { getAthlete, getPlanDays } from "@/lib/services/athlete";
import type { PlanDayRecord } from "@/lib/storage/types";

function WorkoutInner() {
  const params = useSearchParams();
  const date = params.get("date");
  const [day, setDay] = useState<PlanDayRecord | null>(null);
  const athlete = getAthlete();
  const distanceUnit = athlete?.unitsDistance ?? "km";
  const weightUnit = athlete?.unitsWeight ?? "lbs";

  useEffect(() => {
    if (!date) return;
    setDay(getPlanDays(date, date)[0] ?? null);
  }, [date]);

  if (!date) {
    return (
      <div className="p-6">
        <div className="alert">Pick a day from the calendar.</div>
        <Link href="/calendar" className="btn btn-primary mt-4">
          Open calendar
        </Link>
      </div>
    );
  }

  if (!day) return <div className="p-6">No workout for {date}.</div>;

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-4">
      <div>
        <p className="text-xs uppercase opacity-60">
          {day.date} · {day.phase}
        </p>
        <h1 className="text-3xl font-bold">{day.title}</h1>
      </div>
      {day.sessions.map((s, i) => (
        <WorkoutCard key={i} session={s} distanceUnit={distanceUnit} weightUnit={weightUnit} />
      ))}
      <Link href="/today" className="btn btn-primary btn-block">
        Log from Today view
      </Link>
    </div>
  );
}

export default function WorkoutPage() {
  return (
    <Suspense fallback={<div className="p-6">Loading…</div>}>
      <WorkoutInner />
    </Suspense>
  );
}
