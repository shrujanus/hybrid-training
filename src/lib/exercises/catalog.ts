/**
 * Exercise catalog organized by Movement Key patterns (Viada 2025 Part 2).
 * Summarized options — not verbatim book lists.
 */

export type MovementPattern =
  | "lower_push"
  | "hinge"
  | "upper_push"
  | "upper_pull"
  | "braced_asym"
  | "carry"
  | "core"
  | "plyo"
  | "accessory";

export type ExerciseRole = "primary" | "secondary" | "accessory" | "plyo";

export interface ExerciseDef {
  id: string;
  name: string;
  pattern: MovementPattern;
  role: ExerciseRole;
  purpose: "strength" | "hypertrophy" | "power" | "conditioning" | "skill";
  equipment: string[];
  instructions: string;
}

export const EXERCISES: ExerciseDef[] = [
  // Lower push
  { id: "back_squat", name: "Back Squat", pattern: "lower_push", role: "primary", purpose: "strength", equipment: ["barbell", "rack"], instructions: "Brace trunk, sit between hips, drive up with even foot pressure." },
  { id: "front_squat", name: "Front Squat", pattern: "lower_push", role: "primary", purpose: "strength", equipment: ["barbell", "rack"], instructions: "Elbows high, torso upright, full depth you can control." },
  { id: "leg_press", name: "Leg Press", pattern: "lower_push", role: "secondary", purpose: "hypertrophy", equipment: ["machine"], instructions: "Controlled range; avoid locking out harshly." },
  { id: "belt_squat", name: "Belt Squat", pattern: "lower_push", role: "secondary", purpose: "hypertrophy", equipment: ["belt_squat"], instructions: "Load via belt; keep torso tall." },
  { id: "goblet_squat", name: "Goblet Squat", pattern: "lower_push", role: "secondary", purpose: "skill", equipment: ["dumbbell", "kettlebell"], instructions: "Hold weight at chest; sit deep with knees tracking toes." },
  { id: "split_squat", name: "Rear-Foot Elevated Split Squat", pattern: "braced_asym", role: "secondary", purpose: "hypertrophy", equipment: ["dumbbell", "bench"], instructions: "Back foot elevated; front knee tracks; vertical shin bias." },
  { id: "walking_lunge", name: "Walking Lunge", pattern: "braced_asym", role: "accessory", purpose: "conditioning", equipment: ["dumbbell"], instructions: "Long controlled steps; torso tall." },
  // Hinge
  { id: "conventional_dl", name: "Conventional Deadlift", pattern: "hinge", role: "primary", purpose: "strength", equipment: ["barbell"], instructions: "Hips hinge, bar close, lockout without hyperextension." },
  { id: "rdl", name: "Romanian Deadlift", pattern: "hinge", role: "secondary", purpose: "hypertrophy", equipment: ["barbell", "dumbbell"], instructions: "Soft knees, push hips back, feel hamstrings." },
  { id: "trap_bar_dl", name: "Trap Bar Deadlift", pattern: "hinge", role: "primary", purpose: "strength", equipment: ["trap_bar"], instructions: "Neutral handles; drive floor away." },
  { id: "good_morning", name: "Good Morning", pattern: "hinge", role: "secondary", purpose: "strength", equipment: ["barbell"], instructions: "Light-moderate load; hinge with braced spine." },
  { id: "hip_thrust", name: "Hip Thrust", pattern: "hinge", role: "secondary", purpose: "hypertrophy", equipment: ["barbell", "bench"], instructions: "Chin tucked, full hip lockout, pause." },
  // Upper push
  { id: "bench_press", name: "Bench Press", pattern: "upper_push", role: "primary", purpose: "strength", equipment: ["barbell", "bench"], instructions: "Scapulae set, controlled touch, press to lockout." },
  { id: "ohp", name: "Overhead Press", pattern: "upper_push", role: "primary", purpose: "strength", equipment: ["barbell"], instructions: "Brace glutes, press vertically, head through at top." },
  { id: "incline_press", name: "Incline Press", pattern: "upper_push", role: "secondary", purpose: "hypertrophy", equipment: ["barbell", "dumbbell", "bench"], instructions: "Slight incline; control eccentric." },
  { id: "dip", name: "Dip", pattern: "upper_push", role: "secondary", purpose: "hypertrophy", equipment: ["dip_bars"], instructions: "Slight forward lean for chest; full lockout." },
  { id: "db_press", name: "Dumbbell Bench Press", pattern: "upper_push", role: "secondary", purpose: "hypertrophy", equipment: ["dumbbell", "bench"], instructions: "Wrists stacked; even depth." },
  // Upper pull
  { id: "pullup", name: "Pull-Up", pattern: "upper_pull", role: "primary", purpose: "strength", equipment: ["pullup_bar"], instructions: "Full hang to chin over bar; control down." },
  { id: "barb_row", name: "Barbell Row", pattern: "upper_pull", role: "primary", purpose: "strength", equipment: ["barbell"], instructions: "Hinge position, pull to torso, avoid yanking low back." },
  { id: "lat_pulldown", name: "Lat Pulldown", pattern: "upper_pull", role: "secondary", purpose: "hypertrophy", equipment: ["cable"], instructions: "Pull elbows down; avoid excessive lean." },
  { id: "seated_row", name: "Seated Row", pattern: "upper_pull", role: "secondary", purpose: "hypertrophy", equipment: ["cable", "machine"], instructions: "Neutral spine; squeeze scapulae." },
  { id: "chinup", name: "Chin-Up", pattern: "upper_pull", role: "secondary", purpose: "strength", equipment: ["pullup_bar"], instructions: "Supinated grip; same full ROM standard." },
  // Carry
  { id: "farmers_carry", name: "Farmer's Carry", pattern: "carry", role: "accessory", purpose: "conditioning", equipment: ["dumbbell", "farmer_handles"], instructions: "Tall posture, packed shoulders, steady steps." },
  { id: "sled_push", name: "Sled Push", pattern: "carry", role: "accessory", purpose: "conditioning", equipment: ["sled"], instructions: "Forward lean, short powerful steps." },
  { id: "sled_pull", name: "Sled Pull", pattern: "carry", role: "accessory", purpose: "conditioning", equipment: ["sled"], instructions: "Stay low; long pulls or marches." },
  { id: "sandbag_carry", name: "Sandbag Carry", pattern: "carry", role: "accessory", purpose: "conditioning", equipment: ["sandbag"], instructions: "Hug or shoulder bag; brace hard." },
  // Core
  { id: "ab_wheel", name: "Ab Wheel Rollout", pattern: "core", role: "accessory", purpose: "strength", equipment: ["ab_wheel"], instructions: "Posterior tilt; only range you control." },
  { id: "dead_bug", name: "Dead Bug", pattern: "core", role: "accessory", purpose: "skill", equipment: ["bodyweight"], instructions: "Low back pressed down; slow opposite limbs." },
  { id: "side_plank", name: "Side Plank", pattern: "core", role: "accessory", purpose: "strength", equipment: ["bodyweight"], instructions: "Hips stacked; breathe steadily." },
  { id: "hanging_knee_raise", name: "Hanging Knee Raise", pattern: "core", role: "accessory", purpose: "hypertrophy", equipment: ["pullup_bar"], instructions: "Avoid swinging; curl pelvis." },
  // Plyo
  { id: "ab_skips", name: "A/B Skips", pattern: "plyo", role: "plyo", purpose: "skill", equipment: ["bodyweight"], instructions: "Rhythm and posture; quality over speed." },
  { id: "pogo_hops", name: "Pogo Hops", pattern: "plyo", role: "plyo", purpose: "power", equipment: ["bodyweight"], instructions: "Stiff ankles; quick ground contact." },
  { id: "skater_hops", name: "Skater Hops", pattern: "plyo", role: "plyo", purpose: "power", equipment: ["bodyweight"], instructions: "Soft landings; control center of mass." },
  { id: "box_inout", name: "Box In-Outs", pattern: "plyo", role: "plyo", purpose: "skill", equipment: ["plyo_box"], instructions: "Light contacts; stay balanced." },
  { id: "single_leg_hop", name: "Single-Leg Hops", pattern: "plyo", role: "plyo", purpose: "power", equipment: ["bodyweight"], instructions: "Start in place; progress distance later." },
  { id: "ladder_footspeed", name: "Ladder Footspeed Drills", pattern: "plyo", role: "plyo", purpose: "skill", equipment: ["agility_ladder"], instructions: "Precision placement; not maximal agility." },
  // Accessories
  { id: "leg_curl", name: "Leg Curl", pattern: "accessory", role: "accessory", purpose: "hypertrophy", equipment: ["machine"], instructions: "Full squeeze; controlled eccentric." },
  { id: "leg_extension", name: "Leg Extension", pattern: "accessory", role: "accessory", purpose: "hypertrophy", equipment: ["machine"], instructions: "Smooth lockout; no slamming." },
  { id: "calf_raise", name: "Calf Raise", pattern: "accessory", role: "accessory", purpose: "hypertrophy", equipment: ["machine", "dumbbell"], instructions: "Full stretch and pause at top." },
  { id: "face_pull", name: "Face Pull", pattern: "accessory", role: "accessory", purpose: "hypertrophy", equipment: ["cable"], instructions: "Pull to face; external rotation finish." },
];

export function getExercise(id: string): ExerciseDef | undefined {
  return EXERCISES.find((e) => e.id === id);
}

export function exercisesByPattern(pattern: MovementPattern): ExerciseDef[] {
  return EXERCISES.filter((e) => e.pattern === pattern);
}

export const DEFAULT_PREFERRED = [
  "back_squat",
  "rdl",
  "bench_press",
  "ohp",
  "pullup",
  "barb_row",
  "split_squat",
  "farmers_carry",
  "ab_wheel",
  "pogo_hops",
  "ab_skips",
  "leg_curl",
];
