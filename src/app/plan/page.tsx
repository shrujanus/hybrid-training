"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { friendlyTitle } from "@/lib/presentation";
import { format, parseISO } from "date-fns";
import { generateAndSavePlan, getPlanDays, setPlanDayStatus } from "@/lib/services/athlete";
import type { PlanDayRecord } from "@/lib/storage/types";

export default function PlanPage() {
  const [loaded, setLoaded] = useState(false);
  const [days, setDays] = useState<PlanDayRecord[]>([]);
  const [confirmRegen, setConfirmRegen] = useState(false);
  const [feedback, setFeedback] = useState("");
  function load() { setDays(getPlanDays(format(new Date(), "yyyy-MM-dd"))); setLoaded(true); }
  useEffect(() => { Promise.resolve().then(load); }, []);
  function regenerate() { setConfirmRegen(false); try { generateAndSavePlan(); setFeedback("Your plan is ready."); load(); } catch (error) { setFeedback(error instanceof Error ? error.message : "Could not update your plan."); } }
  function mark(id: string, missed: boolean) { setPlanDayStatus(id, missed ? "missed" : "completed"); load(); }
  const weeks = Object.entries(days.reduce<Record<number, PlanDayRecord[]>>((groups, day) => { (groups[day.weekNumber] ??= []).push(day); return groups; }, {}));
  return <div className="mx-auto max-w-5xl px-5 py-8 sm:px-8 lg:py-10">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="app-eyebrow">Your journey</p><h1 className="display mt-2 text-4xl font-bold">The plan<span className="text-[#c8f16a]">.</span></h1><p className="mt-2 text-sm text-[#95a398]">Every session, all the way to race day.</p></div><div className="flex items-center gap-4"><Link className="app-link" href="/calendar">Calendar ↗</Link><button className="rounded-lg border border-[#3b493e] px-3 py-2 text-xs font-semibold text-[#bcc9be] hover:border-[#c8f16a]" onClick={() => setConfirmRegen(true)}>Refresh plan</button></div></div>
    {confirmRegen && <div className="app-card mt-6 flex flex-wrap items-center gap-3 p-4 text-sm"><span className="text-[#e9c988]">Refreshing resets day statuses. Logged workouts stay saved.</span><button className="app-button !px-3 !py-2" onClick={regenerate}>Refresh</button><button className="px-2 text-[#aab9ae]" onClick={() => setConfirmRegen(false)}>Cancel</button></div>}
    {feedback && <p role="status" className="mt-4 text-sm text-[#c8f16a]">{feedback}</p>}
    {loaded && !days.length ? <div className="app-card mt-8 p-10 text-center"><h2 className="text-xl font-bold">Your plan is waiting</h2><p className="mt-2 text-sm text-[#96a49a]">Add your details to create your schedule.</p><Link href="/onboarding" className="app-button mt-6">Get started ↗</Link></div> : <div className="mt-8 space-y-3">{weeks.map(([number, week], index) => <details key={number} className="app-card overflow-hidden" open={index === 0 ? true : undefined}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-5 hover:bg-[#1d241f]"><div><span className="app-eyebrow">{format(parseISO(week[0].date), "MMM d")} — {format(parseISO(week.at(-1)!.date), "MMM d")}</span><h2 className="display mt-1 text-lg font-bold">Week {number}</h2></div><div className="flex items-center gap-4"><span className="hidden rounded-full bg-[#273326] px-3 py-1 text-xs capitalize text-[#c1d1bd] sm:block">{week[0].phase === "taper" ? "Taper" : week[0].phase}</span><span className="text-[#92a198]">⌄</span></div></summary>
      <div className="border-t border-[#303734] px-5">{week.map((day) => <div key={day.id} className="flex flex-wrap items-center gap-3 border-b border-[#2a322c] py-4 last:border-0"><div className="w-12 shrink-0 text-center"><div className="app-eyebrow">{format(parseISO(day.date), "EEE")}</div><div className="mt-0.5 text-lg font-bold">{format(parseISO(day.date), "d")}</div></div><Link href={`/workout?date=${day.date}`} className="min-w-0 flex-1 text-sm font-semibold hover:text-[#c8f16a]">{friendlyTitle(day.title)}<span className="mt-1 block text-xs font-normal capitalize text-[#819087]">{day.status}</span></Link>{day.sessions.some(s=>s.kind === "run" || s.kind === "strength") && <div className="flex gap-1"><button aria-label={`Mark ${day.date} done`} onClick={() => mark(day.id, false)} className="rounded-lg px-2 py-1 text-xs text-[#9aad9f] hover:bg-[#273426] hover:text-[#c8f16a]">Done</button><button aria-label={`Mark ${day.date} missed`} onClick={() => mark(day.id, true)} className="rounded-lg px-2 py-1 text-xs text-[#829187] hover:bg-[#342924]">Missed</button></div>}</div>)}</div>
    </details>)}</div>}
  </div>;
}
