/* ============================================================
 * 낙하 실험실 — 메인 앱
 * 낙하 애니메이션 + 스톱워치 + PE/KE 에너지 바 + g 측정(오차 통계)
 * 물리: fall.js — v = gt, h = ½gt², PE + KE = 일정, g = 2h/t²
 * ============================================================ */

"use strict";

const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);

const state = {
  h: 5, m: 1,
  drop: null,
  gResult: null,
  trail: [],               // 낙하 궤적 기록 {t, y}
  time: 0,
};

const rng = Math.random;

/* ---------- 액션 ---------- */
function startDrop() {
  state.drop = makeDrop(state.h, state.m);
  state.trail = [];
}

function runMeasureG() {
  state.gResult = measureG(state.h, 0.05, 10, rng);
  updateG();
}

function resetAll() {
  state.drop = null;
  state.gResult = null;
  state.trail = [];
  updateLive(); updateG();
}

/* ---------- 계기판 (HTML) ---------- */
function updateLive() {
  const el = $("#live-out");
  if (!state.drop) {
    el.innerHTML = `높이 ${state.h.toFixed(1)} m · 질량 ${state.m.toFixed(1)} kg<br>
      예상 낙하 시간 t = √(2h/g) = <b>${fallTime(state.h).toFixed(2)} s</b> · 착지 속도 v = √(2gh) = <b>${landingSpeed(state.h).toFixed(2)} m/s</b><br>
      <span class="hint">[낙하시키기]를 누르면 실시간 측정이 시작됩니다.</span>`;
    return;
  }
  const d = state.drop;
  if (!d.landed) {
    el.innerHTML = `⏱ 경과 시간 t = <b>${d.t.toFixed(2)} s</b> · 남은 높이 h = <b>${d.h.toFixed(2)} m</b> · 속도 v = <b>${d.v.toFixed(2)} m/s</b><br>
      이론: v = g·t = ${(speedAt(d.t)).toFixed(2)} m/s · 낙하 거리 = ½gt² = ${(distanceAt(d.t)).toFixed(2)} m<br>
      PE = ${(potentialE(d)).toFixed(1)} J · KE = ${(kineticE(d)).toFixed(1)} J · 합 = ${(totalE(d)).toFixed(1)} J <span class="ok-text">(일정 ✔)</span>`;
  } else {
    const t = fallTime(d.h0);
    el.innerHTML = `착지! 낙하 시간 t = <b>${t.toFixed(2)} s</b> (이론 √(2h/g)) · 착지 속도 v = <b>${d.v.toFixed(2)} m/s</b> (이론 √(2gh))<br>
      측정으로 얻은 g = 2h/t² = <b>${estimateG(d.h0, t).toFixed(2)} m/s²</b><br>
      위치에너지가 전부 운동에너지로: PE 초기 ${(state.m * G_ACC * state.h).toFixed(1)} J = KE 착지 ${(0.5 * state.m * d.v * d.v).toFixed(1)} J ✔`;
  }
}

function updateG() {
  const el = $("#g-out");
  if (!state.gResult) return;
  const r = state.gResult;
  el.innerHTML = `높이 h = ${state.h.toFixed(1)} m · 측정 오차 σ = ±0.05 s (반응시간) · 10회 측정<br>
    낙하 시간 평균 ≈ ${(r.times.reduce((a, b) => a + b, 0) / 10).toFixed(3)} s (이론 ${r.tTrue.toFixed(3)} s)<br>
    측정된 g = <b>${r.gEst.toFixed(2)} m/s²</b> ± ${r.gErr.toFixed(2)} <span class="hint">(참값 9.8 m/s²)</span><br>
    <span class="hint">측정값이 참값에서 흔들리는 정도 = 오차의 전파 — 여러 번 측정한 평균을 쓰는 이유입니다.</span>`;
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
  const label = state.drop ? (state.drop.landed ? "착지 완료" : `낙하 중 · t = ${state.drop.t.toFixed(2)} s`) : "대기 중";
  glowText(`자유 낙하 실험 — 높이 ${state.h.toFixed(1)} m · 질량 ${state.m.toFixed(1)} kg · ${label}`,
    24, 34, { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  drawScene();
  drawEnergy();
}

/* 낙하 장면 (높이 h → 세로 픽셀) */
const SC = { x: 60, y: 90, h: 380, groundY: 490 };

function drawScene() {
  const d = state.drop;
  const pxPerM = SC.h / 20;                    // 최대 20 m
  // 높이 눈금
  for (let hm = 0; hm <= 20; hm += 5) {
    const yy = SC.groundY - hm * pxPerM;
    ctx.strokeStyle = "rgba(100,116,139,.3)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(SC.x - 8, yy); ctx.lineTo(SC.x + 520, yy); ctx.stroke();
    glowText(hm + " m", SC.x - 12, yy + 4, { font: "10px 'Malgun Gothic'", color: "#64748b", align: "right" });
  }
  // 지면
  ctx.fillStyle = "#3f3f46";
  ctx.fillRect(SC.x - 10, SC.groundY, 540, 14);
  // 낙하 물체
  const curH = d ? d.h : state.h;
  const bx = 300, by = SC.groundY - curH * pxPerM;
  // 궤적
  state.trail.forEach(tr => {
    ctx.fillStyle = "rgba(220,38,38,.35)";
    ctx.beginPath(); ctx.arc(bx, SC.groundY - tr.h * pxPerM, 4, 0, Math.PI * 2); ctx.fill();
  });
  // 투명 기둥 (낙하 높이 표시)
  if (!d || !d.landed) {
    ctx.setLineDash([5, 5]); ctx.strokeStyle = "rgba(100,116,139,.6)"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(bx, SC.groundY); ctx.lineTo(bx, SC.groundY - state.h * pxPerM); ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.fillStyle = d && d.landed ? "#7f1d1d" : "#dc2626";
  ctx.beginPath(); ctx.arc(bx, by, 11, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#7f1d1d"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(bx, by, 11, 0, Math.PI * 2); ctx.stroke();
  // 속도 화살표
  if (d && !d.landed && d.v > 0.3) {
    ctx.strokeStyle = "#16a34a"; ctx.lineWidth = 3;
    const len = Math.min(70, d.v * 5);
    ctx.beginPath(); ctx.moveTo(bx + 24, by - 4); ctx.lineTo(bx + 24, by - 4 + len); ctx.stroke();
    ctx.fillStyle = "#16a34a";
    ctx.beginPath(); ctx.moveTo(bx + 24, by - 4 + len + 8); ctx.lineTo(bx + 18, by - 4 + len - 4); ctx.lineTo(bx + 30, by - 4 + len - 4); ctx.closePath(); ctx.fill();
    glowText(`v = ${d.v.toFixed(1)} m/s`, bx + 38, by - 4 + len, { font: "bold 11px 'Malgun Gothic'", color: "#166534" });
  }
  // 스톱워치
  glowText(`⏱ ${d ? d.t.toFixed(2) : "0.00"} s`, 90, 70, { font: "bold 22px 'Malgun Gothic'", color: "#7c2d12" });
  glowText("공기 저항 없음 — 질량과 무관하게 같은 g로 낙하", 160, SC.groundY + 34, { font: "11px 'Malgun Gothic'", color: "#475569" });
}

/* 에너지 바 (PE·KE·합) */
function drawEnergy() {
  const x0 = 620, y0 = 90, w2 = 300, h2 = 380;
  glowText("역학적 에너지 (J) — PE + KE = 일정", x0, y0 - 14, { font: "bold 12.5px 'Malgun Gothic'", color: "#1e293b" });
  const d = state.drop;
  const PE = d ? potentialE(d) : state.m * G_ACC * state.h;
  const KE = d ? kineticE(d) : 0;
  const E0 = state.m * G_ACC * state.h;         // 초기 총 에너지 (일정)
  const maxE = Math.max(E0, 1);
  const rows = [
    { label: "PE (위치에너지)", v: PE, color: "#2563eb", note: "m·g·h — 높이가 줄면 ↓" },
    { label: "KE (운동에너지)", v: KE, color: "#dc2626", note: "½·m·v² — 속도가 붙으면 ↑" },
    { label: "합 (일정)", v: PE + KE, color: "#16a34a", note: "보존 ✔" },
  ];
  rows.forEach((r, i) => {
    const yy = y0 + 20 + i * 92;
    glowText(r.label, x0, yy + 12, { font: "bold 11.5px 'Malgun Gothic'", color: "#1e293b" });
    ctx.fillStyle = "#e7e5e4";
    rrect(x0 + 10, yy + 20, w2 - 20, 26, 5); ctx.fill();
    const bw = r.v / maxE * (w2 - 20);
    if (bw > 2) { ctx.fillStyle = r.color; rrect(x0 + 10, yy + 20, bw, 26, 5); ctx.fill(); }
    glowText(r.v.toFixed(1) + " J", x0 + 18 + Math.max(bw, 30), yy + 37, { font: "bold 11px 'Malgun Gothic'", color: "#1e293b" });
    glowText(r.note, x0 + w2 - 10, yy + 62, { font: "10px 'Malgun Gothic'", color: "#64748b", align: "right" });
  });
  // 초기 총에너지 기준선
  const refY = y0 + 20 + 2 * 92 + 20 + 26 - E0 / maxE * 26;
  glowText(`초기 총에너지 ${(E0).toFixed(1)} J — 어느 순간에도 같은 값`, x0 + w2 / 2, y0 + h2 - 12, { font: "11px 'Malgun Gothic'", color: "#166534", align: "center" });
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

/* ---------- 루프 ---------- */
let lastT = 0;
function loop(t) {
  const dtReal = Math.min(0.05, (t - lastT) / 1000 || 0.016);
  lastT = t;
  state.time += dtReal;
  // 시간 가속 ×3 (낙하 시간이 짧아 실측처럼 보이게 — 계기판은 이론값 병기)
  if (state.drop && !state.drop.landed) {
    stepDrop(state.drop, dtReal * 3);
    state.trail.push({ h: state.drop.h });
    if (state.trail.length > 60) state.trail.shift();
  }
  draw();
  updateLive();
  requestAnimationFrame(loop);
}

/* ---------- 초기화 ---------- */
function init() {
  $("#drop-btn").addEventListener("click", startDrop);
  $("#g-btn").addEventListener("click", runMeasureG);
  $("#reset-btn").addEventListener("click", resetAll);
  $("#h-slider").addEventListener("input", ev => {
    state.h = parseFloat(ev.target.value);
    $("#h-out").textContent = state.h.toFixed(1) + " m";
    state.drop = null; state.trail = []; updateLive();
  });
  $("#m-slider").addEventListener("input", ev => {
    state.m = parseFloat(ev.target.value);
    $("#m-out").textContent = state.m.toFixed(1) + " kg";
    if (state.drop) state.drop.m = state.m;
    updateLive();
  });
  updateLive();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { state, startDrop, measureG, resetAll, updateLive, draw };
}
