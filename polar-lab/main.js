/* 편광 실험실 — 편광판 2개 시각화 + 말루스 곡선 */
"use strict";

const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);

if (typeof require !== "undefined" && typeof malus === "undefined") {
  Object.assign(globalThis, require("./polar.js"));
}

const state = { I0: 6, theta: 60, time: 0 };

function updateLive() {
  const I = throughTwoPolarizers(state.I0, state.theta);
  const m = malus(state.theta);
  $("#live-out").innerHTML = `말루스 법칙: I = I₀·cos²θ = ${state.I0.toFixed(1)} × cos²(${state.theta}°) = ${state.I0.toFixed(1)} × ${m.toFixed(3)} = <b>${I.toFixed(2)}</b><br>
    통과 수준: <b>${passLevel(state.theta)}</b><br>
    자연광 I₀ → 편광판 1: <b>${(state.I0 / 2).toFixed(2)}</b> (절반) → 편광판 2(θ = ${state.theta}°): <b>${I.toFixed(2)}</b><br>
    <span class="hint">θ를 90°로 하면 완전히 어두워집니다(교차 편광판) — 빛이 횡파임을 증명</span>`;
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
  const I1 = state.I0 / 2;                    // 첫 판 통과
  const I2 = throughTwoPolarizers(state.I0, state.theta);
  const m = malus(state.theta);
  glowText(`편광 실험 — θ ${state.theta}° · I₀ ${state.I0.toFixed(1)} → ${I1.toFixed(2)} → ${I2.toFixed(2)} · ${passLevel(state.theta)}`, 24, 40,
    { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  // 광축 (수평)
  const axY = 280;
  // 광원
  ctx.fillStyle = "#fbbf24";
  rrect(50, axY - 40, 60, 80, 8); ctx.fill();
  glowText("광원", 80, axY + 58, { font: "bold 11.5px 'Malgun Gothic'", color: "#92400e", align: "center" });
  // 자연광 (모든 방향 진동 화살표)
  ctx.strokeStyle = "rgba(245,158,11,.8)"; ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const ang = i / 6 * Math.PI;
    const xx = 125 + i * 12;
    ctx.beginPath();
    ctx.moveTo(xx, axY - Math.sin(ang) * 34);
    ctx.lineTo(xx, axY + Math.sin(ang) * 34);
    ctx.stroke();
  }
  glowText("자연광 I₀ (모든 방향 진동)", 130, axY - 54, { font: "10.5px 'Malgun Gothic'", color: "#475569" });
  // 편광판 1 (수직 축 — 첫 판은 고정)
  drawPolarizer(300, axY, 0, "편광판 1 (축 수직)", I1, 14);
  // 빛 빔: 판1→판2 (밝기 ∝ I1)
  const beam1 = 20 + I1 / 10 * 30;
  ctx.strokeStyle = `rgba(253,224,71,${0.35 + I1 / 10 * 0.5})`; ctx.lineWidth = beam1;
  ctx.beginPath(); ctx.moveTo(318, axY); ctx.lineTo(480, axY); ctx.stroke();
  // 편광판 2 (회전)
  drawPolarizer(500, axY, state.theta, `편광판 2 (θ = ${state.theta}°)`, I2, 14);
  // 출력 빔 (밝기 ∝ I2)
  const beam2 = 4 + I2 / 10 * 46;
  if (I2 > 0.02) {
    ctx.strokeStyle = `rgba(253,224,71,${0.3 + I2 / 10 * 0.6})`; ctx.lineWidth = beam2;
    ctx.beginPath(); ctx.moveTo(518, axY); ctx.lineTo(700, axY); ctx.stroke();
  }
  // 스크린 (밝기 표시)
  const scrI = Math.min(1, I2 / 10);
  ctx.fillStyle = `rgb(${Math.round(30 + 225 * scrI)},${Math.round(30 + 225 * scrI)},${Math.round(30 + 190 * scrI)})`;
  ctx.fillRect(700, axY - 70, 46, 140);
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 2;
  ctx.strokeRect(700, axY - 70, 46, 140);
  glowText(`스크린 ${I2.toFixed(2)}`, 723, axY + 92, { font: "bold 11.5px 'Malgun Gothic'", color: "#1e293b", align: "center" });
  // 말루스 곡선
  const gx = 560, gy = 90, gw = 360, gh = 300;
  glowText("말루스 법칙 I/I₀ = cos²θ", gx, gy - 12, { font: "bold 12.5px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1;
  ctx.strokeRect(gx, gy, gw, gh);
  const xToPx = th => gx + th / 180 * gw;
  const yToPx = I => gy + gh - I / 1.05 * gh;
  [0, 0.25, 0.5, 0.75, 1].forEach(Iv => {
    const yy = yToPx(Iv);
    ctx.strokeStyle = "rgba(100,116,139,.2)";
    ctx.beginPath(); ctx.moveTo(gx, yy); ctx.lineTo(gx + gw, yy); ctx.stroke();
    glowText(Iv.toFixed(2), gx - 6, yy + 4, { font: "10px 'Malgun Gothic'", color: "#64748b", align: "right" });
  });
  [0, 45, 90, 135, 180].forEach(th => {
    const xx = xToPx(th);
    ctx.strokeStyle = "rgba(100,116,139,.15)";
    ctx.beginPath(); ctx.moveTo(xx, gy); ctx.lineTo(xx, gy + gh); ctx.stroke();
    glowText(th + "°", xx, gy + gh + 16, { font: "10px 'Malgun Gothic'", color: "#64748b", align: "center" });
  });
  glowText("θ (도)", gx + gw / 2, gy + gh + 34, { font: "bold 11px 'Malgun Gothic'", color: "#475569", align: "center" });
  glowText("I/I₀", gx - 6, gy - 4, { font: "bold 11px 'Malgun Gothic'", color: "#475569", align: "right" });
  // cos²θ 곡선
  ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let th = 0; th <= 180; th += 1) {
    const xx = xToPx(th), yy = yToPx(malus(th));
    th === 0 ? ctx.moveTo(xx, yy) : ctx.lineTo(xx, yy);
  }
  ctx.stroke();
  // 현재 점
  ctx.fillStyle = "#dc2626";
  ctx.beginPath(); ctx.arc(xToPx(state.theta), yToPx(m), 6, 0, Math.PI * 2); ctx.fill();
  // 0°·90° 마커
  glowText("평행 0° 완전 통과", xToPx(0) + 6, yToPx(1) - 8, { font: "10.5px 'Malgun Gothic'", color: "#166534" });
  glowText("교차 90° 차단", xToPx(90) + 6, gy + 16, { font: "10.5px 'Malgun Gothic'", color: "#dc2626" });
}

function drawPolarizer(x, y, thetaDeg, label, I, w2) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(thetaDeg * Math.PI / 180);
  // 판 (유리 원형 — 회전)
  ctx.fillStyle = `rgba(148,163,184,${0.25 + 0.35 * Math.min(1, I / 10)})`;
  ctx.beginPath(); ctx.ellipse(0, 0, 22, 62, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, 0, 22, 62, 0, 0, Math.PI * 2); ctx.stroke();
  // 투과 축 (세로 — 회전에 따라)
  ctx.strokeStyle = "#16a34a"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, -56); ctx.lineTo(0, 56); ctx.stroke();
  ctx.restore();
  glowText(label, x, y + 84, { font: "bold 11px 'Malgun Gothic'", color: "#1e293b", align: "center" });
}

function rrect(x, y, w2, h2, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w2, y, x + w2, y + h2, r);
  ctx.arcTo(x + w2, y + h2, x, y + h2, r);
  ctx.arcTo(x, y + h2, x, y, r);
  ctx.arcTo(x, y, x + w2, y, r);
  ctx.closePath();
}

function loop() {
  state.time += 0.016;
  draw();
  requestAnimationFrame(loop);
}
function init() {
  $("#i0-slider").addEventListener("input", ev => { state.I0 = parseFloat(ev.target.value); $("#i0-out").textContent = state.I0.toFixed(1); updateLive(); });
  $("#th-slider").addEventListener("input", ev => { state.theta = parseInt(ev.target.value, 10); $("#th-out").textContent = state.theta + "°"; updateLive(); });
  $("#cross-btn").addEventListener("click", () => { state.theta = 90; $("#th-slider").value = 90; $("#th-out").textContent = "90°"; updateLive(); });
  $("#par-btn").addEventListener("click", () => { state.theta = 0; $("#th-slider").value = 0; $("#th-out").textContent = "0°"; updateLive(); });
  updateLive();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = { state, updateLive, draw, malus, throughTwoPolarizers, brewsterAngle, passLevel };
}
