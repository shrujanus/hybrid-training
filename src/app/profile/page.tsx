"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { formatPaceLabel } from "@/lib/calc/running";
import { getAthlete, getLifts, logWeight } from "@/lib/services/athlete";
import { clearAll, exportBackup, importBackup } from "@/lib/storage/store";
import { formatWeight, kgToLbs, lbsToKg } from "@/lib/units";

export default function ProfilePage() {
  const [loaded, setLoaded] = useState(false);
  const [athlete, setAthlete] = useState<ReturnType<typeof getAthlete>>(null);
  const [lifts, setLifts] = useState<ReturnType<typeof getLifts>>([]);
  const [weight, setWeight] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; tone: "success" | "error" } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  function refresh() {
    const a = getAthlete();
    setAthlete(a);
    if (a?.weightKg != null) {
      const unit = a.unitsWeight ?? "lbs";
      setWeight(String(unit === "lbs" ? Math.round(kgToLbs(a.weightKg)) : a.weightKg));
    }
    setLifts(getLifts());
    setLoaded(true);
  }

  useEffect(() => {
    refresh();
  }, []);

  function saveWeight() {
    setFeedback(null);
    const unit = athlete?.unitsWeight ?? "lbs";
    const n = Number(weight);
    if (!Number.isFinite(n) || n <= 0) {
      setFeedback({ text: `Enter a valid weight in ${unit}.`, tone: "error" });
      return;
    }
    logWeight(unit === "lbs" ? lbsToKg(n) : n);
    setFeedback({ text: "Weight updated.", tone: "success" });
    refresh();
  }

  function downloadBackup() {
    const blob = new Blob([exportBackup()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hybrid-marathon-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setFeedback({ text: "Backup downloaded.", tone: "success" });
  }

  async function onImportFile(file: File) {
    setFeedback(null);
    try {
      const text = await file.text();
      importBackup(text);
      setFeedback({ text: "Backup imported.", tone: "success" });
      refresh();
    } catch {
      setFeedback({ text: "Invalid backup file. Please select a valid JSON export.", tone: "error" });
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function confirmClearAll() {
    clearAll();
    setAthlete(null);
    setLifts([]);
    setConfirmClear(false);
    setFeedback({ text: "Local data cleared.", tone: "success" });
  }

  if (!loaded) return <div className="p-6 max-w-3xl mx-auto opacity-60">Loading…</div>;

  if (!athlete) {
    return (
      <div className="px-4 py-12 max-w-md mx-auto text-center space-y-4">
        {feedback && (
          <div
            className={`alert text-sm ${
              feedback.tone === "error" ? "alert-error" : "alert-success"
            }`}
          >
            <span>{feedback.text}</span>
          </div>
        )}
        <p className="opacity-70">No athlete profile yet.</p>
        <Link href="/onboarding" className="btn btn-primary">
          Start onboarding
        </Link>
      </div>
    );
  }

  const distUnit = athlete.unitsDistance ?? "km";
  const weightUnit = athlete.unitsWeight ?? "lbs";

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <h1 className="display text-3xl font-bold">Profile &amp; assessments</h1>
        <Link href="/onboarding" className="btn btn-outline btn-sm">
          Re-run onboarding
        </Link>
      </div>

      {feedback && (
        <div
          className={`alert text-sm ${feedback.tone === "error" ? "alert-error" : "alert-success"}`}
        >
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="bg-base-200/90 border border-base-300 rounded-box p-4 grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
        <Info label="Name" value={athlete.name} />
        <Info label="Age" value={String(athlete.age ?? "—")} />
        <Info label="Height" value={athlete.heightCm ? `${athlete.heightCm} cm` : "—"} />
        <Info label="Sleep" value={athlete.sleepHours ? `${athlete.sleepHours} h` : "—"} />
        <Info
          label="Weight"
          value={athlete.weightKg != null ? formatWeight(athlete.weightKg, weightUnit) : "—"}
        />
        <Info label="FTP" value={athlete.ftpWatts ? `${athlete.ftpWatts} W` : "—"} />
        <Info
          label="Threshold"
          value={
            athlete.thresholdPaceMinPerMile
              ? formatPaceLabel(athlete.thresholdPaceMinPerMile, distUnit)
              : "—"
          }
        />
        <Info
          label="vVO2"
          value={
            athlete.vvo2PaceMinPerMile ? formatPaceLabel(athlete.vvo2PaceMinPerMile, distUnit) : "—"
          }
        />
        <Info
          label="VT1"
          value={
            athlete.vt1PaceMinPerMile
              ? `${formatPaceLabel(athlete.vt1PaceMinPerMile, distUnit)} @ ${athlete.vt1HeartRate ?? "—"} bpm`
              : "—"
          }
        />
      </div>

      <div className="bg-base-200/90 border border-base-300 rounded-box p-4 space-y-2">
        <h2 className="font-semibold">Update weight ({weightUnit})</h2>
        <div className="flex gap-2">
          <input
            className="input max-w-xs"
            type="number"
            step="0.5"
            min={1}
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
          />
          <button className="btn btn-primary" onClick={saveWeight}>
            Save
          </button>
        </div>
      </div>

      <div className="bg-base-200/90 border border-base-300 rounded-box p-4 space-y-3">
        <h2 className="font-semibold">Backup &amp; restore</h2>
        <p className="text-sm opacity-70">
          Training data is saved locally in this browser. Export a JSON backup before clearing site
          data or switching devices.
        </p>
        <div className="flex flex-wrap gap-2 items-center">
          <button className="btn btn-secondary btn-sm" onClick={downloadBackup}>
            Download backup
          </button>
          <button className="btn btn-outline btn-sm" onClick={() => fileRef.current?.click()}>
            Import backup
          </button>
          {confirmClear ? (
            <div className="flex items-center gap-2">
              <button className="btn btn-error btn-sm" onClick={confirmClearAll}>
                Confirm clear
              </button>
              <button className="btn btn-ghost btn-sm" onClick={() => setConfirmClear(false)}>
                Cancel
              </button>
            </div>
          ) : (
            <button
              className="btn btn-error btn-outline btn-sm"
              onClick={() => setConfirmClear(true)}
            >
              Clear local data
            </button>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void onImportFile(file);
            }}
          />
        </div>
      </div>

      <div className="bg-base-200/90 border border-base-300 rounded-box p-4">
        <h2 className="font-semibold mb-2">Lift assessments</h2>
        {lifts.length === 0 ? (
          <p className="text-sm opacity-60">No lifts recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="table table-sm">
              <thead>
                <tr>
                  <th>Lift</th>
                  <th>Tested</th>
                  <th>True 1RM</th>
                  <th>Training 1RM</th>
                </tr>
              </thead>
              <tbody>
                {lifts.map((l) => (
                  <tr key={l.exerciseName}>
                    <td>{l.exerciseName}</td>
                    <td>
                      {l.weight} × {l.reps}
                    </td>
                    <td>
                      {l.true1RM.toFixed(1)} {l.unit}
                    </td>
                    <td>
                      {l.training1RM.toFixed(1)} {l.unit}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="opacity-55 text-xs uppercase">{label}</div>
      <div className="font-medium mt-0.5">{value}</div>
    </div>
  );
}
