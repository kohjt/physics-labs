/* 빛의 속도 측정 실험실 — 광펄스 왕복 시간 (일반물리학실험Ⅱ #28) */
"use strict";
const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);

/* ---------- 물리 ---------- */
const C_LIGHT = 2.998e8;   // m/s
/* 왕복 시간: t = 2s/c */
function roundTripTime(s, c) { c = c || C_LIGHT; return 2 * s / c; }
/* 거리로부터 광속: c = 2s/t */
function speedFromTime(s, t) { return 2 * s / t; }
/* t–s 그래프 기울기 = 2/c → c = 2/기울기 */
function speedFromSlope(slope) { return 2 / slope; }
/* 나노초 단위 표시 */
function ns(t) { return t * 1e9; }
if (typeof module !== "undefined" && module.exports) module.exports = { roundTripTime, speedFromTime, speedFromSlope, C_LIGHT, ns };

const state = { s: 15, t_os: 0, time: 0, measured: [] };
if (typeof module !== "undefined" && module.exports) module.exports.state = state;

function cur() {
  const t = roundTripTime(state.s);
  return { t, c: speedFromTime(state.s, t) || C_LIGHT, err: Math.abs(speedFromTime(state.s, t) - C_LIGHT) / C_LIGHT * 100 };
}
function updateLive() {
  const c = cur();
  $("#ls-out").innerHTML = `<span class="badge-on blue">거리 s = ${state.s} m</span><br>
    <div class="data-card blue"><div class="dc-label">왕복 시간 t</div><div class="dc-value">${ns(c.t).toFixed(1)}</div><div class="dc-unit">ns</div></div>
    <div class="data-card green"><div class="dc-label">광속 c = 2s/t</div><div class="dc-value">${(c.c / 1e8).toFixed(3)}</div><div class="dc-unit">×10⁸ m/s</div></div>
    <div class="data-card orange"><div class="dc-label">오차</div><div class="dc-value">${c.err.toFixed(2)}</div><div class="dc-unit">%</div></div><br>
    t = 2s/c = 2×${state.s}/${C_LIGHT.toExponential(3)} = <b>${ns(c.t).toFixed(1)} ns</b><br>
    t–s 그래프는 <b>직선</b>, 기울기 = 2/c → c = 2/기울기<br>
    거리 1 m당 왕복 시간 = ${ns(roundTripTime(1)).toFixed(2)} ns (약 6.7 ns/m)<br>
    <span class="hint">빛은 1 m를 가는 데 약 3.3 ns — 오실로스코프로 직접 잴 수 있는 수준. 거울을 멀리 두고(수십 m) 광펄스 왕복 시간을 재면 광속을 정밀하게 측정할 수 있다.</span>`;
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
  glowText("빛의 속도 측정 — 광펄스 왕복 시간", 24, 40, { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  // 장치: LED → 렌즈 → 거울 → 되돌아옴
  const ox = 90, oy = 170, L = 560;
  ctx.fillStyle = "#f59e0b"; ctx.fillRect(ox, oy - 14, 40, 28);
  glowText("LED", ox + 20, oy - 22, { font: "bold 11px 'Malgun Gothic'", color: "#b45309", align: "center" });
  glowText("(615 nm)", ox + 20, oy + 34, { font: "10px 'Malgun Gothic'", color: "#92400e", align: "center" });
  ctx.fillStyle = "#94a3b8"; ctx.fillRect(ox + 200, oy - 45, 10, 90);
  glowText("거울 (왕복)", ox + 205, oy - 54, { font: "bold 11px 'Malgun Gothic'", color: "#475569", align: "center" });
  // 빛 경로 (가는 선 + 왕복 화살표)
  const pathX1 = ox + 40, pathX2 = ox + 200;
  ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 1.6; ctx.setLineDash([6, 4]);
  ctx.beginPath(); ctx.moveTo(pathX1, oy - 8); ctx.lineTo(pathX2, oy - 8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(pathX2, oy + 8); ctx.lineTo(pathX1, oy + 8); ctx.stroke();
  ctx.setLineDash([]);
  glowText("→ 가는 빛", (pathX1 + pathX2) / 2, oy - 14, { font: "10px 'Malgun Gothic'", color: "#b91c1c", align: "center" });
  glowText("← 돌아오는 빛", (pathX1 + pathX2) / 2, oy + 24, { font: "10px 'Malgun Gothic'", color: "#b91c1c", align: "center" });
  // 거리 표시
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(pathX1, oy + 56); ctx.lineTo(pathX2, oy + 56); ctx.stroke();
  glowText(`s = ${state.s} m`, (pathX1 + pathX2) / 2, oy + 74, { font: "bold 12px 'Malgun Gothic'", color: "#1e293b", align: "center" });
  glowText("(편도 거리)", (pathX1 + pathX2) / 2, oy + 90, { font: "10px 'Malgun Gothic'", color: "#64748b", align: "center" });
  // 오실로스코프 파형 (보내는 펄스 vs 받는 펄스)
  const gx = 90, gy = 300, gw = 780, gh = 180;
  glowText("오실로스코프 — 보낸 펄스(위) vs 돌아온 펄스(아래)", gx, gy - 12, { font: "bold 11.5px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1; ctx.strokeRect(gx, gy, gw, gh);
  ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(gx, gy + gh / 2); ctx.lineTo(gx + gw, gy + gh / 2); ctx.stroke();
  const tTotal = ns(roundTripTime(30)) * 1.15;   // 최대 거리 기준
  const Xp = tt => gx + 20 + tt / tTotal * (gw - 40);
  // 보낸 펄스
  ctx.fillStyle = "#2563eb";
  ctx.fillRect(Xp(0) , gy + 24, 10, 34);
  glowText("보낸 펄스 (t=0)", Xp(0) + 14, gy + 48, { font: "10px 'Malgun Gothic'", color: "#1d4ed8" });
  // 받은 펄스
  ctx.fillStyle = "#dc2626";
  ctx.fillRect(Xp(ns(c.t)), gy + gh / 2 + 24, 10, 34);
  glowText(`t = ${ns(c.t).toFixed(1)} ns`, Xp(ns(c.t)) + 14, gy + gh / 2 + 48, { font: "bold 11px 'Malgun Gothic'", color: "#b91c1c" });
  // 시간 간격 화살표
  ctx.strokeStyle = "#16a34a"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(Xp(0) + 5, gy + 78); ctx.lineTo(Xp(ns(c.t)) + 5, gy + 78); ctx.stroke();
  glowText("Δt (왕복 시간)", (Xp(0) + Xp(ns(c.t))) / 2, gy + 94, { font: "bold 10.5px 'Malgun Gothic'", color: "#166534", align: "center" });
  // t-s 그래프
  glowText(`s = ${state.s} m → t = ${ns(c.t).toFixed(1)} ns · 1 m당 ${ns(roundTripTime(1)).toFixed(2)} ns`, 90, CH - 40, { font: "bold 12px 'Malgun Gothic'", color: "#475569" });
  glowText("기울기(Δt/Δs) = 2/c → c = 2/기울기 = 2.998×10⁸ m/s", 90, CH - 20, { font: "11.5px 'Malgun Gothic'", color: "#475569" });
}
function loop() { state.time += 0.016; draw(); requestAnimationFrame(loop); }
function init() {
  $("#s-slider").addEventListener("input", ev => { state.s = parseFloat(ev.target.value); $("#s-out").textContent = state.s.toFixed(0) + " m"; updateLive(); });
  updateLive();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") { document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init(); }
if (typeof module !== "undefined" && module.exports) module.exports = { state, updateLive, draw, cur, roundTripTime, speedFromTime, speedFromSlope, C_LIGHT, ns };
