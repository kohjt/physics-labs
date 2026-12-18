/* 비누막 간섭 실험실 — 박막 간섭 무지개 줄무늬 (12전양02-01) */
"use strict";
const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);
if (typeof require !== "undefined" && typeof filmColor === "undefined") Object.assign(globalThis, require("./thinfilm.js"));

const state = { dTop: 100, dBottom: 600, n: 1.33, time: 0, drain: false };

function cur() {
  const bright = constructiveWavelengths(state.n, (state.dTop + state.dBottom) / 2);
  const dark = destructiveWavelengths(state.n, (state.dTop + state.dBottom) / 2);
  return { bright, dark };
}

function updateLive() {
  const c = cur();
  const bw = c.bright.slice(0, 4).map(b => `${b.lam.toFixed(0)} nm`).join(" · ");
  const dw = c.dark.slice(0, 4).map(d => `${d.lam.toFixed(0)} nm`).join(" · ");
  $("#tf-out").innerHTML = `<span class="badge-on blue">박막 간섭</span><br>
    <div class="data-card blue"><div class="dc-label">상단 두께</div><div class="dc-value">${state.dTop}</div><div class="dc-unit">nm</div></div>
    <div class="data-card orange"><div class="dc-label">하단 두께</div><div class="dc-value">${state.dBottom}</div><div class="dc-unit">nm</div></div>
    <div class="data-card green"><div class="dc-label">굴절률</div><div class="dc-value">${state.n.toFixed(2)}</div><div class="dc-unit"></div></div><br>
    <b>밝은 무늬 파장</b> (평균 두께 기준): ${bw || "가시광선 밖"}<br>
    <b>어두운 무늬 파장</b>: ${dw || "가시광선 밖"}<br>
    광학적 경로차: Δ = 2nd (상면 반사 시 + λ/2)<br>
    밝은 무늬: 2nd = (m + ½)·λ · 어두운 무늬: 2nd = m·λ<br>
    <span class="hint">비누막 아래로 내려갈수록 두꺼워져(중력 배수) 위→아래로 무지개 색이 연속 변화. 막이 얇으면 무색(모든 파장 상쇄), 두꺼우면 여러 무지개 띠.</span>`;
}

const canvas = typeof document !== "undefined" ? document.getElementById("bench") : null;
let ctx = null;
if (canvas) { try { ctx = canvas.getContext("2d"); } catch (e) { ctx = null; } }
function glowText(t, x, y, o) { o = o || {}; ctx.save(); ctx.font = o.font || "13px 'Malgun Gothic'"; ctx.textAlign = o.align || "left"; ctx.fillStyle = o.color || "#1e293b"; ctx.fillText(t, x, y); ctx.restore(); }

function draw() {
  if (!ctx) return;
  ctx.fillStyle = "#f5f2ea"; ctx.fillRect(0, 0, CW, CH);
  ctx.strokeStyle = "#b0a684"; ctx.lineWidth = 4; ctx.strokeRect(4, 4, CW - 8, CH - 8);
  glowText("비누막 박막 간섭 — 두께별 무지개 색 (Δ = 2nd + λ/2)", 24, 40, { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  // 비누막
  const fx = 180, fy = 90, fw = 280, fh = 380;
  // 두께별 색칠 (위→아래)
  for (let py = 0; py < fh; py += 2) {
    const d = filmProfile(py, fh, state.dTop, state.dBottom);
    const rgb = filmColor(state.n, d);
    ctx.fillStyle = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
    ctx.fillRect(fx, fy + py, fw, 2);
  }
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 2.5;
  ctx.strokeRect(fx, fy, fw, fh);
  // 두께 눈금
  const dMid = filmProfile(fh / 2, fh, state.dTop, state.dBottom);
  glowText(`두께 ${state.dTop} nm (위) → ${state.dBottom} nm (아래)`, fx + fw / 2, fy + fh + 26, { font: "bold 12px 'Malgun Gothic'", color: "#1e293b", align: "center" });
  // 광선 경로
  const rayY = fy + 60;
  ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(fx - 60, rayY); ctx.lineTo(fx + 20, rayY);           // 입사
  ctx.stroke();
  // 상면 반사 (파선)
  ctx.setLineDash([5, 4]);
  ctx.beginPath(); ctx.moveTo(fx + 20, rayY); ctx.lineTo(fx - 50, rayY - 30); ctx.stroke();
  ctx.setLineDash([]);
  glowText("① 상면 반사 (λ/2 반전)", fx - 130, rayY - 36, { font: "bold 10.5px 'Malgun Gothic'", color: "#dc2626" });
  // 하면 반사
  ctx.beginPath(); ctx.moveTo(fx + 20, rayY); ctx.lineTo(fx + 60, rayY + 40); ctx.lineTo(fx + 120, rayY - 10); ctx.stroke();
  glowText("② 하면 반사 (경로 2nd)", fx + 130, rayY + 50, { font: "bold 10.5px 'Malgun Gothic'", color: "#7c2d12" });
  // 두께-색 그래프
  const gx = 560, gy = 80, gw = 360, gh = 240;
  glowText("두께 vs 간섭 색 (가시광선 380~780 nm)", gx, gy - 12, { font: "bold 12px 'Malgun Gothic'", color: "#1e293b" });
  // 가로축: 두께, 세로: 색 띠
  for (let px = 0; px < gw; px++) {
    const d = state.dTop + (state.dBottom - state.dTop) * px / gw;
    const rgb = filmColor(state.n, d);
    ctx.fillStyle = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
    ctx.fillRect(gx + px, gy + 20, 1, gh - 40);
  }
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1;
  ctx.strokeRect(gx, gy, gw, gh);
  [380, 480, 580, 680, 780].forEach(lam => {
    const px = gx + (lam - 380) / (780 - 380) * gw;
    glowText(lam + "", px, gy + gh - 12, { font: "9.5px 'Malgun Gothic'", color: "#475569", align: "center" });
  });
  glowText("두께 (nm) →", gx + gw / 2, gy + gh + 8, { font: "bold 10.5px 'Malgun Gothic'", color: "#475569", align: "center" });
  // 파장별 밝기 곡선
  const gy2 = gy + gh + 40;
  glowText("두께별 밝기 (λ = 550 nm 녹색 기준)", gx, gy2 - 10, { font: "bold 11.5px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#16a34a"; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let px = 0; px < gw; px++) {
    const d = state.dTop + (state.dBottom - state.dTop) * px / gw;
    // 550 nm에서 밝기: sin²(2πnd/λ) 근사
    const phase = Math.PI * 2 * state.n * d / 550;
    const inten = Math.abs(Math.sin(phase + Math.PI / 4)) ** 2;
    const py = gy2 + 90 - inten * 80;
    px === 0 ? ctx.moveTo(gx + px, py) : ctx.lineTo(gx + px, py);
  }
  ctx.stroke();
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1;
  ctx.strokeRect(gx, gy2, gw, 100);
}
function loop() {
  state.time += 0.016;
  if (state.drain) { state.dBottom = Math.max(state.dTop, state.dBottom - 1.2); if (state.dBottom <= state.dTop) state.drain = false; }
  updateLive(); draw();
  requestAnimationFrame(loop);
}
function init() {
  $("#dt-slider").addEventListener("input", ev => { state.dTop = parseInt(ev.target.value, 10); $("#dt-out").textContent = state.dTop + " nm"; });
  $("#db-slider").addEventListener("input", ev => { state.dBottom = parseInt(ev.target.value, 10); $("#db-out").textContent = state.dBottom + " nm"; });
  $("#n-slider").addEventListener("input", ev => { state.n = parseFloat(ev.target.value); $("#n-out").textContent = state.n.toFixed(2); });
  $("#drain-btn").addEventListener("click", () => { state.drain = true; $("#drain-btn").textContent = "⏳ 배수 중..."; });
  updateLive();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") { document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init(); }
if (typeof module !== "undefined" && module.exports) module.exports = { state, updateLive, draw, cur, filmColor, constructiveWavelengths, destructiveWavelengths, lambdaToRGB, filmProfile };
