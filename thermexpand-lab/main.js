/* 열팽창 실험실 — 금속 막대 가열 신장 (일반물리학: ΔL = αL₀ΔT) */
"use strict";
const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);
if (typeof require !== "undefined" && typeof expansion === "undefined") Object.assign(globalThis, require("./thermexpand.js"));

const state = { mat: MATERIALS[2], L0: 1.0, dT: 60, time: 0 };

function cur() {
  const dL = expansion(state.mat.alpha, state.L0, state.dT);
  return { dL, L: newLength(state.mat.alpha, state.L0, state.dT), beta: areaExpansion(state.mat.alpha), gamma: volumeExpansion(state.mat.alpha) };
}

function updateLive() {
  const c = cur();
  $("#te-out").innerHTML = `<span class="badge-on blue">${state.mat.name} · ΔT = ${state.dT} K</span><br>
    <div class="data-card blue"><div class="dc-label">신장 ΔL</div><div class="dc-value">${(c.dL * 1000).toFixed(3)}</div><div class="dc-unit">mm</div></div>
    <div class="data-card orange"><div class="dc-label">α</div><div class="dc-value">${(state.mat.alpha * 1e6).toFixed(1)}</div><div class="dc-unit">×10⁻⁶/K</div></div>
    <div class="data-card green"><div class="dc-label">새 길이</div><div class="dc-value">${c.L.toFixed(5)}</div><div class="dc-unit">m</div></div><br>
    ΔL = α·L₀·ΔT = ${(state.mat.alpha * 1e6).toFixed(1)}×10⁻⁶ × ${state.L0} m × ${state.dT} K = <b>${(c.dL * 1000).toFixed(3)} mm</b><br>
    면적 팽창 β = 2α · 부피 팽창 γ = 3α (등방성 고체)<br>
    ΔL–ΔT 그래프 기울기 = α·L₀ → <b>α = 기울기/L₀</b><br>
    <span class="hint">ΔT와 ΔL이 비례 (직선). 알루미늄(23×10⁻⁶/K)은 강철(12)의 약 2배 팽창 — 여름철 다리·철로 이음새, 바이메탈 온도계의 원리.</span>`;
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
  glowText(`열팽창 — ${state.mat.name} 막대 길이 ${state.L0} m · 가열 ${state.dT} K`, 24, 40, { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  // 막대 시각화 (좌: 원래, 우: 가열 후)
  const bx = 90, by = 130, bw0 = 320;
  const bw = bw0 * (1 + state.mat.alpha * state.dT * 40);  // 시각화 배율
  // 원래 길이 (점선)
  ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]);
  ctx.strokeRect(bx, by, bw0, 46); ctx.setLineDash([]);
  // 가열 후
  const heat = Math.min(1, state.dT / 200);
  ctx.fillStyle = `rgb(${Math.round(120 + heat * 130)},${Math.round(130 - heat * 60)},${Math.round(140 - heat * 100)})`;
  ctx.fillRect(bx, by, bw, 46);
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 2; ctx.strokeRect(bx, by, bw, 46);
  glowText(`L₀ = ${state.L0} m`, bx + bw0 / 2, by - 10, { font: "bold 11px 'Malgun Gothic'", color: "#64748b", align: "center" });
  glowText(`L = ${c.L.toFixed(5)} m`, bx + bw / 2, by + 66, { font: "bold 11.5px 'Malgun Gothic'", color: "#1d4ed8", align: "center" });
  // 신장 부분 강조
  ctx.fillStyle = "rgba(220,38,38,.35)";
  ctx.fillRect(bx + bw0, by, Math.max(2, bw - bw0), 46);
  glowText(`ΔL = ${(c.dL * 1000).toFixed(3)} mm`, bx + bw0 + (bw - bw0) / 2 + 4, by + 26, { font: "bold 11px 'Malgun Gothic'", color: "#b91c1c" });
  // 온도계
  const tx = 90, ty = 240;
  ctx.fillStyle = "#e2e8f0"; ctx.fillRect(tx, ty, 24, 200);
  ctx.fillStyle = "#dc2626"; ctx.fillRect(tx + 4, ty + 200 - (20 + state.dT) * 0.85, 16, (20 + state.dT) * 0.85);
  glowText(`ΔT = ${state.dT} K`, tx + 36, ty + 20, { font: "bold 12px 'Malgun Gothic'", color: "#b91c1c" });
  // ΔL–ΔT 그래프
  const gx = 500, gy = 110, gw = 380, gh = 280;
  glowText("ΔL – ΔT 그래프 (기울기 = α·L₀)", gx, gy - 14, { font: "bold 12px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1; ctx.strokeRect(gx, gy, gw, gh);
  const dTmax = 200;
  const dLmax = Math.max(...MATERIALS.map(m => expansion(m.alpha, state.L0, dTmax))) * 1e3 * 1.1;
  const xOf = dT => gx + dT / dTmax * gw;
  const yOf = dL => gy + gh - dL / dLmax * gh;
  MATERIALS.forEach(m => {
    const sel = m.id === state.mat.id;
    ctx.strokeStyle = sel ? m.color : "rgba(148,163,184,.35)";
    ctx.lineWidth = sel ? 3 : 1.2;
    ctx.beginPath(); ctx.moveTo(xOf(0), yOf(0));
    ctx.lineTo(xOf(dTmax), yOf(expansion(m.alpha, state.L0, dTmax) * 1e3));
    ctx.stroke();
    if (sel) glowText(`${m.name} α=${(m.alpha * 1e6).toFixed(1)}µ/K`, xOf(dTmax) - 6, yOf(expansion(m.alpha, state.L0, dTmax) * 1e3) - 8,
      { font: "bold 10.5px 'Malgun Gothic'", color: m.color, align: "right" });
  });
  // 현재 점
  ctx.fillStyle = "#dc2626";
  ctx.beginPath(); ctx.arc(xOf(state.dT), yOf(c.dL * 1e3), 6, 0, Math.PI * 2); ctx.fill();
  [0, 50, 100, 150, 200].forEach(t => glowText(t + "K", xOf(t), gy + gh + 16, { font: "10px 'Malgun Gothic'", color: "#64748b", align: "center" }));
  glowText("ΔT (K)", gx + gw / 2, gy + gh + 34, { font: "bold 11px 'Malgun Gothic'", color: "#475569", align: "center" });
  glowText("ΔL (mm)", gx - 6, gy - 4, { font: "bold 11px 'Malgun Gothic'", color: "#475569", align: "right" });
  glowText("α가 큰 재료일수록 직선이 가파르다 — 같은 ΔT에서 더 많이 늘어난다", gx + gw / 2, gy + gh + 54, { font: "10.5px 'Malgun Gothic'", color: "#64748b", align: "center" });
}
function loop() { state.time += 0.016; draw(); requestAnimationFrame(loop); }
function init() {
  document.querySelectorAll("[data-m]").forEach(b => b.addEventListener("click", () => {
    state.mat = MATERIALS.find(m => m.id === b.dataset.m);
    document.querySelectorAll("[data-m]").forEach(x => x.classList.toggle("on", x === b));
    updateLive();
  }));
  $("#dt-slider").addEventListener("input", ev => { state.dT = parseInt(ev.target.value, 10); $("#dt-out").textContent = state.dT + " K"; updateLive(); });
  $("#l-slider").addEventListener("input", ev => { state.L0 = parseFloat(ev.target.value); $("#l-out").textContent = state.L0.toFixed(1) + " m"; updateLive(); });
  updateLive();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") { document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init(); }
if (typeof module !== "undefined" && module.exports) module.exports = { state, updateLive, draw, cur, expansion, newLength, MATERIALS, areaExpansion, volumeExpansion };
