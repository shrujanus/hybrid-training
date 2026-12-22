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
  { id: "back_extension_machine", name: "Machine Back Extension", pattern: "hinge", role: "secondary", purpose: "strength", equipment: ["back_extension_machine"], instructions: "Set the machine to your range, brace your trunk and extend smoothly without hyperextending." },
  { id: "reverse_hyper_machine", name: "Reverse Hyperextension", pattern: "hinge", role: "secondary", purpose: "strength", equipment: ["reverse_hyper_machine"], instructions: "Brace against the pad and move the legs through a controlled, comfortable range." },
  { id: "ghd_back_extension", name: "GHD Back Extension", pattern: "hinge", role: "secondary", purpose: "strength", equipment: ["ghd"], instructions: "Secure the feet, hinge at the hips and return to a neutral spine without swinging." },
  // Upper push
  { id: "bench_press", name: "Bench Press", pattern: "upper_push", role: "primary", purpose: "strength", equipment: ["barbell", "bench"], instructions: "Scapulae set, controlled touch, press to lockout." },
  { id: "ohp", name: "Overhead Press", pattern: "upper_push", role: "primary", purpose: "strength", equipment: ["barbell"], instructions: "Brace glutes, press vertically, head through at top." },
  { id: "incline_press", name: "Incline Press", pattern: "upper_push", role: "secondary", purpose: "hypertrophy", equipment: ["barbell", "dumbbell", "bench"], instructions: "Slight incline; control eccentric." },
  { id: "dip", name: "Dip", pattern: "upper_push", role: "secondary", purpose: "hypertrophy", equipment: ["dip_bars"], instructions: "Slight forward lean for chest; full lockout." },
  { id: "db_press", name: "Dumbbell Bench Press", pattern: "upper_push", role: "secondary", purpose: "hypertrophy", equipment: ["dumbbell", "bench"], instructions: "Wrists stacked; even depth." },
  { id: "machine_chest_press", name: "Machine Chest Press", pattern: "upper_push", role: "secondary", purpose: "power", equipment: ["chest_press_machine"], instructions: "Set the seat, keep your back supported and press with control." },
  { id: "smith_bench_press", name: "Smith Machine Bench Press", pattern: "upper_push", role: "secondary", purpose: "power", equipment: ["smith_machine", "bench"], instructions: "Set the safeties, keep your upper back supported and press smoothly." },
  { id: "cable_triceps_pushdown", name: "Cable Triceps Pushdown", pattern: "upper_push", role: "accessory", purpose: "hypertrophy", equipment: ["cable"], instructions: "Keep elbows near your sides and extend the arms without swinging." },
  { id: "lateral_raise", name: "Dumbbell Lateral Raise", pattern: "upper_push", role: "accessory", purpose: "hypertrophy", equipment: ["dumbbell"], instructions: "Raise the arms smoothly to a comfortable height without shrugging or swinging." },
  // Upper pull
  { id: "pullup", name: "Pull-Up", pattern: "upper_pull", role: "primary", purpose: "strength", equipment: ["pullup_bar"], instructions: "Full hang to chin over bar; control down." },
  { id: "barb_row", name: "Barbell Row", pattern: "upper_pull", role: "primary", purpose: "strength", equipment: ["barbell"], instructions: "Hinge position, pull to torso, avoid yanking low back." },
  { id: "lat_pulldown", name: "Lat Pulldown", pattern: "upper_pull", role: "secondary", purpose: "hypertrophy", equipment: ["cable"], instructions: "Pull elbows down; avoid excessive lean." },
  { id: "seated_row", name: "Seated Row", pattern: "upper_pull", role: "secondary", purpose: "hypertrophy", equipment: ["cable", "machine"], instructions: "Neutral spine; squeeze scapulae." },
  { id: "chinup", name: "Chin-Up", pattern: "upper_pull", role: "secondary", purpose: "strength", equipment: ["pullup_bar"], instructions: "Supinated grip; same full ROM standard." },
  { id: "chest_supported_row", name: "Chest-Supported Dumbbell Row", pattern: "upper_pull", role: "secondary", purpose: "strength", equipment: ["dumbbell", "bench"], instructions: "Support your chest on an incline bench and row without lifting your torso." },
  { id: "cable_rear_delt_fly", name: "Cable Rear-Delt Fly", pattern: "upper_pull", role: "accessory", purpose: "hypertrophy", equipment: ["cable"], instructions: "With light resistance, sweep the arms outward without shrugging or twisting." },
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

export const EQUIPMENT_CHOICES = [
  ["barbell", "Barbell and plates"], ["rack", "Squat rack"], ["bench", "Bench"],
  ["dumbbell", "Dumbbells"], ["kettlebell", "Kettlebell"], ["trap_bar", "Trap bar"],
  ["pullup_bar", "Pull-up bar"], ["cable", "Cable station"], ["dip_bars", "Dip bars"],
  ["lat_pulldown_machine", "Lat pulldown machine"], ["seated_row_machine", "Seated row machine"],
  ["chest_press_machine", "Chest press machine"], ["smith_machine", "Smith machine"],
  ["leg_press_machine", "Leg press"], ["leg_curl_machine", "Leg curl machine"],
  ["leg_extension_machine", "Leg extension machine"], ["back_extension_machine", "Back extension machine"],
  ["reverse_hyper_machine", "Reverse hyper machine"], ["ghd", "GHD"],
] as const;

// Each inner list is a complete equipment option; alternatives are separated.
const EQUIPMENT_REQUIREMENTS: Record<string, string[][]> = {
  back_squat: [["barbell", "rack"]], front_squat: [["barbell", "rack"]],
  conventional_dl: [["barbell"]], trap_bar_dl: [["trap_bar"]],
  rdl: [["barbell"], ["dumbbell"]], good_morning: [["barbell", "rack"]],
  hip_thrust: [["barbell", "bench"]], goblet_squat: [["dumbbell"], ["kettlebell"]],
  split_squat: [["bench"]], walking_lunge: [[]],
  leg_press: [["leg_press_machine"]], leg_curl: [["leg_curl_machine"]],
  leg_extension: [["leg_extension_machine"]], calf_raise: [[]],
  bench_press: [["barbell", "bench", "rack"]], ohp: [["barbell", "rack"]],
  incline_press: [["barbell", "bench", "rack"], ["dumbbell", "bench"]],
  db_press: [["dumbbell", "bench"]], dip: [["dip_bars"]],
  pullup: [["pullup_bar"]], chinup: [["pullup_bar"]], barb_row: [["barbell"]],
  lat_pulldown: [["cable"], ["lat_pulldown_machine"]], seated_row: [["cable"], ["seated_row_machine"]], face_pull: [["cable"]],
  back_extension_machine: [["back_extension_machine"]], reverse_hyper_machine: [["reverse_hyper_machine"]],
  ghd_back_extension: [["ghd"]], machine_chest_press: [["chest_press_machine"]],
  smith_bench_press: [["smith_machine", "bench"]], cable_triceps_pushdown: [["cable"]],
  lateral_raise: [["dumbbell"]], chest_supported_row: [["dumbbell", "bench"]],
  cable_rear_delt_fly: [["cable"]], pogo_hops: [[]], ab_skips: [[]],
  skater_hops: [[]], single_leg_hop: [[]], box_inout: [["plyo_box"]],
  ladder_footspeed: [["agility_ladder"]], dead_bug: [[]], side_plank: [[]],
  hanging_knee_raise: [["pullup_bar"]], ab_wheel: [["ab_wheel"]],
  farmers_carry: [["dumbbell"], ["farmer_handles"]], sled_push: [["sled"]],
  sled_pull: [["sled"]], sandbag_carry: [["sandbag"]], belt_squat: [["belt_squat"]],
};

export function hasExerciseEquipment(id: string, equipment: readonly string[]): boolean {
  const options = EQUIPMENT_REQUIREMENTS[id];
  return Boolean(options?.some((option) => option.every((item) => equipment.includes(item))));
}

export function isBodyweightAssessment(id: string): boolean {
  return ["pullup", "chinup", "dip", "ghd_back_extension"].includes(id);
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
