/* 자기 브레이크 실험실 — 도체판과 자석의 와전류 감속 (12전양01-01) */
"use strict";
const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);
if (typeof require !== "undefined" && typeof eddyForce === "undefined") Object.assign(globalThis, require("./eddy.js"));

const state = { B: 0.8, m: 0.2, v: 2.0, x: -300, running: true, trace: [], time: 0 };
const L = 0.15, R = 0.05;   // 자기장 폭 m, 도체 저항 Ω

function cur() {
  const F = eddyForce(state.B, L, Math.abs(state.v), R);
  return { F, lenz: lenzDirection(state.v, state.B) };
}

function physStep() {
  state.v = brakeStep(state.v, state.m, state.B, L, R, 0.016);
  state.x += state.v * 0.016 * 300;
  if (state.x < -320 || state.x > 320) { state.x = -320; state.v = state.v; }
  state.trace.push({ x: state.x, v: state.v });
  if (state.trace.length > 600) state.trace.shift();
}

function updateLive() {
  const c = cur();
  $("#eddy-out").innerHTML = `<span class="badge-on ${state.B > 0 ? "green" : "blue"}">${state.B > 0 ? "자기 브레이크 작동" : "브레이크 없음"}</span><br>
    <div class="data-card blue"><div class="dc-label">속도 v</div><div class="dc-value">${state.v.toFixed(2)}</div><div class="dc-unit">m/s</div></div>
    <div class="data-card red"><div class="dc-label">브레이크 힘</div><div class="dc-value">${c.F.toFixed(2)}</div><div class="dc-unit">N</div></div>
    <div class="data-card orange"><div class="dc-label">자기장 B</div><div class="dc-value">${state.B.toFixed(2)}</div><div class="dc-unit">T</div></div><br>
    와전류 브레이크 힘: F = B²·L²·v/R = ${state.B}²·${L}²·v/${R} — <b>속도에 비례</b> (v가 크면 강한 감속, 느리면 약해짐)<br>
    렌츠 법칙: 도체가 자기장에 들어가면 자속 변화를 반대하는 <b>와전류</b> 발생 → 유도 전류의 자기장이 원 자기장과 반대 → <b>감속력</b><br>
    <span class="hint">자석이 도체판 위를 지나가면 판 안에 소용돌이 전류(와전류)가 생기고, 이 전류가 자석을 반대하는 자기장을 만들어 감속시킨다.</span>`;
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
  glowText("자기 브레이크 — 도체판 + 자석의 와전류 (패러데이·렌츠 법칙)", 24, 40, { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  const railY = 300;
  // 레일
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(60, railY + 30); ctx.lineTo(900, railY + 30); ctx.stroke();
  // 자기장 영역 (가운데)
  const magX = 400, magW = 160;
  ctx.fillStyle = state.B > 0 ? "rgba(37,99,235,.15)" : "rgba(148,163,184,.1)";
  ctx.fillRect(magX, railY - 80, magW, 120);
  ctx.strokeStyle = "#2563eb"; ctx.setLineDash([5, 4]); ctx.lineWidth = 1;
  ctx.strokeRect(magX, railY - 80, magW, 120);
  ctx.setLineDash([]);
  glowText(`자기장 B = ${state.B.toFixed(2)} T`, magX + magW / 2, railY - 88, { font: "bold 11.5px 'Malgun Gothic'", color: "#1d4ed8", align: "center" });
  // 자석 (N-S)
  if (state.B > 0) {
    ctx.fillStyle = "#dc2626"; ctx.fillRect(magX + 20, railY - 60, 30, 30);
    ctx.fillStyle = "#2563eb"; ctx.fillRect(magX + 110, railY - 60, 30, 30);
    glowText("N", magX + 35, railY - 40, { font: "bold 12px 'Malgun Gothic'", color: "#fff", align: "center" });
    glowText("S", magX + 125, railY - 40, { font: "bold 12px 'Malgun Gothic'", color: "#fff", align: "center" });
  }
  // 도체판 (이동)
  const plateX = 480 + state.x;
  ctx.fillStyle = "#94a3b8"; ctx.fillRect(plateX - 35, railY - 25, 70, 35);
  ctx.strokeStyle = "#1e293b"; ctx.lineWidth = 2; ctx.strokeRect(plateX - 35, railY - 25, 70, 35);
  glowText("도체판", plateX, railY - 8, { font: "bold 11px 'Malgun Gothic'", color: "#fff", align: "center" });
  // 와전류 표시 (자기장 안에서만)
  const inField = plateX > magX - 20 && plateX < magX + magW + 20;
  if (inField && state.B > 0 && Math.abs(state.v) > 0.05) {
    ctx.strokeStyle = "#16a34a"; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(plateX, railY - 8, 18, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
    glowText("와전류 ↻", plateX, railY + 22, { font: "bold 10.5px 'Malgun Gothic'", color: "#166534", align: "center" });
  }
  // 속도 화살표
  ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(plateX + 40, railY - 8); ctx.lineTo(plateX + 40 + state.v * 25, railY - 8); ctx.stroke();
  glowText(`v = ${state.v.toFixed(2)} m/s`, plateX + 46, railY - 12, { font: "bold 11px 'Malgun Gothic'", color: "#b45309" });
  // 속도-시간 그래프
  const gx = 640, gy = 60, gw = 280, gh = 200;
  glowText("v–t 그래프 (감속 곡선)", gx, gy - 12, { font: "bold 12px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1; ctx.strokeRect(gx, gy, gw, gh);
  const vMax = Math.max(2.2, ...state.trace.map(p => Math.abs(p.v)));
  ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 2;
  ctx.beginPath();
  state.trace.forEach((p, i) => {
    const px = gx + i / 600 * gw;
    const py = gy + gh - Math.abs(p.v) / vMax * gh;
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  });
  ctx.stroke();
  glowText(`v_max ${vMax.toFixed(1)} m/s`, gx + 6, gy + 16, { font: "10px 'Malgun Gothic'", color: "#64748b" });
  // 설명 박스
  const ey = 400;
  glowText("과정 설명", gx, ey - 10, { font: "bold 12px 'Malgun Gothic'", color: "#1e293b" });
  ["① 도체판이 자기장에 진입 → 자속 Φ 변화", "② 패러데이 법칙: ε = −dΦ/dt → 유도 기전력", "③ 도체판에 와전류(소용돌이) 발생", "④ 렌츠 법칙: 와전류의 자기장이 변화를 반대", "⑤ 결과: 자석↔도체판 사이 감속력 F = B²L²v/R"].forEach((n, i) =>
    glowText(n, gx, ey + 12 + i * 24, { font: "11.5px 'Malgun Gothic'", color: "#475569" }));
}
function loop() {
  state.time += 0.016;
  if (state.running) { physStep(); physStep(); }
  updateLive(); draw();
  requestAnimationFrame(loop);
}
function init() {
  $("#b-slider").addEventListener("input", ev => { state.B = parseFloat(ev.target.value); $("#b-out").textContent = state.B.toFixed(2) + " T"; });
  $("#v-slider").addEventListener("input", ev => { state.v = parseFloat(ev.target.value); state.x = -320; state.trace = []; $("#v-out").textContent = state.v.toFixed(1) + " m/s"; });
  $("#push-btn").addEventListener("click", () => { state.v = 2.5; state.x = -320; state.trace = []; });
  updateLive();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") { document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init(); }
if (typeof module !== "undefined" && module.exports) module.exports = { state, updateLive, draw, cur, eddyForce, brakeStep, stopTime, lenzDirection };
