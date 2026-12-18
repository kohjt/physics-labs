/* 원운동 실험실 — 회전 낫 + 산포 + 구심력 그래프 */
"use strict";

const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);

if (typeof require !== "undefined" && typeof centripetal === "undefined") {
  Object.assign(globalThis, require("./circular.js"));
}

const state = {
  m: 0.3, v: 2, r: 0.5, Tmax: 10,
  t: 0, cut: null,          // cut = {x, y, vx, vy}
  time: 0,
};

function updateLive() {
  const F = centripetal(state.m, state.v, state.r);
  const vb = breakSpeed(state.Tmax, state.r, state.m);
  $("#live-out").innerHTML = `구심력 F = m·v²/r = ${state.m}·${state.v}²/${state.r} = <b>${F.toFixed(2)} N</b> <span class="hint">(중심 향함)</span><br>
    실 장력 = 구심력 = <b>${F.toFixed(2)} N</b> / 실 최대 장력 ${state.Tmax} N ${F > state.Tmax ? '<span class="bad-text">— 실이 끊어졌습니다!</span>' : "— 견딤 ✔"}<br>
    주기 T = 2πr/v = <b>${period(state.v, state.r).toFixed(3)} s</b> · 회전수 f = ${freqHz(state.v, state.r).toFixed(2)} Hz · ω = ${omega(state.v, state.r).toFixed(1)} rad/s<br>
    이탈 속도 v<sub>break</sub> = √(T_max·r/m) = <b>${vb.toFixed(2)} m/s</b> <span class="hint">(이 이상 빨리 돌리면 실이 끊어짐)</span>`;
}

const canvas = typeof document !== "undefined" ? document.getElementById("bench") : null;
let ctx = null;
if (canvas) { try { ctx = canvas.getContext("2d"); } catch (e) { ctx = null; } }

function glowText(txt, x, y, opt) {
  opt = opt || {};
  ctx.save();
  ctx.font = opt.font || "13px 'Malgun Gothic'";
  ctx.textAlign = opt.align || "left";
  ctx.fillStyle = opt.color || "#1e293b";
  ctx.fillText(txt, x, y);
  ctx.restore();
}

const OR = { cx: 260, cy: 300, scale: 180 };   // 반지름 1 m → 180 px

function draw() {
  if (!ctx) return;
  ctx.fillStyle = "#f5f2ea"; ctx.fillRect(0, 0, CW, CH);
  ctx.strokeStyle = "#b0a684"; ctx.lineWidth = 4; ctx.strokeRect(4, 4, CW - 8, CH - 8);
  const F = centripetal(state.m, state.v, state.r);
  const w = omega(state.v, state.r);
  glowText(`회전 낫 — F = m·v²/r = ${F.toFixed(2)} N · ω = ${w.toFixed(1)} rad/s · 실 장력 ${F.toFixed(2)} N`, 24, 40,
    { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  const Rpx = state.r * OR.scale;
  // 궤도 원
  ctx.setLineDash([6, 5]); ctx.strokeStyle = "rgba(100,116,139,.5)"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(OR.cx, OR.cy, Rpx, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  // 중심 (손/고정점)
  ctx.fillStyle = "#334155";
  ctx.beginPath(); ctx.arc(OR.cx, OR.cy, 7, 0, Math.PI * 2); ctx.fill();
  glowText("중심", OR.cx, OR.cy + 22, { font: "11px 'Malgun Gothic'", color: "#475569", align: "center" });
  // 실
  const pos = state.cut ? null : posAt(state.r, w, state.t);
  if (pos) {
    const px = OR.cx + pos.x * OR.scale, py = OR.cy - pos.y * OR.scale;
    ctx.strokeStyle = "#78350f"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(OR.cx, OR.cy); ctx.lineTo(px, py); ctx.stroke();
    // 추
    ctx.fillStyle = "#dc2626";
    ctx.beginPath(); ctx.arc(px, py, 10, 0, Math.PI * 2); ctx.fill();
    glowText(`${state.m.toFixed(2)} kg`, px, py + 26, { font: "bold 10.5px 'Malgun Gothic'", color: "#7f1d1d", align: "center" });
    // 구심력 화살표 (중심 향함)
    ctx.strokeStyle = "#2563eb"; ctx.lineWidth = 4;
    const dirX = (OR.cx - px) / Rpx, dirY = (OR.cy - py) / Rpx;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + dirX * Math.min(80, F * 18), py + dirY * Math.min(80, F * 18)); ctx.stroke();
    glowText("F 구심력", px + dirX * Math.min(80, F * 18) + (dirX >= 0 ? 6 : -6), py + dirY * Math.min(80, F * 18), { font: "bold 11px 'Malgun Gothic'", color: "#1d4ed8", align: dirX >= 0 ? "left" : "right" });
    // 접선 (속도 방향 — 점선)
    const td = tangentDir(w, state.t);
    ctx.setLineDash([4, 3]); ctx.strokeStyle = "rgba(22,163,74,.7)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + td.x * 70, py - td.y * 70); ctx.stroke();
    ctx.setLineDash([]);
    glowText("v 접선", px + td.x * 74, py - td.y * 74, { font: "10.5px 'Malgun Gothic'", color: "#166534", align: "center" });
  } else if (state.cut) {
    // 산포된 추
    const px = OR.cx + state.cut.x * OR.scale, py = OR.cy - state.cut.y * OR.scale;
    ctx.strokeStyle = "rgba(220,38,38,.4)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + state.cut.vx * OR.scale * 0.35, py - state.cut.vy * OR.scale * 0.35); ctx.stroke();
    ctx.fillStyle = "#dc2626";
    ctx.beginPath(); ctx.arc(px, py, 10, 0, Math.PI * 2); ctx.fill();
    glowText("접선 방향으로 날아감!", px, py - 24, { font: "bold 12px 'Malgun Gothic'", color: "#dc2626", align: "center" });
    glowText("(관성 — 중심 방향 아님)", px, py + 26, { font: "11px 'Malgun Gothic'", color: "#64748b", align: "center" });
  }
  // 구심력 그래프: F vs v (v² 비례 포물선)
  const gx = 560, gy = 90, gw = 360, gh = 300;
  glowText("구심력 F vs 속도 v — v² 비례 (포물선)", gx, gy - 12, { font: "bold 12.5px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1;
  ctx.strokeRect(gx, gy, gw, gh);
  const vmax = 8, Fmax = centripetal(state.m, vmax, state.r) * 1.1;
  const xToPx = v => gx + v / vmax * gw;
  const yToPx = Fv => gy + gh - Fv / Fmax * gh;
  [0, 1, 2, 3, 4].forEach(Fv => {
    if (Fv > Fmax) return;
    const yy = yToPx(Fv);
    ctx.strokeStyle = "rgba(100,116,139,.2)";
    ctx.beginPath(); ctx.moveTo(gx, yy); ctx.lineTo(gx + gw, yy); ctx.stroke();
    glowText(Fv + "N", gx - 6, yy + 4, { font: "10px 'Malgun Gothic'", color: "#64748b", align: "right" });
  });
  [0, 2, 4, 6, 8].forEach(v => {
    const xx = xToPx(v);
    ctx.strokeStyle = "rgba(100,116,139,.15)";
    ctx.beginPath(); ctx.moveTo(xx, gy); ctx.lineTo(xx, gy + gh); ctx.stroke();
    glowText(v + "", xx, gy + gh + 16, { font: "10px 'Malgun Gothic'", color: "#64748b", align: "center" });
  });
  glowText("속도 v (m/s)", gx + gw / 2, gy + gh + 34, { font: "bold 11px 'Malgun Gothic'", color: "#475569", align: "center" });
  // 곡선 (현재 m·r)
  ctx.strokeStyle = "#2563eb"; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let v = 0.2; v <= vmax; v += 0.1) {
    const xx = xToPx(v), yy = yToPx(centripetal(state.m, v, state.r));
    v === 0.2 ? ctx.moveTo(xx, yy) : ctx.lineTo(xx, yy);
  }
  ctx.stroke();
  // 현재 점 + 실 끊어지는 지점
  const Fcur = centripetal(state.m, state.v, state.r);
  const vb = breakSpeed(state.Tmax, state.r, state.m);
  ctx.fillStyle = "#dc2626";
  ctx.beginPath(); ctx.arc(xToPx(state.v), yToPx(Fcur), 6, 0, Math.PI * 2); ctx.fill();
  if (vb > 0.2 && vb < vmax) {
    ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(xToPx(vb), gy); ctx.lineTo(xToPx(vb), yToPx(centripetal(state.m, vb, state.r))); ctx.stroke();
    ctx.setLineDash([]);
    glowText("실 끊어짐", xToPx(vb) - 8, gy + 16, { font: "bold 10.5px 'Malgun Gothic'", color: "#dc2626", align: "right" });
  }
  glowText("F = m·v²/r — 속도의 제곱 비례!", gx + gw / 2, gy + gh + 54, { font: "bold 11.5px 'Malgun Gothic'", color: "#166534", align: "center" });
}

/* ---------- 루프 ---------- */
let lastT = 0;
function loop(t) {
  const dt = Math.min(0.04, (t - lastT) / 1000 || 0.016);
  lastT = t;
  state.time += dt;
  const w = omega(state.v, state.r);
  if (state.cut) {
    // 산포 등직선 운동
    state.cut.x += state.cut.vx * dt;
    state.cut.y += state.cut.vy * dt;
  } else {
    state.t += dt;
    const F = centripetal(state.m, state.v, state.r);
    if (F > state.Tmax) doCut();
  }
  draw();
  requestAnimationFrame(loop);
}

function doCut() {
  const w = omega(state.v, state.r);
  const pos = posAt(state.r, w, state.t);
  const td = tangentDir(w, state.t);
  state.cut = { x: pos.x, y: pos.y, vx: state.v * td.x, vy: state.v * td.y };
  updateLive();
}

function resetAll() { state.cut = null; state.t = 0; updateLive(); }

/* ---------- 초기화 ---------- */
function init() {
  $("#m-slider").addEventListener("input", ev => { state.m = parseFloat(ev.target.value); $("#m-out").textContent = state.m.toFixed(2) + " kg"; updateLive(); });
  $("#v-slider").addEventListener("input", ev => { state.v = parseFloat(ev.target.value); $("#v-out").textContent = state.v.toFixed(1) + " m/s"; resetAll(); updateLive(); });
  $("#r-slider").addEventListener("input", ev => { state.r = parseFloat(ev.target.value); $("#r-out").textContent = state.r.toFixed(2) + " m"; updateLive(); });
  $("#t-slider").addEventListener("input", ev => { state.Tmax = parseInt(ev.target.value, 10); $("#t-out").textContent = state.Tmax + " N"; resetAll(); updateLive(); });
  $("#cut-btn").addEventListener("click", doCut);
  $("#reset-btn").addEventListener("click", resetAll);
  updateLive();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = { state, updateLive, draw, doCut, resetAll, centripetal, breakSpeed, posAt, tangentDir };
}
