/* ============================================================
 * 축전기 실험실 — 메인 앱
 * 평행판 축전기 시각화(전하 축적) + C·Q·U 계기판 + 전원 연결/분리 모드
 * 물리: capacitor.js — C = εrε0A/d, Q = CV, U = ½CV²
 * ============================================================ */

"use strict";

const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);

/* 노드(테스트) 환경에서 capacitor.js 로드 */
if (typeof require !== "undefined" && typeof capacitance === "undefined") {
  Object.assign(globalThis, require("./capacitor.js"));
}

const state = {
  A: 50, d: 2, er: 1, V: 20,
  mode: "conn",           // conn: 전원 연결(V 일정) | disc: 분리(Q 일정)
  Q0: null,               // 분리 시 고정된 전하
  time: 0,
};

function cur() {
  const C = capacitance(state.A, state.d, state.er);
  if (state.mode === "conn") {
    const V = state.V, Q = chargeQ(C, V);
    return { C, V, Q, U: storedU(C, V) };
  }
  const Q = state.Q0 != null ? state.Q0 : chargeQ(C, state.V);
  const V = voltageAfterDisconnect(Q, C);
  return { C, V, Q, U: storedU(C, V) };
}

function disconnect() {
  state.mode = "disc";
  state.Q0 = chargeQ(capacitance(state.A, state.d, state.er), state.V);
  updateLive();
}
function reconnect() {
  state.mode = "conn";
  state.Q0 = null;
  updateLive();
}

function updateLive() {
  const c = cur();
  const el = $("#live-out");
  el.innerHTML = `전기용량 C = εᵣ·ε₀·A/d = <b>${toPF(c.C).toFixed(1)} pF</b> (A ${state.A} cm² · d ${state.d} mm · εᵣ ${state.er})<br>
    전압 V = <b>${c.V.toFixed(1)} V</b> · 충전 전하 Q = C·V = <b>${toNC(c.Q).toFixed(2)} nC</b><br>
    저장 에너지 U = ½·C·V² = <b>${(c.U * 1e9).toFixed(2)} nJ</b><br>
    ${state.mode === "conn"
      ? `<span class="hint">전원 연결 상태 — V 일정. d를 늘리면 C↓·Q↓ (전하가 전원으로 되돌아감)</span>`
      : `<span class="hint">분리 상태 — Q 일정. d를 늘리면 C↓ → <b>V = Q/C 상승!</b> (판을 벌린 일이 전압 상승으로)</span>`}`;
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
  const c = cur();
  glowText(`축전기 — C ${toPF(c.C).toFixed(1)} pF · V ${c.V.toFixed(1)} V · Q ${toNC(c.Q).toFixed(2)} nC · ${state.mode === "conn" ? "전원 연결 (V 일정)" : "분리 (Q 일정)"}`,
    24, 40, { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  // 평행판 (간격 d에 비례, 넓이 A에 비례한 판 크기)
  const plateH = 60 + state.A * 1.6;          // 판 높이 ∝ A
  const gap = 30 + state.d * 26;              // 간격 ∝ d
  const cx = 300;
  const topP = 260 - plateH / 2;
  // 왼쪽 판 (+)
  ctx.fillStyle = "#dc2626";
  ctx.fillRect(cx - 14, topP, 14, plateH);
  ctx.strokeStyle = "#7f1d1d"; ctx.lineWidth = 2;
  ctx.strokeRect(cx - 14, topP, 14, plateH);
  // 오른쪽 판 (−)
  ctx.fillStyle = "#2563eb";
  ctx.fillRect(cx + gap, topP, 14, plateH);
  ctx.strokeStyle = "#1d4ed8"; ctx.lineWidth = 2;
  ctx.strokeRect(cx + gap, topP, 14, plateH);
  // 전하 기호 (개수 ∝ Q)
  const nPlus = Math.max(1, Math.round(toNC(c.Q) / 0.8));
  for (let i = 0; i < Math.min(10, nPlus); i++) {
    const yy = topP + 10 + (plateH - 20) * (i / Math.min(10, nPlus) - 0.5) + plateH / 2;
    glowText("+", cx - 22, yy, { font: "bold 13px 'Malgun Gothic'", color: "#dc2626", align: "center" });
    glowText("−", cx + gap + 22, yy, { font: "bold 13px 'Malgun Gothic'", color: "#2563eb", align: "center" });
  }
  // 전기장 화살표 (+ → −)
  const nE = 4;
  for (let i = 0; i < nE; i++) {
    const yy = topP + plateH * (i + 0.5) / nE;
    const x1 = cx + 4, x2 = cx + gap - 4;
    ctx.strokeStyle = "rgba(124,58,237,.7)"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x1, yy); ctx.lineTo(x2, yy); ctx.stroke();
    ctx.fillStyle = "rgba(124,58,237,.7)";
    ctx.beginPath(); ctx.moveTo(x2 + 6, yy); ctx.lineTo(x2 - 2, yy - 4); ctx.lineTo(x2 - 2, yy + 4); ctx.closePath(); ctx.fill();
  }
  glowText(`판 간격 d = ${state.d} mm`, cx + gap / 2, topP - 10, { font: "bold 11px 'Malgun Gothic'", color: "#475569", align: "center" });
  glowText("전기장 E (− 방향)", cx + gap / 2, topP + plateH + 18, { font: "10.5px 'Malgun Gothic'", color: "#7c3aed", align: "center" });
  // 전원 표시
  if (state.mode === "conn") {
    ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 14, topP + plateH / 2); ctx.lineTo(120, topP + plateH / 2);
    ctx.moveTo(120, topP + plateH / 2); ctx.lineTo(120, 440);
    ctx.stroke();
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(96, 440, 48, 60);
    glowText("전원", 120, 480, { font: "bold 11.5px 'Malgun Gothic'", color: "#fff", align: "center" });
    glowText(`${state.V} V`, 120, 516, { font: "bold 12px 'Malgun Gothic'", color: "#b45309", align: "center" });
  } else {
    glowText("전선 분리 — 전하 갇힘 ✂", cx - 40, 470, { font: "bold 12px 'Malgun Gothic'", color: "#dc2626" });
  }
  // C 비교 그래프: C vs d (반비례)
  const gx = 560, gy = 100, gw = 360, gh = 300;
  glowText("전기용량 C vs 간격 d — d↑ C↓ (반비례)", gx, gy - 12, { font: "bold 12.5px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1;
  ctx.strokeRect(gx, gy, gw, gh);
  const dmax = 10;
  const Cmax = toPF(capacitance(state.A, 1, state.er));
  const xToPx = d => gx + d / dmax * gw;
  const yToPx = C => gy + gh - C / (Cmax * 1.05) * gh;
  [0, 100, 200, 300].forEach(Cp => {
    if (Cp > Cmax * 1.05) return;
    const yy = yToPx(Cp);
    ctx.strokeStyle = "rgba(100,116,139,.2)";
    ctx.beginPath(); ctx.moveTo(gx, yy); ctx.lineTo(gx + gw, yy); ctx.stroke();
    glowText(Cp + "", gx - 6, yy + 4, { font: "10px 'Malgun Gothic'", color: "#64748b", align: "right" });
  });
  [1, 3, 5, 7, 10].forEach(d => {
    const xx = xToPx(d);
    ctx.strokeStyle = "rgba(100,116,139,.15)";
    ctx.beginPath(); ctx.moveTo(xx, gy); ctx.lineTo(xx, gy + gh); ctx.stroke();
    glowText(d + "", xx, gy + gh + 16, { font: "10px 'Malgun Gothic'", color: "#64748b", align: "center" });
  });
  glowText("간격 d (mm)", gx + gw / 2, gy + gh + 34, { font: "bold 11px 'Malgun Gothic'", color: "#475569", align: "center" });
  glowText("C (pF)", gx - 6, gy - 4, { font: "bold 11px 'Malgun Gothic'", color: "#475569", align: "right" });
  // 이론 곡선
  ctx.strokeStyle = "#2563eb"; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let d = 1; d <= 10; d += 0.1) {
    const xx = xToPx(d), yy = yToPx(toPF(capacitance(state.A, d, state.er)));
    d === 1 ? ctx.moveTo(xx, yy) : ctx.lineTo(xx, yy);
  }
  ctx.stroke();
  // 현재 점
  ctx.fillStyle = "#dc2626";
  ctx.beginPath(); ctx.arc(xToPx(state.d), yToPx(toPF(c.C)), 6, 0, Math.PI * 2); ctx.fill();
  glowText("A·εᵣ를 바꾸면 곡선 자체가 이동합니다", gx + gw / 2, gy + gh + 54, { font: "11px 'Malgun Gothic'", color: "#166534", align: "center" });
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
  $("#mode-conn").addEventListener("click", () => { reconnect(); setBtn(); });
  $("#mode-disc").addEventListener("click", () => { disconnect(); setBtn(); });
  [["a", "A", v => parseFloat(v)], ["d", "d", v => parseFloat(v)], ["er", "er", v => parseFloat(v)], ["v", "V", v => parseFloat(v)]].forEach(([id, key, fn]) => {
    $("#" + id + "-slider").addEventListener("input", ev => {
      state[key] = fn(ev.target.value);
      if (key === "a") $("#a-out").textContent = state.A + " cm²";
      if (key === "d") $("#d-out").textContent = state.d.toFixed(1) + " mm";
      if (key === "er") $("#er-out").textContent = state.er.toFixed(1) + (state.er === 1 ? " (진공)" : "");
      if (key === "v") $("#v-out").textContent = state.V + " V";
      updateLive();
    });
  });
  function setBtn() {
    const cb = $("#mode-conn"), db = $("#mode-disc");
    cb.classList.toggle("on", state.mode === "conn"); cb.classList.toggle("ghost", state.mode !== "conn");
    db.classList.toggle("on", state.mode === "disc"); db.classList.toggle("ghost", state.mode !== "disc");
  }
  setBtn();
  updateLive();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { state, updateLive, draw, cur, capacitance, chargeQ, storedU, voltageAfterDisconnect, plateForce, toPF, toNC, EPS0 };
}
