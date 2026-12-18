"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { differenceInCalendarDays, format, parseISO } from "date-fns";
import { DemoSeedButton } from "@/components/DemoSeedButton";
import { WorkoutCard } from "@/components/WorkoutCard";
import { getAthlete, getPlanDays, getRaceDate } from "@/lib/services/athlete";
import type { PlanDayRecord } from "@/lib/storage/types";
import { formatWeight, miToKm } from "@/lib/units";

export default function DashboardPage() {
  const [athlete, setAthlete] = useState<ReturnType<typeof getAthlete>>(null);
  const [loaded, setLoaded] = useState(false);
  const [today, setToday] = useState<PlanDayRecord | null>(null);
  const [upcoming, setUpcoming] = useState<PlanDayRecord[]>([]);
  const [raceDate, setRaceDate] = useState("2027-06-06");
  const [nowLabel, setNowLabel] = useState("");
  const [daysLeft, setDaysLeft] = useState<number | null>(null);

  useEffect(() => {
    const now = new Date();
    setNowLabel(format(now, "EEEE, MMM d"));
    const a = getAthlete();
    const race = getRaceDate();
    setAthlete(a);
    setRaceDate(race);
    setDaysLeft(differenceInCalendarDays(parseISO(race), now));
    setLoaded(true);

    if (!a?.onboardingComplete) return;
    const from = format(now, "yyyy-MM-dd");
    const toDate = new Date(now);
    toDate.setDate(toDate.getDate() + 10);
    const days = getPlanDays(from, format(toDate, "yyyy-MM-dd"));
    setToday(days.find((d) => d.date === from) ?? null);
    setUpcoming(days.filter((d) => d.date > from).slice(0, 5));
  }, []);

  const weekMi = upcoming
    .concat(today ? [today] : [])
    .flatMap((d) => d.sessions)
    .filter((s) => s.kind === "run" && s.run?.distanceMi)
    .reduce((a, s) => a + (s.run?.distanceMi ?? 0), 0);
  const distUnit = (athlete?.unitsDistance as "mi" | "km") || "km";
  const weightUnit = (athlete?.unitsWeight as "kg" | "lbs") || "lbs";

  if (!loaded) return <div className="p-6">Loading…</div>;

  if (!athlete?.onboardingComplete) {
    return (
      <div className="p-6 max-w-lg mx-auto text-center space-y-4">
        <h1 className="text-2xl font-bold">Complete onboarding</h1>
        <p className="opacity-70">Assessments and plan generation are required before the dashboard activates.</p>
        <div className="flex flex-wrap gap-2 justify-center">
          <Link href="/onboarding" className="btn btn-primary">
            Go to onboarding
          </Link>
          <DemoSeedButton />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display text-3xl font-bold">Dashboard</h1>
          <p className="opacity-60">{nowLabel || "…"}</p>
        </div>
        <div className="stats bg-base-200 shadow">
          <div className="stat py-2 px-4">
            <div className="stat-title">Days to marathon</div>
            <div className="stat-value text-primary text-3xl">{daysLeft ?? "—"}</div>
            <div className="stat-desc">{raceDate}</div>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-4 gap-3">
        <Stat label="Phase" value={today?.phase ?? "—"} />
        <Stat label="Week" value={today ? String(today.weekNumber) : "—"} />
        <Stat
          label="Next ~5 days volume"
          value={distUnit === "km" ? `${miToKm(weekMi).toFixed(1)} km` : `${weekMi.toFixed(1)} mi`}
        />
        <Stat
          label="Weight"
          value={athlete.weightKg != null ? formatWeight(athlete.weightKg, weightUnit) : "—"}
        />
      </div>

      <section className="space-y-3">
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-semibold">Today</h2>
          <Link href="/today" className="link link-primary text-sm">
            Open workout
          </Link>
        </div>
        {today ? (
          <div className="space-y-3">
            <p className="text-sm opacity-70">{today.title}</p>
            {today.sessions.map((s, i) => (
              <WorkoutCard key={i} session={s} distanceUnit={distUnit} weightUnit={weightUnit} />
            ))}
          </div>
        ) : (
          <div className="alert">No plan day found. Generate a plan from onboarding or Plan.</div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Upcoming</h2>
        <div className="space-y-2">
          {upcoming.map((d) => (
            <Link
              key={d.id}
              href={`/workout?date=${d.date}`}
              className="flex justify-between items-center bg-base-200 rounded-box px-4 py-3 hover:bg-base-300 transition"
            >
              <div>
                <div className="text-xs opacity-50">
                  {d.date} · {d.phase}
                </div>
                <div className="font-medium">{d.title}</div>
              </div>
              <span className={`badge ${d.status === "completed" ? "badge-success" : "badge-ghost"}`}>{d.status}</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-base-200 rounded-box p-4">
      <div className="text-xs uppercase tracking-wide opacity-60">{label}</div>
      <div className="text-xl font-semibold mt-1 capitalize">{value}</div>
    </div>
  );
}
