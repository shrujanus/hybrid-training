"use client";

import Image from "next/image";
import { formatPaceLabel } from "@/lib/calc/running";
import { formatDistance } from "@/lib/units";
import { friendlyTitle, trainingCopy } from "@/lib/presentation";
import imageData from "@/lib/exercises/image-manifest.json";
import type { Session } from "@/lib/plan/types";

type Art = { images: string[]; exerciseId?: number; credits: { author: string; license: number; source: string; modified?: string }[] };
const images = imageData as Record<string, Art>;
const labels: Record<string, string> = { VT1:"Easy run", LSD:"Long run", NT:"Tempo run", "MLSS+":"Intervals", MP:"Marathon pace", SPRINT:"Speed", ME:"Strength", DE:"Power", SKILL:"Technique", HYP:"Strength", PLYO:"Plyometrics", CORE:"Core" };
const effortTips: Record<string, string> = { ME: "Build up carefully; stop if technique breaks down and do not force a failed rep.", DE: "Use a load that moves quickly and cleanly, with about 3–4 reps in reserve.", SKILL: "Focus on precise technique and leave about 3–4 reps in reserve.", HYP: "Choose a weight that leaves about 0–2 good repetitions in reserve." };
const basePath = process.env.NEXT_PUBLIC_BASE_PATH?.replace(/\/$/, "") ?? "";

export function WorkoutCard({ session, onToggleExercise, checked, distanceUnit = "km", weightUnit = "lbs" }: { session: Session; onToggleExercise?: (idx: number) => void; checked?: boolean[]; distanceUnit?: "mi" | "km"; weightUnit?: "kg" | "lbs" }) {
  if (session.kind === "rest" || session.kind === "mobility") return <div className="app-card p-5"><p className="app-eyebrow">Recovery</p><h3 className="mt-2 text-lg font-bold">{friendlyTitle(session.title)}</h3>{trainingCopy(session.notes) && <p className="mt-2 text-sm text-[#9caa9f]">{trainingCopy(session.notes)}</p>}</div>;
  if (session.kind === "run" && session.run) {
    const r = session.run;
    const pace = r.paceLabel ?? (r.paceMinPerMileLow ? formatPaceLabel(r.paceMinPerMileLow, distanceUnit) : "Run by effort");
    return <div className="app-card overflow-hidden"><div className="border-b border-[#303734] p-5 sm:p-6"><div className="flex items-start justify-between gap-3"><div><p className="app-eyebrow text-[#b8d890]">{labels[r.workoutType] ?? "Run"}</p><h3 className="display mt-2 text-xl font-bold">{friendlyTitle(session.title)}</h3></div>{r.distanceMi != null && <span className="shrink-0 rounded-full bg-[#2a3826] px-3 py-1 text-xs font-bold text-[#c8f16a]">{formatDistance(r.distanceMi, distanceUnit)}</span>}</div><div className="mt-5 flex flex-wrap gap-2"><span className="rounded-lg bg-[#242d26] px-3 py-2 text-xs text-[#cbd5cb]">{pace}</span>{r.hrTarget && <span className="rounded-lg bg-[#242d26] px-3 py-2 text-xs text-[#cbd5cb]">{r.hrTarget}</span>}</div></div><div className="space-y-4 p-5 text-sm leading-6 sm:p-6"><RunStep label="Warm up" text={r.warmup}/><RunStep label="The workout" text={r.main}/><RunStep label="Cool down" text={r.cooldown}/>{trainingCopy(session.notes) && <p className="rounded-xl bg-[#242d26] p-3 text-xs leading-5 text-[#afc0b1]">{trainingCopy(session.notes)}</p>}</div></div>;
  }
  if (session.kind === "strength" && session.strength) return <div className="app-card p-5 sm:p-6"><div className="flex items-center justify-between gap-2"><div><p className="app-eyebrow text-[#b8d890]">Strength & movement</p><h3 className="display mt-2 text-xl font-bold">{friendlyTitle(session.title)}</h3></div><span className="text-xs text-[#8e9e92]">{session.strength.length} {session.strength.length === 1 ? "exercise" : "exercises"}</span></div><p className="mt-2 text-xs text-[#849287]">Tap an exercise for form tips and images when available.</p><div className="mt-5 space-y-2">{session.strength.map((ex, i) => {
    const art = images[ex.exerciseId];
    const setsLabel = typeof ex.sets === "number" ? `${ex.sets} ${ex.sets === 1 ? "set" : "sets"}` : ex.sets;
    const repsLabel = typeof ex.reps === "number" ? `${ex.reps} reps` : ex.reps;
    const done = checked?.[i] ?? false;
    return <div key={`${ex.exerciseId}-${i}`} className={`flex items-start gap-3 rounded-xl border border-[#323c34] bg-[#1b211c] p-3 ${done ? "opacity-60" : ""}`}>
      {onToggleExercise && <input type="checkbox" className="checkbox checkbox-sm checkbox-primary mt-5" checked={done} aria-label={`Mark ${ex.exerciseName} complete`} onChange={() => onToggleExercise(i)}/>}
      <details className="min-w-0 flex-1"><summary className="flex cursor-pointer list-none items-center gap-3">
        <span className="relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#e5e9e1] text-[#738173]">{art?.images[0] ? <Image src={`${basePath}${art.images[0]}`} alt="" fill sizes="64px" className="object-contain"/> : <span aria-hidden="true" className="text-2xl">↗</span>}</span>
        <span className="min-w-0 flex-1"><span className={`block text-sm font-bold ${done ? "line-through" : ""}`}>{ex.exerciseName}</span><span className="mt-1 block text-xs text-[#99aa9c]">{setsLabel} · {repsLabel}{ex.weight != null ? ` · ${ex.weight} ${ex.weightUnit ?? weightUnit}` : ""}</span><span className="mt-1 block text-[11px] text-[#7f8e82]">{labels[ex.effort] ?? ex.effort}{ex.restSec ? ` · ${ex.restSec}s rest` : ""}</span></span><span aria-hidden="true" className="text-[#96a59a]">⌄</span>
      </summary><div className="pt-4"><p className="text-sm leading-6 text-[#c0ccc1]">{ex.instructions}</p>{effortTips[ex.effort] && <p className="mt-2 text-xs leading-5 text-[#97a99b]">{effortTips[ex.effort]}</p>}{art?.images.length > 0 && <div className="mt-4 grid max-w-lg grid-cols-2 gap-2">{art.images.map((src, index) => <figure key={src} className="overflow-hidden rounded-lg bg-[#e5e9e1]"><div className="relative h-44"><Image src={`${basePath}${src}`} alt={`${ex.exerciseName}, position ${index + 1}`} fill sizes="(max-width: 640px) 40vw, 240px" className="object-contain"/></div></figure>)}</div>}{art?.credits.length > 0 && <p className="mt-3 text-[10px] leading-4 text-[#7f8d82]">Illustrations: {art.credits.map((credit, index) => <span key={credit.source}>{index > 0 ? "; " : ""}<a className="underline" href={credit.source} target="_blank" rel="noreferrer">{credit.author}</a>, <a className="underline" href={`https://creativecommons.org/licenses/by-sa/${credit.license === 1 ? "3.0" : "4.0"}/`} target="_blank" rel="noreferrer">CC BY-SA {credit.license === 1 ? "3.0" : "4.0"}</a>{credit.modified ? ` (${credit.modified})` : ""}</span>)} via <a className="underline" href={`https://wger.de/en/exercise/${art.exerciseId}/view/`} target="_blank" rel="noreferrer">wger</a>.</p>}</div></details>
    </div>;
  })}</div>{trainingCopy(session.notes) && <p className="mt-4 text-xs leading-5 text-[#95a398]">{trainingCopy(session.notes)}</p>}</div>;
  return null;
}
function RunStep({ label, text }: { label: string; text: string }) { return <div><p className="app-eyebrow">{label}</p><p className="mt-1 text-[#c7d2c8]">{trainingCopy(text)}</p></div>; }
