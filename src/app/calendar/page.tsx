"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { getPlanDays } from "@/lib/services/athlete";
import type { PlanDayRecord } from "@/lib/storage/types";

export default function CalendarPage() {
  const [cursor, setCursor] = useState<Date | null>(null);
  const [days, setDays] = useState<PlanDayRecord[]>([]);
  const [view, setView] = useState<"month" | "week">("month");

  useEffect(() => {
    setCursor(new Date());
  }, []);

  const range = useMemo(() => {
    if (!cursor) return null;
    if (view === "week") {
      const s = startOfWeek(cursor);
      const e = endOfWeek(cursor);
      return { from: format(s, "yyyy-MM-dd"), to: format(e, "yyyy-MM-dd") };
    }
    const s = startOfWeek(startOfMonth(cursor));
    const e = endOfWeek(endOfMonth(cursor));
    return { from: format(s, "yyyy-MM-dd"), to: format(e, "yyyy-MM-dd") };
  }, [cursor, view]);

  useEffect(() => {
    if (!range) return;
    setDays(getPlanDays(range.from, range.to));
  }, [range]);

  const byDate = Object.fromEntries(days.map((d) => [d.date, d]));
  const grid = range
    ? eachDayOfInterval({
        start: new Date(range.from + "T12:00:00"),
        end: new Date(range.to + "T12:00:00"),
      })
    : [];

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-4">
      <div className="flex flex-wrap justify-between gap-3 items-center">
        <h1 className="display text-3xl font-bold">Calendar</h1>
        <div className="join">
          <button className={`btn join-item btn-sm ${view === "week" ? "btn-primary" : ""}`} onClick={() => setView("week")}>
            Week
          </button>
          <button className={`btn join-item btn-sm ${view === "month" ? "btn-primary" : ""}`} onClick={() => setView("month")}>
            Month
          </button>
        </div>
      </div>
      <div className="flex justify-between items-center">
        <button
          className="btn btn-ghost btn-sm"
          disabled={!cursor}
          onClick={() =>
            setCursor((c) =>
              !c ? c : view === "month" ? addMonths(c, -1) : new Date(c.getTime() - 7 * 86400000)
            )
          }
        >
          Prev
        </button>
        <div className="font-semibold">
          {cursor ? format(cursor, view === "month" ? "MMMM yyyy" : "'Week of' MMM d") : "…"}
        </div>
        <button
          className="btn btn-ghost btn-sm"
          disabled={!cursor}
          onClick={() =>
            setCursor((c) =>
              !c ? c : view === "month" ? addMonths(c, 1) : new Date(c.getTime() + 7 * 86400000)
            )
          }
        >
          Next
        </button>
      </div>

      <div className={`grid gap-2 ${view === "month" ? "grid-cols-7" : "grid-cols-1 md:grid-cols-7"}`}>
        {view === "month" &&
          ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
            <div key={d} className="text-center text-xs opacity-50">
              {d.slice(0, 1)}
            </div>
          ))}
        {grid.map((d) => {
          const key = format(d, "yyyy-MM-dd");
          const day = byDate[key];
          const kinds = day?.sessions.map((s) => s.kind) ?? [];
          return (
            <Link
              key={key}
              href={day ? `/workout?date=${key}` : "#"}
              className="min-h-24 bg-base-200 rounded-box p-2 hover:bg-base-300 transition block"
            >
              <div className="text-xs opacity-60">{format(d, "d")}</div>
              {day && (
                <>
                  <div className="text-xs font-medium mt-1 line-clamp-2">{day.title}</div>
                  <div className="flex gap-1 mt-2 flex-wrap">
                    {kinds.includes("run") && <span className="badge badge-info badge-xs">Run</span>}
                    {kinds.includes("strength") && <span className="badge badge-warning badge-xs">Lift</span>}
                    {kinds.includes("rest") && <span className="badge badge-ghost badge-xs">Rest</span>}
                    {day.status === "completed" && <span className="badge badge-success badge-xs">Done</span>}
                  </div>
                </>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
