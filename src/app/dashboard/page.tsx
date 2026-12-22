"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { friendlyTitle } from "@/lib/presentation";
import { addDays, differenceInCalendarDays, format, parseISO, startOfWeek, subWeeks } from "date-fns";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import { getAthlete, getPlanDays } from "@/lib/services/athlete";
import { loadState } from "@/lib/storage/store";
import type { AthleteProfile, PlanDayRecord } from "@/lib/storage/types";
import { miToKm } from "@/lib/units";

type Dashboard = { athlete: AthleteProfile | null; today: PlanDayRecord | null; week: PlanDayRecord[]; upcoming: PlanDayRecord[]; daysLeft: number; dateLabel: string; chart: { week: string; distance: number }[]; loggedRuns: number; unit: "km" | "mi" };

function loadDashboard(): Dashboard {
  const athlete = getAthlete();
  const now = new Date();
  const todayKey = format(now, "yyyy-MM-dd");
  const monday = startOfWeek(now, { weekStartsOn: 1 });
  const allDays = getPlanDays();
  const week = allDays.filter((day) => day.date >= format(monday, "yyyy-MM-dd") && day.date <= format(addDays(monday, 6), "yyyy-MM-dd"));
  const logs = loadState().workoutLogs;
  const unit = athlete?.unitsDistance ?? "km";
  const chart = Array.from({ length: 6 }, (_, i) => {
    const start = subWeeks(monday, 5 - i);
    const end = addDays(start, 7);
    const miles = logs.filter((log) => { const date = new Date(log.completedAt); return date >= start && date < end && (log.actualDistanceMi ?? 0) > 0; }).reduce((sum, log) => sum + (log.actualDistanceMi ?? 0), 0);
    return { week: format(start, "MMM d"), distance: Math.round((unit === "km" ? miToKm(miles) : miles) * 10) / 10 };
  });
  return { athlete, today: allDays.find((day) => day.date === todayKey) ?? null, week, upcoming: allDays.filter((day) => day.date > todayKey).slice(0, 4), daysLeft: athlete?.raceDate ? differenceInCalendarDays(parseISO(athlete.raceDate), now) : 0, dateLabel: format(now, "EEEE, MMMM d"), chart, loggedRuns: logs.filter((log) => (log.actualDistanceMi ?? 0) > 0).length, unit };
}

export default function DashboardPage() {
  const [data, setData] = useState<Dashboard | null>(null);
  useEffect(() => { Promise.resolve().then(() => setData(loadDashboard())); }, []);
  if (!data) return <div className="p-8 text-[#89968d]">Loading your training…</div>;
  if (!data.athlete?.onboardingComplete) return <div className="mx-auto max-w-xl px-6 py-24 text-center"><p className="app-eyebrow text-[#c8f16a]">Ready when you are</p><h1 className="display mt-4 text-4xl font-bold">Your training starts here.</h1><p className="mt-4 text-[#9ca99f]">Tell us a little about your running and build a plan that brings strength and endurance together.</p><Link className="app-button mt-7" href="/onboarding">Build my plan <span>↗</span></Link></div>;
  const { athlete, today, upcoming, week, chart, loggedRuns, unit } = data;
  const activeDays = week.filter((day) => day.sessions.some((session) => session.kind === "run" || session.kind === "strength"));
  const completed = activeDays.filter((day) => day.status === "completed").length;
  const thisWeekDistance = chart.at(-1)?.distance ?? 0;
  const run = today?.sessions.find((session) => session.kind === "run");
  const strength = today?.sessions.filter((session) => session.kind === "strength") ?? [];
  const todayDescription = [run ? "Run" : null, strength.length ? "Strength" : null].filter(Boolean).join(" + ") || "Recovery day";
  const name = athlete.name && athlete.name !== "Athlete" ? `, ${athlete.name.split(" ")[0]}` : "";
  const raceLabel = athlete.raceDate ? format(parseISO(athlete.raceDate), "MMM d, yyyy") : "Race day";
  return <div className="mx-auto max-w-[1440px] px-5 py-7 sm:px-8 lg:px-12 lg:py-10">
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4"><div><p className="app-eyebrow">{data.dateLabel}</p><h1 className="display mt-2 text-[31px] font-bold sm:text-[38px]">Let’s get after it{name}<span className="text-[#c8f16a]">.</span></h1><p className="mt-1.5 text-sm text-[#98a59c]">Your training, at a glance.</p></div><Link href="/plan" className="app-link">See full plan <span aria-hidden="true">↗</span></Link></header>
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(280px,.8fr)]">
      <section className="app-card mini-grid relative overflow-hidden p-6 sm:p-8" aria-labelledby="today-heading">
        <div className="pointer-events-none absolute -right-20 -top-28 size-72 rounded-full bg-[#a5d75a]/[.08] blur-3xl"/>
        <div className="relative"><div className="flex items-center justify-between gap-3"><span className="inline-flex items-center gap-2 rounded-full border border-[#435637] bg-[#293722] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.13em] text-[#c8f16a]"><span className="size-1.5 rounded-full bg-[#c8f16a]"/> Today’s focus</span><span className="text-xs text-[#8c9b91]">{today ? `WEEK ${today.weekNumber}` : "YOUR PLAN"}</span></div>
          <p className="mt-8 text-sm font-semibold text-[#a2afa5]">{todayDescription}</p><h2 id="today-heading" className="display mt-2 max-w-2xl text-[28px] font-bold leading-[1.1] sm:text-[38px]">{today ? friendlyTitle(today.title) : "A fresh start awaits"}</h2><p className="mt-4 max-w-lg text-sm leading-6 text-[#9ca99f]">{today ? (today.status === "completed" ? "Nice work. Your session is complete." : "One session at a time. Open your workout for the details and log how it went.") : "Your next session will appear here when your plan starts."}</p>
          <div className="mt-8 flex flex-wrap items-center gap-4"><Link href={today ? "/today" : "/plan"} className="app-button">{today?.status === "completed" ? "View workout" : "Open workout"} <span aria-hidden="true">↗</span></Link>{today && <span className="text-xs capitalize text-[#95a398]">{today.status}</span>}</div>
        </div>
      </section>
      <section className="app-card relative overflow-hidden p-6 sm:p-7"><div className="absolute right-0 top-0 size-40 rounded-full bg-[#c8f16a]/[.06] blur-3xl"/><p className="app-eyebrow">The countdown</p><div className="mt-6 flex items-end gap-3"><span className="display text-[76px] font-bold leading-none text-[#c8f16a]">{Math.max(0, data.daysLeft)}</span><span className="pb-2 text-sm text-[#a9b6ac]">days to go</span></div><div className="my-6 h-px bg-[#303b32]"/><p className="text-base font-bold">Marathon day</p><p className="mt-1 text-sm text-[#95a398]">{raceLabel}</p>{athlete.goalMarathonMinutes != null && <p className="mt-4 inline-block rounded-md bg-[#293427] px-2.5 py-1 text-xs font-semibold text-[#c7d9bd]">Goal {formatTime(athlete.goalMarathonMinutes)}</p>}</section>
    </div>
    <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(300px,1fr)]">
      <section className="app-card p-6 sm:p-7"><div className="flex items-start justify-between gap-4"><div><p className="app-eyebrow">Your running</p><h2 className="display mt-2 text-xl font-bold">Distance over time</h2></div><Link href="/progress" className="app-link">View progress ↗</Link></div><div className="mt-5 flex items-end gap-2"><span className="display text-4xl font-bold">{thisWeekDistance.toFixed(1)}</span><span className="pb-1 text-sm text-[#97a69b]">{unit} this week</span></div><div className="mt-4 h-[180px]">{loggedRuns ? <ResponsiveContainer width="100%" height="100%"><BarChart data={chart} margin={{top: 8, right: 0, left: -10, bottom: 0}}><XAxis dataKey="week" axisLine={false} tickLine={false} tick={{ fill: "#819088", fontSize: 10 }} dy={10}/><Tooltip cursor={{ fill: "#ffffff08" }} contentStyle={{background:"#222a24", border:"1px solid #3d4c40", borderRadius:12, color:"#eff3e9", fontSize:12}} formatter={(value) => [`${value} ${unit}`, "Distance"]}/><Bar dataKey="distance" fill="#c8f16a" radius={[5,5,0,0]} maxBarSize={42}/></BarChart></ResponsiveContainer> : <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-[#36423a] text-center text-sm text-[#89998d]">Log your first run to see your distance here.</div>}</div><p className="mt-3 text-xs text-[#77877c]">Distance from your logged runs · last 6 weeks</p></section>
      <section className="app-card p-6 sm:p-7"><div className="flex items-start justify-between gap-4"><div><p className="app-eyebrow">Keep showing up</p><h2 className="display mt-2 text-xl font-bold">This week</h2></div><Link href="/plan" className="app-link">See plan ↗</Link></div><div className="mt-6 flex items-baseline gap-2"><span className="display text-4xl font-bold">{completed}<span className="text-[#66756b]">/{activeDays.length}</span></span><span className="text-sm text-[#97a69b]">training days done</span></div><div className="mt-6 grid grid-cols-7 gap-1.5">{Array.from({length:7},(_,i)=>{const d=week.find((day) => (parseISO(day.date).getDay() + 6) % 7 === i);return <div key={i} className="text-center"><div className={`mx-auto flex size-9 items-center justify-center rounded-full text-xs font-semibold ${d?.status === "completed" ? "bg-[#c8f16a] text-[#142009]" : d?.sessions.every(s=>s.kind === "rest" || s.kind === "mobility") ? "bg-[#242a26] text-[#6c7a70]" : "border border-[#3c4a40] text-[#aeb9b0]"}`}>{d?.status === "completed" ? "✓" : i + 1}</div><p className="mt-2 text-[10px] text-[#819087]">{["M","T","W","T","F","S","S"][i]}</p></div>})}</div><p className="mt-6 text-xs leading-5 text-[#829187]">Consistency builds fitness. Your completed days appear here as you log them.</p></section>
    </div>
    <section className="mt-9"><div className="mb-4 flex items-end justify-between"><div><p className="app-eyebrow">Keep the momentum</p><h2 className="display mt-2 text-2xl font-bold">Coming up</h2></div><Link href="/plan" className="app-link">Full schedule ↗</Link></div><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{upcoming.length ? upcoming.map((day) => <Link key={day.id} href={`/workout?date=${day.date}`} className="app-card group flex min-h-[142px] flex-col p-5 transition hover:border-[#6b8254]"><div className="flex items-center justify-between"><span className="app-eyebrow">{format(parseISO(day.date), "EEE · MMM d")}</span><span className="text-[#78887c] group-hover:text-[#c8f16a]">↗</span></div><span className="mt-auto pt-5 text-sm font-bold leading-snug">{friendlyTitle(day.title)}</span><span className="mt-2 text-xs capitalize text-[#819087]">{day.status}</span></Link>) : <p className="text-sm text-[#8fa095]">No upcoming sessions.</p>}</div></section>
  </div>;
}
function formatTime(minutes: number) { return `${Math.floor(minutes / 60)}:${String(Math.round(minutes % 60)).padStart(2,"0")}`; }
