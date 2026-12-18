/* 확산 실험실 — 입자 무작위 보행으로 확산 관찰 (중1 과학 9과04-01) */
"use strict";
const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);
if (typeof require !== "undefined" && typeof diffusionCoeff === "undefined") Object.assign(globalThis, require("./diffusion.js"));

const COLS = 46, ROWS = 30, CELL = 12;   // 552×360 격자
const state = { parts: [], N: 150, barrier: true, time: 0, steps: 0, history: [] };

function reset() {
  state.parts = [];
  for (let i = 0; i < state.N; i++) {
    // 왼쪽 반쪽에만 배치
    state.parts.push([Math.floor(Math.random() * (COLS / 2 - 2)) + 1, Math.floor(Math.random() * (ROWS - 2)) + 1]);
  }
  state.steps = 0; state.history = [];
}

function step() {
  for (const p of state.parts) {
    const d = Math.floor(Math.random() * 4);
    let nx = p[0] + (d === 0 ? 1 : d === 1 ? -1 : 0);
    let ny = p[1] + (d === 2 ? 1 : d === 3 ? -1 : 0);
    // 경계 체크 + 막 체크 (가운데 세로 막)
    if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) continue;
    if (state.barrier && nx === Math.floor(COLS / 2) && !(p[1] >= Math.floor(ROWS / 2) - 2 && p[1] <= Math.floor(ROWS / 2) + 2)) continue;
    p[0] = nx; p[1] = ny;
  }
  state.steps++;
}

function counts() {
  const mid = Math.floor(COLS / 2);
  let L = 0;
  state.parts.forEach(p => { if (p[0] < mid) L++; });
  return { L, R: state.N - L };
}

function updateLive() {
  const c = counts();
  const mixed = mixedCheck(c.L, c.R, state.N);
  $("#diff-out").innerHTML = `<span class="badge-on ${mixed ? "green" : "blue"}">${mixed ? "균등 혼합 ✓" : "확산 중"}</span><br>
    <div class="data-card blue"><div class="dc-label">왼쪽</div><div class="dc-value">${c.L}</div><div class="dc-unit">개</div></div>
    <div class="data-card orange"><div class="dc-label">오른쪽</div><div class="dc-value">${c.R}</div><div class="dc-unit">개</div></div>
    <div class="data-card green"><div class="dc-label">스텝</div><div class="dc-value">${state.steps}</div><div class="dc-unit"></div></div><br>
    확산 계수 D = a²/4Δt (격자 간격 a, 스텝 Δt) · 평균 제곱 변위 ⟨r²⟩ = 4Dt<br>
    <span class="hint">입자는 무작위로 움직이지만(브라운 운동) 전체적으로는 고농도 → 저농도로 퍼짐. 시간이 충분하면 왼쪽·오른쪽 입자 수가 같아짐 (균등 혼합).</span>`;
}

const canvas = typeof document !== "undefined" ? document.getElementById("bench") : null;
let ctx = null;
if (canvas) { try { ctx = canvas.getContext("2d"); } catch (e) { ctx = null; } }
function glowText(t, x, y, o) { o = o || {}; ctx.save(); ctx.font = o.font || "13px 'Malgun Gothic'"; ctx.textAlign = o.align || "left"; ctx.fillStyle = o.color || "#1e293b"; ctx.fillText(t, x, y); ctx.restore(); }

function draw() {
  if (!ctx) return;
  ctx.fillStyle = "#f5f2ea"; ctx.fillRect(0, 0, CW, CH);
  ctx.strokeStyle = "#b0a684"; ctx.lineWidth = 4; ctx.strokeRect(4, 4, CW - 8, CH - 8);
  glowText("확산 — 입자 무작위 보행 (브라운 운동)", 24, 40, { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  const ox = 60, oy = 80;
  // 격자 배경
  ctx.fillStyle = "#faf8f2"; ctx.fillRect(ox, oy, COLS * CELL, ROWS * CELL);
  // 막
  if (state.barrier) {
    const mx = ox + Math.floor(COLS / 2) * CELL;
    ctx.fillStyle = "#7c2d12";
    ctx.fillRect(mx - 3, oy, 6, Math.floor(ROWS / 2) * CELL - 24);
    ctx.fillRect(mx - 3, oy + Math.floor(ROWS / 2) * CELL + 24, 6, Math.floor(ROWS / 2) * CELL - 24);
    glowText("간막이 (중앙 열림)", mx + 10, oy + ROWS * CELL / 2, { font: "bold 11px 'Malgun Gothic'", color: "#7c2d12" });
  }
  // 입자
  ctx.fillStyle = "#2563eb";
  state.parts.forEach(p => {
    ctx.beginPath(); ctx.arc(ox + p[0] * CELL + CELL / 2, oy + p[1] * CELL + CELL / 2, 3.5, 0, Math.PI * 2); ctx.fill();
  });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 2;
  ctx.strokeRect(ox, oy, COLS * CELL, ROWS * CELL);
  // 그래프 (L vs R 시간 변화)
  const gx = 640, gy = 80, gw = 280, gh = 360;
  glowText("왼쪽 입자 수 변화", gx, gy - 12, { font: "bold 12.5px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1; ctx.strokeRect(gx, gy, gw, gh);
  const mid = state.N / 2;
  // 균등선
  ctx.strokeStyle = "#16a34a"; ctx.setLineDash([4, 3]);
  ctx.beginPath(); ctx.moveTo(gx, gy + gh - mid / state.N * gh); ctx.lineTo(gx + gw, gy + gh - mid / state.N * gh); ctx.stroke();
  ctx.setLineDash([]);
  glowText("균등 N/2", gx + gw - 6, gy + gh - mid / state.N * gh - 5, { font: "10px 'Malgun Gothic'", color: "#166534", align: "right" });
  // 이력 그리기
  ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 2;
  ctx.beginPath();
  state.history.forEach((v, i) => {
    const px = gx + i / 400 * gw;
    const py = gy + gh - v / state.N * gh;
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  });
  ctx.stroke();
  glowText(`스텝 ${state.steps}`, gx + gw / 2, gy + gh + 20, { font: "11px 'Malgun Gothic'", color: "#475569", align: "center" });
}
function loop() {
  state.time += 0.016;
  if (state.steps < 400) { step(); step(); if (state.steps % 2 === 0) state.history.push(counts().L); }
  updateLive(); draw();
  requestAnimationFrame(loop);
}
function init() {
  $("#reset-btn").addEventListener("click", () => { reset(); state.history = []; });
  $("#barrier-btn").addEventListener("click", () => { state.barrier = !state.barrier; $("#barrier-btn").textContent = state.barrier ? "🚧 간막이 제거" : "🚧 간막이 설치"; reset(); });
  $("#n-slider").addEventListener("input", ev => { state.N = parseInt(ev.target.value, 10); $("#n-out").textContent = state.N; reset(); });
  reset(); updateLive();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") { document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init(); }
if (typeof module !== "undefined" && module.exports) module.exports = { state, updateLive, draw, reset, step, counts, diffusionCoeff, meanSquareDisplacement, mixedCheck };
