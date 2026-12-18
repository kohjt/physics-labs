/* 비열 실험실 — 물질별 비열 비교·가열 곡선 (9과03-03) */
"use strict";
const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);
if (typeof require !== "undefined" && typeof heatAbsorbed === "undefined") Object.assign(globalThis, require("./specheat.js"));

const state = { sub: SUBSTANCES[0], m: 1.0, P: 100, T: 20, t: 0, trace: [] };

function cur() {
  const QperS = state.P;   // W
  const rate = QperS / (state.m * state.sub.c);   // K/s
  return { rate, Q: heatAbsorbed(state.m, state.sub.c, 10) };
}

function updateLive() {
  const c = cur();
  const rise100 = tempRise(100 * 60, state.m, state.sub.c);   // 100W 60초
  $("#sc-out").innerHTML = `<span class="badge-on blue">${state.sub.name} 가열 중</span><br>
    <div class="data-card blue"><div class="dc-label">온도</div><div class="dc-value">${state.T.toFixed(1)}</div><div class="dc-unit">°C</div></div>
    <div class="data-card orange"><div class="dc-label">상승 속도</div><div class="dc-value">${(c.rate * 60).toFixed(1)}</div><div class="dc-unit">°C/분</div></div>
    <div class="data-card green"><div class="dc-label">비열</div><div class="dc-value">${state.sub.c}</div><div class="dc-unit">J/kgK</div></div><br>
    비열 측정 원리: Q = m·c·ΔT → c = Q/(m·ΔT)<br>
    100 W 히터 60초 (Q = 6000 J) 가열 시 ΔT = 6000/(${state.m}×${state.sub.c}) = <b>${rise100.toFixed(1)} °C</b><br>
    역산: c = 6000/(${state.m}×${rise100.toFixed(1)}) = ${(6000 / (state.m * rise100)).toFixed(0)} J/(kg·K) ✓<br>
    비열 순위: 물 4186 &gt; 기름 2000 &gt; 알루미늄 900 &gt; 모래 830 &gt; 철 450 &gt; 구리 385 (J/(kg·K))<br>
    <span class="hint">물의 비열이 가장 크다 — 같은 열을 받아도 온도가 천천히 오른다. 해안의 낮·밤 온도차가 작고, 냉각수로 물을 쓰는 이유!</span>`;
}

const canvas = typeof document !== "undefined" ? document.getElementById("bench") : null;
let ctx = null;
if (canvas) { try { ctx = canvas.getContext("2d"); } catch (e) { ctx = null; } }
function glowText(t, x, y, o) { o = o || {}; ctx.save(); ctx.font = o.font || "13px 'Malgun Gothic'"; ctx.textAlign = o.align || "left"; ctx.fillStyle = o.color || "#1e293b"; ctx.fillText(t, x, y); ctx.restore(); }

function draw() {
  if (!ctx) return;
  ctx.fillStyle = "#f5f2ea"; ctx.fillRect(0, 0, CW, CH);
  ctx.strokeStyle = "#b0a684"; ctx.lineWidth = 4; ctx.strokeRect(4, 4, CW - 8, CH - 8);
  glowText("비열 실험 — Q = m·c·ΔT (같은 열공급, 다른 온도 상승)", 24, 40, { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  // 비커 + 히터
  const bx = 120, by = 130, bw = 180, bh = 240;
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by + bh); ctx.lineTo(bx + bw, by + bh); ctx.lineTo(bx + bw, by); ctx.stroke();
  // 액체
  const heat = (state.T - 20) / 80;
  ctx.fillStyle = `rgba(59,130,246,${0.3 + heat * 0.15})`;
  ctx.fillRect(bx + 3, by + 40, bw - 6, bh - 45);
  glowText(`${state.sub.name}`, bx + bw / 2, by + bh / 2 - 10, { font: "bold 14px 'Malgun Gothic'", color: "#1e293b", align: "center" });
  glowText(`${state.T.toFixed(1)}°C`, bx + bw / 2, by + bh / 2 + 16, { font: "bold 16px 'Malgun Gothic'", color: "#7c2d12", align: "center" });
  // 히터
  ctx.fillStyle = "#dc2626"; ctx.fillRect(bx + 20, by + bh - 16, bw - 40, 12);
  glowText(`🔥 히터 ${state.P} W`, bx + bw / 2, by + bh + 24, { font: "bold 11.5px 'Malgun Gothic'", color: "#b91c1c", align: "center" });
  // 물질 프리셋 가열 곡선 비교 (동일 100W, 1kg)
  const gx = 420, gy = 90, gw = 480, gh = 280;
  glowText("가열 곡선 — 같은 히터(100 W·1 kg), 비열에 따라 온도 상승 속도 다름", gx, gy - 14, { font: "bold 12px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1; ctx.strokeRect(gx, gy, gw, gh);
  const tMax = 300;   // 300초
  SUBSTANCES.forEach(s2 => {
    const isSel = s2.id === state.sub.id;
    ctx.strokeStyle = isSel ? s2.color : "rgba(148,163,184,.45)";
    ctx.lineWidth = isSel ? 3 : 1.5;
    ctx.beginPath();
    for (let px = 0; px <= gw; px += 2) {
      const t = px / gw * tMax;
      const T = 20 + tempRise(state.P * t, 1, s2.c);
      const py = gy + gh - (T - 20) / 120 * gh;
      px === 0 ? ctx.moveTo(gx + px, py) : ctx.lineTo(gx + px, py);
    }
    ctx.stroke();
    const Tend = 20 + tempRise(state.P * tMax, 1, s2.c);
    const pyEnd = gy + gh - (Tend - 20) / 120 * gh;
    glowText(`${s2.name} ${Tend.toFixed(0)}°`, gx + gw + 4, pyEnd + 4, { font: isSel ? "bold 10.5px 'Malgun Gothic'" : "10px 'Malgun Gothic'", color: isSel ? s2.color : "#94a3b8" });
  });
  [20, 60, 100, 140].forEach(T => {
    const py = gy + gh - (T - 20) / 120 * gh;
    glowText(T + "°", gx - 6, py + 4, { font: "10px 'Malgun Gothic'", color: "#64748b", align: "right" });
  });
  [0, 150, 300].forEach(t => {
    const px = gx + t / tMax * gw;
    glowText((t / 60).toFixed(0) + "분", px, gy + gh + 16, { font: "10px 'Malgun Gothic'", color: "#64748b", align: "center" });
  });
  // 핵심 메시지
  glowText("비열 큰 물(파랑 선)은 천천히 오르고, 금속은 빠르게 오른다", gx + gw / 2, gy + gh + 34, { font: "bold 11.5px 'Malgun Gothic'", color: "#1d4ed8", align: "center" });
  // 열평형 계산기
  const ey2 = 420;
  glowText("열평형 — 뜨거운 물 + 차가운 물 섞기", 440, ey2 - 10, { font: "bold 12px 'Malgun Gothic'", color: "#1e293b" });
  const Tf = equilibriumTemp(1, 4186, 80, 1, 4186, 20);
  glowText(`물 1 kg (80°C) + 물 1 kg (20°C) → 평형 온도 = (80+20)/2 = <b>${Tf.toFixed(0)}°C</b>`, 440, ey2 + 14, { font: "12px 'Malgun Gothic'", color: "#1e293b" });
  glowText(`물 1 kg (80°C) + 철 1 kg (20°C) → ${(equilibriumTemp(1, 4186, 80, 1, 450, 20)).toFixed(1)}°C — 물이 대부분의 열을 잡음 (c가 크므로)`, 440, ey2 + 36, { font: "12px 'Malgun Gothic'", color: "#475569" });
}
function loop() {
  state.t += 0.016;
  const c = cur();
  state.T += c.rate * 0.016 * 10;   // 시간 스케일 가속
  if (state.T > 150) state.T = 150;
  state.trace.push(state.T);
  if (state.trace.length > 300) state.trace.shift();
  updateLive(); draw();
  requestAnimationFrame(loop);
}
function init() {
  document.querySelectorAll("[data-s]").forEach(b => b.addEventListener("click", () => {
    state.sub = SUBSTANCES.find(s2 => s2.id === b.dataset.s);
    state.T = 20; state.trace = [];
    document.querySelectorAll("[data-s]").forEach(x => x.classList.toggle("on", x === b));
    updateLive();
  }));
  $("#m-slider").addEventListener("input", ev => { state.m = parseFloat(ev.target.value); $("#m-out").textContent = state.m.toFixed(1) + " kg"; });
  $("#p-slider").addEventListener("input", ev => { state.P = parseInt(ev.target.value, 10); $("#p-out").textContent = state.P + " W"; });
  $("#reset-btn").addEventListener("click", () => { state.T = 20; state.trace = []; });
  updateLive();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") { document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init(); }
if (typeof module !== "undefined" && module.exports) module.exports = { state, updateLive, draw, cur, heatAbsorbed, specificHeat, tempRise, equilibriumTemp, heatingTime, SUBSTANCES };
