"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { seedDemoData } from "@/lib/demo/seed";

export function DemoSeedButton({ className = "btn btn-secondary" }: { className?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  function load() {
    if (
      !confirm(
        "Load demo athlete “Alex Demo” with a full plan, lifts, and fake workout history? This replaces any local data in this browser."
      )
    ) {
      return;
    }
    setBusy(true);
    try {
      seedDemoData();
      router.push("/dashboard");
      router.refresh();
      // hard navigation so all pages re-read localStorage
      window.location.href = `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/dashboard/`;
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed to load demo data");
      setBusy(false);
    }
  }

  return (
    <button type="button" className={className} disabled={busy} onClick={load}>
      {busy ? <span className="loading loading-spinner loading-sm" /> : "Load demo data"}
    </button>
  );
}
