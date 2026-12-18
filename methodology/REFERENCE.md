# Hybrid Training Methodology Reference

**Source:** Alex Viada, *The Ultimate Hybrid Athlete* (Victory Belt, 2025), ISBN 978-1-628605-62-4  
**Extracted for:** Personalized hybrid marathon training app (race: June 6, 2027)  
**Rule:** Do not invent book-specific formulas. Flag gaps explicitly.

---

## Critical gap: FTE

| Field | Value |
|-------|-------|
| Concept | FTE (Full-Time Equivalent) |
| Book reference | **Not defined in this edition** |
| Status | **FLAGGED — missing** |
| Notes | The supplied PDF is *The Ultimate Hybrid Athlete* (2025), not the original *The Hybrid Athlete*. Exhaustive text search found no FTE definition or calculation. Fatigue/load is instead framed via stressors, stimulus, recovery, effective reps, and intensity zones. |
| Application impact | Onboarding includes an informational assessment screen explaining the gap. Training load uses book concepts below (zones, training max, weekly effective volume), not an invented FTE formula. |

---

## 1. Athlete assessment procedures

### 1.1 Training max vs peaked performance
| Field | Detail |
|-------|--------|
| Concept | Training max / everyday potential |
| Book ref | Ch. programming — pre/post/intra-block testing (~PDF pp. 181–182) |
| Inputs | Test performed under normal training conditions (no dedicated peak) |
| Method | Prefer training max or % of practical everyday limit over peaked race/test PRs when prescribing workouts |
| Output | Training targets that reflect typical-day capacity |
| Program effect | All percentages and paces are anchored to training values, not peak-day hero numbers |

### 1.2 VT1 talk test (Zone 2 upper bound)
| Field | Detail |
|-------|--------|
| Concept | VT1 heart rate / pace via talk test |
| Book ref | Part 2 pretesting (~PDF pp. 319–320) |
| Inputs | Modality (run/walk/bike); optional HR monitor |
| Method | Select ~20-word sentence (~9s). Warm up 5–10 min. Start very easy. Recite sentence. Increase by 0.2 mph / ~0:15 min/mile / 15 W every 30s. Stop when sentence becomes difficult without taking a breath. Record last easy pace/speed/watts and HR. |
| Output | `vt1Pace`, `vt1HeartRate` |
| Program effect | Caps Zone 2 / easy / LSD / base work |

### 1.3 vVO2 max pace & threshold pace (running)
| Field | Detail |
|-------|--------|
| Concept | vVO2 max pace and threshold (VT2 proxy) pace |
| Book ref | Part 2 (~PDF pp. 316–317) |
| Inputs | Training age band; distance covered in time trial (miles) |
| Method | Warm-up + strides + short fast reps. Time trial at 9.5→10/10: **12 min** (beginner <2y), **10 min** (intermediate 2–4y), **8 min** (advanced ≥4y). Convert distance→speed: beginner `×5`, intermediate `×6`, advanced `×7.5` → vVO2 mph. Threshold speed = **88%** of vVO2 mph. Pace (min/mile) = `60 / mph`. Fractional minutes → seconds via `frac × 0.6`. Build % chart 75–125% of these speeds for programming. |
| Output | `vvo2PaceMinPerMile`, `thresholdPaceMinPerMile`, pace chart |
| Program effect | Anchors NT, MLSS+, tempo, intervals, marathon-related % paces (100% = threshold) |

### 1.4 FTP (cycling; optional cross-train)
| Field | Detail |
|-------|--------|
| Concept | Functional threshold power |
| Book ref | Part 2 (~PDF pp. 321–324) |
| Inputs | 20-min avg watts **or** ramp peak watts; sex/experience for ramp steps |
| Method | **20-min:** avg watts × **0.95** (or calories_in_20min × **0.79** → watts). Watts→kcal/h × **3.6**. **Ramp simple:** highest completed 1-min stage × **0.78**. **Ramp complex:** avg of last four successful steps × **0.74**. |
| Output | `ftpWatts` |
| Program effect | Bike/cross-train intensity if modality selected |

### 1.5 Strength 1RM / training 1RM protocol
| Field | Detail |
|-------|--------|
| Concept | Predicted true 1RM and training 1RM |
| Book ref | Part 2 (~PDF pp. 325–328) |
| Inputs | Per lift: predicted max guess; top-set weight E and reps F from protocol (or direct weight×reps) |
| Method | Protocol builds to AMAP set at weight E for F reps. **Epley:** `E × (1 + 0.0333 × F)`. **Brzycki:** `E × (36 / (37 − F))` (also stated as `weight / (1.0278 − 0.0278 × reps)`). **True 1RM G** = average of both. **Training 1RM** = `G × 0.96`. |
| Output | `true1RM`, `training1RM` per lift |
| Program effect | Working weights for ME/DE/SKILL/HYP |

### 1.6 Optional race results
| Field | Detail |
|-------|--------|
| Concept | Recent race times as secondary context |
| Book ref | Used as supporting data; primary prescription uses training tests |
| Inputs | 5K / 10K / HM / marathon times if available |
| Method | Stored for UI/context; do not override training-test anchors unless retested |
| Output | Historical paces |
| Program effect | Informational; recalculation prefers formal tests |

---

## 2. Formulas & calculations (deterministic)

### Strength
```
epley1RM(weight, reps)    = weight * (1 + 0.0333 * reps)
brzycki1RM(weight, reps)  = weight * (36 / (37 - reps))
true1RM                   = average(epley, brzycki)
training1RM               = true1RM * 0.96
workingWeight(pct)        = training1RM * pct
```

### Running paces
```
vvo2Mph = distanceMiles * ageFactor   # 5 | 6 | 7.5
thresholdMph = vvo2Mph * 0.88
paceMinPerMile = 60 / mph
```

### FTP
```
ftp20 = avgWatts20 * 0.95
ftpRampSimple = peakCompletedMinuteWatts * 0.78
ftpRampComplex = mean(lastFourSteps) * 0.74
```

### Near-threshold guidance
- Many hybrid threshold sessions: **90–94%** of threshold (sweet-spot / NT)
- Interval structure preference: **~4:1** work:rest; rest **30s–2 min** (cap 2 min even for 8–15 min intervals)
- Intervals >15 min treated as tempo / single efforts

---

## 3. Required onboarding inputs

### Profile
- Age, sex (for FTP ramp steps if used), height, current weight, target weight
- Body composition optional
- Training experience years; running years; strength years; athletic background notes
- Units: kg/lbs, miles/km

### Running assessment
- Weekly mileage, longest recent run, run frequency, available run days
- Recent race times (optional)
- vVO2 time-trial distance + training-age band
- VT1 talk-test pace + HR
- Optional max HR / resting HR for Zone 1 (~60% HRmax upper bound per six-zone table)

### Strength assessment
- Per selected compound: weight × reps (or completed 1RM protocol fields)
- Experience per lift family

### Lifestyle
- Available training days, minutes/day, preferred rest day
- Gym access, equipment list
- Sleep hours, recovery notes, injury/limitations

### Exercise selection
- Preferred/excluded lifts by movement pattern (see §9)

---

## 4. Six-zone endurance system

| Zone | Role | Upper bound (book preference) | Sustainable duration cue |
|------|------|-------------------------------|---------------------------|
| 1 | Non-training / mild | ~60% HRmax / easy breathing | Indefinite walking |
| 2 | Low aerobic / base / VT1 | VT1 / talk test fail | ≥3 hours possible |
| 3 | Sub-threshold / sweet spot | VT2 / LT / OBLA region | Marathon pace → ~45–50 min at top |
| 4 | Threshold → VO2 | vVO2max | ~5K effort → ~2K effort |
| 5 | Anaerobic power | Speed/turnover limited | Mile → ~60s |
| 6 | Sprint | Max sprint speed | Peak power efforts |

**Book ref:** Endurance principles table (~PDF pp. 139–140). Zones are guidelines for stress management, not hard physiological walls.

**Lab note:** Measured VT2 can be ~5–10% faster than true MLSS; train with practical threshold from the 88% vVO2 method unless lab-tested.

---

## 5. Strength intensity prescriptions

| Abbrev | Intent | Reps | Load | Notes |
|--------|--------|------|------|-------|
| ME | Maximum effort | 1–5 | 90–100% training 1RM | Peak force; no RIR target |
| DE | Dynamic effort | 2–4 | 70–80% | Max bar speed |
| SKILL | Technique | 3–5 | 75–85% | Controlled ecc, fast conc |
| HYP | Hypertrophy | 6–12 | load for 0–2 RIR | Controlled tempo |
| PLYO | Plyometrics | drill-based | bodyweight/+ | Quality over fatigue; ≤3–4 drills/day |

**Book ref:** Movement key (~PDF pp. 333–334, 331).

**Volume landmarks (~PDF p. 130):** ~8–12 hard sets/muscle/week solid; ~18–20 borders overreach. Effective stimulating reps ~**32–48**/muscle/week recommended; ~**70–80** upper.

**Progression:** “Circle of reps/maxes”; raise calculated 1RM ~**1–2%/3 weeks** when consistently succeeding (~notes in Hypertrophy+5K program). Deload if ME underperforms 2 weeks running.

---

## 6. Hybrid scheduling principles

From hybrid rules / periodization chapters:
- Manage fatigue; minimum effective dose; keystone sessions first
- Concurrent progress preferred; maintain full spectrum when deprioritizing a sport
- Vary structure while keeping stimulus (interval lengths, rep ranges)
- Avoid classic overreach→deload that sacrifices one modality
- Session order matters; core after main work, before isolation
- Rest day not always mandatory; microcycle need not be identical weekly
- Pivot programs for race specificity; book recommends ~1 month on “The Runner” before race-specific block when targeting a race
- Strength before hard running when both on same day if lower-body heavy (interference awareness)
- Polarized/pyramidal both OK if athlete-aware; hybrid often uses carefully calibrated subthreshold (pyramidal-friendly)

---

## 7. Running workout families (program building blocks)

Paces as **% of threshold** unless noted (100% = threshold). **Book ref:** Running workouts (~PDF pp. 351+).

| Code | Purpose | Typical intensity |
|------|---------|-------------------|
| VT1 | Easy / base | ≤ VT1 / Zone 2 |
| LSD | Long slow distance | Zone 2, extended |
| NT | Near threshold | ~90–94% threshold |
| MLSS+ | Slightly over MLSS/threshold work | short intervals above threshold |
| Sprint/power | Neuromuscular | > vVO2, RPE-based |
| Race tempo | Event-specific | marathon / 5K etc. |

Level 1–3 in templates scale volume/density, not a separate formula.

---

## 8. Marathon-oriented periodization (application layer)

Book does not print a single “marathon-only” week-by-week from Dec 2026→Jun 2027. Application composes book templates:

1. **Foundation** — Hypertrophy+endurance hybrid pattern: ME/DE strength + VT1/LSD + limited NT  
2. **Build** — Increase run volume; NT/MLSS+ emphasis; maintain strength with DE/SKILL bias on heavy legs weeks  
3. **Specific / pivot** — “The Runner”-style emphasis + marathon-pace / long-run specificity  
4. **Taper** — Book taper/deload columns: cut volume, keep some intensity, protect freshness  

Race date fixed: **2027-06-06**. Plan generates day-by-day from onboarding completion date through race.

---

## 9. Exercise database (movement key categories)

Organize by pattern (book Movement Key):
- **Lower push:** squat, front squat, leg press, belt squat, split squat, lunge variants  
- **Hinge / lower pull:** deadlift, RDL, good morning, hip hinge variants  
- **Upper push:** bench, OH press, incline, dip  
- **Upper pull:** row, pull-up, pulldown  
- **Braced / asymmetrical:** single-leg press, split squat, landmine  
- **Carry/drag/pick:** farmer’s, sled, sandbag, yoke  
- **Core / focused accessories**  
- **Plyos:** A/B skips, bounds, pogos, skater hops, ladder (footspeed)

Athlete selects preferred + excluded; generator only schedules allowed exercises.

---

## 10. Recovery & fatigue management

- Fatigue masks fitness; taper/deload before peaks  
- Wearables imperfect for strength stress — don’t blindly cut productive hybrid work  
- Signs of overreach → reduce volume / insert deload rather than adding intensity  
- Hydration/nutrition tables exist (peri-workout carb/protein per kg/h) — optional logging, not core prescription engine  
- Sleep and lifestyle collected in onboarding as soft constraints (cap high-intensity density if sleep low / injury flags)

---

## 11. Unclear / investigate-before-invent

| Item | Status |
|------|--------|
| FTE | Missing in 2025 book — do not invent |
| Exact ME set count defaults in every template cell | Templates use “1 × ME: …” counts; sets/reps taken from ME/DE/SKILL/HYP guidelines |
| Precise marathon weekly mileage tables | Not a single universal table; progress from current mileage with conservative weekly increases and long-run progression consistent with hybrid recovery limits |
| Exact kg rounding | Application rounds to nearest 2.5 kg / 5 lb |

---

## 12. How results drive the program

1. VT1 → easy/LSD pace & HR cap  
2. Threshold & vVO2 → all % pace workouts  
3. Training 1RMs → every prescribed lift weight  
4. Availability/equipment/exclusions → which days and which exercises  
5. Experience & current mileage → starting volume and phase lengths  
6. Race date → phase boundaries and taper start (~2–3 weeks out)
