/* 음극선·비전하 실험실 — 진공관 + 원운동 궤도 + e/m 측정 */
"use strict";

const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);

if (typeof require !== "undefined" && typeof accelSpeed === "undefined") {
  Object.assign(globalThis, require("./emratio.js"));
}

const state = { V: 200, B: 1, EkVm: 6, anim: true, t: 0, time: 0 };

function updateLive() {
  const v = accelSpeed(state.V);
  const r = radius(state.B, v);
  const emM = emRatio(state.V, state.B, r);
  const selV = selectorSpeed(state.EkVm * 1000, state.B * 1e-3);
  $("#live-out").innerHTML = `전자 속도 v = √(2eV/m) = <b>${(v / 1e6).toFixed(2)}×10⁶ m/s</b> (V = ${state.V} V)<br>
    원운동 반지름 r = mv/(eB) = <b>${(r * 100).toFixed(2)} cm</b> (B = ${state.B} mT) · 주기 = ${(orbitPeriod(state.B * 1e-3) * 1e9).toFixed(1)} ns (속도 무관!)<br>
    비전하 측정 e/m = 2V/(B²r²) = <b>${(emM / 1e11).toFixed(2)}×10¹¹ C/kg</b> <span class="hint">(참값 1.759×10¹¹)</span><br>
    속도 선택기: 직진 조건 v = E/B = <b>${(selV / 1e6).toFixed(2)}×10⁶ m/s</b> (E ${state.EkVm} kV/m · B ${state.B} mT) — ${passesSelector(v, state.EkVm * 1000, state.B * 1e-3) ? '<span class="ok-text">전자 직진 통과!</span>' : "전자 휘어짐"}<br>
    <span class="hint">V와 B·r을 측정하면 e/m을 구할 수 있다 — 전자의 발견 (톰슨 1897)</span>`;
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
  const v = accelSpeed(state.V);
  const rM = radius(state.B * 1e-3, v);
  glowText(`음극선관 — V ${state.V} V · v ${(v / 1e6).toFixed(2)}×10⁶ m/s · B ${state.B} mT · r ${(rM * 100).toFixed(2)} cm`, 24, 40,
    { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  // 진공관
  ctx.fillStyle = "rgba(226,232,240,.3)";
  ctx.beginPath(); ctx.ellipse(280, 260, 190, 160, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(280, 260, 190, 160, 0, 0, Math.PI * 2); ctx.stroke();
  glowText("진공관", 150, 130, { font: "11px 'Malgun Gothic'", color: "#64748b" });
  // 음극 (왼쪽) — 고전압
  ctx.fillStyle = "#dc2626";
  ctx.fillRect(120, 235, 14, 50);
  glowText("음극 (−)", 127, 300, { font: "bold 11px 'Malgun Gothic'", color: "#b91c1c", align: "center" });
  glowText(`${state.V} V`, 127, 316, { font: "bold 10.5px 'Malgun Gothic'", color: "#b91c1c", align: "center" });
  // 양극 슬릿 (중앙 위)
  ctx.fillStyle = "#334155";
  ctx.fillRect(255, 150, 50, 12);
  glowText("양극 슬릿 (+)", 280, 140, { font: "bold 11px 'Malgun Gothic'", color: "#334155", align: "center" });
  // 전자 빔: 음극 → 위로 가속 → 슬릿 → 오른쪽
  ctx.strokeStyle = "#16a34a"; ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(134, 240);
  ctx.lineTo(280, 170);
  ctx.lineTo(360, 170);
  ctx.stroke();
  // 방출 전자 점
  const animPos = state.anim ? (state.time % 1) : 0.5;
  const e1x = 134 + animPos * (280 - 134), e1y = 240 - animPos * 70;
  ctx.fillStyle = "#16a34a";
  ctx.beginPath(); ctx.arc(e1x, e1y, 4, 0, Math.PI * 2); ctx.fill();
  glowText("전자 e⁻", 134, 225, { font: "bold 11px 'Malgun Gothic'", color: "#166534" });
  // 자기장 영역 표시 (오른쪽 — 화면 안으로)
  const bZone = { x: 360, y: 100, w: 220, h: 320 };
  ctx.fillStyle = "rgba(59,130,246,.08)";
  ctx.fillRect(bZone.x, bZone.y, bZone.w, bZone.h);
  ctx.strokeStyle = "rgba(59,130,246,.4)"; ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 4]);
  ctx.strokeRect(bZone.x, bZone.y, bZone.w, bZone.h);
  ctx.setLineDash([]);
  glowText("균일 자기장 B (안으로 ⊗)", bZone.x + 8, bZone.y + 20, { font: "bold 11px 'Malgun Gothic'", color: "#1d4ed8" });
  // 원운동 궤도 (자기장 영역 중심)
  const orbCx = 470, orbCy = 260, orbR = 90;
  ctx.setLineDash([3, 4]); ctx.strokeStyle = "rgba(22,163,74,.5)"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(orbCx, orbCy, orbR, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  // 전자 위치 (원운동)
  const op = orbitPos(state.t, state.B * 1e-3);
  const ex = orbCx + op.x * orbR, ey = orbCy + op.y * orbR;
  ctx.fillStyle = "#16a34a";
  ctx.beginPath(); ctx.arc(ex, ey, 5, 0, Math.PI * 2); ctx.fill();
  // 반지름 표시
  ctx.strokeStyle = "rgba(220,38,38,.7)"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(orbCx, orbCy); ctx.lineTo(ex, ey); ctx.stroke();
  glowText(`r = ${(rM * 100).toFixed(1)} cm`, orbCx + 6, orbCy + 16, { font: "bold 11px 'Malgun Gothic'", color: "#dc2626" });
  glowText("전자 원운동 (구심력 = e·v·B)", orbCx, orbCy + orbR + 20, { font: "bold 11px 'Malgun Gothic'", color: "#166534", align: "center" });
  // 형광판
  ctx.fillStyle = "rgba(134,239,172,.35)";
  ctx.fillRect(620, 120, 24, 280);
  ctx.strokeStyle = "#16a34a"; ctx.lineWidth = 2;
  ctx.strokeRect(620, 120, 24, 280);
  glowText("형광판", 632, 418, { font: "bold 11px 'Malgun Gothic'", color: "#166534", align: "center" });
  ctx.fillStyle = "#86efac";
  ctx.beginPath(); ctx.arc(644, 260, 7, 0, Math.PI * 2); ctx.fill();
  glowText("빛 점", 660, 264, { font: "10.5px 'Malgun Gothic'", color: "#166534" });
  // e/m 계기판 (우측)
  const rx = 690;
  glowText("비전하 측정 절차", rx, 90, { font: "bold 13px 'Malgun Gothic'", color: "#1e293b" });
  ["① 가속 전압 V로 전자 가속", "  v = √(2eV/m)", "② 자기장 B에서 원운동 반지름 r 측정", "  evB = mv²/r", "③ e/m = 2V/(B²r²) 역산", `참값 e/m = 1.759×10¹¹ C/kg`, `측정값: ${(emRatio(state.V, state.B * 1e-3, rM) / 1e11).toFixed(2)}×10¹¹ C/kg`].forEach((n, i) => glowText(n, rx, 114 + i * 40, { font: "12px 'Malgun Gothic'", color: i === 6 ? "#166534" : "#475569" }));
  glowText("역사: 톰슨(1897) — 최초의 기본입자", rx, 408, { font: "bold 11.5px 'Malgun Gothic'", color: "#7c2d12" });
  glowText("속도 선택기: v = E/B 만 직진", rx, 432, { font: "11.5px 'Malgun Gothic'", color: "#1d4ed8" });
}

function loop() {
  const dt = 0.016;
  state.time += dt;
  if (state.anim) state.t += dt;
  draw();
  requestAnimationFrame(loop);
}
function init() {
  $("#v-slider").addEventListener("input", ev => { state.V = parseInt(ev.target.value, 10); $("#v-out").textContent = state.V + " V"; updateLive(); });
  $("#b-slider").addEventListener("input", ev => { state.B = parseFloat(ev.target.value); $("#b-out").textContent = state.B.toFixed(2) + " mT"; updateLive(); });
  $("#e-slider").addEventListener("input", ev => { state.EkVm = parseFloat(ev.target.value); $("#e-out").textContent = state.EkVm.toFixed(1) + " kV/m"; updateLive(); });
  $("#anim-btn").addEventListener("click", () => { state.anim = !state.anim; });
  updateLive();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = { state, updateLive, draw, accelSpeed, radius, emRatio, orbitPeriod, selectorSpeed, passesSelector };
}
