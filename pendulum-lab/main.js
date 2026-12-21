/* ============================================================
 * 진자 실험실 — 메인 앱
 * 모드1 실 진자: 각도 애니메이션 + 주기 측정(10회) + L·m·θ₀ 변인 확인
 * 모드2 용수철 진자: 수직 진동 애니메이션 + PE/KE 에너지 바
 * 물리: pendulum.js
 * ============================================================ */

"use strict";

const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);

/* 노드(테스트) 환경에서 pendulum.js 로드 */
if (typeof require !== "undefined" && typeof periodP === "undefined") {
  Object.assign(globalThis, require("./pendulum.js"));
}

const state = {
  mode: "string",
  L: 1, m: 0.5, theta0: 15,          // 실 진자
  k: 25, A: 0.15,                     // 용수철
  t: 0, running: true,
  swResult: null,                     // 주기 측정 결과
  time: 0,
};

/* ---------- 주기 측정 ---------- */
function runStopwatch() {
  const rng = makeRng(Math.floor(Math.random() * 1e9));
  if (state.mode === "string") {
    state.swResult = measurePeriodP(state.L, 0.08, rng);
    $("#live-out").innerHTML = `주기 측정 (L = ${state.L.toFixed(2)} m) — 10회 왕복 시간: <b>${state.swResult.T10.toFixed(2)} s</b><br>
      측정 주기 T = 10회 시간 ÷ 10 = <b>${state.swResult.Tmeas.toFixed(3)} s</b> · 이론 T = 2π√(L/g) = <b>${state.swResult.T.toFixed(3)} s</b><br>
      <span class="hint">측정 오차 ±0.08 s가 10으로 나뉘어 ±0.008 s — 10회 측정으로 정밀해집니다.</span>`;
  } else {
    const T = periodS(state.m, state.k);
    const noise = 0.08 * ((rng() + rng() + rng()) / 1.5 - 1);
    $("#live-out").innerHTML = `용수철 진자 주기 (m = ${state.m.toFixed(2)} kg · k = ${state.k} N/m) — 이론 T = 2π√(m/k) = <b>${T.toFixed(3)} s</b><br>
      측정 (오차 포함): <b>${(T + noise).toFixed(3)} s</b><br>
      <span class="hint">m을 4배로 하면 주기 2배 — 질량·용수철 상수가 주기를 결정합니다 (단진자의 L 역할).</span>`;
  }
}

/* ---------- 컨트롤 ---------- */
function renderProps() {
  const box = $("#mode-props");
  if (state.mode === "string") {
    box.innerHTML = `<div class="sup-row"><span>실 길이 L</span><input type="range" id="L-slider" min="0.25" max="2.5" step="0.05" value="${state.L}"><b id="L-out">${state.L.toFixed(2)} m</b></div>
      <div class="quick-btns" role="group" aria-label="실 길이 빠른 선택">
        ${[0.25, 0.5, 1.0, 2.0].map(v => `<button type="button" class="qbtn${Math.abs(state.L - v) < 1e-6 ? " on" : ""}" data-l="${v}">${v.toFixed(2)} m</button>`).join("")}
      </div>
      <div class="sup-row"><span>추 질량 m</span><input type="range" id="pm-slider" min="0.1" max="3" step="0.1" value="${state.m}"><b id="pm-out">${state.m.toFixed(1)} kg</b></div>
      <div class="sup-row"><span>초기 각도 θ₀</span><input type="range" id="th-slider" min="5" max="30" step="1" value="${state.theta0}"><b id="th-out">${state.theta0}°</b></div>`;
    const syncQuickL = () => document.querySelectorAll(".quick-btns .qbtn").forEach(x =>
      x.classList.toggle("on", Math.abs(parseFloat(x.dataset.l) - state.L) < 1e-6));
    $("#L-slider").addEventListener("input", ev => { state.L = parseFloat(ev.target.value); $("#L-out").textContent = state.L.toFixed(2) + " m"; state.t = 0; state.swResult = null; syncQuickL(); updateLive(); });
    document.querySelectorAll(".quick-btns .qbtn").forEach(b => b.addEventListener("click", () => {
      state.L = parseFloat(b.dataset.l);
      $("#L-slider").value = state.L;
      $("#L-out").textContent = state.L.toFixed(2) + " m";
      state.t = 0; state.swResult = null;
      document.querySelectorAll(".quick-btns .qbtn").forEach(x => x.classList.toggle("on", x === b));
      updateLive();
    }));
    $("#pm-slider").addEventListener("input", ev => { state.m = parseFloat(ev.target.value); $("#pm-out").textContent = state.m.toFixed(1) + " kg"; state.t = 0; state.swResult = null; updateLive(); });
    $("#th-slider").addEventListener("input", ev => { state.theta0 = parseInt(ev.target.value, 10); $("#th-out").textContent = state.theta0 + "°"; state.t = 0; state.swResult = null; updateLive(); });
  } else {
    box.innerHTML = `<div class="sup-row"><span>추 질량 m</span><input type="range" id="sm-slider" min="0.1" max="2" step="0.05" value="${state.m}"><b id="sm-out">${state.m.toFixed(2)} kg</b></div>
      <div class="sup-row"><span>용수철 상수 k</span><input type="range" id="k-slider" min="5" max="100" step="5" value="${state.k}"><b id="k-out">${state.k} N/m</b></div>
      <div class="sup-row"><span>진폭 A</span><input type="range" id="a-slider" min="0.05" max="0.25" step="0.01" value="${state.A}"><b id="a-out">${state.A.toFixed(2)} m</b></div>`;
    $("#sm-slider").addEventListener("input", ev => { state.m = parseFloat(ev.target.value); $("#sm-out").textContent = state.m.toFixed(2) + " kg"; state.t = 0; updateLive(); });
    $("#k-slider").addEventListener("input", ev => { state.k = parseInt(ev.target.value, 10); $("#k-out").textContent = state.k + " N/m"; state.t = 0; updateLive(); });
    $("#a-slider").addEventListener("input", ev => { state.A = parseFloat(ev.target.value); $("#a-out").textContent = state.A.toFixed(2) + " m"; state.t = 0; updateLive(); });
  }
}

function updateLive() {
  if (state.mode === "string") {
    const T = periodP(state.L);
    $("#live-out").innerHTML = state.swResult
      ? $("#live-out").innerHTML
      : `이론 주기 T = 2π√(L/g) = <b>${T.toFixed(3)} s</b> (L = ${state.L.toFixed(2)} m) — 질량 ${state.m.toFixed(1)} kg·각도 ${state.theta0}°와 무관<br>
        <span class="hint">질량이나 각도를 바꿔도 이론 주기가 변하지 않는지 확인하세요. [주기 측정]으로 확인</span>`;
  } else {
    const T = periodS(state.m, state.k);
    $("#live-out").innerHTML = state.swResult && false ? $("#live-out").innerHTML
      : `이론 주기 T = 2π√(m/k) = <b>${T.toFixed(3)} s</b> (m = ${state.m.toFixed(2)} kg · k = ${state.k} N/m)<br>
        최대 탄성 PE = ½·k·A² = <b>${(0.5 * state.k * state.A * state.A).toFixed(3)} J</b> — 진동 중에도 합 일정`;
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
  if (state.mode === "string") drawString(); else drawSpring();
}

/* 실 진자 장면 */
function drawString() {
  const T = periodP(state.L);
  const theta = thetaAt(state.L, state.theta0 * Math.PI / 180, state.t);
  const pivotX = 300, pivotY = 100;
  const pxScale = 160;                                   // 1 m → 160 px
  const bobX = pivotX + Math.sin(theta) * state.L * pxScale;
  const bobY = pivotY + Math.cos(theta) * state.L * pxScale;
  glowText(`실 진자 — T = 2π√(L/g) = ${T.toFixed(3)} s · θ = ${theta.toFixed(1)}°`, 24, 40, { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  // 천장
  ctx.fillStyle = "#52525b"; ctx.fillRect(pivotX - 80, pivotY - 14, 160, 14);
  // 실
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(pivotX, pivotY); ctx.lineTo(bobX, bobY); ctx.stroke();
  // 추
  ctx.fillStyle = "#dc2626";
  ctx.beginPath(); ctx.arc(bobX, bobY, 14, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#7f1d1d"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(bobX, bobY, 14, 0, Math.PI * 2); ctx.stroke();
  glowText(`${state.m.toFixed(1)} kg`, bobX, bobY + 30, { font: "bold 11px 'Malgun Gothic'", color: "#7f1d1d", align: "center" });
  // L 표시
  ctx.setLineDash([4, 4]); ctx.strokeStyle = "rgba(100,116,139,.6)"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(pivotX, pivotY); ctx.lineTo(pivotX, pivotY + state.L * pxScale); ctx.stroke();
  ctx.setLineDash([]);
  glowText(`L = ${state.L.toFixed(2)} m`, pivotX + 8, pivotY + state.L * pxScale / 2, { font: "bold 11px 'Malgun Gothic'", color: "#475569" });
  // 이론 주기 vs L 그래프 (T ∝ √L)
  const gx = 560, gy = 90, gw = 360, gh = 300;
  glowText("주기 T vs 길이 L — √L 비례 (질량 무관)", gx, gy - 12, { font: "bold 12.5px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1;
  ctx.strokeRect(gx, gy, gw, gh);
  const Lmax = 2.5, Tmax = periodP(Lmax);
  const xToPx = Lv => gx + Lv / Lmax * gw;
  const yToPx = Tv => gy + gh - Tv / (Tmax * 1.1) * gh;
  [1, 2, 3].forEach(sec => {
    const yy = yToPx(sec);
    ctx.strokeStyle = "rgba(100,116,139,.2)";
    ctx.beginPath(); ctx.moveTo(gx, yy); ctx.lineTo(gx + gw, yy); ctx.stroke();
    glowText(sec + "s", gx - 6, yy + 4, { font: "10px 'Malgun Gothic'", color: "#64748b", align: "right" });
  });
  [0.5, 1, 1.5, 2, 2.5].forEach(Lv => {
    const xx = xToPx(Lv);
    ctx.strokeStyle = "rgba(100,116,139,.15)";
    ctx.beginPath(); ctx.moveTo(xx, gy); ctx.lineTo(xx, gy + gh); ctx.stroke();
    glowText(Lv.toFixed(1), xx, gy + gh + 16, { font: "10px 'Malgun Gothic'", color: "#64748b", align: "center" });
  });
  glowText("L (m)", gx + gw / 2, gy + gh + 34, { font: "bold 11px 'Malgun Gothic'", color: "#475569", align: "center" });
  // 이론 곡선
  ctx.strokeStyle = "#2563eb"; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let Lv = 0.25; Lv <= 2.5; Lv += 0.05) {
    const xx = xToPx(Lv), yy = yToPx(periodP(Lv));
    Lv === 0.25 ? ctx.moveTo(xx, yy) : ctx.lineTo(xx, yy);
  }
  ctx.stroke();
  // 현재 L 점
  ctx.fillStyle = "#dc2626";
  ctx.beginPath(); ctx.arc(xToPx(state.L), yToPx(T), 6, 0, Math.PI * 2); ctx.fill();
  // 질량 무관 안내
  glowText("질량을 바꿔도 점의 높이가 변하지 않습니다 (주기는 L만 결정)", gx, gy + gh + 54, { font: "11px 'Malgun Gothic'", color: "#166534" });
}

/* 용수철 진자 장면 */
function drawSpring() {
  const T = periodS(state.m, state.k);
  const x = xAt(state.m, state.k, state.A, state.t);
  const v = vAt(state.m, state.k, state.A, state.t);
  const PE = springPE(state.k, x), KE = springKE(state.m, v);
  const E0 = springTotal(state.m, state.k, state.A);
  glowText(`용수철 진자 — T = 2π√(m/k) = ${T.toFixed(3)} s · x = ${x.toFixed(3)} m`, 24, 40, { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  // 용수철 + 추
  const topY = 90, natY = 300;
  const bobY = natY + x * 400;
  // 용수철 코일
  ctx.strokeStyle = "#475569"; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(300, topY);
  const coils = 8;
  for (let i = 0; i <= coils; i++) {
    const yy = topY + (bobY - 30 - topY) * (i / coils);
    ctx.lineTo(300 + (i % 2 === 0 ? -22 : 22), yy);
  }
  ctx.lineTo(300, bobY - 30);
  ctx.stroke();
  // 추
  ctx.fillStyle = "#dc2626";
  ctx.fillRect(300 - 34, bobY - 30, 68, 56);
  ctx.strokeStyle = "#7f1d1d"; ctx.lineWidth = 2;
  ctx.strokeRect(300 - 34, bobY - 30, 68, 56);
  glowText(`${state.m.toFixed(2)} kg`, 300, bobY + 4, { font: "bold 12px 'Malgun Gothic'", color: "#fff", align: "center" });
  // 자연 길이 표시
  ctx.setLineDash([4, 4]); ctx.strokeStyle = "rgba(100,116,139,.5)"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(220, natY); ctx.lineTo(380, natY); ctx.stroke();
  ctx.setLineDash([]);
  glowText("자연 길이 (x=0)", 220, natY + 16, { font: "10.5px 'Malgun Gothic'", color: "#64748b" });
  // 속도 화살표
  if (Math.abs(v) > 0.05) {
    ctx.strokeStyle = "#16a34a"; ctx.lineWidth = 3;
    const len = Math.max(-60, Math.min(60, v * 60));
    ctx.beginPath(); ctx.moveTo(360, bobY); ctx.lineTo(360, bobY - len); ctx.stroke();
    glowText(`v = ${v.toFixed(2)} m/s`, 368, bobY - len / 2, { font: "bold 11px 'Malgun Gothic'", color: "#166534" });
  }
  // 에너지 바
  const gx = 560, gy = 110, gw = 360, gh = 300;
  glowText("역학적 에너지 (J) — PE + KE = 일정", gx, gy - 12, { font: "bold 12.5px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1;
  ctx.strokeRect(gx, gy, gw, gh);
  const maxE = E0 * 1.1;
  const rows = [
    { label: "PE = ½·k·x²", v: PE, color: "#2563eb", note: "최대 변형점에서 최대" },
    { label: "KE = ½·m·v²", v: KE, color: "#dc2626", note: "중심 통과 시 최대" },
    { label: "합 (일정)", v: PE + KE, color: "#16a34a", note: "보존 ✔" },
  ];
  rows.forEach((r, i) => {
    const yy = gy + 24 + i * 84;
    glowText(r.label, gx + 10, yy + 12, { font: "bold 11.5px 'Malgun Gothic'", color: "#1e293b" });
    ctx.fillStyle = "#e7e5e4";
    ctx.fillRect(gx + 10, yy + 22, gw - 20, 24);
    const bw = r.v / maxE * (gw - 20);
    if (bw > 2) { ctx.fillStyle = r.color; ctx.fillRect(gx + 10, yy + 22, bw, 24); }
    glowText(r.v.toFixed(3) + " J", gx + 18 + Math.max(bw, 34), yy + 38, { font: "bold 11px 'Malgun Gothic'", color: "#1e293b" });
    glowText(r.note, gx + gw - 10, yy + 62, { font: "10px 'Malgun Gothic'", color: "#64748b", align: "right" });
  });
  glowText(`초기 총에너지 ½·k·A² = ${E0.toFixed(3)} J — 어느 순간에도 같은 값`, gx + gw / 2, gy + gh + 24, { font: "11px 'Malgun Gothic'", color: "#166534", align: "center" });
}

/* ---------- 루프 ---------- */
let lastT = 0;
function loop(t) {
  const dt = Math.min(0.04, (t - lastT) / 1000 || 0.016);
  lastT = t;
  state.t += dt;
  state.time += dt;
  draw();
  requestAnimationFrame(loop);
}

/* ---------- 초기화 ---------- */
function init() {
  $("#mode-string").addEventListener("click", () => setMode("string"));
  $("#mode-spring").addEventListener("click", () => setMode("spring"));
  $("#sw-btn").addEventListener("click", runStopwatch);
  renderProps();
  updateLive();
  if (canvas) requestAnimationFrame(loop);
}
function setMode(m) {
  state.mode = m;
  state.t = 0; state.swResult = null;
  const sb = $("#mode-string"), sp = $("#mode-spring");
  sb.classList.toggle("on", m === "string"); sb.classList.toggle("ghost", m !== "string");
  sp.classList.toggle("on", m === "spring"); sp.classList.toggle("ghost", m !== "spring");
  renderProps();
  updateLive();
}
if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { state, runStopwatch, updateLive, draw, periodP, periodS, thetaAt, xAt, vAt, springPE, springKE, springTotal, measurePeriodP, periodRatioP, periodRatioS, omegaP, omegaS, makeRng };
}
