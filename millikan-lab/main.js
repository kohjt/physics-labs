/* 밀리컨 기름방울 실험실 — q = mgd/V, 전하 양자화 (일반물리학) */
"use strict";
const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);

/* ---------- 물리 엔진 ---------- */
const E_CHARGE = 1.602e-19;
const G = 9.8;
const RHO_OIL = 900;   // kg/m³

/* 기름방울 질량: m = (4/3)πr³ρ */
function dropMass(r) { return (4 / 3) * Math.PI * r ** 3 * RHO_OIL; }
/* 균형 전압: qE = mg → V = mgd/q */
function balanceVoltage(m, d, q) { return m * G * d / q; }
/* 균형에서 전하 역산: q = mgd/V */
function chargeFromBalance(m, d, V) { return m * G * d / V; }
/* 종단속도로 반지름: r = √(9ηv/(2ρg)) (스토크스) */
function radiusFromTerminal(v, eta) {
  eta = eta || 1.8e-5;
  return Math.sqrt(9 * eta * v / (2 * RHO_OIL * G));
}
/* 전하 양자화: n = q/e (정수 반올림)와 오차 */
function quantumNumber(q) { return Math.round(q / E_CHARGE); }
function quantizationError(q) {
  const n = quantumNumber(q);
  return Math.abs(q - n * E_CHARGE) / E_CHARGE;   // e 단위 오차
}

const state = {
  r: 1.0e-6,      // 방울 반지름 (m)
  n: 3,           // 전자 수 (실제 전하는 사용자가 모름 — 측정으로 찾는 것)
  d: 0.005,       // 극판 간격 (m)
  V: 0,           // 인가 전압 (V)
  time: 0, drops: [],
};

function cur() {
  const m = dropMass(state.r);
  const q = state.n * E_CHARGE;
  const Vbal = balanceVoltage(m, state.d, q);
  const qMeasured = state.V !== 0 ? chargeFromBalance(m, state.d, state.V) : 0;
  return { m, q, Vbal, qMeasured, nMeasured: state.V !== 0 ? quantumNumber(qMeasured) : 0, err: state.V !== 0 ? quantizationError(qMeasured) : 0 };
}

function updateLive() {
  const c = cur();
  const balanced = Math.abs(state.V - c.Vbal) / Math.max(c.Vbal, 1) < 0.02;
  $("#mil-out").innerHTML = `<span class="badge-on ${balanced ? "green" : "blue"}">${balanced ? "⚖️ 방울 정지 — qE = mg" : (state.V < c.Vbal ? "아래로 낙하 (전기력 부족)" : "위로 상승 (전기력 과다)")}</span><br>
    <div class="data-card blue"><div class="dc-label">방울 질량 m</div><div class="dc-value">${(c.m * 1e12).toFixed(2)}</div><div class="dc-unit">pg</div></div>
    <div class="data-card orange"><div class="dc-label">균형 전압 V</div><div class="dc-value">${c.Vbal.toFixed(0)}</div><div class="dc-unit">V</div></div>
    <div class="data-card green"><div class="dc-label">측정 전하 q</div><div class="dc-value">${(c.qMeasured / E_CHARGE).toFixed(2)}</div><div class="dc-unit">e</div></div><br>
    m = 4/3·πr³ρ = 4/3·π×(${(state.r * 1e6).toFixed(2)}µm)³×900 = ${(c.m * 1e12).toFixed(2)} pg<br>
    균형: qE = mg → q·(V/d) = mg → <b>V = mgd/q</b> = ${(c.m * 1e12).toFixed(2)}pg×9.8×${(state.d * 1e3).toFixed(1)}mm / (${state.n}e) = <b>${c.Vbal.toFixed(0)} V</b><br>
    역산: q = mgd/V = ${(c.qMeasured / E_CHARGE).toFixed(3)}e → 정수 ${c.nMeasured}에 가장 가까움 (오차 ${(c.err * 100).toFixed(1)}%)<br>
    <span class="hint">밀리컨의 핵심: 수백 개 방울을 반복 측정하면 전하가 <b>e = 1.602×10⁻¹⁹ C의 정수배</b>로만 나타난다 — 전하의 양자화 증명. 실제로는 떠오르는/내려가는 속도를 재서 반지름과 전하를 함께 구한다.</span>`;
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
  glowText(`밀리컨 기름방울 — qE = mg · 전하 양자화`, 24, 40, { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  // 평행판 축전기
  const px = 150, pyTop = 120, pw = 300, ph = 200;
  ctx.fillStyle = "#94a3b8"; ctx.fillRect(px, pyTop, pw, 14);
  ctx.fillRect(px, pyTop + ph - 14, pw, 14);
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 2;
  ctx.strokeRect(px, pyTop, pw, 14); ctx.strokeRect(px, pyTop + ph - 14, pw, 14);
  // 극성
  glowText("+", px + pw + 14, pyTop + 12, { font: "bold 16px 'Malgun Gothic'", color: "#dc2626" });
  glowText("−", px + pw + 14, pyTop + ph - 2, { font: "bold 16px 'Malgun Gothic'", color: "#1d4ed8" });
  glowText(`d = ${(state.d * 1e3).toFixed(1)} mm`, px + pw / 2, pyTop - 12, { font: "bold 11.5px 'Malgun Gothic'", color: "#475569", align: "center" });
  // 전기장 화살표 (위 → 아래)
  ctx.strokeStyle = "rgba(29,78,216,.35)"; ctx.lineWidth = 1.5;
  for (let i = 0; i < 9; i++) {
    const ax = px + 20 + i * 33;
    ctx.beginPath(); ctx.moveTo(ax, pyTop + 20); ctx.lineTo(ax, pyTop + ph - 24); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ax, pyTop + ph - 24); ctx.lineTo(ax - 4, pyTop + ph - 30); ctx.lineTo(ax + 4, pyTop + ph - 30); ctx.closePath(); ctx.fillStyle = "rgba(29,78,216,.35)"; ctx.fill();
  }
  // 방울 (정지/이동)
  const dropY = pyTop + ph / 2 + (state.drops.length ? Math.sin(state.time * 3) * 18 : 0);
  const R = Math.min(16, state.r * 4e6);
  ctx.fillStyle = "#b45309";
  ctx.beginPath(); ctx.arc(px + pw / 2, pyTop + ph / 2, R, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#7c2d12"; ctx.lineWidth = 1.5; ctx.stroke();
  // 힘 표시
  ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(px + pw / 2 + 30, pyTop + ph / 2); ctx.lineTo(px + pw / 2 + 30, pyTop + ph / 2 + 40); ctx.stroke();
  glowText("mg", px + pw / 2 + 36, pyTop + ph / 2 + 44, { font: "bold 11px 'Malgun Gothic'", color: "#dc2626" });
  const balanced = Math.abs(state.V - c.Vbal) / Math.max(c.Vbal, 1) < 0.02;
  ctx.strokeStyle = "#16a34a"; ctx.lineWidth = 2.5;
  const len = Math.min(50, 50 * (state.V / Math.max(c.Vbal, 1)));
  ctx.beginPath(); ctx.moveTo(px + pw / 2 - 30, pyTop + ph / 2); ctx.lineTo(px + pw / 2 - 30, pyTop + ph / 2 - len); ctx.stroke();
  glowText("qE", px + pw / 2 - 56, pyTop + ph / 2 - len / 2, { font: "bold 11px 'Malgun Gothic'", color: "#166534" });
  glowText(balanced ? "정지 (평형)" : (state.V < c.Vbal ? "낙하 ↓" : "상승 ↑"), px + pw / 2, pyTop + ph + 26,
    { font: "bold 12px 'Malgun Gothic'", color: balanced ? "#166534" : "#b91c1c", align: "center" });
  // 전압 슬라이더 표시
  glowText(`인가 전압 V = ${state.V.toFixed(0)} V (균형 ${c.Vbal.toFixed(0)} V)`, 60, 100, { font: "bold 12px 'Malgun Gothic'", color: "#1d4ed8" });
  // 전하 양자화 확인 그래프
  const gx = 560, gy = 120, gw = 340, gh = 260;
  glowText("측정 전하 — e의 정수배만! (양자화)", gx, gy - 14, { font: "bold 12px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1; ctx.strokeRect(gx, gy, gw, gh);
  const nMax = 6;
  for (let n = 0; n <= nMax; n++) {
    const xx = gx + n / nMax * gw;
    ctx.strokeStyle = "#16a34a"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(xx, gy + gh - 10); ctx.lineTo(xx, gy + gh - 60); ctx.stroke();
    glowText(`${n}e`, xx, gy + gh + 16, { font: "10px 'Malgun Gothic'", color: "#166534", align: "center" });
  }
  // 현재 측정점
  if (state.V !== 0) {
    const qn = Math.min(nMax, Math.max(0, c.qMeasured / E_CHARGE));
    const xx = gx + qn / nMax * gw;
    ctx.fillStyle = "#dc2626";
    ctx.beginPath(); ctx.arc(xx, gy + gh - 90, 7, 0, Math.PI * 2); ctx.fill();
    glowText(`${c.qMeasured / E_CHARGE < 0.01 ? "0" : (c.qMeasured / E_CHARGE).toFixed(2)}e`, xx, gy + gh - 104,
      { font: "bold 11px 'Malgun Gothic'", color: "#b91c1c", align: "center" });
  }
  glowText("같은 방울로 전압만 바꿔 q를 여러 번 재도", gx, gy + gh + 40, { font: "10.5px 'Malgun Gothic'", color: "#64748b" });
  glowText("전하가 e의 정수배에만 떨어진다 = 전하 양자화", gx, gy + gh + 58, { font: "10.5px 'Malgun Gothic'", color: "#64748b" });
  // 공식
  glowText("qE = mg → q·(V/d) = mg → q = mgd/V · e = 1.602×10⁻¹⁹ C", 60, CH - 34, { font: "12px 'Malgun Gothic'", color: "#475569" });
}
function loop() {
  state.time += 0.016;
  draw();
  requestAnimationFrame(loop);
}
function init() {
  $("#r-slider").addEventListener("input", ev => { state.r = parseFloat(ev.target.value) * 1e-6; $("#r-out").textContent = parseFloat(ev.target.value).toFixed(1) + " µm"; updateLive(); });
  $("#v-slider").addEventListener("input", ev => { state.V = parseFloat(ev.target.value); $("#v-out").textContent = state.V.toFixed(0) + " V"; updateLive(); });
  $("#bal-btn").addEventListener("click", () => { const c = cur(); state.V = Math.round(c.Vbal); $("#v-slider").value = state.V; $("#v-out").textContent = state.V + " V"; updateLive(); });
  updateLive();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") { document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init(); }
if (typeof module !== "undefined" && module.exports) module.exports = { state, updateLive, draw, cur, dropMass, balanceVoltage, chargeFromBalance, radiusFromTerminal, quantumNumber, quantizationError };
