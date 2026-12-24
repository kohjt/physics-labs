/* 홀 효과 실험실 — V_H = I·B/(n·e·t) (일반물리학) */
"use strict";
const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);

/* ---------- 물리 엔진 ---------- */
const E_CHARGE = 1.602e-19;
/* 홀 전압 (V): V_H = I·B/(n·e·t) */
function hallVoltage(I, B, n, t) { return I * B / (n * E_CHARGE * t); }
/* 캐리어 밀도 역산: n = I·B/(e·t·V_H) */
function carrierDensity(I, B, t, VH) { return I * B / (E_CHARGE * t * VH); }
/* 홀 계수: R_H = 1/(n·e) — 부호가 캐리어 종류 결정 */
function hallCoefficient(n, type) { return (type === "p" ? 1 : -1) / (n * E_CHARGE); }
/* 캐리어 속도: v = I/(n·e·A) */
function driftVelocity(I, n, A) { return I / (n * E_CHARGE * A); }

/* 재료 프리셋 (n: m⁻³, type) */
const MATERIALS = [
  { id: "cu", name: "구리 (금속, 전자)", n: 8.5e28, type: "n", color: "#d97706" },
  { id: "si-n", name: "n형 실리콘", n: 1.0e22, type: "n", color: "#3b82f6" },
  { id: "si-p", name: "p형 실리콘", n: 1.0e22, type: "p", color: "#dc2626" },
  { id: "inas", name: "InAs (반도체)", n: 2.0e22, type: "n", color: "#16a34a" },
];
if (typeof module !== "undefined" && module.exports) {
  module.exports = { hallVoltage, carrierDensity, hallCoefficient, driftVelocity, MATERIALS, E_CHARGE };
}

const state = { mat: MATERIALS[1], I: 0.05, B: 0.5, t: 0.5e-3, time: 0 };

function cur() {
  const VH = hallVoltage(state.I, state.B, state.mat.n, state.t);
  const RH = hallCoefficient(state.mat.n, state.mat.type);
  return { VH, RH, sign: state.mat.type === "p" ? "+" : "−" };
}

function updateLive() {
  const c = cur();
  const vh_mV = c.VH * 1e3;
  $("#hall-out").innerHTML = `<span class="badge-on ${state.mat.type === "p" ? "orange" : "blue"}">${state.mat.name} — 캐리어 ${state.mat.type === "p" ? "정공(+)" : "전자(−)"}</span><br>
    <div class="data-card blue"><div class="dc-label">홀 전압 V_H</div><div class="dc-value">${vh_mV.toFixed(3)}</div><div class="dc-unit">mV</div></div>
    <div class="data-card orange"><div class="dc-label">캐리어 밀도 n</div><div class="dc-value">${state.mat.n.toExponential(1)}</div><div class="dc-unit">m⁻³</div></div>
    <div class="data-card ${state.mat.type === "p" ? "red" : "green"}"><div class="dc-label">홀 계수 R_H</div><div class="dc-value">${c.RH.toExponential(1)}</div><div class="dc-unit">m³/C</div></div><br>
    V_H = I·B/(n·e·t) = ${state.I}×${state.B}/(${state.mat.n.toExponential(1)}×1.6×10⁻¹⁹×${(state.t * 1e3).toFixed(1)}mm) = <b>${vh_mV.toFixed(3)} mV</b><br>
    R_H = 1/(n·e) = ${Math.abs(c.RH).toExponential(2)} m³/C — 부호 ${c.sign} (${state.mat.type === "p" ? "정공이면 +" : "전자면 −"})<br>
    V_H는 <b>B에 비례·I에 비례</b> → V_H–B 기울기에서 n을 구한다<br>
    <span class="hint">홀 효과: 전류가 흐르는 도체에 수직 자기장을 걸면 캐리어가 로렌츠 힘(F = qv×B)으로 한쪽으로 몰려 <b>횡방향 전압(홀 전압)</b>이 생긴다. 전압의 <b>부호</b>로 캐리어 종류(전자/정공)를 판별 — 반도체 연구의 기본 도구.</span>`;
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
  glowText(`홀 효과 — ${state.mat.name} · I ${(state.I * 1000).toFixed(0)} mA · B ${state.B} T`, 24, 40, { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  // 시료 (직사각형 판)
  const sx = 140, sy = 150, sw = 320, sh = 140;
  ctx.fillStyle = state.mat.color; ctx.globalAlpha = .35;
  ctx.fillRect(sx, sy, sw, sh); ctx.globalAlpha = 1;
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 2.5; ctx.strokeRect(sx, sy, sw, sh);
  // 자기장 (화면 안쪽 ⊗)
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) {
    const bx2 = sx + 40 + i * 60, by2 = sy + 30 + j * 40;
    ctx.strokeStyle = "rgba(29,78,216,.5)"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(bx2, by2, 8, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx2 - 5, by2 - 5); ctx.lineTo(bx2 + 5, by2 + 5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx2 + 5, by2 - 5); ctx.lineTo(bx2 - 5, by2 + 5); ctx.stroke();
  }
  glowText(`B = ${state.B} T (화면 안쪽 ⊗)`, sx + sw / 2, sy - 12, { font: "bold 11.5px 'Malgun Gothic'", color: "#1d4ed8", align: "center" });
  // 전류 방향
  ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(sx - 40, sy + sh / 2); ctx.lineTo(sx, sy + sh / 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(sx, sy + sh / 2); ctx.lineTo(sx - 10, sy + sh / 2 - 6); ctx.lineTo(sx - 10, sy + sh / 2 + 6); ctx.closePath(); ctx.fillStyle = "#dc2626"; ctx.fill();
  glowText(`I = ${(state.I * 1000).toFixed(0)} mA →`, sx - 46, sy + sh / 2 - 12, { font: "bold 11px 'Malgun Gothic'", color: "#b91c1c", align: "right" });
  // 캐리어 이동 (로렌츠 힘으로 위/아래로 몰림)
  const up = state.mat.type === "n";
  for (let k = 0; k < 8; k++) {
    const px2 = sx + 30 + k * 36, py2 = up ? sy + 22 : sy + sh - 22;
    ctx.fillStyle = state.mat.type === "p" ? "#dc2626" : "#1d4ed8";
    ctx.beginPath(); ctx.arc(px2, py2, 4, 0, Math.PI * 2); ctx.fill();
  }
  glowText(up ? "전자(−) → 위로 몰림" : "정공(+) → 아래로 몰림", sx + sw / 2, sy + sh + 22, { font: "bold 11px 'Malgun Gothic'", color: up ? "#1d4ed8" : "#b91c1c", align: "center" });
  // 홀 전압 (횡방향 단자)
  const vTop = state.mat.type === "n" ? "−" : "+", vBot = state.mat.type === "n" ? "+" : "−";
  glowText(`${vTop}  V_H`, sx + sw + 16, sy + 10, { font: "bold 12px 'Malgun Gothic'", color: "#7c2d12" });
  glowText(`${vBot}`, sx + sw + 16, sy + sh - 4, { font: "bold 12px 'Malgun Gothic'", color: "#7c2d12" });
  glowText(`${(c.VH * 1e3).toFixed(3)} mV`, sx + sw + 16, sy + sh / 2, { font: "bold 13px 'Malgun Gothic'", color: "#166534" });
  // V_H–B 그래프
  const gx = 600, gy = 140, gw = 320, gh = 280;
  glowText("V_H – B 그래프 (기울기 = I/(n·e·t))", gx, gy - 14, { font: "bold 12px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1; ctx.strokeRect(gx, gy, gw, gh);
  const Bmax = 2, VHmax = hallVoltage(state.I, Bmax, state.mat.n, state.t) * 1e3 * 1.1;
  ctx.strokeStyle = "#16a34a"; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(gx, gy + gh);
  ctx.lineTo(gx + gw, gy + gh - VHmax / VHmax * gh);
  ctx.stroke();
  // 비교: 다른 재료 곡선
  MATERIALS.filter(m => m.id !== state.mat.id).forEach(m => {
    const slope = hallVoltage(state.I, 1, m.n, state.t) * 1e3;
    ctx.strokeStyle = "rgba(148,163,184,.4)"; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(gx, gy + gh);
    ctx.lineTo(gx + gw, gy + gh - slope * Bmax / VHmax * gh);
    ctx.stroke();
  });
  // 현재 점
  ctx.fillStyle = "#dc2626";
  ctx.beginPath(); ctx.arc(gx + state.B / Bmax * gw, gy + gh - (c.VH * 1e3) / VHmax * gh, 7, 0, Math.PI * 2); ctx.fill();
  [0, 0.5, 1, 1.5, 2].forEach(bv => glowText(bv + "T", gx + bv / Bmax * gw, gy + gh + 16, { font: "10px 'Malgun Gothic'", color: "#64748b", align: "center" }));
  glowText("B (T)", gx + gw / 2, gy + gh + 34, { font: "bold 11px 'Malgun Gothic'", color: "#475569", align: "center" });
  glowText("V_H (mV)", gx - 6, gy - 4, { font: "bold 11px 'Malgun Gothic'", color: "#475569", align: "right" });
  glowText("금속은 n이 커서 V_H가 아주 작다(µV급) — 반도체에서 측정이 쉽다", gx + gw / 2, gy + gh + 54, { font: "10.5px 'Malgun Gothic'", color: "#64748b", align: "center" });
}
function loop() { state.time += 0.016; draw(); requestAnimationFrame(loop); }
function init() {
  document.querySelectorAll("[data-m]").forEach(b => b.addEventListener("click", () => {
    state.mat = MATERIALS.find(m => m.id === b.dataset.m);
    document.querySelectorAll("[data-m]").forEach(x => x.classList.toggle("on", x === b));
    updateLive();
  }));
  $("#i-slider").addEventListener("input", ev => { state.I = parseFloat(ev.target.value) / 1000; $("#i-out").textContent = ev.target.value + " mA"; updateLive(); });
  $("#b-slider").addEventListener("input", ev => { state.B = parseFloat(ev.target.value); $("#b-out").textContent = state.B.toFixed(2) + " T"; updateLive(); });
  $("#t-slider").addEventListener("input", ev => { state.t = parseFloat(ev.target.value) * 1e-3; $("#t-out").textContent = parseFloat(ev.target.value).toFixed(1) + " mm"; updateLive(); });
  updateLive();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") { document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init(); }
if (typeof module !== "undefined" && module.exports) module.exports = { state, updateLive, draw, cur, hallVoltage, carrierDensity, hallCoefficient, driftVelocity, MATERIALS };
