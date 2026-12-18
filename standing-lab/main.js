/* 정상파 실험실 — 줄 정상파 애니메이션 + 공명 판정 + 하모닉 그래프 */
"use strict";

const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);

if (typeof require !== "undefined" && typeof harmonicFreq === "undefined") {
  Object.assign(globalThis, require("./standing.js"));
}

const MU = 0.005;               // 선밀도 [kg/m]
const state = { L: 0.8, T: 10, n: 2, fDrive: 25, t: 0, time: 0 };

function updateLive() {
  const v = waveSpeed(state.T, MU);
  const f0 = harmonicFreq(state.L, state.n, state.T, MU);
  const lam = wavelength(state.L, state.n);
  const res = isResonance(state.fDrive, f0);
  $("#live-out").innerHTML = `파속 v = √(T/µ) = <b>${v.toFixed(1)} m/s</b> (T ${state.T} N · µ ${MU} kg/m)<br>
    고유 진동수 f₀ = v/λ<sub>n</sub> = <b>${f0.toFixed(1)} Hz</b> (λ = 2L/n = ${lam.toFixed(2)} m · n = ${state.n})<br>
    재생 진동수 f<sub>재생</sub> = <b>${state.fDrive} Hz</b> — ${res ? '<span class="ok-text">공명! 크게 진동 ✔</span>' : '<span class="bad-text">비공명 — 진폭 작음</span>'}<br>
    마디 ${nodes(state.n)}개 · 배 ${antinodes(state.n)}개 <span class="hint">(λ = 2L/n 공명 조건: 양단 마디)</span><br>
    <span class="hint">[공명 맞추기] 버튼으로 f재생을 f₀에 맞추거나, f재생 슬라이더를 움직여 공명 진동수를 찾아보세요.</span>`;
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
  const v = waveSpeed(state.T, MU);
  const f0 = harmonicFreq(state.L, state.n, state.T, MU);
  const res = isResonance(state.fDrive, f0);
  const f = res ? f0 : state.fDrive;          // 비공명이면 재생 주기로 흔들림(진폭 작음)
  glowText(`정상파 — L ${state.L} m · n ${state.n} · T ${state.T} N · f₀ ${f0.toFixed(1)} Hz · ${res ? "공명" : "비공명"}`, 24, 40,
    { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  const x0 = 60, y0 = 140, w2 = 480, hmid = y0 + 160;
  // 양단 고정 지지대
  ctx.fillStyle = "#52525b";
  ctx.fillRect(x0 - 16, hmid - 50, 16, 100);
  ctx.fillRect(x0 + w2, hmid - 50, 16, 100);
  // 줄 (진동 형태 — 공명이면 진폭 크게, 아니면 0.18배)
  const amp = res ? 60 : 60 * 0.18;
  ctx.strokeStyle = res ? "#dc2626" : "rgba(148,163,184,.9)"; ctx.lineWidth = 3;
  ctx.beginPath();
  for (let px = 0; px <= w2; px += 2) {
    const xOverL = px / w2;
    const y = standingShape(state.n, xOverL, state.t, f);
    px === 0 ? ctx.moveTo(x0 + px, hmid - y * amp) : ctx.lineTo(x0 + px, hmid - y * amp);
  }
  ctx.stroke();
  // 평형선
  ctx.setLineDash([4, 4]); ctx.strokeStyle = "rgba(100,116,139,.4)"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x0, hmid); ctx.lineTo(x0 + w2, hmid); ctx.stroke();
  ctx.setLineDash([]);
  // 마디·배 표시
  nodePositions(state.n).forEach((xf, i) => {
    const xx = x0 + xf * w2;
    ctx.fillStyle = "#334155";
    ctx.beginPath(); ctx.arc(xx, hmid, 5, 0, Math.PI * 2); ctx.fill();
    if (i < state.n) {
      const xA = x0 + ((i + 0.5) / state.n) * w2;
      const yMax = standingShape(state.n, (i + 0.5) / state.n, 0, f);
      glowText("배", xA, hmid - yMax * amp - 12, { font: "bold 10.5px 'Malgun Gothic'", color: "#b91c1c", align: "center" });
    }
    glowText(`마디${i + 1}`, xx, hmid + 22, { font: "9.5px 'Malgun Gothic'", color: "#334155", align: "center" });
  });
  glowText(`λ = 2L/n = ${wavelength(state.L, state.n).toFixed(2)} m · 양단 마디 (n = ${state.n})`, x0 + w2 / 2, hmid + 46, { font: "bold 11px 'Malgun Gothic'", color: "#475569", align: "center" });
  // 하모닉 그래프: 진동수 vs n (정수배)
  const gx = 580, gy = 90, gw = 340, gh = 300;
  glowText("하모닉 진동수 — 정수배 (공명 스펙트럼)", gx, gy - 12, { font: "bold 12.5px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1;
  ctx.strokeRect(gx, gy, gw, gh);
  const fmax = harmonicFreq(state.L, 6, state.T, MU) * 1.15;
  const yToPx = fv => gy + gh - fv / fmax * gh;
  [1, 2, 3, 4, 5, 6].forEach(n => {
    const fv = harmonicFreq(state.L, n, state.T, MU);
    const xx = gx + 30 + (n - 1) / 5 * (gw - 60);
    // 스템
    ctx.strokeStyle = n === state.n ? "#dc2626" : "#94a3b8";
    ctx.lineWidth = n === state.n ? 3.5 : 2;
    ctx.beginPath(); ctx.moveTo(xx, gy + gh); ctx.lineTo(xx, yToPx(fv)); ctx.stroke();
    ctx.fillStyle = n === state.n ? "#dc2626" : "#64748b";
    ctx.beginPath(); ctx.arc(xx, yToPx(fv), 5, 0, Math.PI * 2); ctx.fill();
    glowText(`n${n}`, xx, gy + gh + 16, { font: "bold 10px 'Malgun Gothic'", color: "#475569", align: "center" });
    glowText(fv.toFixed(0) + "Hz", xx, yToPx(fv) - 10, { font: "9.5px 'Malgun Gothic'", color: "#475569", align: "center" });
  });
  glowText(`f₀ × 정수배 — 줄의 고유음: ${harmonicFreq(state.L, 1, state.T, MU).toFixed(1)} Hz`, gx + gw / 2, gy + gh + 34, { font: "11px 'Malgun Gothic'", color: "#475569", align: "center" });
  // 재생 진동수 인디케이터
  const fy = gy + gh - state.fDrive / fmax * gh;
  ctx.strokeStyle = state.mode === undefined ? "#16a34a" : (res ? "#16a34a" : "#dc2626");
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 4]);
  ctx.beginPath(); ctx.moveTo(gx, fy); ctx.lineTo(gx + gw, fy); ctx.stroke();
  ctx.setLineDash([]);
  glowText(`f재생 ${state.fDrive} Hz`, gx + gw - 8, fy - 8, { font: "bold 10.5px 'Malgun Gothic'", color: res ? "#166534" : "#dc2626", align: "right" });
}

function loop() {
  state.t += 0.016;
  draw();
  requestAnimationFrame(loop);
}
function init() {
  $("#l-slider").addEventListener("input", ev => { state.L = parseFloat(ev.target.value); $("#l-out").textContent = state.L.toFixed(2) + " m"; updateLive(); });
  $("#t-slider").addEventListener("input", ev => { state.T = parseInt(ev.target.value, 10); $("#t-out").textContent = state.T + " N"; updateLive(); });
  $("#n-slider").addEventListener("input", ev => { state.n = parseInt(ev.target.value, 10); $("#n-out").textContent = "n=" + state.n; updateLive(); });
  $("#fd-slider").addEventListener("input", ev => { state.fDrive = parseInt(ev.target.value, 10); $("#fd-out").textContent = state.fDrive + " Hz"; updateLive(); });
  $("#match-btn").addEventListener("click", () => {
    const f0 = harmonicFreq(state.L, state.n, state.T, MU);
    state.fDrive = Math.round(f0);
    $("#fd-slider").value = state.fDrive;
    $("#fd-out").textContent = state.fDrive + " Hz";
    updateLive();
  });
  updateLive();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = { state, updateLive, draw, harmonicFreq, isResonance, standingShape, nodePositions };
}
