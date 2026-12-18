/* 도선 힘 실험실 — F = B·I·L·sinθ, 균형 척 측정 */
"use strict";

const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);

if (typeof require !== "undefined" && typeof forceOnWire === "undefined") {
  Object.assign(globalThis, require("./wireforce.js"));
}

const state = { B: 0.5, I: 3, Lcm: 5, mg: 2, dir: 1, time: 0 };

function cur() { return { F: forceOnWire(state.B, state.I * state.dir, state.Lcm / 100, 90), Fsigned: forceOnWire(state.B, state.I * state.dir, state.Lcm / 100, 90) * state.dir }; }

function updateLive() {
  const c = cur();
  const mgF = state.mg / 1000 * 9.8;
  $("#live-out").innerHTML = `힘 F = B·I·L = ${state.B} × ${(state.I * state.dir).toFixed(1)} × ${(state.Lcm / 100).toFixed(2)} = <b>${Math.abs(c.F).toFixed(3)} N</b> <span class="hint">(${state.dir > 0 ? "위" : "아래"} 방향)</span><br>
    도선 무게 = m·g = <b>${mgF.toFixed(3)} N</b> (${state.mg} g) — ${Math.abs(c.F) > mgF ? '<span class="ok-text">F > mg: 위로 떠오름!</span>' : "F ≤ mg: 균형 척이 눌림"}<br>
    균형 척 판독 = <b>${balanceMassG(Math.abs(c.F)).toFixed(1)} g</b> <span class="hint">(힘을 추 무게로 측정 — 전자저울 원리)</span><br>
    <span class="hint">전류 방향을 바꾸면 힘의 방향도 반대 (왼손 법칙)</span>`;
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

function draw() {
  if (!ctx) return;
  ctx.fillStyle = "#f5f2ea"; ctx.fillRect(0, 0, CW, CH);
  ctx.strokeStyle = "#b0a684"; ctx.lineWidth = 4; ctx.strokeRect(4, 4, CW - 8, CH - 8);
  const c = cur();
  glowText(`U자형 마그네트 속 도선 — B ${state.B} T · I ${(state.I * state.dir).toFixed(1)} A · L ${(state.Lcm / 100).toFixed(2)} m`, 24, 40,
    { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  // U자형 마그네트
  const mx = 200, my = 220, mw = 260, mh = 200;
  ctx.fillStyle = "#64748b";
  ctx.fillRect(mx - 20, my - 20, mw + 40, 40);
  ctx.fillRect(mx - 20, my + mh - 20, mw + 40, 40);
  ctx.fillRect(mx - 20, my, 40, mh);
  glowText("N (위 극)", mx + mw / 2, my + 4, { font: "bold 12px 'Malgun Gothic'", color: "#1e293b", align: "center" });
  glowText("S (아래 극)", mx + mw / 2, my + mh + 14, { font: "bold 12px 'Malgun Gothic'", color: "#1e293b", align: "center" });
  // B 화살표 (아래로)
  for (let i = 0; i < 3; i++) {
    const xx = mx + 60 + i * 80;
    ctx.strokeStyle = "rgba(59,130,246,.6)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(xx, my + 20); ctx.lineTo(xx, my + mh - 20); ctx.stroke();
    ctx.fillStyle = "rgba(59,130,246,.6)";
    ctx.beginPath(); ctx.moveTo(xx, my + mh - 12); ctx.lineTo(xx - 5, my + mh - 26); ctx.lineTo(xx + 5, my + mh - 26); ctx.closePath(); ctx.fill();
  }
  glowText("자기장 B ↓", mx + mw + 50, my + mh / 2, { font: "bold 11.5px 'Malgun Gothic'", color: "#1d4ed8" });
  // 도선 (마그네트 사이 가로 도선 — 위로 튀어오르는 정도 ∝ F)
  const wx = mx + 20, wy = my + mh / 2 - 30 - Math.min(90, Math.abs(c.F) * 300);
  ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + mw - 40, wy); ctx.stroke();
  // 전류 방향 화살표
  const dirX = state.dir;
  ctx.fillStyle = dirX > 0 ? "#b91c1c" : "#7f1d1d";
  ctx.beginPath();
  ctx.moveTo(wx + (dirX > 0 ? mw - 46 : 6), wy);
  ctx.lineTo(wx + (dirX > 0 ? mw - 56 : 16), wy - 7);
  ctx.lineTo(wx + (dirX > 0 ? mw - 56 : 16), wy + 7);
  ctx.closePath(); ctx.fill();
  glowText(`I ${(state.I * state.dir).toFixed(1)} A`, wx + mw / 2, wy - 12, { font: "bold 11.5px 'Malgun Gothic'", color: "#b91c1c", align: "center" });
  // 힘 화살표
  if (Math.abs(c.F) > 0.01) {
    const fy = wy - 24;
    ctx.strokeStyle = "#16a34a"; ctx.lineWidth = 4;
    const len = 30 + Math.abs(c.F) * 60;
    const up = state.dir > 0 ? -1 : 1;
    ctx.beginPath(); ctx.moveTo(wx + mw / 2, fy); ctx.lineTo(wx + mw / 2, fy + up * len); ctx.stroke();
    glowText(`F = ${Math.abs(c.F).toFixed(2)} N`, wx + mw / 2 + 10, fy + up * len, { font: "bold 12px 'Malgun Gothic'", color: "#166534" });
  }
  // 균형 척 (오른쪽 저울)
  const sx = 620, sy = 220;
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(sx, sy + 130); ctx.lineTo(sx, sy); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(sx - 110, sy); ctx.lineTo(sx + 110, sy); ctx.stroke();
  // 좌판: 도선 연결 / 우판: 추
  const tilt = Math.min(1, Math.abs(c.F) / (state.mg / 1000 * 9.8 + 0.01));
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(sx - 100, sy - 26 * tilt); ctx.lineTo(sx + 100, sy + 26 * tilt); ctx.stroke();
  ctx.fillStyle = "#dc2626"; ctx.fillRect(sx - 130, sy - 26 * tilt + 4, 60, 12);
  ctx.fillStyle = "#64748b"; ctx.fillRect(sx + 70, sy + 26 * tilt + 4, 60, 12);
  glowText(`도선측 (연결)`, sx - 100, sy - 26 * tilt - 10, { font: "bold 10.5px 'Malgun Gothic'", color: "#7f1d1d", align: "center" });
  glowText(`균형 추 ${balanceMassG(Math.abs(c.F)).toFixed(1)} g`, sx + 100, sy + 26 * tilt - 10, { font: "bold 11px 'Malgun Gothic'", color: "#475569", align: "center" });
  glowText("균형 척 — 힘을 추 무게로 측정", sx, sy + 160, { font: "11.5px 'Malgun Gothic'", color: "#475569" });
  // 공식 요약
  glowText(`F = B·I·L·sin90° = ${state.B}·${(state.I * state.dir).toFixed(1)}·${(state.Lcm / 100).toFixed(2)} = ${Math.abs(c.F).toFixed(3)} N`, sx + 40, sy + 200, { font: "bold 13px 'Malgun Gothic'", color: "#166534" });
}

function loop() {
  draw();
  requestAnimationFrame(loop);
}
function init() {
  $("#b-slider").addEventListener("input", ev => { state.B = parseFloat(ev.target.value); $("#b-out").textContent = state.B.toFixed(2) + " T"; updateLive(); });
  $("#i-slider").addEventListener("input", ev => { state.I = parseFloat(ev.target.value); $("#i-out").textContent = state.I.toFixed(1) + " A"; updateLive(); });
  $("#l-slider").addEventListener("input", ev => { state.Lcm = parseFloat(ev.target.value); $("#l-out").textContent = state.Lcm.toFixed(1) + " cm"; updateLive(); });
  $("#m-slider").addEventListener("input", ev => { state.mg = parseFloat(ev.target.value); $("#m-out").textContent = state.mg.toFixed(1) + " g"; updateLive(); });
  $("#dir-btn").addEventListener("click", () => { state.dir *= -1; updateLive(); });
  updateLive();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = { state, updateLive, draw, forceOnWire, balanceMassG, levitation };
}
