/* 변압기 실험실 — V₂/V₁ = N₂/N₁ (일반물리학) */
"use strict";
const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);

/* ---------- 물리 엔진 ---------- */
/* 2차 전압: V₂ = V₁·N₂/N₁ */
function secondaryVoltage(V1, N1, N2) { return V1 * N2 / N1; }
/* 2차 전류 (이상 변압기): I₂ = I₁·N₁/N₂ */
function secondaryCurrent(I1, N1, N2) { return I1 * N1 / N2; }
/* 1차 전류: I₁ = P/V₁ */
function primaryCurrent(P, V1) { return P / V1; }
/* 입력/출력 전력 */
function power(V, I) { return V * I; }
/* 실제 효율 반영 */
function actualSecondary(V1, N1, N2, eff) { return secondaryVoltage(V1, N1, N2) * eff; }
/* 권선비 */
function turnsRatio(N1, N2) { return N2 / N1; }
if (typeof module !== "undefined" && module.exports) {
  module.exports = { secondaryVoltage, secondaryCurrent, primaryCurrent, power, actualSecondary, turnsRatio };
}

const state = { V1: 220, N1: 500, N2: 100, R: 10, eff: 0.95, time: 0 };

function cur() {
  const V2 = actualSecondary(state.V1, state.N1, state.N2, state.eff);
  const I2 = V2 / state.R;
  const P2 = power(V2, I2);
  const P1 = P2 / state.eff;
  const I1 = primaryCurrent(P1, state.V1);
  return { V2, I2, P1, P2, I1, ratio: turnsRatio(state.N1, state.N2) };
}

function updateLive() {
  const c = cur();
  const step = c.ratio > 1 ? "승압" : c.ratio < 1 ? "강압" : "1:1";
  $("#tr-out").innerHTML = `<span class="badge-on ${c.ratio > 1 ? "orange" : "blue"}">${step} 변압기 (${c.ratio.toFixed(2)}배)</span><br>
    <div class="data-card blue"><div class="dc-label">2차 전압 V₂</div><div class="dc-value">${c.V2.toFixed(1)}</div><div class="dc-unit">V</div></div>
    <div class="data-card orange"><div class="dc-label">2차 전류 I₂</div><div class="dc-value">${c.I2.toFixed(3)}</div><div class="dc-unit">A</div></div>
    <div class="data-card green"><div class="dc-label">효율 η</div><div class="dc-value">${(state.eff * 100).toFixed(0)}</div><div class="dc-unit">%</div></div><br>
    V₂ = V₁·N₂/N₁ = ${state.V1} × ${state.N2}/${state.N1} × η = <b>${c.V2.toFixed(1)} V</b><br>
    I₂ = V₂/R = ${c.V2.toFixed(1)}/${state.R} = ${c.I2.toFixed(3)} A · P₂ = ${c.P2.toFixed(1)} W<br>
    1차: P₁ = P₂/η = ${c.P1.toFixed(1)} W → I₁ = P₁/V₁ = <b>${c.I1.toFixed(4)} A</b><br>
    이상 변압기(I₁N₁ = I₂N₂)에서 전압은 올리면 전류는 내려가고, <b>전력은 보존</b>된다<br>
    <span class="hint">강압(전력 배전) ↔ 승압(송전) — 전력 손실 P = I²R이므로 송전 시 전압을 높여 전류를 낮추면 손실이 줄어든다. 실물 변압기는 철손·동손 때문에 η < 100%.</span>`;
}

const canvas = typeof document !== "undefined" ? document.getElementById("bench") : null;
let ctx = null;
if (canvas) { try { ctx = canvas.getContext("2d"); } catch (e) { ctx = null; } }
function glowText(t, x, y, o) { o = o || {}; ctx.save(); ctx.font = o.font || "13px 'Malgun Gothic'"; ctx.textAlign = o.align || "left"; ctx.fillStyle = o.color || "#1e293b"; ctx.fillText(t, x, y); ctx.restore(); }

function drawCoil(x, cy, turns, color, label, sub) {
  // 코일: 파형 세로 감기
  const h = 150, n = Math.min(24, Math.max(6, Math.round(turns / 40)));
  ctx.strokeStyle = color; ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const y = cy - h / 2 + h * i / n;
    const dx = (i % 2 === 0) ? 16 : 0;
    i === 0 ? ctx.moveTo(x + dx, y) : ctx.lineTo(x + dx, y);
  }
  // 감기 모양 (아치)
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const y = cy - h / 2 + h * i / n;
    ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 22, y + h / n / 2, x, y + h / n);
  }
  ctx.stroke();
  glowText(label, x + 30, cy - h / 2 - 14, { font: "bold 11.5px 'Malgun Gothic'", color });
  glowText(sub, x + 30, cy - h / 2 - 1, { font: "bold 10.5px 'Malgun Gothic'", color: "#475569" });
}

function draw() {
  if (!ctx) return;
  ctx.fillStyle = "#f5f2ea"; ctx.fillRect(0, 0, CW, CH);
  ctx.strokeStyle = "#b0a684"; ctx.lineWidth = 4; ctx.strokeRect(4, 4, CW - 8, CH - 8);
  const c = cur();
  glowText(`변압기 — N₁ ${state.N1}회 → N₂ ${state.N2}회 · V₁ ${state.V1} V`, 24, 40, { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  // 철심 (닫힌 사각형)
  const cx = 420, cy = 300, w = 300, h = 200;
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 18;
  ctx.strokeRect(cx - w / 2, cy - h / 2, w, h);
  ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 14;
  ctx.strokeRect(cx - w / 2, cy - h / 2, w, h);
  glowText("철심", cx, cy - 6, { font: "bold 12px 'Malgun Gothic'", color: "#475569", align: "center" });
  // 1차 코일 (왼쪽 다리)
  drawCoil(cx - w / 2 - 6, cy, state.N1, "#dc2626", "1차", `${state.N1}회 · ${state.V1} V`);
  // 2차 코일 (오른쪽 다리)
  drawCoil(cx + w / 2 - 6, cy, state.N2, "#1d4ed8", "2차", `${state.N2}회 · ${c.V2.toFixed(1)} V`);
  // 전압 파형 (아래): 1차 vs 2차 진폭
  const gy = 490, gx = 120, gw = 720;
  glowText("교류 전압 파형 (1차 빨강 · 2차 파랑)", gx, gy - 20, { font: "bold 11.5px 'Malgun Gothic'", color: "#1e293b" });
  const amp1 = 34, amp2 = Math.min(60, amp1 * (c.V2 / state.V1));
  [[amp1, "#dc2626"], [amp2, "#1d4ed8"]].forEach(([amp, col]) => {
    ctx.strokeStyle = col; ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i <= 240; i++) {
      const x = gx + gw * i / 240;
      const y = gy - Math.sin(i / 240 * Math.PI * 4) * amp;
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
  });
  glowText(`V₂/V₁ = ${(c.V2 / state.V1).toFixed(2)}`, gx + gw + 10, gy - 30, { font: "bold 11px 'Malgun Gothic'", color: "#7c2d12" });
  // 전력 보존 표시
  glowText(`P₁ = ${c.P1.toFixed(1)} W → P₂ = ${c.P2.toFixed(1)} W (η ${(state.eff * 100).toFixed(0)}%)`, 60, 100, { font: "bold 12px 'Malgun Gothic'", color: "#166534" });
  glowText(`I₁ = ${c.I1.toFixed(4)} A · I₂ = ${c.I2.toFixed(3)} A · I₁N₁ = I₂N₂ (이상)`, 60, 124, { font: "11.5px 'Malgun Gothic'", color: "#475569" });
}
function loop() { state.time += 0.016; draw(); requestAnimationFrame(loop); }
function init() {
  $("#n1-slider").addEventListener("input", ev => { state.N1 = parseInt(ev.target.value, 10); $("#n1-out").textContent = state.N1 + "회"; updateLive(); });
  $("#n2-slider").addEventListener("input", ev => { state.N2 = parseInt(ev.target.value, 10); $("#n2-out").textContent = state.N2 + "회"; updateLive(); });
  $("#v1-slider").addEventListener("input", ev => { state.V1 = parseInt(ev.target.value, 10); $("#v1-out").textContent = state.V1 + " V"; updateLive(); });
  $("#r-slider").addEventListener("input", ev => { state.R = parseInt(ev.target.value, 10); $("#r-out").textContent = state.R + " Ω"; updateLive(); });
  updateLive();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") { document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init(); }
if (typeof module !== "undefined" && module.exports) module.exports = { state, updateLive, draw, cur, secondaryVoltage, secondaryCurrent, primaryCurrent, power, actualSecondary, turnsRatio };
