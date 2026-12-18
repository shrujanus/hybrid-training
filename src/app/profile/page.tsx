"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { formatPaceLabel } from "@/lib/calc/running";
import { getAthlete, getLifts, saveAthlete } from "@/lib/services/athlete";
import { clearAll, exportBackup, importBackup } from "@/lib/storage/store";
import { formatWeight, kgToLbs, lbsToKg } from "@/lib/units";

export default function ProfilePage() {
  const [athlete, setAthlete] = useState<ReturnType<typeof getAthlete>>(null);
  const [lifts, setLifts] = useState<ReturnType<typeof getLifts>>([]);
  const [weight, setWeight] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  function refresh() {
    const a = getAthlete();
    setAthlete(a);
    if (a?.weightKg != null) {
      const unit = a.unitsWeight ?? "lbs";
      setWeight(String(unit === "lbs" ? Math.round(kgToLbs(a.weightKg)) : a.weightKg));
    }
    setLifts(getLifts());
  }

  useEffect(() => {
    refresh();
  }, []);

  function saveWeight() {
    const unit = athlete?.unitsWeight ?? "lbs";
    const n = Number(weight);
    saveAthlete({ weightKg: unit === "lbs" ? lbsToKg(n) : n });
    setMsg("Weight updated");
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
    setMsg("Backup downloaded");
  }

  async function onImportFile(file: File) {
    const text = await file.text();
    importBackup(text);
    setMsg("Backup imported");
    refresh();
  }

  if (!athlete) {
    return (
      <div className="p-6 text-center space-y-3">
        <p>No athlete profile yet.</p>
        <Link href="/onboarding" className="btn btn-primary">
          Start onboarding
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="display text-3xl font-bold">Profile & assessments</h1>
        <Link href="/onboarding" className="btn btn-outline btn-sm">
          Re-run onboarding
        </Link>
      </div>

      {msg && <div className="alert alert-success text-sm">{msg}</div>}

      <div className="bg-base-200 rounded-box p-4 grid grid-cols-2 gap-3 text-sm">
        <Info label="Name" value={athlete.name} />
        <Info label="Age" value={String(athlete.age ?? "—")} />
        <Info label="Height" value={athlete.heightCm ? `${athlete.heightCm} cm` : "—"} />
        <Info label="Sleep" value={athlete.sleepHours ? `${athlete.sleepHours} h` : "—"} />
        <Info
          label="Threshold"
          value={
            athlete.thresholdPaceMinPerMile
              ? formatPaceLabel(athlete.thresholdPaceMinPerMile, athlete.unitsDistance ?? "km")
              : "—"
          }
        />
        <Info
          label="vVO2"
          value={
            athlete.vvo2PaceMinPerMile
              ? formatPaceLabel(athlete.vvo2PaceMinPerMile, athlete.unitsDistance ?? "km")
              : "—"
          }
        />
        <Info
          label="VT1"
          value={
            athlete.vt1PaceMinPerMile
              ? `${formatPaceLabel(athlete.vt1PaceMinPerMile, athlete.unitsDistance ?? "km")} @ ${athlete.vt1HeartRate ?? "—"} bpm`
              : "—"
          }
        />
        <Info label="FTP" value={athlete.ftpWatts ? `${athlete.ftpWatts} W` : "—"} />
        <Info
          label="Weight"
          value={athlete.weightKg != null ? formatWeight(athlete.weightKg, athlete.unitsWeight ?? "lbs") : "—"}
        />
      </div>

      <div className="bg-base-200 rounded-box p-4 space-y-2">
        <h2 className="font-semibold">Update weight ({athlete.unitsWeight ?? "lbs"})</h2>
        <div className="flex gap-2">
          <input className="input input-bordered" type="number" value={weight} onChange={(e) => setWeight(e.target.value)} />
          <button className="btn btn-primary" onClick={saveWeight}>
            Save
          </button>
        </div>
      </div>

      <div className="bg-base-200 rounded-box p-4 space-y-3">
        <h2 className="font-semibold">Backup / restore (for GitHub Pages hosting)</h2>
        <p className="text-sm opacity-70">
          Training data lives in your browser. Download a JSON backup before clearing site data or switching
          devices.
        </p>
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-secondary btn-sm" onClick={downloadBackup}>
            Download backup
          </button>
          <button className="btn btn-outline btn-sm" onClick={() => fileRef.current?.click()}>
            Import backup
          </button>
          <button
            className="btn btn-error btn-outline btn-sm"
            onClick={() => {
              if (confirm("Clear all local training data?")) {
                clearAll();
                setAthlete(null);
                setLifts([]);
                setMsg("Local data cleared");
              }
            }}
          >
            Clear local data
          </button>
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

      <div className="bg-base-200 rounded-box p-4">
        <h2 className="font-semibold mb-2">Lift assessments</h2>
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

      <div className="alert alert-warning text-sm">
        <span>
          <strong>FTE:</strong>{" "}
          {athlete.fteNote ??
            "Not defined in The Ultimate Hybrid Athlete (2025). See methodology/REFERENCE.md."}
        </span>
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="opacity-50 text-xs uppercase">{label}</div>
      <div className="font-medium">{value}</div>
    </div>
  );
}
