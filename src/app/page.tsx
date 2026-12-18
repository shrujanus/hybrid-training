import Link from "next/link";
import { DemoSeedButton } from "@/components/DemoSeedButton";

export default function HomePage() {
  return (
    <div className="hero min-h-screen">
      <div className="hero-content text-center max-w-2xl flex-col gap-8">
        <div>
          <p className="text-sm uppercase tracking-[0.2em] text-base-content/60 mb-3">June 6, 2027</p>
          <h1 className="display text-5xl md:text-6xl font-bold leading-tight">
            Hybrid<span className="text-primary">Marathon</span>
          </h1>
          <p className="mt-4 text-base-content/70 text-lg">
            Personalized strength + endurance programming from Viada&apos;s hybrid methodology —
            assessments, calculated loads, and a day-by-day plan to the start line.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 justify-center">
          <Link href="/onboarding" className="btn btn-primary btn-lg">
            Start onboarding
          </Link>
          <DemoSeedButton className="btn btn-secondary btn-lg" />
          <Link href="/dashboard" className="btn btn-outline btn-lg">
            Open dashboard
          </Link>
        </div>
        <p className="text-xs text-base-content/50 max-w-md">
          Use <strong>Load demo data</strong> to fill the dashboard with a fake athlete, lifts, plan, and
          workout history — then explore UI without completing onboarding.
        </p>
      </div>
    </div>
  );
}
