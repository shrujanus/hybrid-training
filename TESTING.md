# Manual test guide — Hybrid Marathon Training

Use this while clicking through the app. Demo data skips onboarding so you can inspect the UI first.

**Dev URL:** http://localhost:3000/

---

## 0. Load demo data (fastest UI check)

**What you’re testing:** Fake athlete + full plan + lift numbers + progress charts.

**Steps:**
1. Open the home page.
2. Click **Load demo data**.
3. Confirm the dialog (it replaces local browser data).
4. You should land on **Dashboard** for athlete **Alex Demo**.

**What you should see:**
- Days-to-marathon countdown (toward June 6, 2027).
- Current phase (e.g. foundation).
- Today’s run and/or strength cards with **real calculated weights** (kg) on strength rows.
- Upcoming list with Done/scheduled badges.

**Then spot-check:** Calendar → Today → Progress → Profile → Plan (see sections below).

---

## 1. Home / landing

**Goal:** Entry points work.

| Step | Action | Expected |
|------|--------|----------|
| 1.1 | Open `/` | Brand **HybridMarathon**, race date eyebrow, three actions |
| 1.2 | **Start onboarding** | Multi-step wizard, step 1 Profile |
| 1.3 | **Load demo data** | Confirm → dashboard filled |
| 1.4 | **Open dashboard** (no data) | Prompt to onboard or load demo |

---

## 2. Onboarding (full real flow)

**Goal:** Book-based inputs → calculated paces/1RMs → generated plan.

### Step A — Profile
1. Enter name, age, height, weight, training years.
2. Choose **kg** or **lbs**.
3. Click **Continue**.

### Step B — Running assessment
1. Set weekly distance in **km** (e.g. `32`) and longest run (e.g. `16`).
2. Pick training age band (**Intermediate** = 10-minute time trial).
3. Enter a fake TT distance, e.g. `2.45` km.
4. Click **Calculate paces**.
5. **Expect:** vVO2 and **Threshold** pace labels in **min/km** (threshold = 88% of vVO2 speed).
6. Enter VT1 talk-test pace as decimal min/km (e.g. `5.9`) and HR (e.g. `148`).
7. Continue.

**How to think about the talk test:** You recite a ~20-word sentence while slowly speeding up; last “easy sentence” pace/HR is VT1 (easy-run ceiling).

### Step C — Strength
1. For Back Squat / Deadlift / Bench / etc., enter a hard set, e.g. squat `225` lbs × `5` reps.
2. Continue (weights are converted to **true 1RM** = avg Epley+Brzycki, then **training 1RM** = 96%).

### Step D — Metrics (FTE)
1. Click **Load FTE status**.
2. **Expect:** Warning that FTE is **not** in the 2025 book (not invented).
3. Optional FTP watts field.
4. Continue.

### Step E — Exercises
1. Uncheck something you can’t do (e.g. Good Morning).
2. Keep squat/bench/rows checked.
3. Continue.

### Step F — Lifestyle
1. Toggle available days; set preferred **rest** day (e.g. Sunday).
2. Set minutes/day ~90, sleep, injuries.
3. Continue.

### Step G — Generate
1. Review summary (threshold should show if you calculated).
2. Click **Save assessments & generate plan**.
3. **Expect:** Redirect to dashboard with today’s workouts.

---

## 3. Dashboard

**Goal:** At-a-glance training day.

| Step | Action | Expected |
|------|--------|----------|
| 3.1 | After demo or onboarding | Countdown, phase, weight, today’s sessions |
| 3.2 | Read a **run** card | Pace, warm-up / main / cooldown |
| 3.3 | Read a **strength** card | Table: exercise, sets, reps, **weight lbs**, rest |
| 3.4 | Tap an upcoming day | Opens `/workout?date=…` detail |
| 3.5 | **Open workout** | Goes to Today logging page |

---

## 4. Today (gym logging)

**Goal:** Phone-at-gym checklist + save actuals.

| Step | Action | Expected |
|------|--------|----------|
| 4.1 | Open **Today** | Same sessions as dashboard |
| 4.2 | Tick strength checkboxes | Boxes toggle completed |
| 4.3 | Enter distance, pace, RPE, notes | Fields accept numbers |
| 4.4 | **Complete workout** | Status → completed; success message |
| 4.5 | Reload page | Status still completed (localStorage) |
| 4.6 | Optional: **Missed** on another day from Plan | Status missed, not auto-shifted |

---

## 5. Calendar

**Goal:** Week/month overview.

| Step | Action | Expected |
|------|--------|----------|
| 5.1 | Open **Calendar** | Month grid with Run/Lift/Rest badges |
| 5.2 | Toggle **Week** | Single-week layout |
| 5.3 | Prev/Next | Dates change |
| 5.4 | Click a day with workouts | Detail page for that date |
| 5.5 | Sundays (demo) | Prefer **Rest** (or mobility if unavailable) |

---

## 6. Plan management

| Step | Action | Expected |
|------|--------|----------|
| 6.1 | Open **Plan** | Next ~4 weeks grouped |
| 6.2 | **Done** / **Missed** | Badge updates |
| 6.3 | **Regenerate** | New plan from assessments (**destructive** — completions reset) |

---

## 7. Progress charts

| Step | Action | Expected |
|------|--------|----------|
| 7.1 | Open **Progress** after demo | Consistency %, mileage bars, pace line |
| 7.2 | Strength table | Training 1RMs for demo lifts |
| 7.3 | Assessment anchors | Threshold / vVO2 / VT1 / FTP shown |

---

## 8. Profile & backup (GitHub Pages model)

| Step | Action | Expected |
|------|--------|----------|
| 8.1 | Open **Profile** (mobile dock includes it) | Alex Demo / your athlete |
| 8.2 | Update weight → Save | Value updates |
| 8.3 | **Download backup** | JSON file downloads |
| 8.4 | **Clear local data** | Confirm → empty profile |
| 8.5 | **Import backup** | Prior data restored |
| 8.6 | FTE alert | Explains missing book definition |

---

## 9. Calculation sanity checks (optional)

With Intermediate band and `2.41` km TT (≈1.5 mi):
- vVO2 mph = `1.5 × 6` = **9.0** → pace ~**4:09**/km  
- Threshold = 88% → **7.92** mph → ~**4:43**/km  

With bench `420 × 6` lbs (≈190 kg book example):
- Training 1RM ≈ **475 lbs** (96% of averaged Epley/Brzycki)

Unit tests: `npm test` (12 tests).

---

## 10. Known limitations (from review)

- Regenerating the plan **resets** day completion links (destructive).
- Calendar day detail does not yet log **that** date’s workout (use Today or Plan Done/Missed).
- “Next ~5 days volume” is a short forward window, not ISO week mileage (Progress chart uses ISO weeks).
