// The canyon itself: a deterministic course of bends, lantern rings, rock
// spires, market balloons, watchtowers, delivery pads and one lit runway.
// Same seed, same canyon — screenshots and retries stay honest.

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Canyon centreline: two slow sine bends so the walls visibly swing.
export function canyonCenter(z) {
  return Math.sin(z * 0.00042) * 0.34 + Math.sin(z * 0.00113 + 1.7) * 0.16;
}
export function canyonHalfWidth(z) {
  return 1.05 + Math.sin(z * 0.00071 + 0.6) * 0.18;
}

const OBSTACLE_KINDS = ["spire", "balloon", "tower"];

export function buildCourse(mission, seed = 7) {
  const rng = makeRng(seed * 7919 + mission.course);
  const rings = [], obstacles = [], pads = [];
  for (let i = 0; i < mission.rings; i++) {
    const z = 650 + (mission.course - 1500) * (i / Math.max(1, mission.rings - 1)) + rng() * 160;
    rings.push({
      kind: "ring", z, x: canyonCenter(z) + (rng() - 0.5) * 0.95,
      alt: 0.34 + rng() * 0.42, radius: 0.30, state: "waiting", spin: rng() * 6.28,
    });
  }
  for (let i = 0; i < mission.obstacles; i++) {
    const z = 520 + (mission.course - 1250) * ((i + 0.5) / mission.obstacles) + rng() * 220;
    const kind = OBSTACLE_KINDS[i % OBSTACLE_KINDS.length];
    obstacles.push({
      kind, z, x: canyonCenter(z) + (rng() - 0.5) * 1.35,
      alt: kind === "balloon" ? 0.42 + rng() * 0.34 : 0,
      height: kind === "spire" ? 0.52 + rng() * 0.3 : kind === "tower" ? 0.62 : 0.24,
      radius: kind === "balloon" ? 0.16 : 0.14, state: "waiting", sway: rng() * 6.28,
    });
  }
  for (let i = 0; i < mission.pads; i++) {
    const z = 900 + (mission.course - 1900) * (i / Math.max(1, mission.pads - 1));
    pads.push({
      kind: "pad", z, x: canyonCenter(z) + (rng() - 0.5) * 0.8,
      radius: 0.34, state: "waiting", name: ["Noodle Row", "Lantern Steps", "Tea House Roof", "Fish Market", "Old Bell Yard"][i % 5],
    });
  }
  return {
    mission, rings, obstacles, pads,
    runwayZ: mission.course - 420, courseEnd: mission.course,
    all: [...rings, ...obstacles, ...pads].sort((a, b) => b.z - a.z),
  };
}

// Deterministic market lights for one ground strip: stalls, windows, strings.
export function marketLights(zIndex, count = 9) {
  const rng = makeRng(zIndex * 2654435761);
  const lights = [];
  for (let i = 0; i < count; i++) {
    lights.push({ u: rng() * 2 - 1, v: rng(), warm: rng(), size: 0.6 + rng() * 1.5 });
  }
  return lights;
}

export function stars(count = 130) {
  const rng = makeRng(424242);
  return Array.from({ length: count }, () => ({
    x: rng(), y: rng() * 0.36, r: 0.6 + rng() * 1.6, tw: rng() * 6.28,
  }));
}
