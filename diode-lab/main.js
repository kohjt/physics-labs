/* ============================================================
 * 다이오드 실험실 — 메인 앱
 * 모드: 특성곡선(V–I, 지수적) / 반파 정류 / 전파 정류(브리지) — 입력·출력 파형
 * 물리: diode.js — 문턱 0.7 V, 평균 출력 (반파/π, 전파 2/π)
 * ============================================================ */

"use strict";

const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);

/* 노드(테스트) 환경에서 diode.js 로드 */
if (typeof require !== "undefined" && typeof halfWave === "undefined") {
  Object.assign(globalThis, require("./diode.js"));
}

const state = {
  mode: "curve", Vp: 6, f: 20,
  time: 0,
};

function updateLive() {
  const el = $("#live-out");
  if (state.mode === "curve") {
    const If = diodeCurrent(0.7), I12 = diodeCurrent(1.2);
    el.innerHTML = `특성 곡선 — 역방향(−20~0 mV): 전류 ≈ 0 (차단)<br>
      순방향: 0.7 V 문턱 이후 <b>지수적으로 급증</b> — 0.7 V에서 ${diodeCurrent(0.7).toExponential(1)} A → 0.8 V에서 ${diodeCurrent(0.8).toExponential(1)} A → 1.2 V에서 ${I12.toExponential(1)} A<br>
      <span class="hint">가로축 단위가 mV·0.1 V급인 이유: 전류가 워낙 급격히 변하기 때문</span>`;
  } else if (state.mode === "half") {
    el.innerHTML = `반파 정류 — 음의 반주기는 <b>차단</b> (다이오드 1개)<br>
      출력 평균 = V<sub>p</sub>/π − 0.35 = <b>${avgHalf(state.Vp).toFixed(2)} V</b><br>
      <span class="hint">출력이 불연속 — 축전기 평활이 필요 (맥동 큼)</span>`;
  } else {
    el.innerHTML = `전파 정류 (브리지) — 음의 반주기도 <b>방향을 뒤집어 통과</b> (다이오드 4개)<br>
      출력 평균 = 2V<sub>p</sub>/π − 0.7 = <b>${avgFull(state.Vp).toFixed(2)} V</b> <span class="hint">(반파의 2배 — 효율적)</span><br>
      <span class="hint">파형이 모두 위쪽(+) — 축전기 평활 후 거의 직류</span>`;
  }
}

/* ---------- 렌더 ---------- */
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
  const modeName = { curve: "특성 곡선 (V–I)", half: "반파 정류", full: "전파 정류 (브리지)" }[state.mode];
  glowText(`다이오드 — ${modeName} · 입력 V_p ${state.Vp} V · ${state.f} Hz`, 24, 40,
    { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  if (state.mode === "curve") drawCurve(); else drawRectify();
}

/* 특성 곡선 (V–I, 지수적) */
function drawCurve() {
  const x0 = 100, y0 = 90, w2 = 480, h2 = 380;
  glowText("다이오드 V–I 특성 — 역방향 차단 · 순방향 0.7 V 문턱 후 지수적 급증", x0, y0 - 14, { font: "bold 12.5px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1;
  ctx.strokeRect(x0, y0, w2, h2);
  // 축: x −0.05 ~ 1.25 V, y 로그 느낌으로 0~max
  const Vmin = -0.05, Vmax = 1.25;
  const Imax = diodeCurrent(1.2) * 1.1;
  const xToPx = V => x0 + (V - Vmin) / (Vmax - Vmin) * w2;
  const yToPx = I => y0 + h2 - Math.min(1, I / Imax) * h2;
  // 0.7 V 문턱선
  ctx.strokeStyle = "rgba(220,38,38,.6)"; ctx.lineWidth = 1.2;
  ctx.setLineDash([4, 3]);
  ctx.beginPath(); ctx.moveTo(xToPx(0.7), y0); ctx.lineTo(xToPx(0.7), y0 + h2); ctx.stroke();
  ctx.setLineDash([]);
  glowText("문턱 0.7 V", xToPx(0.7) + 6, y0 + 16, { font: "bold 10.5px 'Malgun Gothic'", color: "#dc2626" });
  // 곡선
  ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 2.5;
  ctx.beginPath();
  curveSamples().forEach((p, i) => {
    const xx = xToPx(p.V), yy = yToPx(p.I);
    i === 0 ? ctx.moveTo(xx, yy) : ctx.lineTo(xx, yy);
  });
  ctx.stroke();
  // 영점 축
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 1.5;
  const yZero = yToPx(0), xZero = xToPx(0);
  ctx.beginPath(); ctx.moveTo(x0, yZero); ctx.lineTo(x0 + w2, yZero); ctx.stroke();
  glowText("역방향 (차단) ←", x0 + 10, yZero - 10, { font: "10.5px 'Malgun Gothic'", color: "#64748b" });
  glowText("→ 순방향 (전류 급증)", xZero + 10, yZero + 20, { font: "10.5px 'Malgun Gothic'", color: "#64748b" });
  glowText("V (V)", x0 + w2 - 8, y0 + h2 + 16, { font: "10.5px 'Malgun Gothic'", color: "#475569", align: "right" });
  // 우측 설명
  const rx = 640, ry = 120;
  glowText("다이오드 = 전자 밸브", rx, ry, { font: "bold 13px 'Malgun Gothic'", color: "#1e293b" });
  const notes = [
    "p형(양공 다수) + n형(전자 다수) 접합",
    "순방향: 문턱 0.7 V 넘으면 전도",
    "역방향: 차단 (전류 ≈ 0)",
    "한 방향만 통과 → 교류를 직류로",
    "반파·전파 정류에 사용",
    "LED도 다이오드 — 빛을 내는 특수형",
  ];
  notes.forEach((n, i) => glowText(n, rx, ry + 30 + i * 34, { font: "12px 'Malgun Gothic'", color: "#475569" }));
}

/* 정류 파형 (입력 점선 vs 출력 실선) */
function drawRectify() {
  const full = state.mode === "full";
  const fn = full ? fullWave : halfWave;
  const x0 = 100, y0 = 90, w2 = 780, h2 = 380;
  glowText(full ? "전파 정류 — 음의 반주기도 뒤집어 통과 (브리지, 다이오드 4개)" : "반파 정류 — 양의 반주기만 통과 (다이오드 1개)",
    x0, y0 - 14, { font: "bold 12.5px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1;
  ctx.strokeRect(x0, y0, w2, h2);
  const yZero = y0 + h2 * 0.72;
  const scale = (h2 * 0.6) / 12;
  const vToPx = v => yZero - v * scale;
  // 입력 파형 (점선, 사인)
  ctx.strokeStyle = "rgba(100,116,139,.7)"; ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  for (let px = 0; px <= w2; px += 2) {
    const t = px / w2 * (1000 / state.f) * 2;      // 화면에 2주기
    const v = state.Vp * Math.sin(2 * Math.PI * state.f * t / 1000);
    px === 0 ? ctx.moveTo(x0 + px, vToPx(v)) : ctx.lineTo(x0 + px, vToPx(v));
  }
  ctx.stroke();
  ctx.setLineDash([]);
  // 출력 파형 (실선)
  ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let px = 0; px <= w2; px += 2) {
    const t = px / w2 * (1000 / state.f) * 2;
    const v = state.Vp * Math.sin(2 * Math.PI * state.f * t / 1000);
    const out = fn(v);
    px === 0 ? ctx.moveTo(x0 + px, vToPx(out)) : ctx.lineTo(x0 + px, vToPx(out));
  }
  ctx.stroke();
  // 0 기준선
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x0, yZero); ctx.lineTo(x0 + w2, yZero); ctx.stroke();
  // 평균선
  const avg = full ? avgFull(state.Vp) : avgHalf(state.Vp);
  ctx.strokeStyle = "#16a34a"; ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  ctx.beginPath(); ctx.moveTo(x0, vToPx(avg)); ctx.lineTo(x0 + w2, vToPx(avg)); ctx.stroke();
  ctx.setLineDash([]);
  glowText(`평균 출력 = ${avg.toFixed(2)} V ${full ? "(반파의 2배)" : ""}`, x0 + w2 - 8, vToPx(avg) - 8, { font: "bold 11.5px 'Malgun Gothic'", color: "#166534", align: "right" });
  // 범례
  glowText("점선: 교류 입력", x0 + 10, y0 + 20, { font: "11px 'Malgun Gothic'", color: "#475569" });
  glowText("실선: 정류 출력", x0 + 10, y0 + 38, { font: "11px 'Malgun Gothic'", color: "#dc2626" });
  glowText("축전기 평활 → 일정한 직류 (어댑터 원리)", x0 + 10, y0 + 60, { font: "11px 'Malgun Gothic'", color: "#166534" });
  glowText("시간 → (2주기 표시)", x0 + w2 - 8, y0 + h2 + 16, { font: "10.5px 'Malgun Gothic'", color: "#475569", align: "right" });
}

/* ---------- 루프 ---------- */
let lastT = 0;
function loop(t) {
  lastT = t;
  state.time += 0.016;
  draw();
  requestAnimationFrame(loop);
}

/* ---------- 초기화 ---------- */
function init() {
  $("#mode-curve").addEventListener("click", () => setMode("curve"));
  $("#mode-half").addEventListener("click", () => setMode("half"));
  $("#mode-full").addEventListener("click", () => setMode("full"));
  $("#vp-slider").addEventListener("input", ev => { state.Vp = parseFloat(ev.target.value); $("#vp-out").textContent = state.Vp.toFixed(1) + " V"; updateLive(); });
  $("#f-slider").addEventListener("input", ev => { state.f = parseInt(ev.target.value, 10); $("#f-out").textContent = state.f + " Hz"; });
  setMode("curve");
  if (canvas) requestAnimationFrame(loop);
}
function setMode(m) {
  state.mode = m;
  ["curve", "half", "full"].forEach(mm => {
    const b = $("#mode-" + mm);
    b.classList.toggle("on", mm === m); b.classList.toggle("ghost", mm !== m);
  });
  updateLive();
}
if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { state, updateLive, draw, diodeCurrent, halfWave, fullWave, avgHalf, avgFull, avgNumeric, curveSamples, V_TH };
}
