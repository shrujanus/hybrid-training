"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { EXERCISES, DEFAULT_PREFERRED } from "@/lib/exercises/catalog";
import { formatPace, type TrainingAgeBand } from "@/lib/calc/running";
import { calculateFteStatus, calculateVvo2 } from "@/lib/services/calculate";
import { generateAndSavePlan, saveAthlete, upsertLift } from "@/lib/services/athlete";
import { kmToMi, lbsToKg, minPerKmToMinPerMile, minPerMileToMinPerKm } from "@/lib/units";

const STEPS = [
  "Profile",
  "Running",
  "Strength",
  "Metrics",
  "Exercises",
  "Lifestyle",
  "Generate",
] as const;

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

type LiftDraft = { exerciseId: string; exerciseName: string; weight: string; reps: string };

export function OnboardingWizard() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [vvo2Result, setVvo2Result] = useState<{
    vvo2PaceLabel: string;
    thresholdPaceLabel: string;
    vvo2PaceMinPerMile: number;
    thresholdPaceMinPerMile: number;
    vvo2Mph: number;
    thresholdMph: number;
  } | null>(null);
  const [fteInfo, setFteInfo] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: "",
    age: "",
    sex: "",
    heightCm: "",
    weightKg: "",
    targetWeightKg: "",
    bodyFatPct: "",
    trainingYears: "",
    runningYears: "",
    strengthYears: "",
    athleticBackground: "",
    unitsWeight: "lbs",
    unitsDistance: "km",
    weeklyMileageKm: "32",
    longestRecentRunKm: "13",
    runFrequencyPerWeek: "4",
    race5kMin: "",
    race10kMin: "",
    trainingAgeBand: "intermediate",
    vvo2DistanceKm: "",
    vt1PaceMinPerKm: "",
    vt1HeartRate: "",
    maxHeartRate: "",
    ftpWatts: "",
    minutesPerDay: "90",
    preferredRestDay: "0",
    gymAccess: true,
    sleepHours: "7.5",
    recoveryNotes: "",
    injuryHistory: "",
    exerciseLimitations: "",
    availableDays: [1, 2, 3, 4, 5, 6] as number[],
    preferredExercises: DEFAULT_PREFERRED as string[],
    excludedExercises: [] as string[],
    equipment: ["barbell", "dumbbell", "rack", "bench", "pullup_bar", "cable"] as string[],
  });

  const [lifts, setLifts] = useState<LiftDraft[]>([
    { exerciseId: "back_squat", exerciseName: "Back Squat", weight: "", reps: "5" },
    { exerciseId: "conventional_dl", exerciseName: "Conventional Deadlift", weight: "", reps: "5" },
    { exerciseId: "bench_press", exerciseName: "Bench Press", weight: "", reps: "5" },
    { exerciseId: "ohp", exerciseName: "Overhead Press", weight: "", reps: "5" },
    { exerciseId: "barb_row", exerciseName: "Barbell Row", weight: "", reps: "5" },
  ]);

  const progress = ((step + 1) / STEPS.length) * 100;

  function setField<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function calcVvo2() {
    setError(null);
    try {
      const miles = kmToMi(Number(form.vvo2DistanceKm));
      setVvo2Result(calculateVvo2(miles, form.trainingAgeBand as TrainingAgeBand));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Calculation failed");
    }
  }

  function loadFte() {
    setFteInfo(calculateFteStatus().message);
  }

  const primaryLifts = useMemo(
    () => EXERCISES.filter((e) => e.role === "primary" || e.role === "secondary"),
    []
  );

  async function saveAndGenerate() {
    setSaving(true);
    setError(null);
    try {
      const weightEntered = num(form.weightKg);
      const targetEntered = num(form.targetWeightKg);
      const vt1Entered = num(form.vt1PaceMinPerKm);
      const weeklyKm = num(form.weeklyMileageKm);
      const longestKm = num(form.longestRecentRunKm);
      const ttKm = num(form.vvo2DistanceKm);

      const payload = {
        name: form.name || "Athlete",
        age: num(form.age),
        sex: form.sex || null,
        heightCm: num(form.heightCm),
        weightKg:
          weightEntered == null
            ? null
            : form.unitsWeight === "lbs"
              ? lbsToKg(weightEntered)
              : weightEntered,
        targetWeightKg:
          targetEntered == null
            ? null
            : form.unitsWeight === "lbs"
              ? lbsToKg(targetEntered)
              : targetEntered,
        bodyFatPct: num(form.bodyFatPct),
        trainingYears: num(form.trainingYears),
        runningYears: num(form.runningYears),
        strengthYears: num(form.strengthYears),
        athleticBackground: form.athleticBackground,
        unitsWeight: form.unitsWeight,
        unitsDistance: "km",
        weeklyMileageMi: weeklyKm == null ? null : kmToMi(weeklyKm),
        longestRecentRunMi: longestKm == null ? null : kmToMi(longestKm),
        runFrequencyPerWeek: num(form.runFrequencyPerWeek),
        trainingAgeBand: form.trainingAgeBand,
        vvo2DistanceMiles: ttKm == null ? null : kmToMi(ttKm),
        vvo2Mph: vvo2Result?.vvo2Mph ?? null,
        vvo2PaceMinPerMile: vvo2Result?.vvo2PaceMinPerMile ?? null,
        thresholdMph: vvo2Result?.thresholdMph ?? null,
        thresholdPaceMinPerMile: vvo2Result?.thresholdPaceMinPerMile ?? null,
        vt1PaceMinPerMile: vt1Entered == null ? null : minPerKmToMinPerMile(vt1Entered),
        vt1HeartRate: num(form.vt1HeartRate),
        maxHeartRate: num(form.maxHeartRate),
        ftpWatts: num(form.ftpWatts),
        fteNote: fteInfo,
        minutesPerDay: num(form.minutesPerDay),
        preferredRestDay: Number(form.preferredRestDay),
        gymAccess: form.gymAccess,
        sleepHours: num(form.sleepHours),
        recoveryNotes: form.recoveryNotes,
        injuryHistory: form.injuryHistory,
        exerciseLimitations: form.exerciseLimitations,
        availableDays: form.availableDays,
        preferredExercises: form.preferredExercises,
        excludedExercises: form.excludedExercises,
        equipment: form.equipment,
        raceDate: "2027-06-06",
      };

      saveAthlete(payload);

      for (const lift of lifts) {
        if (!lift.weight || !lift.reps) continue;
        upsertLift({
          exerciseId: lift.exerciseId,
          exerciseName: lift.exerciseName,
          weight: Number(lift.weight),
          reps: Number(lift.reps),
          unit: form.unitsWeight,
        });
      }

      generateAndSavePlan();
      router.push("/dashboard");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="display text-3xl font-bold">Athlete onboarding</h1>
        <p className="text-base-content/60 mt-1">
          Step {step + 1} of {STEPS.length}: {STEPS[step]}
        </p>
        <progress className="progress progress-primary w-full mt-3" value={progress} max={100} />
      </div>

      {error && (
        <div className="alert alert-error mb-4">
          <span>{error}</span>
        </div>
      )}

      {step === 0 && (
        <section className="space-y-4">
          <Field label="Name">
            <input className="input input-bordered w-full" value={form.name} onChange={(e) => setField("name", e.target.value)} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Age">
              <input className="input input-bordered w-full" type="number" value={form.age} onChange={(e) => setField("age", e.target.value)} />
            </Field>
            <Field label="Sex (for FTP ramp steps)">
              <select className="select select-bordered w-full" value={form.sex} onChange={(e) => setField("sex", e.target.value)}>
                <option value="">Prefer not to say</option>
                <option value="female">Female</option>
                <option value="male">Male</option>
              </select>
            </Field>
            <Field label="Height (cm)">
              <input className="input input-bordered w-full" type="number" value={form.heightCm} onChange={(e) => setField("heightCm", e.target.value)} />
            </Field>
            <Field label={`Current weight (${form.unitsWeight})`}>
              <input className="input input-bordered w-full" type="number" value={form.weightKg} onChange={(e) => setField("weightKg", e.target.value)} />
            </Field>
            <Field label={`Target weight (${form.unitsWeight})`}>
              <input className="input input-bordered w-full" type="number" value={form.targetWeightKg} onChange={(e) => setField("targetWeightKg", e.target.value)} />
            </Field>
            <Field label="Body fat % (optional)">
              <input className="input input-bordered w-full" type="number" value={form.bodyFatPct} onChange={(e) => setField("bodyFatPct", e.target.value)} />
            </Field>
            <Field label="Training years">
              <input className="input input-bordered w-full" type="number" value={form.trainingYears} onChange={(e) => setField("trainingYears", e.target.value)} />
            </Field>
            <Field label="Running years">
              <input className="input input-bordered w-full" type="number" value={form.runningYears} onChange={(e) => setField("runningYears", e.target.value)} />
            </Field>
            <Field label="Strength years">
              <input className="input input-bordered w-full" type="number" value={form.strengthYears} onChange={(e) => setField("strengthYears", e.target.value)} />
            </Field>
            <Field label="Weight units">
              <select className="select select-bordered w-full" value={form.unitsWeight} onChange={(e) => setField("unitsWeight", e.target.value)}>
                <option value="lbs">lbs</option>
                <option value="kg">kg</option>
              </select>
            </Field>
          </div>
          <Field label="Athletic background">
            <textarea className="textarea textarea-bordered w-full" value={form.athleticBackground} onChange={(e) => setField("athleticBackground", e.target.value)} />
          </Field>
        </section>
      )}

      {step === 1 && (
        <section className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Weekly distance (km)">
              <input className="input input-bordered w-full" type="number" value={form.weeklyMileageKm} onChange={(e) => setField("weeklyMileageKm", e.target.value)} />
            </Field>
            <Field label="Longest recent run (km)">
              <input className="input input-bordered w-full" type="number" value={form.longestRecentRunKm} onChange={(e) => setField("longestRecentRunKm", e.target.value)} />
            </Field>
            <Field label="Run days / week">
              <input className="input input-bordered w-full" type="number" value={form.runFrequencyPerWeek} onChange={(e) => setField("runFrequencyPerWeek", e.target.value)} />
            </Field>
            <Field label="Training age band (for vVO2 test)">
              <select className="select select-bordered w-full" value={form.trainingAgeBand} onChange={(e) => setField("trainingAgeBand", e.target.value)}>
                <option value="beginner">Beginner (&lt;2y) — 12 min TT</option>
                <option value="intermediate">Intermediate (2–4y) — 10 min TT</option>
                <option value="advanced">Advanced (≥4y) — 8 min TT</option>
              </select>
            </Field>
          </div>
          <div className="bg-base-200 rounded-box p-4 space-y-3">
            <h3 className="font-semibold">vVO2 max time trial</h3>
            <p className="text-sm text-base-content/70">
              Warm up, then all-out time trial for the duration matching your band. Enter distance covered in{" "}
              <strong>kilometers</strong> (two decimals). Threshold speed = 88% of vVO2 speed.
            </p>
            <Field label="Distance covered (km)">
              <input className="input input-bordered w-full" type="number" step="0.01" value={form.vvo2DistanceKm} onChange={(e) => setField("vvo2DistanceKm", e.target.value)} />
            </Field>
            <button type="button" className="btn btn-secondary btn-sm" onClick={calcVvo2}>
              Calculate paces
            </button>
            {vvo2Result && (
              <div className="stats stats-vertical lg:stats-horizontal bg-base-300 w-full">
                <div className="stat">
                  <div className="stat-title">vVO2 pace</div>
                  <div className="stat-value text-2xl">
                    {formatPace(minPerMileToMinPerKm(vvo2Result.vvo2PaceMinPerMile))}/km
                  </div>
                </div>
                <div className="stat">
                  <div className="stat-title">Threshold pace</div>
                  <div className="stat-value text-2xl text-primary">
                    {formatPace(minPerMileToMinPerKm(vvo2Result.thresholdPaceMinPerMile))}/km
                  </div>
                </div>
              </div>
            )}
          </div>
          <div className="bg-base-200 rounded-box p-4 space-y-3">
            <h3 className="font-semibold">VT1 talk test</h3>
            <p className="text-sm text-base-content/70">
              Recite a ~20-word sentence while increasing pace (~0.15–0.20 min/km slower each step). Record the last
              pace/HR where the sentence was still easy.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Field label="VT1 pace (min/km decimal)">
                <input className="input input-bordered w-full" type="number" step="0.01" value={form.vt1PaceMinPerKm} onChange={(e) => setField("vt1PaceMinPerKm", e.target.value)} />
              </Field>
              <Field label="VT1 heart rate">
                <input className="input input-bordered w-full" type="number" value={form.vt1HeartRate} onChange={(e) => setField("vt1HeartRate", e.target.value)} />
              </Field>
              <Field label="Max HR (optional)">
                <input className="input input-bordered w-full" type="number" value={form.maxHeartRate} onChange={(e) => setField("maxHeartRate", e.target.value)} />
              </Field>
              <Field label="Recent 5K (minutes)">
                <input className="input input-bordered w-full" type="number" value={form.race5kMin} onChange={(e) => setField("race5kMin", e.target.value)} />
              </Field>
            </div>
            {form.vt1PaceMinPerKm && (
              <p className="text-sm">Display: {formatPace(Number(form.vt1PaceMinPerKm))}/km</p>
            )}
          </div>
        </section>
      )}

      {step === 2 && (
        <section className="space-y-4">
          <p className="text-sm text-base-content/70">
            Enter a recent hard set (ideally ~5RM protocol). True 1RM = average of Epley &amp; Brzycki; training 1RM =
            96% of true.
          </p>
          {lifts.map((lift, i) => (
            <div key={lift.exerciseId} className="grid grid-cols-3 gap-2 items-end bg-base-200 p-3 rounded-box">
              <Field label="Lift">
                <select
                  className="select select-bordered w-full"
                  value={lift.exerciseId}
                  onChange={(e) => {
                    const ex = primaryLifts.find((x) => x.id === e.target.value);
                    setLifts((arr) =>
                      arr.map((l, idx) =>
                        idx === i
                          ? { ...l, exerciseId: e.target.value, exerciseName: ex?.name ?? e.target.value }
                          : l
                      )
                    );
                  }}
                >
                  {primaryLifts.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label={`Weight (${form.unitsWeight})`}>
                <input
                  className="input input-bordered w-full"
                  type="number"
                  value={lift.weight}
                  onChange={(e) =>
                    setLifts((arr) => arr.map((l, idx) => (idx === i ? { ...l, weight: e.target.value } : l)))
                  }
                />
              </Field>
              <Field label="Reps">
                <input
                  className="input input-bordered w-full"
                  type="number"
                  value={lift.reps}
                  onChange={(e) =>
                    setLifts((arr) => arr.map((l, idx) => (idx === i ? { ...l, reps: e.target.value } : l)))
                  }
                />
              </Field>
            </div>
          ))}
        </section>
      )}

      {step === 3 && (
        <section className="space-y-4">
          <div className="bg-base-200 rounded-box p-4 space-y-3">
            <h3 className="font-semibold">FTE</h3>
            <p className="text-sm text-base-content/70">
              Do not invent FTE. This screen loads the book-extract finding for the 2025 edition.
            </p>
            <button type="button" className="btn btn-sm" onClick={loadFte}>
              Load FTE status from methodology
            </button>
            {fteInfo && <div className="alert alert-warning text-sm">{fteInfo}</div>}
          </div>
          <div className="bg-base-200 rounded-box p-4 space-y-3">
            <h3 className="font-semibold">Optional FTP (cycling / cross-train)</h3>
            <Field label="FTP watts (already calculated)">
              <input className="input input-bordered w-full" type="number" value={form.ftpWatts} onChange={(e) => setField("ftpWatts", e.target.value)} />
            </Field>
            <p className="text-xs text-base-content/60">
              20-min test: avg watts × 0.95. Ramp simple: peak 1-min × 0.78.
            </p>
          </div>
          {vvo2Result && (
            <div className="alert alert-success text-sm">
              Running anchors set: threshold{" "}
              {formatPace(minPerMileToMinPerKm(vvo2Result.thresholdPaceMinPerMile))}/km · vVO2{" "}
              {formatPace(minPerMileToMinPerKm(vvo2Result.vvo2PaceMinPerMile))}/km
            </div>
          )}
        </section>
      )}

      {step === 4 && (
        <section className="space-y-4">
          <p className="text-sm text-base-content/70">Select preferred exercises. Uncheck or exclude what you cannot do.</p>
          <div className="space-y-3 max-h-[28rem] overflow-y-auto">
            {(["lower_push", "hinge", "upper_push", "upper_pull", "braced_asym", "carry", "core", "plyo", "accessory"] as const).map(
              (pattern) => (
                <div key={pattern}>
                  <h4 className="font-medium capitalize mb-2">{pattern.replace("_", " ")}</h4>
                  <div className="flex flex-col gap-1">
                    {EXERCISES.filter((e) => e.pattern === pattern).map((ex) => {
                      const preferred = form.preferredExercises.includes(ex.id);
                      const excluded = form.excludedExercises.includes(ex.id);
                      return (
                        <label key={ex.id} className="label cursor-pointer justify-start gap-3 bg-base-200 rounded-box px-3 py-2">
                          <input
                            type="checkbox"
                            className="checkbox checkbox-primary checkbox-sm"
                            checked={preferred && !excluded}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setForm((f) => ({
                                  ...f,
                                  preferredExercises: [...new Set([...f.preferredExercises, ex.id])],
                                  excludedExercises: f.excludedExercises.filter((id) => id !== ex.id),
                                }));
                              } else {
                                setForm((f) => ({
                                  ...f,
                                  preferredExercises: f.preferredExercises.filter((id) => id !== ex.id),
                                  excludedExercises: [...new Set([...f.excludedExercises, ex.id])],
                                }));
                              }
                            }}
                          />
                          <span className="label-text">
                            {ex.name}{" "}
                            <span className="opacity-50 text-xs">
                              ({ex.role} · {ex.purpose})
                            </span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )
            )}
          </div>
        </section>
      )}

      {step === 5 && (
        <section className="space-y-4">
          <Field label="Available training days">
            <div className="flex flex-wrap gap-2">
              {DAYS.map((d, i) => (
                <label key={d} className={`btn btn-sm ${form.availableDays.includes(i) ? "btn-primary" : "btn-ghost"}`}>
                  <input
                    type="checkbox"
                    className="hidden"
                    checked={form.availableDays.includes(i)}
                    onChange={(e) => {
                      setForm((f) => ({
                        ...f,
                        availableDays: e.target.checked
                          ? [...f.availableDays, i]
                          : f.availableDays.filter((x) => x !== i),
                      }));
                    }}
                  />
                  {d}
                </label>
              ))}
            </div>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Minutes available / day">
              <input className="input input-bordered w-full" type="number" value={form.minutesPerDay} onChange={(e) => setField("minutesPerDay", e.target.value)} />
            </Field>
            <Field label="Preferred rest day">
              <select className="select select-bordered w-full" value={form.preferredRestDay} onChange={(e) => setField("preferredRestDay", e.target.value)}>
                {DAYS.map((d, i) => (
                  <option key={d} value={i}>
                    {d}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Sleep hours">
              <input className="input input-bordered w-full" type="number" step="0.5" value={form.sleepHours} onChange={(e) => setField("sleepHours", e.target.value)} />
            </Field>
            <Field label="Gym access">
              <input
                type="checkbox"
                className="toggle toggle-primary"
                checked={form.gymAccess}
                onChange={(e) => setField("gymAccess", e.target.checked)}
              />
            </Field>
          </div>
          <Field label="Injury history">
            <textarea className="textarea textarea-bordered w-full" value={form.injuryHistory} onChange={(e) => setField("injuryHistory", e.target.value)} />
          </Field>
          <Field label="Exercise limitations">
            <textarea className="textarea textarea-bordered w-full" value={form.exerciseLimitations} onChange={(e) => setField("exerciseLimitations", e.target.value)} />
          </Field>
          <Field label="Recovery notes">
            <textarea className="textarea textarea-bordered w-full" value={form.recoveryNotes} onChange={(e) => setField("recoveryNotes", e.target.value)} />
          </Field>
        </section>
      )}

      {step === 6 && (
        <section className="space-y-4">
          <div className="bg-base-200 rounded-box p-4">
            <h3 className="font-semibold text-lg">Generate plan → June 6, 2027</h3>
            <ul className="mt-3 text-sm space-y-1 text-base-content/80">
              <li>
                Threshold:{" "}
                {vvo2Result
                  ? `${formatPace(minPerMileToMinPerKm(vvo2Result.thresholdPaceMinPerMile))}/km`
                  : "not set"}
              </li>
              <li>VT1 HR: {form.vt1HeartRate || "—"}</li>
              <li>Weekly distance start: {form.weeklyMileageKm} km</li>
              <li>Preferred lifts: {form.preferredExercises.length}</li>
              <li>Excluded: {form.excludedExercises.length}</li>
            </ul>
            <p className="text-xs mt-3 text-base-content/60">
              Plan uses foundation → build → specific → taper phases with hybrid strength + run sessions from the
              book&apos;s effort types and pace families.
            </p>
          </div>
          <button type="button" className="btn btn-primary btn-lg w-full" disabled={saving} onClick={saveAndGenerate}>
            {saving ? <span className="loading loading-spinner" /> : "Save assessments & generate plan"}
          </button>
        </section>
      )}

      <div className="flex justify-between mt-8">
        <button type="button" className="btn btn-ghost" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
          Back
        </button>
        {step < STEPS.length - 1 && (
          <button type="button" className="btn btn-primary" onClick={() => setStep((s) => s + 1)}>
            Continue
          </button>
        )}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="form-control w-full">
      <span className="label-text mb-1 block text-sm opacity-80">{label}</span>
      {children}
    </label>
  );
}

function num(v: string): number | null {
  if (v === "" || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}
