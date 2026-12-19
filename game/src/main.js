// Lantern Canyon Courier — 3 missions, 24 rings, 5 pads, 36 hazards, 1 rival,
// 1 storm front, 1 runway. Rings feed the tank and kick you faster; every hit
// leaks fuel and hull, so a sortie is one long decision about speed.

import { MISSIONS, PLANE } from "./missions-config.js";
import { buildCourse, canyonCenter } from "./canyon-world.js";
import { newPlane, stepPlane, ringVerdict, obstacleHit, landingGrade, clamp } from "./flight-physics.js";
import { renderScene } from "./chase-view-render.js";
import { drawHud, drawMenu, drawDebrief, drawHelp, gradeFor } from "./instruments-hud.js";
import { PilotInput } from "./pilot-input.js";
import { CockpitAudio } from "./cockpit-audio.js";

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
document.getElementById("fallback").remove();
const input = new PilotInput(canvas);
const audio = new CockpitAudio();

const state = {
  phase: "menu", time: 0, missionIndex: 0, missions: MISSIONS,
  mission: MISSIONS[0], course: null, plane: null, rival: null,
  score: 0, combo: 0, ringsHit: 0, padsHit: 0, parcelsLeft: 0,
  parcels: [], particles: [], nextRing: null, boosting: false,
  objectiveText: "", objectiveSub: "", banner: "", bannerSub: "", bannerT: 0,
  toast: "", toastT: 0, flash: 0, help: false, result: null,
  best: loadBest(), shot: new URLSearchParams(location.search).get("shot"),
  alarmT: 0, elapsed: 0,
};

function loadBest() {
  try { return JSON.parse(localStorage.getItem("lantern-canyon-best") || "{}"); }
  catch { return {}; }
}
function saveBest() {
  try { localStorage.setItem("lantern-canyon-best", JSON.stringify(state.best)); } catch { /* private mode */ }
}

function startMission(index) {
  state.missionIndex = index;
  state.mission = MISSIONS[index];
  state.course = buildCourse(state.mission, [243, 33, 8][index]);
  state.plane = newPlane(state.mission);
  state.rival = state.mission.rival
    ? { z: 240, x: canyonCenter(240) - 0.3, alt: 0.58, speed: 88 } : null;
  state.score = 0; state.combo = 0; state.ringsHit = 0; state.padsHit = 0;
  state.parcelsLeft = state.mission.pads;
  state.parcels = []; state.particles = []; state.elapsed = 0;
  state.phase = "flying"; state.result = null;
  state.banner = state.mission.name;
  state.bannerSub = state.mission.brief;
  state.bannerT = 3.4;
  updateObjective();
}

function updateObjective() {
  const m = state.mission;
  const next = state.course.rings.find((r) => r.state === "waiting");
  state.nextRing = next || null;
  if (state.plane.z > state.course.runwayZ - 1400) {
    state.objectiveText = "LAND ON RUNWAY 09";
    state.objectiveSub = "slow · centred · gentle sink";
  } else if (m.pads > 0 && state.padsHit < m.needPads) {
    const pad = state.course.pads.find((p) => p.state === "waiting");
    state.objectiveText = `DELIVER ${state.padsHit}/${m.needPads} PARCELS`;
    state.objectiveSub = pad ? `next: ${pad.name} — SPACE to drop` : "rings refill fuel";
  } else {
    state.objectiveText = `THREAD ${state.ringsHit}/${m.needRings} RINGS`;
    state.objectiveSub = "each ring: +fuel +boost · hits leak both";
  }
}

function toast(text) { state.toast = text; state.toastT = 1.6; }

function burst(x, y, color, n = 22) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.28, sp = 40 + Math.random() * 190;
    state.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
      r: 2 + Math.random() * 4, life: 0.9, color,
    });
  }
}

function crossCheck(prevZ) {
  const p = state.plane;
  for (const ring of state.course.rings) {
    if (ring.state !== "waiting" || prevZ >= ring.z || p.z < ring.z) continue;
    const verdict = ringVerdict(p, ring);
    ring.state = verdict;
    if (verdict === "through" || verdict === "bullseye") {
      state.combo++;
      const gain = (verdict === "bullseye" ? 300 : 180) * Math.max(1, state.combo);
      state.score += gain; state.ringsHit++;
      p.fuel = Math.min(100, p.fuel + PLANE.ringFuel + (verdict === "bullseye" ? 4 : 0));
      p.speed += PLANE.ringBoostKnots; state.flash = 0.8;
      toast(verdict === "bullseye" ? `BULLSEYE +${gain} · FUEL UP` : `THROUGH +${gain} · FUEL UP`);
      burst(640, 300, "#ffd76a", 30); audio.ring(verdict === "bullseye");
    } else if (verdict === "near") {
      state.score += 40; toast("SO CLOSE +40");
    } else {
      state.combo = 0; toast("RING MISSED — combo lost");
    }
    updateObjective();
  }
  for (const ob of state.course.obstacles) {
    if (ob.state !== "waiting" || prevZ >= ob.z || p.z < ob.z) continue;
    ob.state = "passed";
    if (obstacleHit(p, ob)) {
      p.hull -= PLANE.hitDamage; p.fuel = Math.max(0, p.fuel - 9);
      p.speed = Math.max(46, p.speed - 26); p.shake = 1.2; state.combo = 0;
      toast(ob.kind === "balloon" ? "BALLOON HIT — fuel leaking!" : "HIT — fuel leaking!");
      burst(640, 430, "#ff8a5c", 34); audio.thud();
    } else if (Math.abs(p.x - ob.x) < 0.42) {
      state.score += 60; toast("THREAD THE NEEDLE +60");
    }
  }
}

function dropParcel() {
  if (state.parcelsLeft <= 0) return;
  const p = state.plane;
  state.parcelsLeft--;
  state.parcels.push({ x: p.x, alt: p.alt - 0.06, z: p.z + 30, vz: p.speed * 0.55, valt: 0, spin: 0 });
  toast(`PARCEL AWAY · ${state.parcelsLeft} left`);
  audio.drop();
}

function stepParcels(dt) {
  for (const parcel of state.parcels) {
    parcel.valt -= dt * 0.55;
    parcel.alt += parcel.valt * dt;
    parcel.z += parcel.vz * dt; parcel.vz *= (1 - dt * 0.35);
    parcel.spin += dt * 1.4;
    if (parcel.alt > 0.02) continue;
    parcel.alt = 0; parcel.landed = true;
    const pad = state.course.pads.find((pd) => pd.state === "waiting"
      && Math.hypot(parcel.x - pd.x, (parcel.z - pd.z) / 320) < pd.radius);
    if (pad) {
      pad.state = "delivered"; state.padsHit++;
      const gain = 420; state.score += gain;
      toast(`DELIVERED TO ${pad.name} +${gain}`);
      burst(640, 520, "#7dffb0", 30); audio.delivered();
    } else {
      toast("PARCEL IN THE RIVER…");
      audio.thud();
    }
    updateObjective();
  }
  state.parcels = state.parcels.filter((p) => !p.landed);
}

function finishSortie(crashed, reason) {
  const p = state.plane, m = state.mission;
  const land = crashed ? 0 : landingGrade(p, state.course);
  const objectiveFrac = m.pads > 0
    ? state.padsHit / m.needPads
    : state.ringsHit / m.needRings;
  const timeBonus = clamp(1 - state.elapsed / (m.parSeconds * 1.8), 0, 0.5);
  const frac = clamp(objectiveFrac * 0.5 + land * 0.3
    + (Math.max(0, p.hull) / 100) * 0.1 + timeBonus * 0.2, 0, 1);
  const won = !crashed && objectiveFrac >= 1;
  if (won) state.score += Math.round(land * 600 + p.fuel * 4 + p.hull * 3);
  const band = gradeFor(crashed ? Math.min(frac, 0.3) : frac);
  state.result = {
    won, grade: band.grade, note: crashed ? reason : band.note,
    title: crashed ? "DOWN IN THE CANYON" : won ? "SORTIE COMPLETE" : "HOME, BUT SHORT",
    lines: [
      `Score            ${state.score}`,
      `Rings threaded   ${state.ringsHit} / ${m.rings}`,
      m.pads ? `Parcels landed   ${state.padsHit} / ${m.pads}` : `Best combo       ×${Math.max(1, state.combo)}`,
      `Fuel remaining   ${Math.round(p.fuel)}%`,
      `Hull remaining   ${Math.max(0, Math.round(p.hull))}%`,
      crashed ? `Landing          —` : `Landing quality  ${Math.round(land * 100)}%`,
    ],
  };
  if (!state.best[m.id] || state.score > state.best[m.id]) {
    state.best[m.id] = state.score; saveBest();
  }
  state.phase = "debrief";
  state.bannerT = 0; state.toastT = 0;
  if (won) audio.fanfare(); else audio.thud();
}

function stepFlying(dt) {
  const p = state.plane;
  state.elapsed += dt;
  input.dropArmed = state.parcelsLeft > 0;
  if (input.wasPressed("Space") && state.parcelsLeft > 0) dropParcel();
  const intent = input.intent(p);
  state.boosting = intent.boost && p.fuel > 0;
  const prevZ = p.z;
  const event = stepPlane(p, intent, dt, state.mission, state.time);
  if (event === "scrape") { toast("WALL SCRAPE — fuel leaking!"); burst(640, 460, "#ffb347", 20); audio.thud(); }
  crossCheck(prevZ);
  stepParcels(dt);
  if (state.rival) {
    const r = state.rival;
    r.speed = 86 + Math.sin(state.time * 0.35) * 9 + (r.z < p.z ? 7 : -4);
    r.z += r.speed * 0.62 * dt;
    r.x = canyonCenter(r.z) + Math.sin(r.z * 0.0021) * 0.42;
    r.alt = 0.52 + Math.sin(r.z * 0.0017) * 0.16;
  }
  if (p.fuel < 22 && p.fuel > 0) {
    state.alarmT -= dt;
    if (state.alarmT <= 0) { audio.alarm(); state.alarmT = 1.1; }
  }
  if (p.hull <= 0) return finishSortie(true, "The hull gave up over the market.");
  if (p.alt <= 0.02 && p.z < state.course.runwayZ) {
    return finishSortie(true, p.fuel <= 0 ? "Glided into the rooftops, tank dry." : "Clipped the market rooftops.");
  }
  if (p.z >= state.course.courseEnd) return finishSortie(false);
  updateObjective();
}

function handleKeys() {
  if (input.wasPressed("KeyM")) { audio.muted = !audio.muted; toast(audio.muted ? "MUTED" : "SOUND ON"); }
  if (input.wasPressed("KeyH")) state.help = !state.help;
  for (let i = 0; i < 3; i++) {
    if (input.wasPressed(`Digit${i + 1}`)) {
      if (state.phase === "menu") state.missionIndex = i;
      else startMission(i);
    }
  }
  if (state.phase === "menu" && (input.wasPressed("Enter") || input.wasPressed("Space"))) {
    audio.ensure(); startMission(state.missionIndex);
  } else if (state.phase === "flying" && input.wasPressed("KeyP")) {
    state.phase = "paused";
  } else if (state.phase === "paused" && (input.wasPressed("KeyP") || input.wasPressed("Enter"))) {
    state.phase = "flying";
  } else if (state.phase === "debrief" && input.wasPressed("Enter")) {
    startMission((state.missionIndex + 1) % 3);
  }
  if ((state.phase === "flying" || state.phase === "paused" || state.phase === "debrief")
    && input.wasPressed("KeyR")) startMission(state.missionIndex);
  if (input.keys.size > 0) audio.ensure();
}

// Screenshot staging: real renders of the game, posed at its best moments.
function stageShot(name) {
  if (name === "cover") {
    startMission(0);
    const ring = state.course.rings[3];
    Object.assign(state.plane, {
      z: ring.z - 580, x: ring.x - 0.06, alt: ring.alt - 0.04,
      speed: 118, throttle: 0.78, fuel: 58, hull: 92, roll: 0.20, pitch: 0.10, heading: 48,
    });
    state.course.rings.forEach((r, i) => { if (i < 3) r.state = i === 2 ? "bullseye" : "through"; });
    state.ringsHit = 3; state.combo = 3; state.score = 1640;
    state.rival.z = ring.z + 1150; state.rival.x = ring.x - 0.72; state.rival.alt = ring.alt + 0.16;
    state.bannerT = 0;
  } else if (name === "delivery") {
    startMission(1);
    const pad = state.course.pads[3];
    Object.assign(state.plane, {
      z: pad.z - 780, x: pad.x + 0.05, alt: 0.44, speed: 84,
      throttle: 0.5, fuel: 64, hull: 100, roll: -0.14, pitch: -0.08, heading: 36,
    });
    state.course.pads[0].state = "delivered"; state.course.pads[1].state = "delivered";
    state.course.pads[2].state = "delivered";
    state.padsHit = 3; state.parcelsLeft = 1;
    state.parcels = [{ x: pad.x, alt: 0.26, z: pad.z - 330, vz: 30, valt: -0.2, spin: 0.4 }];
    state.score = 1640; state.bannerT = 0; toast("PARCEL AWAY");
  } else if (name === "storm") {
    startMission(2);
    Object.assign(state.plane, {
      z: state.course.runwayZ - 1150, x: canyonCenter(state.course.runwayZ) + 0.10,
      alt: 0.31, speed: 96, throttle: 0.55, fuel: 34, hull: 71,
      roll: -0.32, pitch: -0.12, heading: 58, gust: -0.5,
    });
    state.course.rings.forEach((r, i) => { if (i < 8) r.state = "through"; });
    state.ringsHit = 8; state.combo = 3; state.score = 2890; state.bannerT = 0;
    state.rival.z = state.plane.z - 260; state.rival.x = state.plane.x - 0.5; state.rival.alt = 0.4;
    toast("RUNWAY 09 IN SIGHT");
  } else if (name === "landed") {
    startMission(0);
    Object.assign(state.plane, {
      z: state.course.runwayZ + 180, x: canyonCenter(state.course.runwayZ),
      alt: 0.10, speed: 72, throttle: 0.2, fuel: 41, hull: 88, roll: 0.03, pitch: 0.04, heading: 42,
    });
    state.ringsHit = 8; state.combo = 5; state.score = 4120; state.elapsed = 74;
    state.rival.z = state.plane.z - 420;
    finishSortie(false);
  }
  updateObjective();
}

startMission(0);
state.phase = "menu";
if (state.shot) stageShot(state.shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.time += dt;
  handleKeys();
  if (state.phase === "menu") {
    // Attract mode: the courier cruises the canyon behind the title.
    const p = state.plane;
    p.z = (state.time * 55) % 2600;
    p.x = canyonCenter(p.z) + Math.sin(state.time * 0.6) * 0.25;
    p.alt = 0.54 + Math.sin(state.time * 0.8) * 0.07;
    p.roll = Math.sin(state.time * 0.6) * 0.3;
    p.propAngle += dt * 40; p.speed = 104; p.heading = 42;
    if (state.rival) {
      state.rival.z = p.z + 780;
      state.rival.x = canyonCenter(state.rival.z) - 0.45;
      state.rival.alt = 0.62;
    }
  } else if (state.phase === "flying" && !state.shot) {
    stepFlying(dt);
  } else if (state.shot && state.phase === "flying") {
    state.plane.propAngle += dt * 42;
  }
  state.bannerT = Math.max(0, state.bannerT - dt);
  state.toastT = Math.max(0, state.toastT - dt);
  state.flash = Math.max(0, state.flash - dt * 2.2);
  for (const pt of state.particles) {
    pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 260 * dt; pt.life -= dt;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);
  audio.update(state.plane, state.phase === "flying");

  renderScene(ctx, state);
  if (state.phase === "menu") drawMenu(ctx, state);
  else {
    drawHud(ctx, state);
    if (state.phase === "paused") {
      ctx.fillStyle = "rgba(10,13,36,0.55)"; ctx.fillRect(0, 0, 1280, 720);
      ctx.fillStyle = "#ffe9c4"; ctx.textAlign = "center";
      ctx.font = "900 64px Trebuchet MS, sans-serif";
      ctx.fillText("PAUSED", 640, 350);
      ctx.font = "600 24px Trebuchet MS, sans-serif";
      ctx.fillText("P or ENTER to keep flying", 640, 396);
    }
    if (state.phase === "debrief") drawDebrief(ctx, state);
  }
  if (state.help) drawHelp(ctx);
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
