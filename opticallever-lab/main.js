/* 광학 지레 실험실 — 얇은 판 두께 측정 (일반물리학실험Ⅰ #3) */
"use strict";
const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);

/* 광학 지레: 거울이 θ 회전하면 반사광은 2θ 회전
 * 지레 변위 Δx = b·tan(2θ) ≈ 2bθ (b: 거울~눈금 거리)
 * 두께 추정: 판 위 세 다리(높이 h 간격 L) → 거울 기울기 tanθ = (2d − h)/L 같은 기하 관계
 * 교재식: d = (Δx/2b)·(L/2)... 단순화: d ∝ Δx·L/(2b·S) 형태
 */
function leverShift(thetaDeg, b) { return b * Math.tan(2 * thetaDeg * Math.PI / 180); }
/* 판 두께로부터 기울기: 지레 발 간격 L, 판 두께 d → θ ≈ tan θ = (Δ높이)/L */
function mirrorTilt(d, L) { return Math.atan(2 * d / L) * 180 / Math.PI; }
/* 두께 역산: d = (Δx/(2b))·L/4  (소각 근사, 교재 유도 형태) */
function thicknessFromShift(dx, b, L) { return dx * L / (4 * b); }
if (typeof module !== "undefined" && module.exports) module.exports = { leverShift, mirrorTilt, thicknessFromShift };

const state = { d: 0.05, L: 0.05, b: 1.0, time: 0 };
function cur() {
  const th = mirrorTilt(state.d, state.L);
  const dx = leverShift(th, state.b);
  return { theta: th, dx: dx * 1000, dBack: thicknessFromShift(dx, state.b, state.L) * 1000 };
}
function updateLive() {
  const c = cur();
  $("#ol-out").innerHTML = `<span class="badge-on blue">판 두께 d = ${(state.d * 1000).toFixed(1)} mm</span><br>
    <div class="data-card blue"><div class="dc-label">거울 회전 θ</div><div class="dc-value">${c.theta.toFixed(3)}</div><div class="dc-unit">°</div></div>
    <div class="data-card orange"><div class="dc-label">지레 변위 Δx</div><div class="dc-value">${c.dx.toFixed(2)}</div><div class="dc-unit">mm</div></div>
    <div class="data-card green"><div class="dc-label">역산 두께</div><div class="dc-value">${c.dBack.toFixed(1)}</div><div class="dc-unit">mm</div></div><br>
    반사 법칙: 거울이 θ만큼 기울면 반사광은 <b>2θ</b> 회전 → 변위가 2배로 증폭<br>
    Δx = b·tan(2θ) ≈ 2bθ (b = 거울~눈금 거리 = ${state.b.toFixed(2)} m)<br>
    다리 간격 L = ${(state.L * 1000).toFixed(0)} mm, 판 두께 d → tan θ ≈ 2d/L<br>
    역산: d = Δx·L/(4b) = <b>${c.dBack.toFixed(1)} mm</b> (참값 ${(state.d * 1000).toFixed(1)} mm)<br>
    <span class="hint">얇은 판(수 μm~수십 μm)은 직접 재기 어렵다. 광학 지레는 거울의 작은 회전을 먼 거리의 큰 변위로 바꿔 <b>민감도를 수백 배 증폭</b> — 이 원리는 검류계·원자현미경(AFM)에도 쓰인다.</span>`;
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
  glowText("광학 지레 — 거울 회전을 지레 변위로 증폭", 24, 40, { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  // 판 (얇은 시료)
  const px = 120, py = 380;
  ctx.fillStyle = "#94a3b8"; ctx.fillRect(px, py, 200, Math.max(4, state.d * 900));
  glowText(`얇은 판 (d = ${(state.d * 1000).toFixed(1)} mm)`, px + 100, py + 26, { font: "bold 11px 'Malgun Gothic'", color: "#475569", align: "center" });
  // 다리 3개
  ctx.fillStyle = "#334155";
  ctx.fillRect(px + 6, py - 10, 6, 10);
  ctx.fillRect(px + 190, py - 10, 6, 10);
  glowText("지레 다리 (L 간격)", px + 100, py - 20, { font: "bold 10px 'Malgun Gothic'", color: "#334155", align: "center" });
  // 거울 (기울어진)
  const mx = 420, my = 300;
  const th = c.theta * Math.PI / 180;
  ctx.save(); ctx.translate(mx, my); ctx.rotate(-th);
  ctx.fillStyle = "#bfdbfe"; ctx.fillRect(-6, -60, 12, 120);
  ctx.strokeStyle = "#1d4ed8"; ctx.lineWidth = 2; ctx.strokeRect(-6, -60, 12, 120);
  ctx.restore();
  glowText("거울", mx, my - 74, { font: "bold 11px 'Malgun Gothic'", color: "#1d4ed8", align: "center" });
  glowText(`θ = ${c.theta.toFixed(3)}°`, mx + 16, my + 78, { font: "bold 10.5px 'Malgun Gothic'", color: "#1d4ed8" });
  // 입사광·반사광
  ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(mx - 60, my - 90); ctx.lineTo(mx, my); ctx.stroke();
  const refAng = -Math.PI / 2 + 2 * th;   // 2θ 회전
  const Lr = 240;
  ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx + Lr * Math.cos(refAng + Math.PI / 2), my - Lr * Math.abs(Math.sin(refAng + Math.PI / 2)));
  ctx.stroke();
  glowText("입사광", mx - 96, my - 96, { font: "10.5px 'Malgun Gothic'", color: "#b91c1c" });
  glowText("반사광 (2θ 회전)", mx + 90, my - 150, { font: "10.5px 'Malgun Gothic'", color: "#b91c1c" });
  // 눈금자 (먼 거리 b)
  const scx = mx + 180, scy = 120;
  ctx.fillStyle = "#fef9c3"; ctx.fillRect(scx, scy, 300, 26);
  ctx.strokeStyle = "#a16207"; ctx.lineWidth = 1; ctx.strokeRect(scx, scy, 300, 26);
  for (let i = 0; i <= 30; i++) {
    ctx.strokeStyle = "#a16207"; ctx.lineWidth = i % 5 === 0 ? 1.4 : 0.8;
    ctx.beginPath(); ctx.moveTo(scx + i * 10, scy); ctx.lineTo(scx + i * 10, scy + (i % 5 === 0 ? 14 : 7)); ctx.stroke();
  }
  glowText("눈금 (mm)", scx + 150, scy - 8, { font: "bold 10.5px 'Malgun Gothic'", color: "#a16207", align: "center" });
  glowText(`Δx = ${c.dx.toFixed(2)} mm`, scx + 150, scy + 44, { font: "bold 12px 'Malgun Gothic'", color: "#b91c1c", align: "center" });
  glowText(`b = ${state.b.toFixed(2)} m`, mx + 60, scy + 44, { font: "bold 11px 'Malgun Gothic'", color: "#475569" });
  // 공식
  glowText("Δx = b·tan(2θ) ≈ 2bθ · tanθ ≈ 2d/L → d = Δx·L/(4b)", 90, CH - 36, { font: "12px 'Malgun Gothic'", color: "#475569" });
}
function loop() { state.time += 0.016; draw(); requestAnimationFrame(loop); }
function init() {
  $("#d-slider").addEventListener("input", ev => { state.d = parseFloat(ev.target.value) / 1000; $("#d-out").textContent = parseFloat(ev.target.value).toFixed(1) + " mm"; updateLive(); });
  $("#l-slider").addEventListener("input", ev => { state.L = parseFloat(ev.target.value) / 1000; $("#l-out").textContent = ev.target.value + " mm"; updateLive(); });
  $("#b-slider").addEventListener("input", ev => { state.b = parseFloat(ev.target.value); $("#b-out").textContent = state.b.toFixed(2) + " m"; updateLive(); });
  updateLive();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") { document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init(); }
if (typeof module !== "undefined" && module.exports) module.exports = { state, updateLive, draw, cur, leverShift, mirrorTilt, thicknessFromShift };
