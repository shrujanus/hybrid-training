"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bar, BarChart, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatPace } from "@/lib/calc/running";
import { getAthlete, getProgress } from "@/lib/services/athlete";
import { miToKm, minPerMileToMinPerKm, roundKm } from "@/lib/units";

type ProgressData = Exclude<ReturnType<typeof getProgress>, { empty: true }>;
const tooltip = { backgroundColor:"#222a24", border:"1px solid #3d4c40", borderRadius:12, fontSize:12, color:"#eff3e9" };
export default function ProgressPage() {
  const [data, setData] = useState<ProgressData | { empty: true } | null>(null);
  const [unit, setUnit] = useState<"mi"|"km">("km");
  useEffect(() => { Promise.resolve().then(() => { setData(getProgress()); setUnit(getAthlete()?.unitsDistance ?? "km"); }); }, []);
  if (!data) return <div className="p-8 text-[#89968d]">Loading your progress…</div>;
  if (data.empty) return <div className="px-6 py-20 text-center"><h1 className="display text-3xl font-bold">Progress starts here.</h1><Link href="/onboarding" className="app-button mt-6">Build my plan ↗</Link></div>;
  const distance = data.mileageByWeek.slice(-10).map((row) => ({ week: row.week, value: roundKm(unit === "km" ? miToKm(row.miles) : row.miles, 1) }));
  const pace = data.paceSeries.slice(-20).map((row) => ({ ...row, pace: unit === "km" ? minPerMileToMinPerKm(row.pace) : row.pace }));
  const decided = data.consistency.completed + data.consistency.missed;
  return <div className="mx-auto max-w-5xl px-5 py-8 sm:px-8 lg:py-10"><p className="app-eyebrow">The work adds up</p><h1 className="display mt-2 text-4xl font-bold">Your progress<span className="text-[#c8f16a]">.</span></h1><p className="mt-2 text-sm text-[#95a398]">A little further, one session at a time.</p>
    <div className="mt-7 grid grid-cols-2 gap-3"><div className="app-card p-5"><p className="app-eyebrow">Sessions completed</p><p className="display mt-3 text-3xl font-bold">{data.consistency.completed}</p></div><div className="app-card p-5"><p className="app-eyebrow">Consistency</p><p className="display mt-3 text-3xl font-bold">{decided ? `${Math.round(data.consistency.rate * 100)}%` : "—"}</p><p className="mt-1 text-xs text-[#829187]">Of completed and missed days</p></div></div>
    <div className="mt-4 grid gap-4 lg:grid-cols-2"><section className="app-card p-5 sm:p-6"><p className="app-eyebrow">Running</p><h2 className="display mt-2 text-xl font-bold">Weekly distance</h2><p className="mt-1 text-xs text-[#87978b]">Distance you’ve logged · {unit}</p><div className="mt-5 h-64">{distance.length ? <ResponsiveContainer width="100%" height="100%"><BarChart data={distance}><XAxis dataKey="week" tick={{fill:"#819088",fontSize:10}} tickLine={false} axisLine={false}/><YAxis width={30} tick={{fill:"#819088",fontSize:10}} tickLine={false} axisLine={false}/><Tooltip contentStyle={tooltip} formatter={(v) => [`${v} ${unit}`, "Distance"]}/><Bar dataKey="value" fill="#c8f16a" radius={[5,5,0,0]} maxBarSize={40}/></BarChart></ResponsiveContainer> : <Empty>Log a run to see your weekly distance.</Empty>}</div></section>
    <section className="app-card p-5 sm:p-6"><p className="app-eyebrow">Running</p><h2 className="display mt-2 text-xl font-bold">Pace over time</h2><p className="mt-1 text-xs text-[#87978b]">Your logged pace · min/{unit}</p><div className="mt-5 h-64">{pace.length ? <ResponsiveContainer width="100%" height="100%"><LineChart data={pace}><XAxis dataKey="date" tick={{fill:"#819088",fontSize:10}} tickLine={false} axisLine={false}/><YAxis width={40} reversed domain={["auto","auto"]} tickFormatter={(v) => formatPace(Number(v))} tick={{fill:"#819088",fontSize:10}} tickLine={false} axisLine={false}/><Tooltip contentStyle={tooltip} formatter={(v) => [typeof v === "number" ? `${formatPace(v)}/${unit}` : String(v), "Pace"]}/><Line type="monotone" dataKey="pace" stroke="#c8f16a" strokeWidth={2.5} dot={{r:3, fill:"#c8f16a"}}/></LineChart></ResponsiveContainer> : <Empty>Log a pace to see your trend.</Empty>}</div></section></div>
    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#354132] bg-[#1a231a] p-5"><div><p className="text-sm font-bold">Keep the streak going.</p><p className="mt-1 text-xs text-[#93a296]">Log your workouts to keep your progress up to date.</p></div><Link href="/today" className="app-link">Log today’s workout ↗</Link></div>
  </div>;
}
function Empty({children}:{children:React.ReactNode}) { return <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-[#36423a] px-4 text-center text-sm text-[#89998d]">{children}</div>; }
