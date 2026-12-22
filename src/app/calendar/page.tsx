"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { friendlyTitle } from "@/lib/presentation";
import {
  addMonths,
  addWeeks,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { getPlanDays } from "@/lib/services/athlete";
import type { PlanDayRecord } from "@/lib/storage/types";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function CalendarPage() {
  const [cursor, setCursor] = useState<Date | null>(null);
  const [todayKey, setTodayKey] = useState("");
  const [days, setDays] = useState<PlanDayRecord[]>([]);
  const [view, setView] = useState<"month" | "week">("month");

  useEffect(() => {
    const now = new Date();
    setCursor(now);
    setTodayKey(format(now, "yyyy-MM-dd"));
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

  const byDate = useMemo(() => Object.fromEntries(days.map((d) => [d.date, d])), [days]);
  const grid = useMemo(
    () =>
      range
        ? eachDayOfInterval({
            start: new Date(range.from + "T12:00:00"),
            end: new Date(range.to + "T12:00:00"),
          })
        : [],
    [range]
  );

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-4">
      <div className="flex flex-wrap justify-between gap-3 items-center">
        <h1 className="display text-3xl font-bold">Calendar</h1>
        <div className="flex items-center gap-2">
          <button
            className="btn btn-ghost btn-sm"
            disabled={!cursor}
            onClick={() => setCursor(new Date())}
          >
            Today
          </button>
          <div className="join">
            <button
              className={`btn join-item btn-sm ${view === "week" ? "btn-primary" : ""}`}
              onClick={() => setView("week")}
            >
              Week
            </button>
            <button
              className={`btn join-item btn-sm ${view === "month" ? "btn-primary" : ""}`}
              onClick={() => setView("month")}
            >
              Month
            </button>
          </div>
        </div>
      </div>

      <div className="flex justify-between items-center">
        <button
          className="btn btn-ghost btn-sm"
          disabled={!cursor}
          onClick={() =>
            setCursor((c) => (!c ? c : view === "month" ? addMonths(c, -1) : addWeeks(c, -1)))
          }
        >
          ← Prev
        </button>
        <div className="font-semibold">
          {cursor
            ? view === "month"
              ? format(cursor, "MMMM yyyy")
              : `Week of ${format(startOfWeek(cursor), "MMM d")}`
            : "…"}
        </div>
        <button
          className="btn btn-ghost btn-sm"
          disabled={!cursor}
          onClick={() =>
            setCursor((c) => (!c ? c : view === "month" ? addMonths(c, 1) : addWeeks(c, 1)))
          }
        >
          Next →
        </button>
      </div>

      <div
        className={`grid gap-1.5 sm:gap-2 ${
          view === "month" ? "grid-cols-7" : "grid-cols-1 md:grid-cols-7"
        }`}
      >
        {WEEKDAYS.map((d) => (
          <div
            key={d}
            className={`text-center text-xs opacity-50 pb-1 ${
              view === "week" ? "hidden md:block" : ""
            }`}
          >
            <span className="sm:hidden">{d.slice(0, 1)}</span>
            <span className="hidden sm:inline">{d}</span>
          </div>
        ))}
        {grid.map((d) => {
          const key = format(d, "yyyy-MM-dd");
          const day = byDate[key];
          const kinds = day?.sessions.map((s) => s.kind) ?? [];
          const isToday = key === todayKey;
          const inMonth = !cursor || view === "week" || isSameMonth(d, cursor);
          const cellClass = `min-h-20 sm:min-h-24 bg-base-200/90 border border-base-300 rounded-box p-1.5 sm:p-2 block transition ${
            isToday ? "ring-1 ring-primary" : ""
          } ${inMonth ? "" : "opacity-40"}`;

          const content = (
            <>
              <div className="flex items-center justify-between text-xs">
                <span className={isToday ? "font-bold text-primary" : "opacity-60"}>
                  {view === "week" ? format(d, "EEE d") : format(d, "d")}
                </span>
                {day?.status === "completed" && (
                  <span className="size-2 rounded-full bg-success" title="Completed" />
                )}
                {day?.status === "missed" && (
                  <span className="size-2 rounded-full bg-error" title="Missed" />
                )}
              </div>
              {day && (
                <>
                  <div className="text-[11px] sm:text-xs font-medium mt-1 line-clamp-2">
                    {friendlyTitle(day.title)}
                  </div>
                  <div className="flex gap-1 mt-1.5 flex-wrap">
                    {kinds.includes("run") && (
                      <span className="badge badge-info badge-xs">Run</span>
                    )}
                    {kinds.includes("strength") && (
                      <span className="badge badge-warning badge-xs">Lift</span>
                    )}
                    {kinds.includes("mobility") && (
                      <span className="badge badge-accent badge-xs">Mob</span>
                    )}
                    {kinds.includes("rest") && (
                      <span className="badge badge-ghost badge-xs">Rest</span>
                    )}
                  </div>
                </>
              )}
            </>
          );

          return day ? (
            <Link key={key} href={`/workout?date=${key}`} className={`${cellClass} hover:bg-base-300`}>
              {content}
            </Link>
          ) : (
            <div key={key} className={cellClass}>
              {content}
            </div>
          );
        })}
      </div>

      {cursor && days.length === 0 && (
        <p className="text-sm text-center opacity-60 pt-2">
          No workouts scheduled in this range.{" "}
          <Link href="/onboarding" className="link link-primary">
            Complete onboarding
          </Link>{" "}
          to generate a plan.
        </p>
      )}
    </div>
  );
}
