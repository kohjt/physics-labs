/* 볼츠만 상수 실험실 — 다이오드 I-V로 k 측정 (일반물리학실험Ⅱ #26) */
"use strict";
const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);

/* ---------- 물리 ---------- */
const E_CHARGE = 1.602e-19;
/* 쇼클리 방정식: I = I₀(exp(eV/(nkT)) − 1) */
function diodeCurrent(V, I0, n, T) {
  const kT = 1.381e-23 * T / E_CHARGE;   // 열전압 (V) = kT/e
  return I0 * (Math.exp(V / (n * kT)) - 1);
}
/* 열전압 V_T = kT/e */
function thermalVoltage(T) { return 1.381e-23 * T / E_CHARGE; }
/* ln I – V 기울기 = e/(nkT) → k = e/(기울기·n·T) */
function boltzmannFromSlope(slope, n, T) { return E_CHARGE / (slope * n * T); }
/* 이론 기울기 (1/V) */
function theoreticalSlope(n, T) { return E_CHARGE / (n * 1.381e-23 * T); }

const state = { T: 300, n: 1.8, I0: 1e-9, V: 0.3, sweepMax: 0.6, time: 0 };
if (typeof module !== "undefined" && module.exports) module.exports = { diodeCurrent, thermalVoltage, boltzmannFromSlope, theoreticalSlope, E_CHARGE };

function cur() {
  const VT = thermalVoltage(state.T);
  const I = diodeCurrent(state.V, state.I0, state.n, state.T);
  const slope = theoreticalSlope(state.n, state.T);
  const kMeas = boltzmannFromSlope(slope, state.n, state.T);
  return { VT, I, slope, kMeas };
}
function updateLive() {
  const c = cur();
  $("#bo-out").innerHTML = `<span class="badge-on blue">T = ${state.T} K (${(state.T - 273).toFixed(0)}°C)</span><br>
    <div class="data-card blue"><div class="dc-label">열전압 V_T</div><div class="dc-value">${(c.VT * 1000).toFixed(1)}</div><div class="dc-unit">mV</div></div>
    <div class="data-card orange"><div class="dc-label">전류 I</div><div class="dc-value">${(c.I * 1000).toFixed(3)}</div><div class="dc-unit">mA</div></div>
    <div class="data-card green"><div class="dc-label">k (역산)</div><div class="dc-value">${(c.kMeas * 1e23).toFixed(3)}</div><div class="dc-unit">×10⁻²³ J/K</div></div><br>
    쇼클리 식: I = I₀(e^{eV/nkT} − 1) → V ≫ V_T에서 ln I ≈ ln I₀ + (e/nkT)V<br>
    <b>기울기 = e/(nkT)</b> = 1.602×10⁻¹⁹/(${state.n}×1.381×10⁻²³×${state.T}) = ${c.slope.toFixed(2)} /V<br>
    역산 k = e/(기울기·n·T) = <b>${(c.kMeas * 1e23).toFixed(3)}×10⁻²³ J/K</b> (참값 1.381×10⁻²³)<br>
    <span class="hint">ln I – V 그래프가 직선이고 그 기울기에서 볼츠만 상수를 얻는다. 온도 T를 알면 기울기로 k를 결정 — 열전압 V_T = kT/e ≈ 26 mV(300 K)가 다이오드 문턱 전압의 근원.</span>`;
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
  glowText(`볼츠만 상수 — 다이오드 I-V · T = ${state.T} K`, 24, 40, { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  // I-V 곡선
  const gx = 90, gy = 90, gw = 380, gh = 320;
  glowText("I – V 특성 곡선", gx, gy - 12, { font: "bold 11.5px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1; ctx.strokeRect(gx, gy, gw, gh);
  const Imax = diodeCurrent(state.sweepMax, state.I0, state.n, state.T);
  const X = V => gx + V / state.sweepMax * gw;
  const Y = I => gy + gh - Math.min(1, I / Imax) * gh;
  ctx.strokeStyle = "#1d4ed8"; ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let i = 0; i <= 200; i++) {
    const V = state.sweepMax * i / 200;
    const I = diodeCurrent(V, state.I0, state.n, state.T);
    i === 0 ? ctx.moveTo(X(V), Y(I)) : ctx.lineTo(X(V), Y(I));
  }
  ctx.stroke();
  ctx.fillStyle = "#dc2626";
  ctx.beginPath(); ctx.arc(X(state.V), Y(c.I), 6, 0, Math.PI * 2); ctx.fill();
  glowText(`V = ${state.V.toFixed(2)} V`, X(state.V), gy + gh + 18, { font: "bold 10.5px 'Malgun Gothic'", color: "#b91c1c", align: "center" });
  [0, 0.2, 0.4, 0.6].forEach(v => { if (v <= state.sweepMax) glowText(v.toFixed(1), X(v), gy + gh + 16, { font: "9.5px 'Malgun Gothic'", color: "#64748b", align: "center" }); });
  glowText("V (V)", gx + gw / 2, gy + gh + 34, { font: "bold 11px 'Malgun Gothic'", color: "#475569", align: "center" });
  glowText("I (mA)", gx - 6, gy - 4, { font: "bold 11px 'Malgun Gothic'", color: "#475569", align: "right" });
  // ln I – V (직선, 기울기 = e/nkT)
  const lx = 540, ly = 90, lw = 340, lh = 320;
  glowText("ln I – V (직선 기울기 = e/nkT)", lx, ly - 12, { font: "bold 11.5px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1; ctx.strokeRect(lx, ly, lw, lh);
  const vLo = 0.15, vHi = state.sweepMax;
  const lnI = V => Math.log(Math.max(diodeCurrent(V, state.I0, state.n, state.T), 1e-30));
  const y1 = lnI(vLo), y2 = lnI(vHi);
  const Xl = V => lx + (V - vLo) / (vHi - vLo) * lw;
  const Yl = v => ly + lh - (v - y1) / Math.max(1e-9, y2 - y1) * (lh - 20) - 10;
  ctx.strokeStyle = "#16a34a"; ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let i = 0; i <= 120; i++) {
    const V = vLo + (vHi - vLo) * i / 120;
    i === 0 ? ctx.moveTo(Xl(V), Yl(lnI(V))) : ctx.lineTo(Xl(V), Yl(lnI(V)));
  }
  ctx.stroke();
  ctx.fillStyle = "#dc2626";
  if (state.V >= vLo) { ctx.beginPath(); ctx.arc(Xl(state.V), Yl(lnI(state.V)), 6, 0, Math.PI * 2); ctx.fill(); }
  glowText(`기울기 = ${c.slope.toFixed(1)} /V → k = e/(기울기·n·T)`, lx + lw / 2, ly + lh + 50, { font: "bold 11px 'Malgun Gothic'", color: "#166534", align: "center" });
  glowText("V (V)", lx + lw / 2, ly + lh + 18, { font: "bold 11px 'Malgun Gothic'", color: "#475569", align: "center" });
  glowText("ln I", lx - 6, ly - 4, { font: "bold 11px 'Malgun Gothic'", color: "#475569", align: "right" });
  // 온도 효과
  glowText(`온도↑ → 기울기↓ (V_T = kT/e ↑) · 현재 V_T = ${(c.VT * 1000).toFixed(1)} mV`, 90, CH - 60, { font: "11.5px 'Malgun Gothic'", color: "#475569" });
  glowText("k = 1.381×10⁻²³ J/K · e = 1.602×10⁻¹⁹ C", 90, CH - 38, { font: "11.5px 'Malgun Gothic'", color: "#475569" });
}
function loop() { state.time += 0.016; draw(); requestAnimationFrame(loop); }
function init() {
  $("#t-slider").addEventListener("input", ev => { state.T = parseInt(ev.target.value, 10); $("#t-out").textContent = state.T + " K"; updateLive(); });
  $("#n-slider").addEventListener("input", ev => { state.n = parseFloat(ev.target.value); $("#n-out").textContent = state.n.toFixed(1); updateLive(); });
  $("#v-slider").addEventListener("input", ev => { state.V = parseFloat(ev.target.value); $("#v-out").textContent = state.V.toFixed(2) + " V"; updateLive(); });
  updateLive();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") { document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init(); }
if (typeof module !== "undefined" && module.exports) module.exports = { state, updateLive, draw, cur, diodeCurrent, thermalVoltage, boltzmannFromSlope, theoreticalSlope };
