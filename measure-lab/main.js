/* ============================================================
 * 측정 실험실 — 메인 앱
 * F–x 측정 시뮬레이션(센서 노이즈) → 산점도 + 최소제곱 추세선 + 95% 신뢰구간
 * 평균·표준편차·표준오차·유효숫자·계통/우발 오차 비교
 * 물리: stats.js
 * ============================================================ */

"use strict";

/* 노드(테스트) 환경에서 stats.js 로드 — 브라우저는 script 태그로 로드됨 */
if (typeof require !== "undefined" && typeof makeRng === "undefined") {
  Object.assign(globalThis, require("./stats.js"));
}

const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);

const state = {
  sigma: 0.15,
  records: [],          // {F, x}
  rng: makeRng(2026),
  time: 0,
};

/* ---------- 측정 ---------- */
function addMeasurement(F) {
  const x = measureOnce(F, state.sigma, state.rng) + SYSTEMATIC_OFFSET;
  state.records.push({ F, x });
}

function autoMeasure() {
  for (let i = 0; i < 10; i++) addMeasurement(0.5 + i * 0.5);
}

/* ---------- 분석 표 (HTML) ---------- */
function analysisText() {
  const el = $("#stat-out");
  if (state.records.length < 2) {
    el.innerHTML = "측정 2회 이상이면 통계(평균·표준편차)와 추세선이 표시됩니다.<br>현재 기록 " + state.records.length + "점";
    return;
  }
  const fit = leastSquares(state.records);
  const k = springConst(fit.a);
  const kErr = springConst(fit.a - fit.seA) - springConst(fit.a + fit.seA);
  const rV = roundWithError(k, Math.max(Math.abs(kErr)));
  const residual = (fit.a * state.records[state.records.length - 1].F + fit.b) - state.records[state.records.length - 1].x;
  el.innerHTML = `최소제곱 추세선: x = <b>${fit.a.toFixed(2)} ± ${fit.seA.toFixed(2)}</b> cm/N · F + (${fit.b.toFixed(2)}) cm<br>
    용수철 상수 k = 1/기울기 = <b>${rV.v.toFixed(1)} ± ${rV.e.toFixed(1)} N/m</b> <span class="hint">(유효 숫자 = 오차 자리까지)</span><br>
    R² = <b>${fit.r2.toFixed(4)}</b> · 기울기 95% 신뢰구간: ${fit.a.toFixed(2)} ~ ${(fit.a + 2 * fit.seA).toFixed(2)} cm/N<br>
    잔차 예시(마지막 점): ${residual.toFixed(2)} cm <span class="hint">(측정값 − 추세선)</span><br>
    <span class="hint">모든 측정값에 눈금자 계통 오차 −0.20 cm가 섞여 있습니다(눈금자 영점) — 추세선의 절편 b ≈ −0.2로 나타납니다. 계통 오차는 평균으로 안 없어지고 <b>보정</b>해야 합니다.</span>`;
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

const GR = { x0: 90, y0: 80, w2: 500, h2: 400 };

function draw() {
  if (!ctx) return;
  ctx.fillStyle = "#f5f2ea"; ctx.fillRect(0, 0, CW, CH);
  ctx.strokeStyle = "#b0a684"; ctx.lineWidth = 4; ctx.strokeRect(4, 4, CW - 8, CH - 8);
  glowText("F–x 측정 산점도 + 최소제곱 추세선 + 95% 신뢰구간(음영)", 24, 40, { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1;
  ctx.strokeRect(GR.x0, GR.y0, GR.w2, GR.h2);
  const Fmax = 6, xmax = 24;
  const xToPx = F => GR.x0 + F / Fmax * GR.w2;
  const yToPx = x => GR.y0 + GR.h2 - x / xmax * GR.h2;
  // 눈금
  for (let F = 0; F <= 6; F += 1) {
    const xx = xToPx(F);
    ctx.strokeStyle = "rgba(100,116,139,.15)";
    ctx.beginPath(); ctx.moveTo(xx, GR.y0); ctx.lineTo(xx, GR.y0 + GR.h2); ctx.stroke();
    glowText(F + "N", xx, GR.y0 + GR.h2 + 16, { font: "10px 'Malgun Gothic'", color: "#64748b", align: "center" });
  }
  for (let x = 0; x <= 24; x += 4) {
    const yy = yToPx(x);
    ctx.strokeStyle = "rgba(100,116,139,.2)";
    ctx.beginPath(); ctx.moveTo(GR.x0, yy); ctx.lineTo(GR.x0 + GR.w2, yy); ctx.stroke();
    glowText(x + "", GR.x0 - 6, yy + 4, { font: "10px 'Malgun Gothic'", color: "#64748b", align: "right" });
  }
  glowText("힘 F (N)", GR.x0 + GR.w2 / 2, GR.y0 + GR.h2 + 34, { font: "bold 11px 'Malgun Gothic'", color: "#475569", align: "center" });
  glowText("늘어남 x (cm)", GR.x0 - 8, GR.y0 - 8, { font: "bold 11px 'Malgun Gothic'", color: "#475569", align: "right" });
  const fit = state.records.length >= 2 ? leastSquares(state.records) : null;
  if (fit) {
    // 95% 신뢰구간 띠 (a±2seA)
    ctx.fillStyle = "rgba(37,99,235,.13)";
    ctx.beginPath();
    [[0, 1], [6, 1], [6, -1], [0, -1]].forEach(([F, sg], i) => {
      const xx = xToPx(F), yy = yToPx((fit.a + sg * 2 * fit.seA) * F + fit.b);
      i === 0 ? ctx.moveTo(xx, yy) : ctx.lineTo(xx, yy);
    });
    ctx.closePath(); ctx.fill();
    // 추세선
    ctx.strokeStyle = "#2563eb"; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(xToPx(0), yToPx(fit.b));
    ctx.lineTo(xToPx(6), yToPx(fit.a * 6 + fit.b));
    ctx.stroke();
    // 이론선 (참값, 점선 — k=25)
    ctx.strokeStyle = "rgba(22,163,74,.6)"; ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(xToPx(0), yToPx(0));
    ctx.lineTo(xToPx(6), yToPx(theoryX(6)));
    ctx.stroke();
    ctx.setLineDash([]);
    glowText("점선: 이론(참) 기울기 k=25 N/m — 신뢰구간이 점선을 포함하는지 확인", xToPx(6), yToPx(theoryX(6)) - 10, { font: "10.5px 'Malgun Gothic'", color: "#166534", align: "right" });
  }
  // 측정 점
  state.records.forEach(p => {
    ctx.fillStyle = "#dc2626";
    ctx.beginPath(); ctx.arc(xToPx(p.F), yToPx(p.x), 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(xToPx(p.F), yToPx(p.x), 4.5, 0, Math.PI * 2); ctx.stroke();
  });
  if (!state.records.length) glowText("[측정 1회]를 여러 번 눌러 점을 쌓으세요 — 추세선·신뢰구간이 나타납니다", GR.x0 + GR.w2 / 2, GR.y0 + GR.h2 / 2, { font: "12px 'Malgun Gothic'", color: "#64748b", align: "center" });
  // 계통 오차 표시 (좌측 하단 박스)
  const boxY = 500;
  glowText(`우발 오차 σ = ±${state.sigma.toFixed(2)} cm (측정마다 무작위 — 평균·추세선으로 ↓)`, 24, boxY, { font: "12px 'Malgun Gothic'", color: "#7c2d12" });
  glowText(`계통 오차 −0.20 cm (눈금자 영점 — 항상 같은 방향, 보정 필요)`, 24, boxY + 20, { font: "12px 'Malgun Gothic'", color: "#7c2d12" });
}

/* ---------- 루프 ---------- */
let lastT = 0;
function loop(t) {
  lastT = t;
  draw();
  requestAnimationFrame(loop);
}

/* ---------- 초기화 ---------- */
function init() {
  $("#add-btn").addEventListener("click", () => {
    const F = 0.5 + state.records.length * 0.5;
    if (F <= 6) addMeasurement(F);
    analysisText();
  });
  $("#auto-btn").addEventListener("click", () => { autoMeasure(); analysisText(); });
  $("#reset-btn").addEventListener("click", () => { state.records = []; analysisText(); });
  $("#sig-slider").addEventListener("input", ev => {
    state.sigma = parseFloat(ev.target.value);
    $("#sig-out").textContent = "±" + state.sigma.toFixed(2) + " cm";
  });
  analysisText();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { state, addMeasurement, autoMeasure, analysisText, draw, theoryX, sampleMeanSD, leastSquares, roundWithError, measureOnce, springConst, makeRng, gauss, SYSTEMATIC_OFFSET, K_SPRING };
}
