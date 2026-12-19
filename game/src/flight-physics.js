// Flight model: throttle, pitch, bank, stall, gusts and fuel — the decisions.
// Speed buys climb, bank buys turn, boost buys time and burns the tank dry.

import { PLANE } from "./missions-config.js";
import { canyonCenter, canyonHalfWidth } from "./canyon-world.js";

export function newPlane(mission) {
  return {
    z: 0, x: canyonCenter(0), alt: 0.52, vx: 0, valt: 0,
    speed: 92, throttle: 0.62, pitch: 0, roll: 0, heading: 42,
    fuel: mission.startFuel, hull: 100, boost: 0, stalled: false,
    shake: 0, scrapeCooldown: 0, propAngle: 0,
  };
}

// input: {bank:-1..1, pitch:-1..1, throttleDelta, boost:boolean}
export function stepPlane(p, input, dt, mission, time) {
  const authority = Math.min(1, p.speed / 110); // controls answer at every speed, softer when slow
  p.roll += (input.bank * 0.85 - p.roll) * Math.min(1, dt * 5.2);
  p.pitch += (input.pitch * 0.55 - p.pitch) * Math.min(1, dt * 4.4);
  p.throttle = clamp(p.throttle + input.throttleDelta * dt * 0.55, 0, 1);

  const gust = mission.storm * Math.sin(time * 0.9 + p.z * 0.004) * 0.55
    + mission.storm * Math.sin(time * 2.7) * 0.22;
  p.gust = gust;

  const engine = p.fuel > 0 ? p.throttle : 0;
  const targetSpeed = 34 + engine * 118 - p.pitch * 34 + (input.boost && p.fuel > 0 ? 34 : 0);
  p.speed += (targetSpeed - p.speed) * Math.min(1, dt * (input.boost ? 1.5 : 0.55));
  p.stalled = p.speed < PLANE.stallKnots;

  const lift = (p.speed - PLANE.stallKnots) / 90;
  p.valt += ((p.pitch * PLANE.climbRate * authority + lift * 0.10
    - (p.stalled ? 0.55 : 0) - Math.abs(p.roll) * 0.10) - p.valt) * Math.min(1, dt * 3.2);
  p.alt += p.valt * dt;
  p.vx += ((p.roll * PLANE.lateralRate * authority + gust) - p.vx) * Math.min(1, dt * 3.4);
  p.x += p.vx * dt;
  p.heading = (42 + p.roll * 46 + Math.sin(p.z * 0.00042) * 18 + 360) % 360;
  p.z += (p.speed * 0.62) * dt; // knots -> course metres, tuned for a 80s sortie
  p.propAngle += dt * (14 + p.throttle * 46);

  const burn = PLANE.fuelBurnIdle + engine * (PLANE.fuelBurnFull - PLANE.fuelBurnIdle)
    + (input.boost && p.fuel > 0 ? PLANE.boostBurn : 0);
  p.fuel = Math.max(0, p.fuel - burn * dt);
  p.shake = Math.max(0, p.shake - dt * 2.4);
  p.scrapeCooldown = Math.max(0, p.scrapeCooldown - dt);

  // Canyon walls: scrape, spark, get pushed back into the slot.
  const centre = canyonCenter(p.z), half = canyonHalfWidth(p.z);
  p.wallWarning = Math.abs(p.x - centre) > half - 0.16;
  if (Math.abs(p.x - centre) > half && p.scrapeCooldown <= 0) {
    p.x = centre + Math.sign(p.x - centre) * half;
    p.vx *= -0.35; p.hull -= PLANE.scrapeDamage; p.fuel = Math.max(0, p.fuel - 3);
    p.shake = 1; p.scrapeCooldown = 0.9;
    return "scrape";
  }
  p.alt = clamp(p.alt, -0.05, 1.08);
  return null;
}

export function ringVerdict(plane, ring) {
  const dx = plane.x - ring.x, dy = plane.alt - ring.alt;
  const dist = Math.hypot(dx, dy);
  if (dist <= ring.radius) return dist <= ring.radius * 0.45 ? "bullseye" : "through";
  if (dist <= ring.radius * 1.45) return "near";
  return "missed";
}

export function obstacleHit(plane, ob) {
  const dx = Math.abs(plane.x - ob.x);
  if (ob.kind === "balloon") return Math.hypot(dx, plane.alt - ob.alt) < ob.radius + 0.10;
  return dx < ob.radius + 0.08 && plane.alt < ob.height;
}

export function landingGrade(plane, course) {
  const centreOff = Math.abs(plane.x - canyonCenter(course.runwayZ));
  const sink = Math.abs(plane.valt);
  let score = 1 - centreOff * 0.55 - Math.max(0, plane.alt - 0.16) * 1.5
    - Math.max(0, plane.speed - 108) * 0.006 - sink * 0.35;
  if (plane.alt > 0.42 || plane.speed > 150) score = Math.min(score, 0.25);
  return clamp(score, 0, 1);
}

export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
