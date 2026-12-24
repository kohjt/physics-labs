/* 포사체 운동 실험실 — 발사각·속도별 궤적 (일반물리학: R = v₀²sin2θ/g) */
"use strict";
const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);
if (typeof require !== "undefined" && typeof range === "undefined") Object.assign(globalThis, require("./projectile.js"));

const state = { v0: 20, theta: 45, g: 9.8, showComp: true, time: 0, flying: null, t: 0 };

function cur() {
  return {
    R: range(state.v0, state.theta, state.g),
    H: maxHeight(state.v0, state.theta, state.g),
    T: flightTime(state.v0, state.theta, state.g),
    vc: velocityComponents(state.v0, state.theta),
    Rcomp: range(state.v0, complementaryAngle(state.theta), state.g),
  };
}

function updateLive() {
  const c = cur();
  $("#proj-out").innerHTML = `<span class="badge-on ${Math.abs(state.theta - 45) < 0.6 ? "green" : "blue"}">${Math.abs(state.theta - 45) < 0.6 ? "45° — 최대 도달거리!" : `발사각 ${state.theta}°`}</span><br>
    <div class="data-card blue"><div class="dc-label">도달거리 R</div><div class="dc-value">${c.R.toFixed(2)}</div><div class="dc-unit">m</div></div>
    <div class="data-card orange"><div class="dc-label">최고 높이 H</div><div class="dc-value">${c.H.toFixed(2)}</div><div class="dc-unit">m</div></div>
    <div class="data-card green"><div class="dc-label">비행 시간 T</div><div class="dc-value">${c.T.toFixed(2)}</div><div class="dc-unit">s</div></div><br>
    R = v₀²sin2θ/g = ${state.v0}²·sin${2 * state.theta}°/${state.g} = <b>${c.R.toFixed(2)} m</b><br>
    H = v₀²sin²θ/(2g) = <b>${c.H.toFixed(2)} m</b> · v₀x = ${c.vc.vx.toFixed(2)}, v₀y = ${c.vc.vy.toFixed(2)} m/s<br>
    보각 ${complementaryAngle(state.theta)}°도 같은 거리 <b>${c.Rcomp.toFixed(2)} m</b> — sin2θ가 같기 때문 (단, 높이·시간은 다름)<br>
    <span class="hint">45°일 때 sin2θ = 1로 도달거리 최대. 같은 거리를 내는 두 각도(θ와 90−θ)의 궤적은 모양이 다르다 — 낮고 빠른 궤적 vs 높고 느린 궤적.</span>`;
}

const canvas = typeof document !== "undefined" ? document.getElementById("bench") : null;
let ctx = null;
if (canvas) { try { ctx = canvas.getContext("2d"); } catch (e) { ctx = null; } }
function glowText(t, x, y, o) { o = o || {}; ctx.save(); ctx.font = o.font || "13px 'Malgun Gothic'"; ctx.textAlign = o.align || "left"; ctx.fillStyle = o.color || "#1e293b"; ctx.fillText(t, x, y); ctx.restore(); }

function draw() {
  if (!ctx) return;
  ctx.fillStyle = "#f5f2ea"; ctx.fillRect(0, 0, CW, CH);
  ctx.strokeStyle = "#b0a684"; ctx.lineWidth = 4; ctx.strokeRect(4, 4, CW - 8, CH - 8);
  const c = cur();
  glowText(`포사체 운동 — v₀ ${state.v0} m/s · θ ${state.theta}° · R = ${c.R.toFixed(1)} m`, 24, 40, { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  // 좌표계 설정: 최대 R 기준 스케일
  const maxR = Math.max(range(state.v0, 45, state.g), 1);
  const ox = 80, oy = CH - 70;
  const sx = (CW - 180) / maxR, sy = (CH - 180) / Math.max(maxHeight(state.v0, 90 - 0.1, state.g), 1);
  const px = x => ox + x * sx;
  const py = y => oy - y * sy * 0.85;
  // 바닥
  ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(40, oy); ctx.lineTo(CW - 40, oy); ctx.stroke();
  // 이론 궤적
  const pts = trajectory(state.v0, state.theta, state.g, 80);
  ctx.strokeStyle = "#1d4ed8"; ctx.lineWidth = 2.5;
  ctx.beginPath();
  pts.forEach((p, i) => { i === 0 ? ctx.moveTo(px(p.x), py(p.y)) : ctx.lineTo(px(p.x), py(p.y)); });
  ctx.stroke();
  // 보각 궤적 (점선)
  if (state.showComp) {
    const pts2 = trajectory(state.v0, complementaryAngle(state.theta), state.g, 80);
    ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 1.6; ctx.setLineDash([6, 4]);
    ctx.beginPath();
    pts2.forEach((p, i) => { i === 0 ? ctx.moveTo(px(p.x), py(p.y)) : ctx.lineTo(px(p.x), py(p.y)); });
    ctx.stroke(); ctx.setLineDash([]);
    glowText(`보각 ${complementaryAngle(state.theta)}° (회색 점선)`, 60, 78, { font: "bold 11px 'Malgun Gothic'", color: "#64748b" });
  }
  // 발사대
  const cx = ox, cy = oy;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(-state.theta * Math.PI / 180);
  ctx.fillStyle = "#334155"; ctx.fillRect(-6, -8, 60, 16);
  ctx.restore();
  glowText(`${state.theta}°`, cx + 18, cy + 34, { font: "bold 12px 'Malgun Gothic'", color: "#334155", align: "center" });
  // 공 (애니메이션)
  const tt = state.flying !== null ? state.flying : 0;
  const T = c.T;
  const xf = c.vc.vx * tt, yf = c.vc.vy * tt - 0.5 * state.g * tt * tt;
  if (tt <= T) {
    ctx.fillStyle = "#dc2626";
    ctx.beginPath(); ctx.arc(px(xf), py(Math.max(0, yf)), 7, 0, Math.PI * 2); ctx.fill();
    // 속도 성분 화살표
    ctx.strokeStyle = "#7c2d12"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px(xf), py(yf)); ctx.lineTo(px(xf) + c.vc.vx * 3, py(yf)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px(xf), py(yf)); ctx.lineTo(px(xf), py(yf) - (c.vc.vy - state.g * tt) * 3); ctx.stroke();
  }
  // 주요 지점 라벨
  ctx.fillStyle = "#166534";
  const half = pts[Math.floor(pts.length / 2)];
  ctx.beginPath(); ctx.arc(px(half.x), py(half.y), 4, 0, Math.PI * 2); ctx.fill();
  glowText(`H = ${c.H.toFixed(1)} m`, px(half.x), py(half.y) - 12, { font: "bold 11px 'Malgun Gothic'", color: "#166534", align: "center" });
  ctx.fillStyle = "#1d4ed8";
  ctx.beginPath(); ctx.arc(px(c.R), oy, 5, 0, Math.PI * 2); ctx.fill();
  glowText(`R = ${c.R.toFixed(1)} m`, px(c.R), oy + 24, { font: "bold 12px 'Malgun Gothic'", color: "#1d4ed8", align: "center" });
  // 눈금
  for (let x = 0; x <= maxR; x += Math.ceil(maxR / 8)) {
    ctx.strokeStyle = "rgba(100,116,139,.25)";
    ctx.beginPath(); ctx.moveTo(px(x), oy); ctx.lineTo(px(x), oy - 6); ctx.stroke();
    glowText(x + "", px(x), oy + 16, { font: "9.5px 'Malgun Gothic'", color: "#64748b", align: "center" });
  }
  glowText("거리 x (m)", CW / 2, CH - 18, { font: "bold 11px 'Malgun Gothic'", color: "#475569", align: "center" });
}
function loop() {
  state.time += 0.016;
  const c = cur();
  if (state.flying !== null) {
    state.flying += 0.016 * 2;
    if (state.flying > c.T) state.flying = 0;
  }
  draw();
  requestAnimationFrame(loop);
}
function init() {
  $("#v-slider").addEventListener("input", ev => { state.v0 = parseInt(ev.target.value, 10); $("#v-out").textContent = state.v0 + " m/s"; state.flying = 0; updateLive(); });
  $("#th-slider").addEventListener("input", ev => { state.theta = parseInt(ev.target.value, 10); $("#th-out").textContent = state.theta + "°"; state.flying = 0; updateLive(); });
  $("#fire-btn").addEventListener("click", () => { state.flying = 0; });
  $("#comp-btn").addEventListener("click", () => { state.showComp = !state.showComp; $("#comp-btn").classList.toggle("on", state.showComp); });
  updateLive();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") { document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init(); }
if (typeof module !== "undefined" && module.exports) module.exports = { state, updateLive, draw, cur, range, maxHeight, flightTime, trajectory, complementaryAngle };
