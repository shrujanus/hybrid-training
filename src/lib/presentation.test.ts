import { describe, expect, it } from "vitest";
import { trainingCopy } from "./presentation";

describe("saved workout presentation", () => {
  it("keeps recovery guidance while removing old source references", () => {
    const old = "The book's full standard week assumes prior running tolerance; its timed workouts may exceed your recent weekly mileage. If this is a step up, scale in gradually with a coach instead of forcing the full schedule.";
    expect(trainingCopy(old)).toContain("may exceed your recent running volume");
    expect(trainingCopy(old)).toContain("scale in gradually");
    expect(trainingCopy(old)).not.toMatch(/book|pdf|viada/i);
  });
});
