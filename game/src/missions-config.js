// Lantern Canyon Courier: 3 missions, 24 rings, 5 delivery pads, 36 obstacles,
// 1 rival courier, 1 storm front, 1 lit runway. Every number the game balances
// on lives here so a sortie can be retuned without touching the flight model.

export const VIEW = { width: 1280, height: 720, horizon: 0.40 };

export const PLANE = {
  stallKnots: 52, cruiseKnots: 96, maxKnots: 168,
  climbRate: 0.62, bankRate: 1.55, lateralRate: 1.35,
  fuelBurnIdle: 0.40, fuelBurnFull: 1.45, boostBurn: 4.0,
  ringFuel: 7, ringBoostKnots: 26, scrapeDamage: 9, hitDamage: 16,
};

export const MISSIONS = [
  {
    id: "ring-run", name: "Mission 1 · Ring Run", short: "Thread the lantern rings",
    brief: "Thread 8 rings over the night market. Each ring feeds the tank and kicks you faster; rock, balloons and towers take fuel and hull.",
    course: 5200, rings: 8, pads: 0, obstacles: 10, rival: true, storm: 0,
    startFuel: 72, parSeconds: 78, needRings: 6, needPads: 0,
  },
  {
    id: "night-delivery", name: "Mission 2 · Night Delivery", short: "Drop parcels on lit pads",
    brief: "Carry 5 parcels to the lit pads below. Line up, mind your speed, press SPACE to drop. Rings still refill the tank.",
    course: 6200, rings: 7, pads: 5, obstacles: 12, rival: false, storm: 0.25,
    startFuel: 78, parSeconds: 95, needRings: 0, needPads: 4,
  },
  {
    id: "storm-landing", name: "Mission 3 · Storm Landing", short: "Ride the gusts home",
    brief: "A storm front pushes you at the canyon walls. Thread 9 rings, keep the hull together, then grease the lit runway.",
    course: 7000, rings: 9, pads: 0, obstacles: 14, rival: true, storm: 1,
    startFuel: 76, parSeconds: 105, needRings: 7, needPads: 0,
  },
];

export const GRADE_BANDS = [
  { grade: "S", min: 0.92, note: "Greased it. The market cheers." },
  { grade: "A", min: 0.78, note: "Clean sortie, lanterns intact." },
  { grade: "B", min: 0.60, note: "Home safe, a little singed." },
  { grade: "C", min: 0.40, note: "Any landing you walk from…" },
  { grade: "D", min: 0, note: "The canyon keeps the change." },
];

export const CONTROLS = [
  ["← → / A D", "bank and turn"], ["↑ ↓ / W S", "climb / dive"],
  ["SHIFT / CTRL", "throttle up / down"], ["SPACE", "drop parcel · hold for boost"],
  ["Mouse", "steer toward pointer"], ["1 2 3", "pick mission"],
  ["P", "pause"], ["R", "restart sortie"], ["M", "mute"], ["H", "help"],
];
