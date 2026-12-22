/** Keep instructions useful for plans saved before the interface was simplified. */
export function trainingCopy(value?: string): string {
  if (!value) return "";
  return value
    .replace(/\(book PDF p\. ?\d+\)/gi, "")
    .replace(/\(PDF pp?\.[^)]+\)/gi, "")
    .replace(/Book movement slots;/gi, "Movement guidance:")
    .replace(/App-scheduled recovery week \(every fourth week; not mandated by the book\)\./gi, "Recovery week: take it easy.")
    .replace(/App-selected two-week taper using the book's deload column\./gi, "Taper week: prioritize recovery.")
    .replace(/The book's full standard week assumes prior running tolerance; its timed workouts may exceed your recent weekly mileage\./gi, "This week may exceed your recent running volume.")
    .replace(/Book level 3 offers several long-run formats; occasional marathon strategy runs may extend up to 3 hours/gi, "Practice hydration and fueling during longer runs")
    .replace(/Book MLSS level 2 example/gi, "Faster intervals")
    .replace(/Book NT example/gi, "Controlled intervals")
    .replace(/Book taper\/deload day 7\./gi, "A day to recover.")
    .replace(/A book workout falls on this day and has been omitted, not rescheduled\. Mark all seven days available and select no regular rest day to follow the standard template\./gi, "This day is unavailable, so its workout was omitted.")
    .split(/(?<=[.!?])\s+/)
    .filter((sentence) => !/\b(book|viada|pdf)\b/i.test(sentence))
    .join(" ")
    .trim();
}

/** Translate workout shorthand in both new and already-saved plans. */
export function friendlyTitle(title: string): string {
  return title
    .replace(/\bME Upper\b/g, "Upper body strength")
    .replace(/\bME Lower\b/g, "Lower body strength")
    .replace(/\bDE Upper\b/g, "Upper body power")
    .replace(/\bDE Lower\b/g, "Lower body power")
    .replace(/Plyometrics \(\d+ drills?\)/g, "Movement drills")
    .replace(/MLSS\+ Intervals \((?:Level |L)\d+\)/g, "Speed intervals")
    .replace(/Near Threshold \((?:Level |L)\d+\)/g, "Tempo intervals")
    .replace(/VT1 Easy \((?:Level |L)\d+\)/g, "Easy run")
    .replace(/Long Run LSD \((?:Level |L)\d+\)/g, "Long run");
}
