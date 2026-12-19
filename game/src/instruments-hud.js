// Lit instruments and mission readouts: airspeed, altimeter and compass dials,
// big fuel and hull bars, objective banner, course progress and the debrief.

import { VIEW, CONTROLS, GRADE_BANDS } from "./missions-config.js";

const W = VIEW.width, H = VIEW.height;
const INK = "#ffe9c4", DIM = "rgba(255,233,196,0.72)";

export function drawHud(ctx, state) {
  const p = state.plane;
  panel(ctx, 18, 16, 330, 92);
  ctx.textAlign = "left"; ctx.fillStyle = DIM;
  ctx.font = "700 15px Trebuchet MS, sans-serif";
  ctx.fillText("ALT", 36, 44); ctx.fillText("SPD", 148, 44); ctx.fillText("HDG", 258, 44);
  ctx.fillStyle = INK; ctx.font = "800 34px Trebuchet MS, sans-serif";
  ctx.fillText(`${Math.round(p.alt * 900)}`, 34, 84);
  ctx.fillText(`${Math.round(p.speed)}`, 146, 84);
  ctx.fillText(`${String(Math.round(p.heading)).padStart(3, "0")}°`, 252, 84);
  ctx.font = "600 13px Trebuchet MS, sans-serif"; ctx.fillStyle = DIM;
  ctx.fillText("ft", 118, 84); ctx.fillText("kt", 216, 84);

  // Objective, centre top.
  panel(ctx, W / 2 - 250, 16, 500, 66);
  ctx.textAlign = "center"; ctx.fillStyle = INK;
  ctx.font = "800 22px Trebuchet MS, sans-serif";
  ctx.fillText(state.objectiveText, W / 2, 46);
  ctx.font = "600 15px Trebuchet MS, sans-serif"; ctx.fillStyle = DIM;
  ctx.fillText(state.objectiveSub, W / 2, 70);

  // Score, combo, rival — top right.
  panel(ctx, W - 268, 16, 250, 92);
  ctx.textAlign = "right"; ctx.fillStyle = INK;
  ctx.font = "800 32px Trebuchet MS, sans-serif";
  ctx.fillText(`${state.score}`, W - 38, 54);
  ctx.font = "700 16px Trebuchet MS, sans-serif"; ctx.fillStyle = DIM;
  ctx.fillText(state.combo > 1 ? `COMBO ×${state.combo}` : "SCORE", W - 38, 78);
  if (state.rival) {
    const gap = Math.round(state.rival.z - p.z);
    ctx.fillStyle = gap > 0 ? "#ff9a8a" : "#7dffb0";
    ctx.fillText(gap > 0 ? `RIVAL +${gap}m` : `YOU +${-gap}m`, W - 38, 100);
  }

  drawGauge(ctx, 86, H - 86, 58, p.speed / 180, `${Math.round(p.speed)}`, "KT");
  drawGauge(ctx, 216, H - 86, 58, p.alt, `${Math.round(p.alt * 900)}`, "FT");
  drawCompass(ctx, 346, H - 86, 58, p.heading);

  // Fuel and hull: the two bars the whole sortie turns on.
  bar(ctx, W - 356, H - 128, 320, 34, p.fuel / 100, "FUEL",
    p.fuel < 22 ? "#ff5c5c" : "#ffb347", `${Math.round(p.fuel)}%`);
  bar(ctx, W - 356, H - 82, 320, 26, p.hull / 100, "HULL",
    p.hull < 35 ? "#ff5c5c" : "#5cc8a8", `${Math.max(0, Math.round(p.hull))}%`);
  bar(ctx, W - 356, H - 46, 320, 18, p.throttle, "THR", "#7ac7d9", `${Math.round(p.throttle * 100)}%`);

  drawCourseProgress(ctx, state);
  drawWarnings(ctx, state);
  if (state.banner && state.bannerT > 0) drawBanner(ctx, state);
  if (state.toast && state.toastT > 0) {
    ctx.textAlign = "center"; ctx.fillStyle = INK;
    ctx.font = "800 30px Trebuchet MS, sans-serif";
    ctx.shadowColor = "rgba(0,0,0,0.6)"; ctx.shadowBlur = 8;
    ctx.fillText(state.toast, W / 2, H * 0.30); ctx.shadowBlur = 0;
  }
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = "rgba(13,17,42,0.62)";
  ctx.strokeStyle = "rgba(255,210,150,0.35)"; ctx.lineWidth = 1.4;
  roundRect(ctx, x, y, w, h, 14); ctx.fill(); ctx.stroke();
}
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, label, color, value) {
  ctx.fillStyle = "rgba(13,17,42,0.66)"; roundRect(ctx, x, y, w, h, 9); ctx.fill();
  ctx.fillStyle = color;
  const fw = Math.max(0, Math.min(1, frac)) * (w - 8);
  if (fw > 4) { roundRect(ctx, x + 4, y + 4, fw, h - 8, 6); ctx.fill(); }
  ctx.fillStyle = "#141a3d"; ctx.font = `800 ${h - 12}px Trebuchet MS, sans-serif`;
  ctx.textAlign = "left"; ctx.fillText(label, x + 12, y + h - 9);
  ctx.textAlign = "right"; ctx.fillStyle = INK;
  ctx.fillText(value, x + w - 12, y + h - 9);
}

function drawGauge(ctx, x, y, r, frac, value, unit) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = "rgba(13,17,42,0.78)";
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "rgba(255,210,150,0.6)"; ctx.lineWidth = 2.4; ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.strokeStyle = i > 8 ? "#ff8a7a" : DIM; ctx.lineWidth = i % 5 === 0 ? 3 : 1.6;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (r - 12), Math.sin(a) * (r - 12));
    ctx.lineTo(Math.cos(a) * (r - 5), Math.sin(a) * (r - 5)); ctx.stroke();
  }
  const a = Math.PI * 0.75 + Math.max(0, Math.min(1, frac)) * Math.PI * 1.5;
  ctx.strokeStyle = "#ffb347"; ctx.lineWidth = 4; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(a) * (r - 16), Math.sin(a) * (r - 16)); ctx.stroke();
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(0, 0, 6, 0, 6.29); ctx.fill();
  ctx.textAlign = "center"; ctx.font = "800 19px Trebuchet MS, sans-serif";
  ctx.fillText(value, 0, r - 16);
  ctx.font = "700 11px Trebuchet MS, sans-serif"; ctx.fillStyle = DIM;
  ctx.fillText(unit, 0, -r + 20);
  ctx.restore();
}

function drawCompass(ctx, x, y, r, heading) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = "rgba(13,17,42,0.78)";
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "rgba(255,210,150,0.6)"; ctx.lineWidth = 2.4; ctx.stroke();
  const points = [["N", 0], ["E", 90], ["S", 180], ["W", 270]];
  ctx.textAlign = "center"; ctx.font = "800 17px Trebuchet MS, sans-serif";
  for (const [label, deg] of points) {
    const a = (deg - heading - 90) * Math.PI / 180;
    ctx.fillStyle = label === "N" ? "#ff8a7a" : INK;
    ctx.fillText(label, Math.cos(a) * (r - 18), Math.sin(a) * (r - 18) + 6);
  }
  ctx.fillStyle = "#ffb347";
  ctx.beginPath(); ctx.moveTo(0, -r + 4); ctx.lineTo(-7, -r + 18); ctx.lineTo(7, -r + 18);
  ctx.closePath(); ctx.fill();
  ctx.font = "800 16px Trebuchet MS, sans-serif"; ctx.fillStyle = INK;
  ctx.fillText(`${String(Math.round(heading)).padStart(3, "0")}°`, 0, 6);
  ctx.restore();
}

function drawCourseProgress(ctx, state) {
  const x0 = W / 2 - 260, x1 = W / 2 + 260, y = H - 34;
  ctx.fillStyle = "rgba(13,17,42,0.62)"; roundRect(ctx, x0 - 14, y - 16, x1 - x0 + 28, 34, 12); ctx.fill();
  ctx.strokeStyle = "rgba(255,233,196,0.45)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
  const at = (z) => x0 + (z / state.course.courseEnd) * (x1 - x0);
  for (const ring of state.course.rings) {
    ctx.fillStyle = ring.state === "waiting" ? "#ffd76a" : ring.state === "missed" ? "#6a5a6a" : "#7dffb0";
    ctx.beginPath(); ctx.arc(at(ring.z), y, 5, 0, 6.29); ctx.fill();
  }
  for (const pad of state.course.pads) {
    ctx.fillStyle = pad.state === "delivered" ? "#7dffb0" : "#ff8a5c";
    ctx.fillRect(at(pad.z) - 4, y - 6, 8, 12);
  }
  ctx.fillStyle = INK; ctx.font = "700 13px Trebuchet MS, sans-serif"; ctx.textAlign = "center";
  ctx.fillText("RWY 09", at(state.course.runwayZ), y - 22);
  const px = at(Math.min(state.plane.z, state.course.courseEnd));
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.moveTo(px, y - 11); ctx.lineTo(px - 7, y + 7); ctx.lineTo(px + 7, y + 7);
  ctx.closePath(); ctx.fill();
}

function drawWarnings(ctx, state) {
  const p = state.plane, msgs = [];
  if (p.stalled && state.phase === "flying") msgs.push(["STALL — nose down, add throttle", "#ff8a7a"]);
  if (p.fuel < 22 && p.fuel > 0) msgs.push(["LOW FUEL — thread a ring", "#ffb347"]);
  if (p.fuel <= 0) msgs.push(["TANK DRY — glide to the runway", "#ff8a7a"]);
  if (p.wallWarning) msgs.push(["CANYON WALL", "#ffb347"]);
  if (Math.abs(p.gust || 0) > 0.42) msgs.push([p.gust > 0 ? "GUST →→→" : "←←← GUST", "#a8c8ff"]);
  ctx.textAlign = "center"; ctx.font = "800 24px Trebuchet MS, sans-serif";
  msgs.forEach(([text, color], i) => {
    ctx.fillStyle = color;
    ctx.shadowColor = "rgba(0,0,0,0.65)"; ctx.shadowBlur = 7;
    ctx.fillText(text, W / 2, 128 + i * 30); ctx.shadowBlur = 0;
  });
}

function drawBanner(ctx, state) {
  ctx.save();
  ctx.globalAlpha = Math.min(1, state.bannerT);
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(13,17,42,0.55)";
  roundRect(ctx, W / 2 - 360, H * 0.16, 720, 104, 18); ctx.fill();
  ctx.fillStyle = INK; ctx.font = "800 40px Trebuchet MS, sans-serif";
  ctx.fillText(state.banner, W / 2, H * 0.16 + 48);
  ctx.font = "600 20px Trebuchet MS, sans-serif"; ctx.fillStyle = DIM;
  ctx.fillText(state.bannerSub || "", W / 2, H * 0.16 + 82);
  ctx.restore();
}

export function drawMenu(ctx, state) {
  ctx.fillStyle = "rgba(10,13,36,0.42)"; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd76a"; ctx.font = "800 30px Trebuchet MS, sans-serif";
  ctx.fillText("✦  LANTERN CANYON  ✦", W / 2, 92);
  ctx.fillStyle = INK; ctx.font = "900 76px Trebuchet MS, sans-serif";
  ctx.shadowColor = "rgba(255,150,60,0.55)"; ctx.shadowBlur = 26;
  ctx.fillText("COURIER", W / 2, 164); ctx.shadowBlur = 0;
  ctx.font = "600 23px Trebuchet MS, sans-serif"; ctx.fillStyle = DIM;
  ctx.fillText("Thread the rings for fuel. Dodge the canyon. Land the parcels.", W / 2, 204);
  state.missions.forEach((m, i) => {
    const x = W / 2 - 470 + i * 325, y = 470, sel = i === state.missionIndex;
    ctx.fillStyle = sel ? "rgba(255,183,71,0.92)" : "rgba(13,17,42,0.78)";
    roundRect(ctx, x, y, 295, 128, 16); ctx.fill();
    ctx.strokeStyle = sel ? "#ffe9c4" : "rgba(255,210,150,0.4)"; ctx.lineWidth = sel ? 3 : 1.4; ctx.stroke();
    ctx.fillStyle = sel ? "#2a1a2e" : INK; ctx.textAlign = "left";
    ctx.font = "800 21px Trebuchet MS, sans-serif";
    ctx.fillText(m.name, x + 18, y + 36);
    ctx.font = "600 15px Trebuchet MS, sans-serif";
    wrapText(ctx, m.brief, x + 18, y + 60, 260, 19, 2);
    ctx.font = "800 15px Trebuchet MS, sans-serif";
    ctx.fillText(`press ${i + 1}${state.best[m.id] ? ` · best ${state.best[m.id]}` : ""}`, x + 18, y + 114);
  });
  ctx.textAlign = "center"; ctx.fillStyle = INK;
  ctx.font = "800 28px Trebuchet MS, sans-serif";
  ctx.fillText("ENTER — take off", W / 2, 662);
  ctx.font = "600 17px Trebuchet MS, sans-serif"; ctx.fillStyle = DIM;
  ctx.fillText("←→ bank · ↑↓ climb/dive · SHIFT throttle · SPACE drop/boost · mouse steers · H help", W / 2, 692);
}

export function drawDebrief(ctx, state) {
  const r = state.result;
  ctx.fillStyle = "rgba(10,13,36,0.58)"; ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 330, 84, 660, 528);
  ctx.textAlign = "center";
  ctx.fillStyle = r.won ? "#7dffb0" : "#ff9a8a";
  ctx.font = "900 54px Trebuchet MS, sans-serif";
  ctx.fillText(r.title, W / 2, 172);
  ctx.fillStyle = "#ffd76a"; ctx.font = "900 110px Trebuchet MS, sans-serif";
  ctx.fillText(r.grade, W / 2, 292);
  ctx.fillStyle = DIM; ctx.font = "600 21px Trebuchet MS, sans-serif";
  ctx.fillText(r.note, W / 2, 330);
  ctx.textAlign = "left"; ctx.font = "700 23px Trebuchet MS, sans-serif"; ctx.fillStyle = INK;
  r.lines.forEach((line, i) => ctx.fillText(line, W / 2 - 240, 380 + i * 33));
  ctx.textAlign = "center"; ctx.font = "800 24px Trebuchet MS, sans-serif";
  ctx.fillText("ENTER next mission · R fly it again · 1/2/3 pick", W / 2, 592);
}

export function drawHelp(ctx) {
  ctx.fillStyle = "rgba(10,13,36,0.72)"; ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 300, 120, 600, 470);
  ctx.textAlign = "center"; ctx.fillStyle = INK;
  ctx.font = "900 40px Trebuchet MS, sans-serif";
  ctx.fillText("How to fly", W / 2, 182);
  ctx.font = "600 20px Trebuchet MS, sans-serif"; ctx.fillStyle = DIM;
  ctx.fillText("Rings refill fuel and boost speed. Hits leak both.", W / 2, 218);
  ctx.fillText("Slow down, centre up, sink gently onto runway 09.", W / 2, 248);
  ctx.textAlign = "left"; ctx.font = "700 22px Trebuchet MS, sans-serif";
  CONTROLS.forEach(([key, what], i) => {
    ctx.fillStyle = "#ffd76a"; ctx.fillText(key, W / 2 - 240, 300 + i * 32);
    ctx.fillStyle = INK; ctx.fillText(what, W / 2 - 30, 300 + i * 32);
  });
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(" "); let line = "", lines = 0;
  for (const word of words) {
    const test = line ? line + " " + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight); lines++;
      if (lines >= maxLines) return;
      line = word;
    } else line = test;
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineHeight);
}

export function gradeFor(frac) {
  return GRADE_BANDS.find((b) => frac >= b.min) || GRADE_BANDS[GRADE_BANDS.length - 1];
}
