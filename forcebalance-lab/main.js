/* 힘의 평형 실험실 (일반물리학실험Ⅰ #4) */
"use strict";
const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);

/* 3력 평형: F1·(cosθ1, sinθ1) + F2·(cosθ2, sinθ2) + F3 = 0 */
function equilibrant3(F1, a1, F2, a2) {
  const r1 = a1 * Math.PI / 180, r2 = a2 * Math.PI / 180;
  const x = F1 * Math.cos(r1) + F2 * Math.cos(r2);
  const y = F1 * Math.sin(r1) + F2 * Math.sin(r2);
  return { Fx: -x, Fy: -y, F3: Math.hypot(x, y), angle: (Math.atan2(-y, -x) * 180 / Math.PI + 360) % 360 };
}
/* 합력 */
function resultant(F1, a1, F2, a2) {
  const r1 = a1 * Math.PI / 180, r2 = a2 * Math.PI / 180;
  const x = F1 * Math.cos(r1) + F2 * Math.cos(r2);
  const y = F1 * Math.sin(r1) + F2 * Math.sin(r2);
  return { F: Math.hypot(x, y), angle: (Math.atan2(y, x) * 180 / Math.PI + 360) % 360 };
}
/* 성분 분해 */
function components(F, a) {
  const r = a * Math.PI / 180;
  return { x: F * Math.cos(r), y: F * Math.sin(r) };
}
if (typeof module !== "undefined" && module.exports) module.exports = { equilibrant3, resultant, components };

const state = { F1: 3, a1: 0, F2: 4, a2: 90, time: 0 };
function cur() { return equilibrant3(state.F1, state.a1, state.F2, state.a2); }
function updateLive() {
  const c = cur();
  const r = resultant(state.F1, state.a1, state.F2, state.a2);
  $("#fb-out").innerHTML = `<span class="badge-on green">평형력 F₃ = ${c.F3.toFixed(2)} N @ ${c.angle.toFixed(0)}°</span><br>
    <div class="data-card blue"><div class="dc-label">F₃ 크기</div><div class="dc-value">${c.F3.toFixed(2)}</div><div class="dc-unit">N</div></div>
    <div class="data-card orange"><div class="dc-label">F₃ 방향</div><div class="dc-value">${c.angle.toFixed(0)}</div><div class="dc-unit">°</div></div>
    <div class="data-card green"><div class="dc-label">합력 F₁+F₂</div><div class="dc-value">${r.F.toFixed(2)}</div><div class="dc-unit">N</div></div><br>
    성분 (x, y): F₁ ${components(state.F1, state.a1).x.toFixed(2)}, ${components(state.F1, state.a1).y.toFixed(2)} · F₂ ${components(state.F2, state.a2).x.toFixed(2)}, ${components(state.F2, state.a2).y.toFixed(2)}<br>
    평형 조건: <b>ΣF = 0</b> → F₃ = −(F₁ + F₂), 크기 ${c.F3.toFixed(2)} N, 방향은 합력의 정반대 (${c.angle.toFixed(0)}°)<br>
    <span class="hint">세 힘이 평형이면 세 힘을 벡터로 이어 그렸을 때 닫힌 삼각형이 된다. 각도를 바꾸면 필요한 평형력의 크기·방향이 어떻게 변하는지 관찰하세요.</span>`;
}
const canvas = typeof document !== "undefined" ? document.getElementById("bench") : null;
let ctx = null;
if (canvas) { try { ctx = canvas.getContext("2d"); } catch (e) { ctx = null; } }
function glowText(t, x, y, o) { o = o || {}; ctx.save(); ctx.font = o.font || "13px 'Malgun Gothic'"; ctx.textAlign = o.align || "left"; ctx.fillStyle = o.color || "#1e293b"; ctx.fillText(t, x, y); ctx.restore(); }
function arrow(x0, y0, x1, y1, color, label, lw) {
  ctx.strokeStyle = color; ctx.lineWidth = lw || 3;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  const a = Math.atan2(y1 - y0, x1 - x0);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - 10 * Math.cos(a - 0.4), y1 - 10 * Math.sin(a - 0.4));
  ctx.lineTo(x1 - 10 * Math.cos(a + 0.4), y1 - 10 * Math.sin(a + 0.4));
  ctx.closePath(); ctx.fillStyle = color; ctx.fill();
  if (label) glowText(label, x1 + 10 * Math.cos(a), y1 + 10 * Math.sin(a) + 4, { font: "bold 11.5px 'Malgun Gothic'", color });
}
function draw() {
  if (!ctx) return;
  ctx.fillStyle = "#f5f2ea"; ctx.fillRect(0, 0, CW, CH);
  ctx.strokeStyle = "#b0a684"; ctx.lineWidth = 4; ctx.strokeRect(4, 4, CW - 8, CH - 8);
  const c = cur();
  glowText("힘의 평형 — 세 힘의 벡터 합 = 0", 24, 40, { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  // 벡터 다이어그램 (좌)
  const cx = 300, cy = 280, scale = 34;
  // 각도는 수학 관례로 (0° = 오른쪽, 반시계)
  const toPx = (F, a) => [cx + F * scale * Math.cos(a * Math.PI / 180), cy - F * scale * Math.sin(a * Math.PI / 180)];
  const [x1, y1] = toPx(state.F1, state.a1);
  const [x2, y2] = toPx(state.F2, state.a2);
  const [x3, y3] = toPx(c.F3, c.angle);
  arrow(cx, cy, x1, y1, "#2563eb", `F₁ ${state.F1}N`, 3.5);
  arrow(cx, cy, x2, y2, "#16a34a", `F₂ ${state.F2}N`, 3.5);
  arrow(cx, cy, x3, y3, "#dc2626", `F₃ ${c.F3.toFixed(1)}N`, 3.5);
  ctx.fillStyle = "#1e293b"; ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
  // 각도 표시
  glowText(`θ₁ = ${state.a1}°`, cx + 30, cy + 40, { font: "bold 10.5px 'Malgun Gothic'", color: "#1d4ed8" });
  glowText(`θ₂ = ${state.a2}°`, cx + 30, cy + 58, { font: "bold 10.5px 'Malgun Gothic'", color: "#166534" });
  // 닫힌 삼각형 (우): F1 → F2 → F3를 이어붙임
  const tx = 640, ty = 120, sc = 26;
  glowText("벡터를 이어 붙이면 닫힌 삼각형 (평형)", tx, ty - 20, { font: "bold 11.5px 'Malgun Gothic'", color: "#1e293b" });
  const p0 = [tx, ty];
  const p1 = [p0[0] + state.F1 * sc * Math.cos(state.a1 * Math.PI / 180), p0[1] - state.F1 * sc * Math.sin(state.a1 * Math.PI / 180)];
  const p2 = [p1[0] + state.F2 * sc * Math.cos(state.a2 * Math.PI / 180), p1[1] - state.F2 * sc * Math.sin(state.a2 * Math.PI / 180)];
  arrow(p0[0], p0[1], p1[0], p1[1], "#2563eb", "F₁", 2.5);
  arrow(p1[0], p1[1], p2[0], p2[1], "#16a34a", "F₂", 2.5);
  arrow(p2[0], p2[1], p0[0], p0[1], "#dc2626", "F₃", 2.5);
  // 성분 표
  const gx = 90, gy = 400;
  glowText("성분 계산 (ΣFx = 0, ΣFy = 0)", gx, gy - 12, { font: "bold 11.5px 'Malgun Gothic'", color: "#1e293b" });
  const c1 = components(state.F1, state.a1), c2 = components(state.F2, state.a2);
  const rows = [
    ["F₁", state.F1.toFixed(1), c1.x.toFixed(2), c1.y.toFixed(2)],
    ["F₂", state.F2.toFixed(1), c2.x.toFixed(2), c2.y.toFixed(2)],
    ["F₃", c.F3.toFixed(2), c.Fx.toFixed(2), c.Fy.toFixed(2)],
    ["합", "—", (c1.x + c2.x + c.Fx).toFixed(2), (c1.y + c2.y + c.Fy).toFixed(2)],
  ];
  glowText("힘      크기(N)    x성분     y성분", gx, gy + 12, { font: "bold 10.5px 'Consolas','Malgun Gothic'", color: "#475569" });
  rows.forEach((r, i) => glowText(`${r[0]}      ${r[1].padStart(6)}   ${r[2].padStart(7)}   ${r[3].padStart(7)}`,
    gx, gy + 34 + i * 20, { font: "11px 'Consolas','Malgun Gothic'", color: i === 3 ? "#166534" : "#1e293b" }));
  glowText("합이 (0, 0) → 평형 성립 ✓", gx, gy + 132, { font: "bold 11.5px 'Malgun Gothic'", color: "#166534" });
}
function loop() { state.time += 0.016; draw(); requestAnimationFrame(loop); }
function init() {
  $("#f1-slider").addEventListener("input", ev => { state.F1 = parseFloat(ev.target.value); $("#f1-out").textContent = state.F1.toFixed(1) + " N"; updateLive(); });
  $("#a1-slider").addEventListener("input", ev => { state.a1 = parseFloat(ev.target.value); $("#a1-out").textContent = state.a1 + "°"; updateLive(); });
  $("#f2-slider").addEventListener("input", ev => { state.F2 = parseFloat(ev.target.value); $("#f2-out").textContent = state.F2.toFixed(1) + " N"; updateLive(); });
  $("#a2-slider").addEventListener("input", ev => { state.a2 = parseFloat(ev.target.value); $("#a2-out").textContent = state.a2 + "°"; updateLive(); });
  updateLive();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") { document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init(); }
if (typeof module !== "undefined" && module.exports) module.exports = { state, updateLive, draw, cur, equilibrant3, resultant, components };
