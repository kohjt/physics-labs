/* ============================================================
 * 오실로스코프 실험실 — 메인 앱
 * 함수 발생기(사인·구형·삼각·톱니) + 오실로스코프 화면(10×8 격자, V/div·T/div)
 * 파형 화면 읽기: Vpp 칸 수·주기 칸 수·진동수
 * 물리: scope.js
 * ============================================================ */

"use strict";

const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);

/* 노드(테스트) 환경에서 scope.js 로드 */
if (typeof require !== "undefined" && typeof waveUnit === "undefined") {
  Object.assign(globalThis, require("./scope.js"));
}

const state = {
  type: "sine", A: 3, f: 500, offset: 0,
  vdivI: 2, tdivI: 2,             // 단계 인덱스
  time: 0,
};

const vdiv = () => vdivVal(state.vdivI);
const tdiv = () => tdivVal(state.tdivI);

function updateRead() {
  $("#read-out").innerHTML = readingText(state.type, state.A, state.f, vdiv(), tdiv()).replace(/\n/g, "<br>");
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

const SC = { x: 40, y: 70, w: 620, h: 440 };      // 화면 (10×8 div → 62px/div)

function draw() {
  if (!ctx) return;
  ctx.fillStyle = "#f5f2ea"; ctx.fillRect(0, 0, CW, CH);
  ctx.strokeStyle = "#b0a684"; ctx.lineWidth = 4; ctx.strokeRect(4, 4, CW - 8, CH - 8);
  const vd = vdiv(), td = tdiv();
  glowText(`오실로스코프 — V/div ${vd} V · T/div ${td} ms · ${waveName(state.type)} ${state.A} V · ${state.f} Hz`, 24, 40,
    { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  // 화면 배경 (어두운 스코프)
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(SC.x, SC.y, SC.w, SC.h);
  // 격자
  const dx = SC.w / DIV_X, dy = SC.h / DIV_Y;
  ctx.strokeStyle = "rgba(148,163,184,.25)"; ctx.lineWidth = 1;
  for (let i = 0; i <= DIV_X; i++) { ctx.beginPath(); ctx.moveTo(SC.x + i * dx, SC.y); ctx.lineTo(SC.x + i * dx, SC.y + SC.h); ctx.stroke(); }
  for (let i = 0; i <= DIV_Y; i++) { ctx.beginPath(); ctx.moveTo(SC.x, SC.y + i * dy); ctx.lineTo(SC.x + SC.w, SC.y + i * dy); ctx.stroke(); }
  // 축(중앙) 강조
  ctx.strokeStyle = "rgba(148,163,184,.5)"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(SC.x, SC.y + SC.h / 2); ctx.lineTo(SC.x + SC.w, SC.y + SC.h / 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(SC.x + SC.w / 2, SC.y); ctx.lineTo(SC.x + SC.w / 2, SC.y + SC.h); ctx.stroke();
  // 파형 (고정 화면: t 0 ~ 10·T/div)
  const vd2 = vd, td2 = td;
  ctx.strokeStyle = "#7ef29d"; ctx.lineWidth = 2.5;
  ctx.beginPath();
  let pen = false;
  for (let px = 0; px <= SC.w; px += 1) {
    const t_ms = px / SC.w * DIV_X * td2;
    const v = genVoltage(state.type, t_ms, state.A, state.f, state.offset);
    const y = SC.y + SC.h / 2 - v / vd2 * dy;
    if (y < SC.y - 40) { pen = false; continue; }
    if (y > SC.y + SC.h + 40) { pen = false; continue; }
    pen ? ctx.lineTo(SC.x + px, y) : ctx.moveTo(SC.x + px, y);
    pen = true;
  }
  ctx.stroke();
  // Vpp·주기 눈금 표시
  const Tms = 1000 / state.f;
  const divPerT = periodsOnScreen(state.f, td2);
  if (divPerT >= 0.4 && divPerT <= DIV_X * 1.1) {
    // 한 주기 폭 표시 (화면 왼쪽 끝에서 시작하는 주기)
    const wT = divPerT * dx;
    const y0 = SC.y + SC.h - 16;
    ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(SC.x + 4, y0); ctx.lineTo(SC.x + 4 + wT, y0);
    ctx.moveTo(SC.x + 4, y0 - 5); ctx.lineTo(SC.x + 4, y0 + 5);
    ctx.moveTo(SC.x + 4 + wT, y0 - 5); ctx.lineTo(SC.x + 4 + wT, y0 + 5);
    ctx.stroke();
    glowText(`주기 T = ${Tms.toFixed(2)} ms = ${divPerT.toFixed(1)}칸`, SC.x + 8, y0 - 8, { font: "bold 10.5px 'Malgun Gothic'", color: "#f59e0b" });
  }
  // Vpp 표시 (오른쪽)
  ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 1.5;
  const vx = SC.x + SC.w - 20;
  const yTop = SC.y + SC.h / 2 - (state.A + state.offset) / vd2 * dy;
  const yBot = SC.y + SC.h / 2 - (-state.A + state.offset) / vd2 * dy;
  if (yTop > SC.y - 30 && yBot < SC.y + SC.h + 30) {
    ctx.beginPath();
    ctx.moveTo(vx, yTop); ctx.lineTo(vx, yBot);
    ctx.moveTo(vx - 5, yTop); ctx.lineTo(vx + 5, yTop);
    ctx.moveTo(vx - 5, yBot); ctx.lineTo(vx + 5, yBot);
    ctx.stroke();
    glowText(`Vpp = ${vpp(state.A).toFixed(1)} V = ${(vpp(state.A) / vd2).toFixed(1)}칸`, vx - 8, Math.max(SC.y + 14, Math.min(yTop, yBot)) - 8, { font: "bold 10.5px 'Malgun Gothic'", color: "#38bdf8", align: "right" });
  }
  // 격자 라벨
  glowText(`1칸 = ${vd} V (세로)`, SC.x + 8, SC.y + 18, { font: "10.5px 'Malgun Gothic'", color: "#94a3b8" });
  glowText(`1칸 = ${td} ms (가로)`, SC.x + SC.w - 8, SC.y + 18, { font: "10.5px 'Malgun Gothic'", color: "#94a3b8", align: "right" });
  // 우측 컨트롤 안내
  glowText("화면 읽기", 700, 74, { font: "bold 13px 'Malgun Gothic'", color: "#1e293b" });
  const lines = readingText(state.type, state.A, state.f, vd, td).split("\n");
  lines.forEach((ln, i) => glowText(ln, 700, 96 + i * 44, { font: "12px 'Malgun Gothic'", color: "#334155" }));
}

function waveName(t) { return { sine: "사인파", square: "구형파", triangle: "삼각파", saw: "톱니파" }[t] || t; }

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
  $("#wave-select").addEventListener("change", ev => { state.type = ev.target.value; });
  $("#amp-slider").addEventListener("input", ev => { state.A = parseFloat(ev.target.value); $("#amp-out").textContent = state.A.toFixed(1) + " V"; updateRead(); });
  $("#freq-slider").addEventListener("input", ev => { state.f = parseInt(ev.target.value, 10); $("#freq-out").textContent = state.f + " Hz"; updateRead(); });
  $("#off-slider").addEventListener("input", ev => { state.offset = parseFloat(ev.target.value); $("#off-out").textContent = state.offset.toFixed(1) + " V"; });
  $("#vdiv-slider").addEventListener("input", ev => { state.vdivI = parseInt(ev.target.value, 10); $("#vdiv-out").textContent = vdiv() + " V/div"; updateRead(); });
  $("#tdiv-slider").addEventListener("input", ev => { state.tdivI = parseInt(ev.target.value, 10); $("#tdiv-out").textContent = tdiv() + " ms/div"; updateRead(); });
  updateRead();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { state, updateRead, draw, genVoltage, waveUnit, vpp, periodsOnScreen, readingText, vdivVal, tdivVal, screenYdiv, TDIV_STEPS, VDIV_STEPS };
}
