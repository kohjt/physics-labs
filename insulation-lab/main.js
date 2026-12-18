/* 단열 실험실 — 푸리에 열전도·R값·냉각 곡선 (12역에02-01, 9과03-02) */
"use strict";
const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);
if (typeof require !== "undefined" && typeof heatFlow === "undefined") Object.assign(globalThis, require("./insulation.js"));

const state = { inner: 80, outer: 20, mat: MATERIALS[2], L: 0.05, A: 1.5, t: 0, cupT: 80, trace: [] };

function cur() {
  const Q = heatFlow(state.mat.k, state.A, state.inner - state.outer, state.L);
  const R = rValue(state.L, state.mat.k);
  const tau = tauCool(0.5, 4186, 15 / 1.5, 0.05);  // 단순화: 물 0.5kg, hA 계수
  return { Q, R, tau };
}

function updateLive() {
  const c = cur();
  $("#ins-out").innerHTML = `<span class="badge-on ${c.Q < 50 ? "green" : c.Q < 300 ? "orange" : "red"}">${c.Q < 50 ? "보온 우수" : c.Q < 300 ? "보통" : "열 손실 큼"}</span><br>
    <div class="data-card red"><div class="dc-label">열 흐름</div><div class="dc-value">${c.Q.toFixed(1)}</div><div class="dc-unit">W</div></div>
    <div class="data-card blue"><div class="dc-label">R값</div><div class="dc-value">${c.R.toFixed(3)}</div><div class="dc-unit">m²K/W</div></div>
    <div class="data-card orange"><div class="dc-label">현재 온도</div><div class="dc-value">${state.cupT.toFixed(1)}</div><div class="dc-unit">°C</div></div><br>
    푸리에 법칙: Q/t = k·A·ΔT/L = ${state.mat.k}×${state.A}×${state.inner - state.outer}/${state.L} = <b>${c.Q.toFixed(1)} W</b><br>
    재료: ${state.mat.name} (k = ${state.mat.k} W/m·K) · 두께 L = ${(state.L * 100).toFixed(0)} cm<br>
    R값 = L/k = ${(state.L * 100).toFixed(0)}cm/${state.mat.k} = <b>${c.R.toFixed(3)}</b> — 클수록 보온 좋음!<br>
    열전도율 비교: 진공 0.004 &lt; 공기 0.026 &lt; 울 0.04 &lt; 스티로폼 0.033 &lt; 유리 1 &lt; 철 50 &lt; 구리 400 (W/m·K)<br>
    <span class="hint">R값 = L/k — 두꺼울수록·전도율 작을수록 보온 우수. 단열재는 공기층을 가둔 구조(울·스티로폼) — 공기 자체는 k가 작지만 대류를 막아야 효과적!</span>`;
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
  glowText("단열재 실험 — 푸리에 열전도·R값·냉각 곡선", 24, 40, { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  // 컵 (단열재 단면)
  const cx = 120, cy = 120, cw2 = 160, ch2 = 240;
  // 단열재 벽
  ctx.fillStyle = state.mat.color;
  ctx.fillRect(cx - 14, cy, 14 + state.L * 400, ch2);
  ctx.fillRect(cx + cw2, cy, 14 + state.L * 400, ch2);
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 2;
  ctx.strokeRect(cx - 14, cy, cw2 + 28 + state.L * 800, ch2);
  // 뜨거운 물
  const heat = (state.cupT - 20) / 80;
  ctx.fillStyle = `rgba(234,88,12,${0.25 + heat * 0.5})`;
  ctx.fillRect(cx, cy + 20, cw2, ch2 - 40);
  glowText(`${state.cupT.toFixed(0)}°C`, cx + cw2 / 2, cy + ch2 / 2, { font: "bold 16px 'Malgun Gothic'", color: "#fff", align: "center" });
  glowText("물", cx + cw2 / 2, cy + ch2 / 2 + 24, { font: "bold 11px 'Malgun Gothic'", color: "#fff", align: "center" });
  glowText(`${state.mat.name} (k=${state.mat.k})`, cx + cw2 / 2, cy - 8, { font: "bold 11.5px 'Malgun Gothic'", color: "#1e293b", align: "center" });
  // 외부 온도
  glowText(`바깥 ${state.outer}°C`, cx + cw2 / 2, cy + ch2 + 26, { font: "bold 11.5px 'Malgun Gothic'", color: "#2563eb", align: "center" });
  // 열 흐름 화살표 (바깥으로)
  const arrows = Math.min(4, Math.max(1, Math.round(c.Q / 100)));
  for (let i = 0; i < arrows; i++) {
    const ay = cy + 40 + i * 60;
    ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(cx + cw2 + 14 + state.L * 400, ay); ctx.lineTo(cx + cw2 + 14 + state.L * 400 + 24, ay); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + cw2 + 14 + state.L * 400 + 24, ay); ctx.lineTo(cx + cw2 + 14 + state.L * 400 + 17, ay - 5); ctx.stroke();
  }
  glowText(`Q/t = ${c.Q.toFixed(0)} W`, cx + cw2 + 50, cy - 6, { font: "bold 12px 'Malgun Gothic'", color: "#dc2626" });
  // 냉각 곡선
  const gx = 420, gy = 90, gw = 480, gh = 280;
  glowText("냉각 곡선 — T(t) = T_env + (T₀−T_env)·e^(−t/τ)", gx, gy - 14, { font: "bold 12px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1; ctx.strokeRect(gx, gy, gw, gh);
  const T0 = 80, Tenv = state.outer;
  // 곡선 (현재 재료)
  ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let px = 0; px <= gw; px += 2) {
    const t = px / gw * 3600;   // 1시간
    const T = tempAt(T0, Tenv, c.tau, t);
    const py = gy + gh - (T - state.outer) / (T0 - state.outer) * gh;
    px === 0 ? ctx.moveTo(gx + px, py) : ctx.lineTo(gx + px, py);
  }
  ctx.stroke();
  // 다른 재료 비교 (반투명)
  MATERIALS.filter(m => m.id !== state.mat.id && m.k <= 1).forEach(m => {
    const tau2 = tauCool(0.5, 4186, 15 / 1.5, 0.05) * (state.mat.k / m.k);
    ctx.strokeStyle = "rgba(148,163,184,.4)"; ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let px = 0; px <= gw; px += 4) {
      const t = px / gw * 3600;
      const T = tempAt(T0, Tenv, tau2, t);
      const py = gy + gh - (T - state.outer) / (T0 - state.outer) * gh;
      px === 0 ? ctx.moveTo(gx + px, py) : ctx.lineTo(gx + px, py);
    }
    ctx.stroke();
  });
  // 축
  [40, 60, 80].forEach(T => {
    const py = gy + gh - (T - state.outer) / (T0 - state.outer) * gh;
    glowText(T + "°", gx - 6, py + 4, { font: "10px 'Malgun Gothic'", color: "#64748b", align: "right" });
  });
  [0, 1800, 3600].forEach(t => {
    const px = gx + t / 3600 * gw;
    glowText(t === 3600 ? "60분" : (t / 60).toFixed(0) + "분", px, gy + gh + 16, { font: "10px 'Malgun Gothic'", color: "#64748b", align: "center" });
  });
  glowText("빨강 = 선택 재료 · 회색 = 비교 재료", gx + gw / 2, gy + gh + 32, { font: "10.5px 'Malgun Gothic'", color: "#94a3b8", align: "center" });
  // 재료별 R값 비교 막대
  const by = 420;
  glowText("재료별 R값 (L = 5 cm 기준)", 440, by - 12, { font: "bold 12px 'Malgun Gothic'", color: "#1e293b" });
  MATERIALS.slice(0, 6).forEach((m, i) => {
    const R = rValue(0.05, m.k);
    const yy = by + i * 18;
    ctx.fillStyle = m.id === state.mat.id ? m.color : "#e7e5e4";
    ctx.fillRect(560, yy, Math.min(280, R / 12 * 280), 14);
    glowText(`${m.name}: R = ${R.toFixed(3)}`, 566, yy + 11, { font: "bold 10px 'Malgun Gothic'", color: "#1e293b" });
  });
}
function loop() {
  state.t += 0.016;
  // 실시간 냉각 (τ 기반)
  const c = cur();
  state.cupT = tempAt(state.cupT, state.outer, c.tau * 60, 0.016);   // 시간 스케일
  state.trace.push(state.cupT);
  if (state.trace.length > 400) state.trace.shift();
  updateLive(); draw();
  requestAnimationFrame(loop);
}
function init() {
  document.querySelectorAll("[data-m]").forEach(b => b.addEventListener("click", () => {
    state.mat = MATERIALS.find(m => m.id === b.dataset.m);
    state.cupT = state.inner;
    document.querySelectorAll("[data-m]").forEach(x => x.classList.toggle("on", x === b));
    updateLive();
  }));
  $("#l-slider").addEventListener("input", ev => { state.L = parseFloat(ev.target.value) / 100; $("#l-out").textContent = ev.target.value + " cm"; });
  $("#ti-slider").addEventListener("input", ev => { state.inner = parseInt(ev.target.value, 10); state.cupT = state.inner; $("#ti-out").textContent = state.inner + "°C"; });
  $("#reset-btn").addEventListener("click", () => { state.cupT = state.inner; state.trace = []; });
  updateLive();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") { document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init(); }
if (typeof module !== "undefined" && module.exports) module.exports = { state, updateLive, draw, cur, heatFlow, rValue, totalR, tempAt, tauCool, MATERIALS };
