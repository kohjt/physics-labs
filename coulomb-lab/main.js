/* 쿨롱 법칙 실험실 — F = k·q₁q₂/r² (일반물리학실험Ⅱ #17) */
"use strict";
const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);

/* ---------- 물리 ---------- */
const K_E = 8.99e9;                       // 쿨롱 상수 (N·m²/C²)
function coulombForce(q1, q2, r) { return K_E * q1 * q2 / (r * r); }
function electricField(q, r) { return K_E * q / (r * r); }
/* 저울 방식: 두 금속구가 접촉 후 같은 전하로 나뉨 (q/2) */
function sharedCharge(q, n) { return q / n; }
/* 미지 전하 역산: F = k q1 q2/r² → q2 = F r²/(k q1) */
function solveCharge(F, q1, r) { return F * r * r / (K_E * q1); }
if (typeof module !== "undefined" && module.exports) module.exports = { coulombForce, electricField, sharedCharge, solveCharge, K_E };

const state = { q1: 2.0e-8, q2: 2.0e-8, r: 0.10, time: 0 };

function cur() {
  const F = coulombForce(state.q1, state.q2, state.r);
  const E = electricField(state.q1, state.r);
  return { F, E, repulsive: state.q1 * state.q2 > 0 };
}
function updateLive() {
  const c = cur();
  $("#cou-out").innerHTML = `<span class="badge-on ${c.repulsive ? "red" : "blue"}">${c.repulsive ? "반발력 (같은 부호)" : "인력 (다른 부호)"}</span><br>
    <div class="data-card blue"><div class="dc-label">전기력 F</div><div class="dc-value">${(c.F * 1e6).toFixed(2)}</div><div class="dc-unit">µN</div></div>
    <div class="data-card orange"><div class="dc-label">전기장 E</div><div class="dc-value">${(c.E / 1000).toFixed(1)}</div><div class="dc-unit">kN/C</div></div>
    <div class="data-card green"><div class="dc-label">거리 r</div><div class="dc-value">${(state.r * 100).toFixed(0)}</div><div class="dc-unit">cm</div></div><br>
    F = k·q₁q₂/r² = 8.99×10⁹ × ${state.q1.toExponential(1)} × ${state.q2.toExponential(1)} / ${state.r}² = <b>${(c.F * 1e6).toFixed(2)} µN</b><br>
    r이 2배 → F가 <b>1/4</b> (역제곱) · q가 2배 → F가 2배 (비례)<br>
    q₂ = F·r²/(k·q₁) → 저울로 힘을 재면 미지 전하를 구할 수 있음<br>
    <span class="hint">비틀림 저울(쿨롱, 1785): 대전된 두 구 사이 힘을 비틀림각으로 측정 → F ∝ q₁q₂/r². 이 힘으로 전하의 단위(C)와 k = 1/(4πε₀)가 정의된다.</span>`;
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
  glowText("쿨롱 법칙 — F = k·q₁q₂/r²", 24, 40, { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  const cy = 300, cx = 480;
  const px = 240 + state.r * 900;            // 거리 시각화
  // 두 전하
  const drawCharge = (x, q, label) => {
    const r = 18 + Math.min(18, Math.abs(q) * 4e8);
    ctx.fillStyle = q > 0 ? "#dc2626" : "#2563eb";
    ctx.beginPath(); ctx.arc(x, cy, r, 0, Math.PI * 2); ctx.fill();
    glowText(q > 0 ? "+" : "−", x, cy + 6, { font: "bold 18px 'Malgun Gothic'", color: "#fff", align: "center" });
    glowText(label, x, cy + r + 22, { font: "bold 11px 'Malgun Gothic'", color: "#1e293b", align: "center" });
  };
  drawCharge(cx - px / 2, state.q1, `q₁ = ${state.q1.toExponential(1)} C`);
  drawCharge(cx + px / 2, state.q2, `q₂ = ${state.q2.toExponential(1)} C`);
  // 힘 화살표
  const dir = c.repulsive ? 1 : -1;
  const arrowLen = Math.min(120, 20 + Math.sqrt(c.F) * 60);
  const x1 = cx - px / 2, x2 = cx + px / 2;
  [[x1, -dir], [x2, dir]].forEach(([bx, sgn]) => {
    ctx.strokeStyle = "#16a34a"; ctx.lineWidth = 3;
    const s = bx, e = bx + sgn * arrowLen;
    ctx.beginPath(); ctx.moveTo(s, cy); ctx.lineTo(e, cy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(e, cy); ctx.lineTo(e - sgn * 9, cy - 6); ctx.lineTo(e - sgn * 9, cy + 6); ctx.closePath();
    ctx.fillStyle = "#16a34a"; ctx.fill();
  });
  glowText(`F = ${(c.F * 1e6).toFixed(2)} µN`, cx, cy - 46, { font: "bold 13px 'Malgun Gothic'", color: "#166534", align: "center" });
  glowText(`r = ${(state.r * 100).toFixed(0)} cm`, cx, cy + 62, { font: "bold 12px 'Malgun Gothic'", color: "#475569", align: "center" });
  ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 1; ctx.setLineDash([4, 3]);
  ctx.beginPath(); ctx.moveTo(x1, cy + 40); ctx.lineTo(x2, cy + 40); ctx.stroke(); ctx.setLineDash([]);
  // F–r 그래프 (역제곱)
  const gx = 130, gy = 400, gw = 700, gh = 120;
  glowText("F – r (역제곱 법칙) · F–1/r²은 직선", gx, gy - 12, { font: "bold 11.5px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1; ctx.strokeRect(gx, gy, gw, gh);
  const rMax = 0.3, Fmax = coulombForce(state.q1, state.q2, 0.02) * 1e6;
  ctx.strokeStyle = "#2563eb"; ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let i = 0; i <= 200; i++) {
    const rr = 0.02 + (rMax - 0.02) * i / 200;
    const FF = coulombForce(state.q1, state.q2, rr) * 1e6;
    const X = gx + (rr / rMax) * gw, Y = gy + gh - Math.min(gh, FF / Fmax * gh);
    i === 0 ? ctx.moveTo(X, Y) : ctx.lineTo(X, Y);
  }
  ctx.stroke();
  ctx.fillStyle = "#dc2626";
  ctx.beginPath(); ctx.arc(gx + state.r / rMax * gw, gy + gh - Math.min(gh, c.F * 1e6 / Fmax * gh), 6, 0, Math.PI * 2); ctx.fill();
  glowText("r (m)", gx + gw / 2, gy + gh + 18, { font: "10.5px 'Malgun Gothic'", color: "#475569", align: "center" });
}
function loop() { state.time += 0.016; draw(); requestAnimationFrame(loop); }
function init() {
  $("#q1-slider").addEventListener("input", ev => { state.q1 = parseFloat(ev.target.value) * 1e-8; $("#q1-out").textContent = (state.q1 * 1e8).toFixed(1) + " ×10⁻⁸ C"; updateLive(); });
  $("#q2-slider").addEventListener("input", ev => { state.q2 = parseFloat(ev.target.value) * 1e-8; $("#q2-out").textContent = (state.q2 * 1e8).toFixed(1) + " ×10⁻⁸ C"; updateLive(); });
  $("#r-slider").addEventListener("input", ev => { state.r = parseFloat(ev.target.value) / 100; $("#r-out").textContent = ev.target.value + " cm"; updateLive(); });
  updateLive();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") { document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init(); }
if (typeof module !== "undefined" && module.exports) module.exports = { state, updateLive, draw, cur, coulombForce, electricField, sharedCharge, solveCharge, K_E };
