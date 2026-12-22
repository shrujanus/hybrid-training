"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { format, isValid, parseISO } from "date-fns";
import { EQUIPMENT_CHOICES, EXERCISES, DEFAULT_PREFERRED, isBodyweightAssessment } from "@/lib/exercises/catalog";
import { formatPace, type TrainingAgeBand } from "@/lib/calc/running";
import { calculateVvo2 } from "@/lib/services/calculate";
import { generateAndSavePlan, getAthlete, getLifts, getPlanDays, saveAthlete, upsertLift } from "@/lib/services/athlete";
import { RACE_DATE } from "@/lib/storage/types";
import type { MovementRestriction } from "@/lib/plan/types";
import { kgToLbs, kmToMi, lbsToKg, miToKm, minPerKmToMinPerMile, minPerMileToMinPerKm } from "@/lib/units";

const STEPS = [
  "Profile",
  "Running",
  "Strength",
  "Exercises",
  "Lifestyle",
  "Generate",
] as const;

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const RESTRICTABLE_PATTERNS: { id: MovementRestriction; label: string }[] = [
  { id: "upper_push", label: "Upper body pushing" },
  { id: "upper_pull", label: "Upper body pulling" },
  { id: "lower_push", label: "Squatting and lower body pushing" },
  { id: "hinge", label: "Hip hinging" },
  { id: "plyometrics", label: "Jumping and plyometrics" },
  { id: "running", label: "Running" },
];

const PATTERN_LABELS: Record<string, string> = {
  lower_push: "Lower push",
  hinge: "Hinge",
  upper_push: "Upper push",
  upper_pull: "Upper pull",
  braced_asym: "Braced asymmetric",
  carry: "Carry",
  core: "Core",
  plyo: "Plyometrics",
  accessory: "Accessory",
};

type LiftDraft = { exerciseId: string; exerciseName: string; weight: string; reps: string };

export function OnboardingWizard() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const [hasExistingPlan, setHasExistingPlan] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [vvo2Result, setVvo2Result] = useState<{
    vvo2PaceLabel: string;
    thresholdPaceLabel: string;
    vvo2PaceMinPerMile: number;
    thresholdPaceMinPerMile: number;
    vvo2Mph: number;
    thresholdMph: number;
  } | null>(null);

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
    raceDate: RACE_DATE,
    goalMarathonTime: "4:10",
    recentHalfMarathonTime: "2:31",
    weeklyMileageKm: "32.5",
    longestRecentRunKm: "13",
    runFrequencyPerWeek: "4",
    trainingAgeBand: "intermediate",
    vvo2DistanceKm: "",
    vt1PaceMinPerKm: "",
    vt1HeartRate: "",
    maxHeartRate: "",
    ftpWatts: "",
    minutesPerDay: "90",
    preferredRestDay: "-1",
    gymAccess: true,
    sleepHours: "7.5",
    recoveryNotes: "",
    injuryHistory: "",
    exerciseLimitations: "",
    availableDays: [0, 1, 2, 3, 4, 5, 6] as number[],
    preferredExercises: DEFAULT_PREFERRED as string[],
    excludedExercises: [] as string[],
    equipment: ["barbell", "dumbbell", "rack", "bench", "pullup_bar", "cable"] as string[],
    restrictedPatterns: [] as MovementRestriction[],
  });

  const [lifts, setLifts] = useState<LiftDraft[]>([
    { exerciseId: "back_squat", exerciseName: "Back Squat", weight: "", reps: "5" },
    { exerciseId: "conventional_dl", exerciseName: "Conventional Deadlift", weight: "", reps: "5" },
    { exerciseId: "bench_press", exerciseName: "Bench Press", weight: "", reps: "5" },
    { exerciseId: "ohp", exerciseName: "Overhead Press", weight: "", reps: "5" },
    { exerciseId: "barb_row", exerciseName: "Barbell Row", weight: "", reps: "5" },
  ]);

  useEffect(() => {
    let active = true;
    // Browser storage is only available after mount; wait before exposing editable fields.
    Promise.resolve().then(() => {
      if (!active) return;
      const athlete = getAthlete();
      const savedLifts = getLifts();
      setHasExistingPlan(getPlanDays().length > 0);
      if (athlete) {
        const weightInUnits = (kg: number | undefined) =>
          kg == null ? "" : inputNumber(athlete.unitsWeight === "lbs" ? kgToLbs(kg) : kg);
        setForm((current) => ({
          ...current,
          name: athlete.name ?? "",
          age: inputNumber(athlete.age),
          sex: athlete.sex ?? "",
          heightCm: inputNumber(athlete.heightCm),
          weightKg: weightInUnits(athlete.weightKg),
          targetWeightKg: weightInUnits(athlete.targetWeightKg),
          bodyFatPct: inputNumber(athlete.bodyFatPct),
          trainingYears: inputNumber(athlete.trainingYears),
          runningYears: inputNumber(athlete.runningYears),
          strengthYears: inputNumber(athlete.strengthYears),
          athleticBackground: athlete.athleticBackground ?? "",
          unitsWeight: athlete.unitsWeight ?? "lbs",
          raceDate: athlete.raceDate ?? RACE_DATE,
          goalMarathonTime: athlete.goalMarathonMinutes != null ? raceTime(athlete.goalMarathonMinutes) : "",
          recentHalfMarathonTime: athlete.recentHalfMarathonMinutes != null ? raceTime(athlete.recentHalfMarathonMinutes) : "",
          weeklyMileageKm: athlete.weeklyMileageMi != null ? inputNumber(miToKm(athlete.weeklyMileageMi)) : current.weeklyMileageKm,
          longestRecentRunKm: athlete.longestRecentRunMi != null ? inputNumber(miToKm(athlete.longestRecentRunMi)) : current.longestRecentRunKm,
          runFrequencyPerWeek: inputNumber(athlete.runFrequencyPerWeek),
          trainingAgeBand: athlete.trainingAgeBand ?? current.trainingAgeBand,
          vvo2DistanceKm: athlete.vvo2DistanceMiles != null ? inputNumber(miToKm(athlete.vvo2DistanceMiles)) : "",
          vt1PaceMinPerKm: athlete.vt1PaceMinPerMile != null ? inputNumber(minPerMileToMinPerKm(athlete.vt1PaceMinPerMile)) : "",
          vt1HeartRate: inputNumber(athlete.vt1HeartRate),
          maxHeartRate: inputNumber(athlete.maxHeartRate),
          ftpWatts: inputNumber(athlete.ftpWatts),
          minutesPerDay: inputNumber(athlete.minutesPerDay),
          preferredRestDay: String(athlete.preferredRestDay ?? -1),
          gymAccess: athlete.gymAccess ?? true,
          sleepHours: inputNumber(athlete.sleepHours),
          recoveryNotes: athlete.recoveryNotes ?? "",
          injuryHistory: athlete.injuryHistory ?? "",
          exerciseLimitations: athlete.exerciseLimitations ?? "",
          availableDays: athlete.availableDays ?? current.availableDays,
          preferredExercises: athlete.preferredExercises ?? current.preferredExercises,
          excludedExercises: athlete.excludedExercises ?? current.excludedExercises,
          equipment: athlete.equipment ?? current.equipment,
          restrictedPatterns: athlete.restrictedPatterns ?? current.restrictedPatterns,
        }));
        if (savedLifts.length) {
          const savedDrafts = savedLifts.map((lift) => {
            const targetUnit = athlete.unitsWeight ?? "lbs";
            const weight = lift.unit === targetUnit ? lift.weight : targetUnit === "lbs" ? kgToLbs(lift.weight) : lbsToKg(lift.weight);
            return { exerciseId: lift.exerciseId, exerciseName: lift.exerciseName, weight: inputNumber(weight), reps: String(lift.reps) };
          });
          setLifts((current) => [
            ...current.map((lift) => savedDrafts.find((saved) => saved.exerciseId === lift.exerciseId) ?? lift),
            ...savedDrafts.filter((saved) => !current.some((lift) => lift.exerciseId === saved.exerciseId)),
          ]);
        }
      }
      setInitializing(false);
    });
    return () => { active = false; };
  }, []);

  const progress = ((step + 1) / STEPS.length) * 100;
  const parsedRaceDate = parseISO(form.raceDate);
  const raceLabel = isValid(parsedRaceDate) ? format(parsedRaceDate, "MMMM d, yyyy") : "choose a race date";

  function setField<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function calcVvo2() {
    setError(null);
    const ttKm = num(form.vvo2DistanceKm);
    if (ttKm == null || ttKm <= 0) {
      setError("Enter a positive time-trial distance in km.");
      return;
    }
    try {
      setVvo2Result(calculateVvo2(kmToMi(ttKm), form.trainingAgeBand as TrainingAgeBand));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Calculation failed");
    }
  }

  const primaryLifts = useMemo(
    () => EXERCISES.filter((e) => (e.role === "primary" || e.role === "secondary") && !isBodyweightAssessment(e.id)),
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
      const goalMinutes = durationMinutes(form.goalMarathonTime);
      const halfMinutes = durationMinutes(form.recentHalfMarathonTime);

      if (!isValid(parsedRaceDate) || form.raceDate <= format(new Date(), "yyyy-MM-dd")) {
        throw new Error("Choose a race date after today.");
      }
      if (!weeklyKm || weeklyKm <= 0 || !longestKm || longestKm <= 0) {
        throw new Error("Enter a positive current weekly distance and recent longest run.");
      }
      if (form.availableDays.length === 0) {
        throw new Error("Choose at least one available training day.");
      }
      if ((form.goalMarathonTime && goalMinutes == null) || (form.recentHalfMarathonTime && halfMinutes == null)) {
        throw new Error("Enter race times in hours:minutes format, such as 4:10.");
      }
      const enteredLifts = lifts.filter((lift) => lift.weight.trim() !== "");
      for (const lift of enteredLifts) {
        const weight = Number(lift.weight);
        const reps = Number(lift.reps);
        if (!Number.isFinite(weight) || weight <= 0) throw new Error(`Enter a positive weight for ${lift.exerciseName}.`);
        if (!Number.isInteger(reps) || reps < 1 || reps > 10) throw new Error(`Enter 1–10 whole repetitions for ${lift.exerciseName}.`);
        if (isBodyweightAssessment(lift.exerciseId)) throw new Error(`${lift.exerciseName} is bodyweight; leave its external-load assessment blank.`);
      }

      // Auto-calculate vVO2/threshold if user typed a distance without clicking "Calculate paces"
      let computedVvo2 = vvo2Result;
      if (!computedVvo2 && ttKm != null && ttKm > 0) {
        computedVvo2 = calculateVvo2(kmToMi(ttKm), form.trainingAgeBand as TrainingAgeBand);
      }

      const payload = {
        name: form.name.trim() || "Athlete",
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
        vvo2Mph: computedVvo2?.vvo2Mph ?? null,
        vvo2PaceMinPerMile: computedVvo2?.vvo2PaceMinPerMile ?? null,
        thresholdMph: computedVvo2?.thresholdMph ?? null,
        thresholdPaceMinPerMile: computedVvo2?.thresholdPaceMinPerMile ?? null,
        vt1PaceMinPerMile: vt1Entered == null ? null : minPerKmToMinPerMile(vt1Entered),
        vt1HeartRate: num(form.vt1HeartRate),
        maxHeartRate: num(form.maxHeartRate),
        ftpWatts: num(form.ftpWatts),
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
        restrictedPatterns: form.restrictedPatterns,
        raceDate: form.raceDate,
        goalMarathonMinutes: goalMinutes,
        recentHalfMarathonMinutes: halfMinutes,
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

  if (initializing) return <div className="p-6 max-w-3xl mx-auto opacity-60">Loading assessments…</div>;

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
        <div className="alert alert-error mb-4 text-sm">
          <span>{error}</span>
        </div>
      )}

      {step === 0 && (
        <section className="space-y-4">
          <Field label="Name">
            <input
              className="input w-full"
              value={form.name}
              onChange={(e) => setField("name", e.target.value)}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Age">
              <input
                className="input w-full"
                type="number"
                value={form.age}
                onChange={(e) => setField("age", e.target.value)}
              />
            </Field>
            <Field label="Sex">
              <select
                className="select w-full"
                value={form.sex}
                onChange={(e) => setField("sex", e.target.value)}
              >
                <option value="">Prefer not to say</option>
                <option value="female">Female</option>
                <option value="male">Male</option>
              </select>
            </Field>
            <Field label="Height (cm)">
              <input
                className="input w-full"
                type="number"
                value={form.heightCm}
                onChange={(e) => setField("heightCm", e.target.value)}
              />
            </Field>
            <Field label={`Current weight (${form.unitsWeight})`}>
              <input
                className="input w-full"
                type="number"
                value={form.weightKg}
                onChange={(e) => setField("weightKg", e.target.value)}
              />
            </Field>
            <Field label={`Target weight (${form.unitsWeight})`}>
              <input
                className="input w-full"
                type="number"
                value={form.targetWeightKg}
                onChange={(e) => setField("targetWeightKg", e.target.value)}
              />
            </Field>
            <Field label="Body fat % (optional)">
              <input
                className="input w-full"
                type="number"
                value={form.bodyFatPct}
                onChange={(e) => setField("bodyFatPct", e.target.value)}
              />
            </Field>
            <Field label="Training years">
              <input
                className="input w-full"
                type="number"
                value={form.trainingYears}
                onChange={(e) => setField("trainingYears", e.target.value)}
              />
            </Field>
            <Field label="Running years">
              <input
                className="input w-full"
                type="number"
                value={form.runningYears}
                onChange={(e) => setField("runningYears", e.target.value)}
              />
            </Field>
            <Field label="Strength years">
              <input
                className="input w-full"
                type="number"
                value={form.strengthYears}
                onChange={(e) => setField("strengthYears", e.target.value)}
              />
            </Field>
            <Field label="Weight units">
              <select
                className="select w-full"
                value={form.unitsWeight}
                onChange={(e) => {
                  const nextUnit = e.target.value;
                  const convert = (value: string) => {
                    const n = num(value);
                    if (n == null) return "";
                    return inputNumber(nextUnit === "lbs" ? kgToLbs(n) : lbsToKg(n));
                  };
                  if (nextUnit !== form.unitsWeight) {
                    setForm((f) => ({ ...f, unitsWeight: nextUnit, weightKg: convert(f.weightKg), targetWeightKg: convert(f.targetWeightKg) }));
                    setLifts((items) => items.map((lift) => ({ ...lift, weight: convert(lift.weight) })));
                  }
                }}
              >
                <option value="lbs">lbs</option>
                <option value="kg">kg</option>
              </select>
            </Field>
          </div>
          <Field label="Athletic background">
            <textarea
              className="textarea w-full"
              value={form.athleticBackground}
              onChange={(e) => setField("athleticBackground", e.target.value)}
            />
          </Field>
        </section>
      )}

      {step === 1 && (
        <section className="space-y-4">
          <div className="bg-base-200/90 border border-base-300 rounded-box p-4 space-y-2">
            <h3 className="font-semibold">Your starting point</h3>
            <p className="text-sm text-base-content/70">Start with what you are running now. Your plan will use this as your starting point.</p>
            <Field label="Marathon date">
              <input className="input w-full" type="date" value={form.raceDate} onChange={(e) => setField("raceDate", e.target.value)} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Marathon goal (hours:minutes)">
                <input className="input w-full" type="text" placeholder="4:10" value={form.goalMarathonTime} onChange={(e) => setField("goalMarathonTime", e.target.value)} />
              </Field>
              <Field label="Recent half marathon (hours:minutes)">
                <input className="input w-full" type="text" placeholder="2:31" value={form.recentHalfMarathonTime} onChange={(e) => setField("recentHalfMarathonTime", e.target.value)} />
              </Field>
            </div>
            <p className="text-xs text-base-content/60">These times are context, not workout pace prescriptions. Reassess your goal as training develops.</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Weekly distance (km)">
              <input
                className="input w-full"
                type="number"
                min="0"
                step="0.1"
                value={form.weeklyMileageKm}
                onChange={(e) => setField("weeklyMileageKm", e.target.value)}
              />
            </Field>
            <Field label="Longest recent run (km)">
              <input
                className="input w-full"
                type="number"
                min="0"
                step="0.1"
                value={form.longestRecentRunKm}
                onChange={(e) => setField("longestRecentRunKm", e.target.value)}
              />
            </Field>
            <Field label="Run days / week">
              <input
                className="input w-full"
                type="number"
                value={form.runFrequencyPerWeek}
                onChange={(e) => setField("runFrequencyPerWeek", e.target.value)}
              />
            </Field>
            <Field label="Training age band (for vVO2 test)">
              <select
                className="select w-full"
                value={form.trainingAgeBand}
                onChange={(e) => {
                  setField("trainingAgeBand", e.target.value);
                  setVvo2Result(null);
                }}
              >
                <option value="beginner">Beginner (&lt;2y) — 12 min TT</option>
                <option value="intermediate">Intermediate (2–4y) — 10 min TT</option>
                <option value="advanced">Advanced (≥4y) — 8 min TT</option>
              </select>
            </Field>
          </div>
          <div className="bg-base-200/90 border border-base-300 rounded-box p-4 space-y-3">
            <h3 className="font-semibold">vVO2 max time trial</h3>
            <p className="text-sm text-base-content/70">
              Warm up, then run an all-out time trial matching your band duration. Enter distance
              covered in <strong>kilometers</strong>. Threshold speed = 88% of vVO2 speed.
            </p>
            <Field label="Distance covered (km)">
              <input
                className="input w-full"
                type="number"
                step="0.01"
                value={form.vvo2DistanceKm}
                onChange={(e) => {
                  setField("vvo2DistanceKm", e.target.value);
                  setVvo2Result(null);
                }}
              />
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
          <div className="bg-base-200/90 border border-base-300 rounded-box p-4 space-y-3">
            <h3 className="font-semibold">VT1 talk test &amp; optional metrics</h3>
            <p className="text-sm text-base-content/70">
              Recite a ~20-word sentence while gradually speeding up (~0:10–0:15/km faster each
              step). Record the last pace and HR where the sentence was still easy.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Field label="VT1 pace (min/km decimal)">
                <input
                  className="input w-full"
                  type="number"
                  step="0.01"
                  value={form.vt1PaceMinPerKm}
                  onChange={(e) => setField("vt1PaceMinPerKm", e.target.value)}
                />
              </Field>
              <Field label="VT1 heart rate (bpm)">
                <input
                  className="input w-full"
                  type="number"
                  value={form.vt1HeartRate}
                  onChange={(e) => setField("vt1HeartRate", e.target.value)}
                />
              </Field>
              <Field label="Max HR (optional)">
                <input
                  className="input w-full"
                  type="number"
                  value={form.maxHeartRate}
                  onChange={(e) => setField("maxHeartRate", e.target.value)}
                />
              </Field>
              <Field label="Cycling FTP watts (optional)">
                <input
                  className="input w-full"
                  type="number"
                  value={form.ftpWatts}
                  onChange={(e) => setField("ftpWatts", e.target.value)}
                />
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
            Enter a recent hard set (ideally ~5RM). True 1RM = average of Epley &amp; Brzycki;
            training 1RM = 96% of true 1RM.
          </p>
          {lifts.map((lift, i) => (
            <div
              key={i}
              className="grid grid-cols-3 gap-2 items-end bg-base-200/90 border border-base-300 p-3 rounded-box"
            >
              <Field label="Lift">
                <select
                  className="select w-full"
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
                  className="input w-full"
                  type="number"
                  min="0"
                  step="0.5"
                  value={lift.weight}
                  onChange={(e) =>
                    setLifts((arr) =>
                      arr.map((l, idx) => (idx === i ? { ...l, weight: e.target.value } : l))
                    )
                  }
                />
              </Field>
              <Field label="Reps">
                <input
                  className="input w-full"
                  type="number"
                  min="1"
                  max="10"
                  step="1"
                  value={lift.reps}
                  onChange={(e) =>
                    setLifts((arr) =>
                      arr.map((l, idx) => (idx === i ? { ...l, reps: e.target.value } : l))
                    )
                  }
                />
              </Field>
            </div>
          ))}
        </section>
      )}

      {step === 3 && (
        <section className="space-y-4">
          <p className="text-sm text-base-content/70">
            Uncheck any exercise you want excluded from your plan.
          </p>
          <div className="space-y-3 max-h-[28rem] overflow-y-auto pr-1">
            {(
              [
                "lower_push",
                "hinge",
                "upper_push",
                "upper_pull",
                "braced_asym",
                "carry",
                "core",
                "plyo",
                "accessory",
              ] as const
            ).map((pattern) => (
              <div key={pattern}>
                <h4 className="font-medium mb-2">
                  {PATTERN_LABELS[pattern] ?? pattern.replaceAll("_", " ")}
                </h4>
                <div className="flex flex-col gap-1">
                  {EXERCISES.filter((e) => e.pattern === pattern).map((ex) => {
                    const excluded = form.excludedExercises.includes(ex.id);
                    return (
                      <label
                        key={ex.id}
                        className="flex items-center cursor-pointer gap-3 bg-base-200/90 border border-base-300 rounded-box px-3 py-2"
                      >
                        <input
                          type="checkbox"
                          className="checkbox checkbox-primary checkbox-sm"
                          checked={!excluded}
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
                                preferredExercises: f.preferredExercises.filter(
                                  (id) => id !== ex.id
                                ),
                                excludedExercises: [...new Set([...f.excludedExercises, ex.id])],
                              }));
                            }
                          }}
                        />
                        <span className="text-sm">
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
            ))}
          </div>
        </section>
      )}

      {step === 4 && (
        <section className="space-y-4">
          <p className="text-sm text-base-content/70">Your schedule includes a short easy run on day 7. A preferred rest day or unavailable day removes that day’s workout; it will not be moved automatically.</p>
          <Field label="Available training days">
            <div className="flex flex-wrap gap-2">
              {DAYS.map((d, i) => (
                <label
                  key={d}
                  className={`btn btn-sm focus-within:ring-2 focus-within:ring-primary ${
                    form.availableDays.includes(i) ? "btn-primary" : "btn-ghost"
                  }`}
                >
                  <input
                    type="checkbox"
                    className="sr-only"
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
              <input
                className="input w-full"
                type="number"
                value={form.minutesPerDay}
                onChange={(e) => setField("minutesPerDay", e.target.value)}
              />
            </Field>
            <Field label="Preferred rest day">
              <select
                className="select w-full"
                value={form.preferredRestDay}
                onChange={(e) => setField("preferredRestDay", e.target.value)}
              >
                <option value="-1">None — train seven days</option>
                {DAYS.map((d, i) => (
                  <option key={d} value={i}>
                    {d}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Sleep hours">
              <input
                className="input w-full"
                type="number"
                step="0.5"
                value={form.sleepHours}
                onChange={(e) => setField("sleepHours", e.target.value)}
              />
            </Field>
            <Field label="Gym access">
              <input
                type="checkbox"
                className="toggle toggle-primary mt-2"
                checked={form.gymAccess}
                onChange={(e) => setField("gymAccess", e.target.checked)}
              />
            </Field>
          </div>
          <div className="rounded-box border border-base-300 bg-base-200/70 p-4">
            <h3 className="font-semibold">Equipment you can use</h3>
            <p className="mt-1 text-xs text-base-content/60">These selected items are the starting list. Adjust it to match your gym; the plan will only prescribe lifts supported by your selection.</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {EQUIPMENT_CHOICES.map(([id, label]) => (
                <label key={id} className="flex cursor-pointer items-center gap-2 rounded-lg bg-base-100 px-3 py-2 text-sm">
                  <input type="checkbox" className="checkbox checkbox-primary checkbox-sm" checked={form.equipment.includes(id)} onChange={(event) => setForm((current) => ({ ...current, equipment: event.target.checked ? [...new Set([...current.equipment, id])] : current.equipment.filter((item) => item !== id) }))} />
                  {label}
                </label>
              ))}
            </div>
          </div>
          <div className="rounded-box border border-base-300 bg-base-200/70 p-4">
            <h3 className="font-semibold">Movements to leave out</h3>
            <p className="mt-1 text-xs text-base-content/60">Only select a restriction when you need the plan to omit that movement. Free-text notes are kept for you and do not change the workout automatically.</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {RESTRICTABLE_PATTERNS.map(({ id, label }) => (
                <label key={id} className="flex cursor-pointer items-center gap-2 rounded-lg bg-base-100 px-3 py-2 text-sm">
                  <input type="checkbox" className="checkbox checkbox-primary checkbox-sm" checked={form.restrictedPatterns.includes(id)} onChange={(event) => setForm((current) => ({ ...current, restrictedPatterns: event.target.checked ? [...new Set([...current.restrictedPatterns, id])] : current.restrictedPatterns.filter((item) => item !== id) }))} />
                  {label}
                </label>
              ))}
            </div>
          </div>
          <Field label="Injury history">
            <textarea
              className="textarea w-full"
              value={form.injuryHistory}
              onChange={(e) => setField("injuryHistory", e.target.value)}
            />
          </Field>
          <Field label="Exercise limitations">
            <textarea
              className="textarea w-full"
              value={form.exerciseLimitations}
              onChange={(e) => setField("exerciseLimitations", e.target.value)}
            />
          </Field>
          <Field label="Recovery notes">
            <textarea
              className="textarea w-full"
              value={form.recoveryNotes}
              onChange={(e) => setField("recoveryNotes", e.target.value)}
            />
          </Field>
          <p className="text-xs text-base-content/60">The plan will use your equipment list, exercise exclusions and movement restrictions. Sleep and free-text recovery notes are saved for reference.</p>
        </section>
      )}

      {step === 5 && (
        <section className="space-y-4">
          <div className="bg-base-200/90 border border-base-300 rounded-box p-4">
            <h3 className="font-semibold text-lg">Generate plan → {raceLabel}</h3>
            <ul className="mt-3 text-sm space-y-1 text-base-content/80">
              <li>
                Threshold:{" "}
                {vvo2Result
                  ? `${formatPace(minPerMileToMinPerKm(vvo2Result.thresholdPaceMinPerMile))}/km`
                  : form.vvo2DistanceKm
                    ? "will calculate on save"
                    : "not set"}
              </li>
              <li>VT1 HR: {form.vt1HeartRate || "—"}</li>
              <li>Weekly distance start: {form.weeklyMileageKm} km</li>
              <li>Preferred lifts: {form.preferredExercises.length}</li>
              <li>Excluded: {form.excludedExercises.length}</li>
            </ul>
            <p className="text-xs mt-3 text-base-content/60">Check your schedule against your recent training, available time, and recovery.</p>
            {hasExistingPlan && <p className="text-xs mt-2 text-warning">Saving updates scheduled workouts while keeping completed, missed and logged workout history.</p>}
          </div>
          <button
            type="button"
            className="btn btn-primary btn-lg w-full"
            disabled={saving}
            onClick={saveAndGenerate}
          >
            {saving ? <span className="loading loading-spinner" /> : "Save assessments & generate plan"}
          </button>
        </section>
      )}

      <div className="flex justify-between mt-8">
        <button
          type="button"
          className="btn btn-ghost"
          disabled={step === 0}
          onClick={() => setStep((s) => s - 1)}
        >
          Back
        </button>
        {step < STEPS.length - 1 && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setStep((s) => s + 1)}
          >
            Continue
          </button>
        )}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block w-full">
      <span className="mb-1 block text-sm opacity-80">{label}</span>
      {children}
    </label>
  );
}

function num(v: string): number | null {
  if (v === "" || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function durationMinutes(value: string): number | null {
  const match = value.trim().match(/^(\d{1,2}):([0-5]\d)$/);
  if (!match) return null;
  const minutes = Number(match[1]) * 60 + Number(match[2]);
  return minutes > 0 ? minutes : null;
}

function inputNumber(value: number | undefined): string {
  return value == null ? "" : String(Math.round(value * 1000) / 1000);
}

function raceTime(minutes: number): string {
  return `${Math.floor(minutes / 60)}:${String(Math.round(minutes % 60)).padStart(2, "0")}`;
}
