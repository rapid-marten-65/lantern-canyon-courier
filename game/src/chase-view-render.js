// Chase view over a lantern-lit canyon at dusk: sky, mesas, strata walls,
// the night market glowing on the floor, rings and hazards in true perspective,
// and the courier plane big in frame with its prop, crate and nav lights.

import { VIEW } from "./missions-config.js";
import { canyonCenter, canyonHalfWidth, marketLights, stars } from "./canyon-world.js";

const STARS = stars();
const W = VIEW.width, H = VIEW.height;

export function project(state, x, alt, z) {
  const d = z - state.plane.z;
  const s = 900 / (Math.max(-120, d) + 190);
  const camX = state.plane.x * 0.52, camAlt = state.plane.alt;
  return {
    x: W / 2 + (x - camX) * s * 430 - state.plane.roll * 26,
    y: H * VIEW.horizon + (camAlt - alt) * s * 430 + state.plane.pitch * 30,
    s, d,
  };
}

export function renderScene(ctx, state) {
  const { plane, time } = state;
  ctx.save();
  if (plane.shake > 0) {
    ctx.translate((Math.random() - 0.5) * plane.shake * 14, (Math.random() - 0.5) * plane.shake * 10);
  }
  drawSky(ctx, state);
  drawMesas(ctx, state);
  drawCanyon(ctx, state);
  drawRunway(ctx, state);
  drawObjects(ctx, state);
  drawParcels(ctx, state);
  if (state.rival) drawRival(ctx, state);
  drawParticles(ctx, state);
  drawCourierPlane(ctx, state);
  if (state.mission.storm > 0.4) drawRain(ctx, state);
  if (state.flash > 0) { ctx.fillStyle = `rgba(255,214,140,${state.flash * 0.35})`; ctx.fillRect(0, 0, W, H); }
  if (plane.hull < 38) {
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.34, W / 2, H / 2, H * 0.78);
    g.addColorStop(0, "rgba(120,10,10,0)"); g.addColorStop(1, "rgba(120,10,10,0.42)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
  void time;
}

function drawSky(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, H * 0.62);
  if (state.mission.storm > 0.4) { g.addColorStop(0, "#101736"); g.addColorStop(0.7, "#33406e"); g.addColorStop(1, "#7a6a8a"); }
  else { g.addColorStop(0, "#131a45"); g.addColorStop(0.55, "#3d3a78"); g.addColorStop(0.85, "#b45a6d"); g.addColorStop(1, "#f2a65a"); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (const star of STARS) {
    ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(state.time * 1.3 + star.tw));
    ctx.fillStyle = "#fff3d6";
    ctx.beginPath(); ctx.arc(star.x * W, star.y * H, star.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Moon with a halo, high right.
  const mx = W * 0.82, my = H * 0.14;
  const halo = ctx.createRadialGradient(mx, my, 8, mx, my, 90);
  halo.addColorStop(0, "rgba(255,240,200,0.5)"); halo.addColorStop(1, "rgba(255,240,200,0)");
  ctx.fillStyle = halo; ctx.fillRect(mx - 95, my - 95, 190, 190);
  ctx.fillStyle = "#ffefc4"; ctx.beginPath(); ctx.arc(mx, my, 27, 0, 6.29); ctx.fill();
  ctx.fillStyle = "rgba(210,180,130,0.5)";
  ctx.beginPath(); ctx.arc(mx - 9, my - 5, 6, 0, 6.29); ctx.arc(mx + 11, my + 9, 4.5, 0, 6.29); ctx.fill();
}

function drawMesas(ctx, state) {
  const horizon = H * VIEW.horizon + state.plane.pitch * 30;
  const layers = [
    { col: "#4a3a6e", amp: 66, off: state.plane.z * 0.012 },
    { col: "#3a2c58", amp: 92, off: state.plane.z * 0.03 },
  ];
  for (const layer of layers) {
    ctx.fillStyle = layer.col;
    ctx.beginPath(); ctx.moveTo(0, horizon + 4);
    for (let x = 0; x <= W; x += 64) {
      const n = Math.sin((x + layer.off) * 0.011) * 0.6 + Math.sin((x + layer.off) * 0.004 + 2) * 0.4;
      ctx.lineTo(x, horizon - 14 - Math.abs(n) * layer.amp);
      ctx.lineTo(x + 32, horizon - 10 - Math.abs(n) * layer.amp * 0.92);
    }
    ctx.lineTo(W, horizon + 4); ctx.closePath(); ctx.fill();
  }
}

function stripDistances() {
  const ds = [];
  let d = 2700;
  while (d > 0) { ds.push(d); d -= Math.max(26, d * 0.16); }
  ds.push(0);
  return ds;
}
const STRIPS = stripDistances();

function quad(ctx, a, b, c, e, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
  ctx.lineTo(c.x, c.y); ctx.lineTo(e.x, e.y); ctx.closePath(); ctx.fill();
}

function drawCanyon(ctx, state) {
  const plane = state.plane;
  for (let i = 0; i < STRIPS.length - 1; i++) {
    const dFar = STRIPS[i], dNear = STRIPS[i + 1];
    const zFar = plane.z + dFar, zNear = plane.z + dNear;
    const cF = canyonCenter(zFar), cN = canyonCenter(zNear);
    const hF = canyonHalfWidth(zFar), hN = canyonHalfWidth(zNear);
    const band = Math.floor(zFar / 190) % 2;
    // Floor: market ground, alternating warm bands.
    quad(ctx,
      project(state, cF - hF, 0, zFar), project(state, cF + hF, 0, zFar),
      project(state, cN + hN, 0, zNear), project(state, cN - hN, 0, zNear),
      band ? "#5b3a4a" : "#66404c");
    // River ribbon down the middle, catching the lantern light.
    const rF = cF + Math.sin(zFar * 0.0016) * 0.22, rN = cN + Math.sin(zNear * 0.0016) * 0.22;
    quad(ctx,
      project(state, rF - 0.085, 0.005, zFar), project(state, rF + 0.085, 0.005, zFar),
      project(state, rN + 0.085, 0.005, zNear), project(state, rN - 0.085, 0.005, zNear),
      band ? "#2a6274" : "#316e80");
    // Strata walls, three ledges each side.
    for (const side of [-1, 1]) {
      const cols = side < 0 ? ["#7a4453", "#8a4f52", "#9c5a54"] : ["#6e3f52", "#7f4852", "#92534f"];
      for (let ledge = 0; ledge < 3; ledge++) {
        const a0 = ledge * 0.38, a1 = a0 + 0.40;
        const w0 = hF + ledge * 0.30, w1 = hN + ledge * 0.30;
        quad(ctx,
          project(state, cF + side * w0, a0, zFar), project(state, cF + side * (w0 + 0.32), a1, zFar),
          project(state, cN + side * (w1 + 0.32), a1, zNear), project(state, cN + side * w1, a0, zNear),
          cols[ledge]);
        // Lit ledge edge: strata lines give the walls their height.
        const eF = project(state, cF + side * (w0 + 0.32), a1, zFar);
        const eN = project(state, cN + side * (w1 + 0.32), a1, zNear);
        ctx.strokeStyle = "rgba(255,190,140,0.28)"; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(eF.x, eF.y); ctx.lineTo(eN.x, eN.y); ctx.stroke();
      }
    }
    // Cross-streets on the market floor, one per strip band.
    if (band === 0 && dFar < 2200) {
      const sF = project(state, cF - hF, 0.008, zFar);
      const sR = project(state, cF + hF, 0.008, zFar);
      ctx.strokeStyle = "rgba(255,210,160,0.20)"; ctx.lineWidth = Math.max(1, sF.s * 2.4);
      ctx.beginPath(); ctx.moveTo(sF.x, sF.y); ctx.lineTo(sR.x, sR.y); ctx.stroke();
    }
    drawMarketStrip(ctx, state, zFar, dFar);
  }
}

function drawMarketStrip(ctx, state, z, d) {
  if (d > 2400) return;
  const idx = Math.floor(z / 190);
  const centre = canyonCenter(z), half = canyonHalfWidth(z);
  for (const light of marketLights(idx)) {
    const x = centre + light.u * half * 0.92;
    if (Math.abs(x - centre) < 0.18) continue; // keep the river clear
    const p = project(state, x, 0.012, z - light.v * 150);
    const r = Math.min(5, Math.max(0.8, light.size * p.s * 2.2));
    // Stall roof under each lantern so the market reads as a town, not dots.
    if (d < 1500 && light.warm > 0.55) {
      const rw = r * 5.2;
      ctx.fillStyle = light.warm > 0.8 ? "rgba(150,80,80,0.85)" : "rgba(110,70,90,0.85)";
      ctx.beginPath();
      ctx.moveTo(p.x - rw, p.y + r); ctx.lineTo(p.x, p.y - r * 1.6);
      ctx.lineTo(p.x + rw, p.y + r); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = light.warm > 0.35 ? "rgba(255,190,90,0.95)" : "rgba(255,120,110,0.95)";
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.29); ctx.fill();
    if (d > 260 && d < 900) {
      ctx.fillStyle = "rgba(255,180,90,0.13)";
      ctx.beginPath(); ctx.arc(p.x, p.y, r * 3.0, 0, 6.29); ctx.fill();
    }
  }
}

function drawRunway(ctx, state) {
  const { course, plane } = state;
  if (course.runwayZ - plane.z > 2700 || plane.z > course.courseEnd + 200) return;
  const c = canyonCenter(course.runwayZ);
  const a = project(state, c - 0.34, 0.01, course.runwayZ);
  const b = project(state, c + 0.34, 0.01, course.runwayZ);
  const e = project(state, c + 0.34, 0.01, course.courseEnd);
  const f = project(state, c - 0.34, 0.01, course.courseEnd);
  quad(ctx, a, b, e, f, "#2c2f45");
  // Centreline dashes and edge lights marching to the threshold.
  for (let i = 0; i < 9; i++) {
    const z0 = course.runwayZ + i * 46, z1 = z0 + 24;
    quad(ctx, project(state, c - 0.035, 0.015, z0), project(state, c + 0.035, 0.015, z0),
      project(state, c + 0.035, 0.015, z1), project(state, c - 0.035, 0.015, z1), "#ffe9c4");
    for (const side of [-1, 1]) {
      const p = project(state, c + side * 0.38, 0.03, z0);
      ctx.fillStyle = "#ffd76a";
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1.4, p.s * 3.2), 0, 6.29); ctx.fill();
    }
  }
  const t = project(state, c, 0.02, course.runwayZ + 30);
  ctx.fillStyle = "rgba(255,233,196,0.9)";
  ctx.font = `700 ${Math.max(10, t.s * 30)}px Trebuchet MS, sans-serif`;
  ctx.textAlign = "center"; ctx.fillText("09", t.x, t.y);
}

function drawObjects(ctx, state) {
  const objs = state.course.all
    .filter((o) => o.z - state.plane.z > -60 && o.z - state.plane.z < 2700)
    .sort((a, b) => b.z - a.z);
  for (const ob of objs) {
    const d = ob.z - state.plane.z;
    ctx.globalAlpha = d < 420 ? Math.max(0, (d - 110) / 310) : 1; // passed objects sweep by, not block
    if (ob.kind === "ring") drawRing(ctx, state, ob);
    else if (ob.kind === "pad") drawPad(ctx, state, ob);
    else if (ob.kind === "balloon") drawBalloon(ctx, state, ob);
    else if (ob.kind === "spire") drawSpire(ctx, state, ob);
    else drawTower(ctx, state, ob);
  }
  ctx.globalAlpha = 1;
}

function drawRing(ctx, state, ring) {
  const p = project(state, ring.x, ring.alt, ring.z);
  const r = ring.radius * p.s * 430;
  const next = state.nextRing === ring;
  const done = ring.state === "through" || ring.state === "bullseye";
  const missed = ring.state === "missed";
  ctx.save(); ctx.translate(p.x, p.y);
  ctx.globalAlpha = missed ? 0.25 : 1;
  ctx.strokeStyle = done ? "#7dffb0" : next ? "#ffd76a" : "rgba(255,190,110,0.75)";
  ctx.lineWidth = Math.max(2, r * 0.075);
  ctx.shadowColor = done ? "#7dffb0" : "#ffb347";
  ctx.shadowBlur = next ? 26 : 12;
  ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.96, 0, 0, 6.29); ctx.stroke();
  ctx.shadowBlur = 0;
  // Lanterns strung around the hoop.
  const lanterns = 10;
  for (let i = 0; i < lanterns; i++) {
    const a = (i / lanterns) * 6.283 + state.time * 0.4 + ring.spin;
    const lx = Math.cos(a) * r, ly = Math.sin(a) * r * 0.96;
    ctx.fillStyle = i % 2 ? "#ff8a5c" : "#ffd76a";
    ctx.beginPath(); ctx.arc(lx, ly, Math.max(1.6, r * 0.045), 0, 6.29); ctx.fill();
  }
  if (next && r > 40 && r < 185 && p.y - r > 96) {
    ctx.fillStyle = "rgba(255,233,196,0.95)";
    ctx.font = `700 ${Math.min(30, r * 0.30)}px Trebuchet MS, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText("+FUEL", 0, -r + 36);
  }
  ctx.restore();
}

function drawPad(ctx, state, pad) {
  const p = project(state, pad.x, 0.01, pad.z);
  const r = pad.radius * p.s * 430;
  const done = pad.state === "delivered";
  ctx.save(); ctx.translate(p.x, p.y);
  ctx.fillStyle = done ? "rgba(90,220,150,0.5)" : "rgba(255,180,80,0.42)";
  ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.30, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = done ? "#7dffb0" : "#ffd76a"; ctx.lineWidth = Math.max(2, r * 0.05);
  ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.30, 0, 0, 6.29); ctx.stroke();
  // Light beam so the drop target reads from altitude.
  const beam = ctx.createLinearGradient(0, 0, 0, -r * 2.6);
  beam.addColorStop(0, done ? "rgba(125,255,176,0.35)" : "rgba(255,200,100,0.38)");
  beam.addColorStop(1, "rgba(255,200,100,0)");
  ctx.fillStyle = beam;
  ctx.beginPath(); ctx.moveTo(-r * 0.5, 0); ctx.lineTo(r * 0.5, 0);
  ctx.lineTo(r * 0.16, -r * 2.6); ctx.lineTo(-r * 0.16, -r * 2.6); ctx.closePath(); ctx.fill();
  if (r > 30) {
    ctx.fillStyle = "#ffe9c4"; ctx.textAlign = "center";
    ctx.font = `700 ${Math.min(24, r * 0.34)}px Trebuchet MS, sans-serif`;
    ctx.fillText(done ? "✓ " + pad.name : pad.name, 0, -r * 0.34 - 8);
  }
  ctx.restore();
}

function drawBalloon(ctx, state, ob) {
  const sway = Math.sin(state.time * 1.1 + ob.sway) * 0.03;
  const p = project(state, ob.x + sway, ob.alt, ob.z);
  const r = ob.radius * p.s * 430;
  ctx.save(); ctx.translate(p.x, p.y);
  const g = ctx.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.2, 0, 0, r * 1.15);
  g.addColorStop(0, "#ffb37a"); g.addColorStop(0.6, "#e85d75"); g.addColorStop(1, "#a83a5c");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(0, 0, r * 0.82, r, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "rgba(255,220,180,0.55)"; ctx.lineWidth = Math.max(1, r * 0.04);
  for (const f of [-0.45, 0, 0.45]) {
    ctx.beginPath(); ctx.ellipse(f * r * 0.5, 0, r * 0.34, r * 0.98, 0, 0, 6.29); ctx.stroke();
  }
  ctx.strokeStyle = "#5a3a3a";
  ctx.beginPath(); ctx.moveTo(-r * 0.3, r * 0.85); ctx.lineTo(-r * 0.22, r * 1.3);
  ctx.moveTo(r * 0.3, r * 0.85); ctx.lineTo(r * 0.22, r * 1.3); ctx.stroke();
  ctx.fillStyle = "#7a4a2e"; ctx.fillRect(-r * 0.30, r * 1.28, r * 0.60, r * 0.42);
  ctx.fillStyle = "#ffd76a";
  ctx.beginPath(); ctx.arc(0, r * 1.05, Math.max(1.5, r * 0.09), 0, 6.29); ctx.fill();
  ctx.restore();
}

function drawSpire(ctx, state, ob) {
  const base = project(state, ob.x, 0, ob.z);
  const tip = project(state, ob.x, ob.height, ob.z);
  const w = ob.radius * base.s * 430;
  ctx.fillStyle = "#5e3548";
  ctx.beginPath();
  ctx.moveTo(base.x - w, base.y); ctx.lineTo(tip.x - w * 0.12, tip.y);
  ctx.lineTo(tip.x + w * 0.30, tip.y + (base.y - tip.y) * 0.22);
  ctx.lineTo(base.x + w * 0.85, base.y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#7a4453";
  ctx.beginPath();
  ctx.moveTo(base.x - w * 0.2, base.y); ctx.lineTo(tip.x - w * 0.12, tip.y);
  ctx.lineTo(tip.x + w * 0.30, tip.y + (base.y - tip.y) * 0.22);
  ctx.lineTo(base.x + w * 0.4, base.y); ctx.closePath(); ctx.fill();
  // Warning lantern on the tip.
  ctx.fillStyle = Math.sin(state.time * 4 + ob.sway) > 0 ? "#ff5c5c" : "#8a2c2c";
  ctx.beginPath(); ctx.arc(tip.x, tip.y - 4, Math.max(2, w * 0.09), 0, 6.29); ctx.fill();
}

function drawTower(ctx, state, ob) {
  const base = project(state, ob.x, 0, ob.z);
  const top = project(state, ob.x, ob.height, ob.z);
  const w = ob.radius * base.s * 430;
  ctx.strokeStyle = "#4a2f3e"; ctx.lineWidth = Math.max(2, w * 0.10);
  ctx.beginPath();
  ctx.moveTo(base.x - w * 0.8, base.y); ctx.lineTo(top.x - w * 0.3, top.y);
  ctx.moveTo(base.x + w * 0.8, base.y); ctx.lineTo(top.x + w * 0.3, top.y);
  ctx.moveTo(base.x - w * 0.62, base.y - (base.y - top.y) * 0.4);
  ctx.lineTo(base.x + w * 0.62, base.y - (base.y - top.y) * 0.4);
  ctx.stroke();
  ctx.fillStyle = "#8a5a3a";
  ctx.fillRect(top.x - w * 0.62, top.y - w * 0.55, w * 1.24, w * 0.62);
  ctx.fillStyle = "#ffd76a";
  ctx.fillRect(top.x - w * 0.4, top.y - w * 0.42, w * 0.8, w * 0.34);
  ctx.fillStyle = "#5e3548";
  ctx.beginPath(); ctx.moveTo(top.x - w * 0.78, top.y - w * 0.55);
  ctx.lineTo(top.x, top.y - w * 1.05); ctx.lineTo(top.x + w * 0.78, top.y - w * 0.55);
  ctx.closePath(); ctx.fill();
}

function drawParcels(ctx, state) {
  for (const parcel of state.parcels) {
    const p = project(state, parcel.x, parcel.alt, parcel.z);
    const s = Math.max(3, p.s * 26);
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(parcel.spin);
    ctx.fillStyle = "#c98a4b"; ctx.fillRect(-s / 2, -s / 2, s, s * 0.8);
    ctx.strokeStyle = "#7a4a2e"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-s / 2, 0); ctx.lineTo(s / 2, 0);
    ctx.moveTo(0, -s / 2); ctx.lineTo(0, s * 0.3); ctx.stroke();
    ctx.restore();
    // Parachute canopy above the crate.
    ctx.fillStyle = "rgba(255,138,92,0.92)";
    ctx.beginPath(); ctx.arc(p.x, p.y - s * 0.9, s * 0.85, Math.PI, 0); ctx.closePath(); ctx.fill();
  }
}

function drawRival(ctx, state) {
  const r = state.rival;
  const p = project(state, r.x, r.alt, r.z);
  if (p.d < -40 || p.d > 2400) return;
  drawPlaneShape(ctx, p.x, p.y, Math.max(0.16, p.s * 0.62), Math.sin(state.time * 1.7) * 0.18,
    { body: "#7a8fd0", wing: "#5a6fb0", accent: "#ffd76a" }, state.time * 40);
  if (p.s > 0.5) {
    ctx.fillStyle = "rgba(220,230,255,0.92)"; ctx.textAlign = "center";
    ctx.font = "700 15px Trebuchet MS, sans-serif";
    ctx.fillText("RIVAL", p.x, p.y - 46 * p.s);
  }
}

function drawParticles(ctx, state) {
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawRain(ctx, state) {
  ctx.strokeStyle = "rgba(190,210,255,0.35)"; ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i < 90; i++) {
    const x = ((i * 173 + state.time * 620) % (W + 120)) - 60;
    const y = ((i * 97 + state.time * 980) % H);
    ctx.moveTo(x, y); ctx.lineTo(x - 9, y + 26);
  }
  ctx.stroke();
}

// The courier: cream fuselage, teal wings, lantern crate slung underneath.
export function drawPlaneShape(ctx, x, y, scale, roll, colors, propAngle, pitch = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(roll); ctx.scale(scale, scale * (1 - Math.abs(pitch) * 0.12));
  // Tailplane nearest the camera, fin standing up off the rear fuselage.
  ctx.fillStyle = colors.wing;
  ctx.beginPath(); ctx.moveTo(-14, 46); ctx.lineTo(-78, 64); ctx.lineTo(-72, 80); ctx.lineTo(-10, 64); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(14, 46); ctx.lineTo(78, 64); ctx.lineTo(72, 80); ctx.lineTo(10, 64); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(60,30,40,0.35)"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = colors.accent;
  ctx.beginPath(); ctx.moveTo(0, 6); ctx.quadraticCurveTo(13, 34, 9, 66);
  ctx.lineTo(-9, 66); ctx.quadraticCurveTo(-13, 34, 0, 6); ctx.closePath(); ctx.fill();
  ctx.stroke();
  // Main wings, swept and thick-chorded, seen from behind and above.
  const wingGrad = ctx.createLinearGradient(-200, 0, 200, 0);
  wingGrad.addColorStop(0, colors.wing); wingGrad.addColorStop(0.5, colors.body); wingGrad.addColorStop(1, colors.wing);
  ctx.fillStyle = wingGrad;
  ctx.beginPath();
  ctx.moveTo(-202, 20); ctx.quadraticCurveTo(-120, -14, -28, -12);
  ctx.lineTo(28, -12); ctx.quadraticCurveTo(120, -14, 202, 20);
  ctx.quadraticCurveTo(126, 38, 32, 34); ctx.lineTo(-32, 34);
  ctx.quadraticCurveTo(-126, 38, -202, 20); ctx.closePath(); ctx.fill();
  // Wing ribs and aileron lines so the wing reads as built, not drawn.
  ctx.strokeStyle = "rgba(30,60,70,0.35)"; ctx.lineWidth = 2;
  for (const fx of [-160, -118, -76, 76, 118, 160]) {
    ctx.beginPath(); ctx.moveTo(fx, -2 + Math.abs(fx) * 0.06);
    ctx.lineTo(fx * 0.96, 30); ctx.stroke();
  }
  ctx.strokeStyle = "rgba(60,30,40,0.35)"; ctx.lineWidth = 2; ctx.stroke();
  for (const side of [-1, 1]) {
    ctx.fillStyle = side < 0 ? "#ff5c5c" : "#5cff8a";
    ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.arc(side * 198, 20, 6, 0, 6.29); ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = colors.accent;
    ctx.beginPath(); ctx.arc(side * 150, 14, 7, 0, 6.29); ctx.fill();
  }
  // Fuselage tapering from engine cowling to tail.
  const bodyGrad = ctx.createLinearGradient(-34, 0, 34, 0);
  bodyGrad.addColorStop(0, colors.wing); bodyGrad.addColorStop(0.5, colors.body); bodyGrad.addColorStop(1, colors.wing);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(0, -56);
  ctx.quadraticCurveTo(34, -48, 33, -6);
  ctx.quadraticCurveTo(30, 34, 13, 64);
  ctx.lineTo(-13, 64);
  ctx.quadraticCurveTo(-30, 34, -33, -6);
  ctx.quadraticCurveTo(-34, -48, 0, -56);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(60,30,40,0.4)"; ctx.lineWidth = 2; ctx.stroke();
  // Cowling stripe and exhaust stubs.
  ctx.fillStyle = colors.accent;
  ctx.beginPath(); ctx.ellipse(0, -44, 29, 12, 0, 0, Math.PI); ctx.fill();
  ctx.fillStyle = "#5a4a42";
  ctx.fillRect(-38, -30, 9, 16); ctx.fillRect(29, -30, 9, 16);
  // Canopy glass with a warm cockpit glow and a pilot silhouette.
  const glass = ctx.createRadialGradient(-8, -26, 4, 0, -14, 32);
  glass.addColorStop(0, "#ffe9b0"); glass.addColorStop(0.55, "#7ac7d9"); glass.addColorStop(1, "#2e5a7a");
  ctx.fillStyle = glass;
  ctx.beginPath(); ctx.ellipse(0, -14, 20, 27, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "rgba(40,50,80,0.55)"; ctx.stroke();
  ctx.fillStyle = "rgba(50,35,55,0.8)";
  ctx.beginPath(); ctx.arc(0, -8, 8, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, 6, 11, 9, 0, 0, 6.29); ctx.fill();
  // Spinner and prop disc, foreshortened as seen from behind.
  ctx.save(); ctx.translate(0, -58);
  ctx.fillStyle = "rgba(240,230,210,0.22)";
  ctx.beginPath(); ctx.ellipse(0, 0, 72, 15, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "rgba(240,230,210,0.4)"; ctx.lineWidth = 2; ctx.stroke();
  const bx = Math.cos(propAngle) * 62, by = Math.sin(propAngle) * 12;
  ctx.strokeStyle = "rgba(90,60,40,0.85)"; ctx.lineWidth = 7; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-bx, -by); ctx.lineTo(bx, by); ctx.stroke();
  ctx.fillStyle = colors.accent;
  ctx.beginPath(); ctx.ellipse(0, 0, 11, 9, 0, 0, 6.29); ctx.fill();
  ctx.restore();
  // Cargo crate slung below, lantern on top.
  ctx.strokeStyle = "rgba(70,45,30,0.85)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-16, 40); ctx.lineTo(-20, 66); ctx.moveTo(16, 40); ctx.lineTo(20, 66); ctx.stroke();
  ctx.fillStyle = "#c98a4b"; ctx.fillRect(-24, 66, 48, 34);
  ctx.strokeStyle = "#7a4a2e"; ctx.lineWidth = 2.4; ctx.strokeRect(-24, 66, 48, 34);
  ctx.beginPath(); ctx.moveTo(-24, 83); ctx.lineTo(24, 83); ctx.moveTo(0, 66); ctx.lineTo(0, 100); ctx.stroke();
  ctx.fillStyle = "#ffd76a"; ctx.shadowColor = "#ffb347"; ctx.shadowBlur = 16;
  ctx.beginPath(); ctx.arc(0, 60, 7, 0, 6.29); ctx.fill(); ctx.shadowBlur = 0;
  ctx.restore();
}

function drawCourierPlane(ctx, state) {
  const plane = state.plane;
  // Ground shadow sells the altitude.
  const shadow = project(state, plane.x + 0.06, 0.01, plane.z + 60);
  ctx.fillStyle = "rgba(20,10,30,0.35)";
  ctx.beginPath();
  ctx.ellipse(shadow.x, Math.min(H - 40, shadow.y), 120 * (1 - plane.alt * 0.4), 18, 0, 0, 6.29);
  ctx.fill();
  const bob = Math.sin(state.time * 2.2) * 4;
  drawPlaneShape(ctx, W / 2, H * 0.66 + bob - plane.pitch * 26, 1.06, plane.roll * 0.82,
    { body: "#f6e3c0", wing: "#2e7f86", accent: "#e85d75" }, plane.propAngle, plane.pitch);
  // Exhaust puffs when boosting.
  if (state.boosting) {
    ctx.fillStyle = "rgba(255,190,110,0.75)";
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(W / 2 + (Math.random() - 0.5) * 36, H * 0.66 + 96 + i * 22, 9 + i * 5, 0, 6.29);
      ctx.fill();
    }
  }
}
