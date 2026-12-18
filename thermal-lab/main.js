/* ============================================================
 * 열량계 실험실 — 메인 앱
 * 모드1 융해열: 얼음 투입 → 온도 하강 곡선 → L_f 역산 (오차 포함)
 * 모드2 열의 일당량: 추 낙하 반복 → W → 물 ΔT → J = 4.186 J/cal
 * 물리: calorimeter.js
 * ============================================================ */

"use strict";

const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);

/* 노드(테스트) 환경에서 calorimeter.js 로드 */
if (typeof require !== "undefined" && typeof equilibriumT === "undefined") {
  Object.assign(globalThis, require("./calorimeter.js"));
}

const state = {
  mode: "ice",
  mw: 0.3, T1: 45, mIce: 0.05,          // 융해열
  mass: 2, height: 1, reps: 20, Mw: 0.5, // 일당량
  result: null,
  time: 0,
};

const rng = Math.random;

function updateLive() {
  const el = $("#live-out");
  if (!state.result) {
    el.innerHTML = state.mode === "ice"
      ? `설정: 물 ${state.mw.toFixed(2)} kg (${state.T1}°C) + 0°C 얼음 ${state.mIce.toFixed(2)} kg<br>
        이론 평형 온도 T_f = <b>${(equilibriumT(state.mw, state.T1, state.mIce) ?? NaN).toFixed(1)}°C</b> <span class="hint">(실험에서는 측정 오차로 조금 다르게 나옵니다)</span>`
      : `설정: 추 ${state.mass} kg × 높이 ${state.height} m × ${state.reps}회 · 물 ${state.Mw.toFixed(2)} kg<br>
        예상 일 W = m·g·h·n = <b>${(state.mass * 9.8 * state.height * state.reps).toFixed(0)} J</b> → 예상 ΔT ≈ <b>${(state.mass * 9.8 * state.height * state.reps / (state.Mw * 4186)).toFixed(2)}°C</b>`;
    return;
  }
  if (state.mode === "ice") {
    const r = state.result;
    el.innerHTML = `측정 평형 온도 T_f = <b>${r.Tf.toFixed(1)}°C</b> (이론 ${(r.TfThe ?? "—").toFixed?.(1) ?? ""}°C)<br>
      물이 내놓은 열 = m·c·(T₁ − T_f) = <b>${(r.Qout / 1000).toFixed(2)} kJ</b><br>
      녹은 물 데우기 = m·c·T_f = <b>${(r.Qwarm / 1000).toFixed(2)} kJ</b><br>
      융해열 L<sub>f</sub> = (내놓은 열 − 데우기) / 얼음 질량 = <b>${(r.Lf / 1000).toFixed(1)} kJ/kg</b> <span class="hint">(참값 334 kJ/kg — 측정 오차 확인)</span>`;
  } else {
    const r = state.result;
    el.innerHTML = `일 W = m·g·h·n = <b>${(r.W / 1000).toFixed(2)} kJ</b> (${state.mass} kg × ${state.height} m × ${state.reps}회)<br>
      물 온도 상승 ΔT = W/(M·c) = <b>${r.dT.toFixed(2)} °C</b> (${state.Mw.toFixed(2)} kg의 물)<br>
      열 Q(cal) = M×1000 g × ΔT = <b>${r.Qcal.toFixed(0)} cal</b><br>
      열의 일당량 J = W/Q = <b>${r.J.toFixed(2)} J/cal</b> <span class="hint">(참값 4.186 J/cal — 일과 열은 같은 에너지!)</span>`;
  }
}

/* ---------- 실험 실행 ---------- */
function run() {
  if (state.mode === "ice") {
    const noise = (rng() - 0.5) * 1.2;                       // 측정·열 손실 오차
    const TfTh = equilibriumT(state.mw, state.T1, state.mIce);
    const Tf = TfTh == null ? NaN : +(TfTh + noise).toFixed(1);
    const Qout = state.mw * 4186 * (state.T1 - Tf);
    const Qwarm = state.mIce * 4186 * Tf;
    state.result = { Tf, TfTh, Qout, Qwarm, Lf: measuredLf(state.mw, state.T1, state.mIce, Tf) };
  } else {
    const noise = 1 + (rng() - 0.5) * 0.04;                  // 마찰 손실 등 (±2%)
    const r = jouleRise(state.mass, state.height, state.reps, state.Mw);
    state.result = { W: r.W * noise, dT: r.dT * noise, Qcal: r.Qcal * noise, J: (r.W * noise) / (r.Qcal * noise) };
  }
  updateLive();
}

function resetAll() { state.result = null; updateLive(); }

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
  if (state.mode === "ice") drawIce(); else drawJoule();
}

/* 모드1 — 열량계 그림 (물 색 = 온도) */
function drawIce() {
  glowText("열량계 — 보온 컵 안에서 열평형", 24, 40, { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  const cx = 260, cy = 300, cw = 260, ch = 200;
  const T = state.result ? state.result.Tf : state.T1;
  const col = tempColor(T);
  // 컵
  ctx.fillStyle = "#e7e5e4";
  ctx.beginPath();
  ctx.moveTo(cx - cw / 2, cy - ch / 2);
  ctx.lineTo(cx + cw / 2, cy - ch / 2);
  ctx.lineTo(cx + cw / 2 - 24, cy + ch / 2);
  ctx.lineTo(cx - cw / 2 + 24, cy + ch / 2);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#57534e"; ctx.lineWidth = 3; ctx.stroke();
  // 물
  ctx.fillStyle = col.replace("rgb", "rgba").replace(")", ",.75)");
  ctx.fillRect(cx - cw / 2 + 14, cy - ch / 2 + 30, cw - 28, ch - 52);
  // 얼음 (실험 전) / 녹은 상태
  if (!state.result) {
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = "rgba(191,219,254,.9)";
      ctx.fillRect(cx - 70 + i * 55, cy - 40, 42, 30);
      ctx.strokeStyle = "#60a5fa"; ctx.lineWidth = 1.5;
      ctx.strokeRect(cx - 70 + i * 55, cy - 40, 42, 30);
    }
    glowText("0°C 얼음", cx + 90, cy - 24, { font: "bold 11px 'Malgun Gothic'", color: "#2563eb" });
  } else {
    glowText("얼음 녹음 ✓", cx + 90, cy - 24, { font: "bold 11px 'Malgun Gothic'", color: "#166534" });
  }
  // 온도계
  ctx.fillStyle = "#fff"; ctx.fillRect(cx + cw / 2 + 30, cy - 120, 20, 200);
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 2; ctx.strokeRect(cx + cw / 2 + 30, cy - 120, 20, 200);
  const fT = Math.max(0, Math.min(1, (T - 0) / 60));
  ctx.fillStyle = "#dc2626";
  ctx.fillRect(cx + cw / 2 + 34, cy + 70 - 180 * fT, 12, 180 * fT);
  glowText(`${T.toFixed(1)}°C`, cx + cw / 2 + 62, cy + 74, { font: "bold 13px 'Malgun Gothic'", color: "#b91c1c" });
  // 열 흐름 화살표 설명
  glowText("물 → 얼음: 열 이동 (방출 = 흡수)", cx - 110, cy + 130, { font: "11.5px 'Malgun Gothic'", color: "#475569" });
  // 계산 흐름 박스
  const gx = 560, gy = 100;
  glowText("열평형 계산 — Q 방출 = Q 흡수", gx, gy - 12, { font: "bold 12.5px 'Malgun Gothic'", color: "#1e293b" });
  const rows = [
    "① 물이 내놓은 열 = m_w·c·(T₁ − T_f)",
    "② 얼음이 흡수한 열 = m_ice·(L_f + c·T_f)",
    "① = ② 로 정리 → L_f = [① − m_ice·c·T_f] / m_ice",
    "참값 L_f = 334 kJ/kg (0°C 물 ↔ 얼음)",
  ];
  rows.forEach((r, i) => glowText(r, gx, gy + 16 + i * 40, { font: "12px 'Malgun Gothic'", color: "#334155" }));
  if (state.result) {
    ctx.fillStyle = "rgba(22,163,74,.12)";
    ctx.fillRect(gx - 8, gy + 180, 380, 46);
    glowText(`측정 L_f = ${(state.result.Lf / 1000).toFixed(1)} kJ/kg — 참값과 오차 ${(((state.result.Lf - 334000) / 334000) * 100).toFixed(1)}%`, gx, gy + 198, { font: "bold 12px 'Malgun Gothic'", color: "#166534" });
    glowText("오차 원인: 열량계 벽·온도계 흡수열, 외부 열 출입", gx, gy + 216, { font: "10.5px 'Malgun Gothic'", color: "#64748b" });
  }
}

/* 모드2 — 줄의 장치 그림 */
function drawJoule() {
  glowText("줄의 장치 — 추가 낙하하며 물 마찰 가열 (일 → 열)", 24, 40, { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  // 열량계 (물)
  const cx = 300, cy = 280, cw = 220, ch = 180;
  const T = state.result ? 20 + state.result.dT : 20;
  const col = tempColor(T);
  ctx.fillStyle = "#e7e5e4";
  ctx.beginPath();
  ctx.moveTo(cx - cw / 2, cy - ch / 2);
  ctx.lineTo(cx + cw / 2, cy - ch / 2);
  ctx.lineTo(cx + cw / 2 - 20, cy + ch / 2);
  ctx.lineTo(cx - cw / 2 + 20, cy + ch / 2);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#57534e"; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = col.replace("rgb", "rgba").replace(")", ",.75)");
  ctx.fillRect(cx - cw / 2 + 12, cy - ch / 2 + 24, cw - 24, ch - 44);
  glowText(`물 ${state.Mw.toFixed(2)} kg · ${T.toFixed(1)}°C`, cx, cy + 12, { font: "bold 12px 'Malgun Gothic'", color: "#1e293b", align: "center" });
  // 도르래 + 추
  const pulX = 520, pulY = 120;
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(pulX, pulY, 22, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = "#334155";
  ctx.fillRect(pulX - 3, pulY - 90, 6, 90);
  // 실 (도르래 → 열량계 내 패들 + 추)
  ctx.strokeStyle = "#78350f"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(pulX - 22, pulY); ctx.lineTo(cx + 40, cy - 30); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(pulX + 22, pulY); ctx.lineTo(pulX + 22, pulY + 150); ctx.stroke();
  // 추
  const dropY = state.result ? pulY + 150 : pulY + 150;
  ctx.fillStyle = "#374151";
  ctx.fillRect(pulX - 2 + 22 - 24, pulY + 150, 48, 60);
  glowText(`추 ${state.mass} kg`, pulX + 22, pulY + 226, { font: "bold 11.5px 'Malgun Gothic'", color: "#374151", align: "center" });
  glowText(`낙하 h = ${state.height} m × ${state.reps}회`, pulX + 40, pulY + 250, { font: "11px 'Malgun Gothic'", color: "#475569" });
  // 에너지 흐름 표시
  const gx = 560, gy = 100;
  glowText("에너지 흐름 — 일이 열로", gx, gy - 12, { font: "bold 12.5px 'Malgun Gothic'", color: "#1e293b" });
  const rows = [
    "① 일 W = m·g·h·n (추가 잃은 위치에너지)",
    "② 패들이 물을 저어 마찰 → 열에너지",
    "③ 물 온도 상승 ΔT = W/(M·c)",
    "④ 열의 일당량 J = W/Q(cal) = 4.186 J/cal",
    "   (1 cal = 물 1 g을 1°C 데우는 열)",
  ];
  rows.forEach((r, i) => glowText(r, gx, gy + 16 + i * 38, { font: "12px 'Malgun Gothic'", color: "#334155" }));
  if (state.result) {
    ctx.fillStyle = "rgba(22,163,74,.12)";
    ctx.fillRect(gx - 8, gy + 214, 390, 46);
    glowText(`측정 J = ${state.result.J.toFixed(2)} J/cal — 참값 4.186과 오차 ${(((state.result.J - 4.186) / 4.186) * 100).toFixed(1)}%`, gx, gy + 232, { font: "bold 12px 'Malgun Gothic'", color: "#166534" });
    glowText("오차 원인: 마찰 손실·열량계 흡수 — 보통 측정값이 참값보다 작게 나옴", gx, gy + 250, { font: "10.5px 'Malgun Gothic'", color: "#64748b" });
  }
}

/* ---------- 컨트롤 ---------- */
function renderProps() {
  const box = $("#mode-props");
  if (state.mode === "ice") {
    box.innerHTML = `<div class="sup-row"><span>물 질량 m_w</span><input type="range" id="mw-slider" min="0.2" max="0.6" step="0.05" value="${state.mw}"><b id="mw-out">${state.mw.toFixed(2)} kg</b></div>
      <div class="sup-row"><span>물 온도 T₁</span><input type="range" id="t1-slider" min="30" max="60" step="1" value="${state.T1}"><b id="t1-out">${state.T1}°C</b></div>
      <div class="sup-row"><span>얼음 질량 m_ice</span><input type="range" id="ice-slider" min="0.02" max="0.1" step="0.01" value="${state.mIce}"><b id="ice-out">${state.mIce.toFixed(2)} kg</b></div>`;
    $("#mw-slider").addEventListener("input", ev => { state.mw = parseFloat(ev.target.value); $("#mw-out").textContent = state.mw.toFixed(2) + " kg"; resetAll(); });
    $("#t1-slider").addEventListener("input", ev => { state.T1 = parseInt(ev.target.value, 10); $("#t1-out").textContent = state.T1 + "°C"; resetAll(); });
    $("#ice-slider").addEventListener("input", ev => { state.mIce = parseFloat(ev.target.value); $("#ice-out").textContent = state.mIce.toFixed(2) + " kg"; resetAll(); });
  } else {
    box.innerHTML = `<div class="sup-row"><span>추 질량 m</span><input type="range" id="mass-slider" min="1" max="5" step="0.5" value="${state.mass}"><b id="mass-out">${state.mass} kg</b></div>
      <div class="sup-row"><span>낙하 높이 h</span><input type="range" id="h-slider" min="0.5" max="2" step="0.1" value="${state.height}"><b id="h-out">${state.height.toFixed(1)} m</b></div>
      <div class="sup-row"><span>반복 수 n</span><input type="range" id="rep-slider" min="5" max="60" step="5" value="${state.reps}"><b id="rep-out">${state.reps}회</b></div>
      <div class="sup-row"><span>물 질량 M</span><input type="range" id="mw2-slider" min="0.3" max="1" step="0.05" value="${state.Mw}"><b id="mw2-out">${state.Mw.toFixed(2)} kg</b></div>`;
    $("#mass-slider").addEventListener("input", ev => { state.mass = parseFloat(ev.target.value); $("#mass-out").textContent = state.mass + " kg"; resetAll(); });
    $("#h-slider").addEventListener("input", ev => { state.height = parseFloat(ev.target.value); $("#h-out").textContent = state.height.toFixed(1) + " m"; resetAll(); });
    $("#rep-slider").addEventListener("input", ev => { state.reps = parseInt(ev.target.value, 10); $("#rep-out").textContent = state.reps + "회"; resetAll(); });
    $("#mw2-slider").addEventListener("input", ev => { state.Mw = parseFloat(ev.target.value); $("#mw2-out").textContent = state.Mw.toFixed(2) + " kg"; resetAll(); });
  }
}

function setMode(m) {
  state.mode = m; state.result = null;
  const ib = $("#mode-ice"), jb = $("#mode-joule");
  ib.classList.toggle("on", m === "ice"); ib.classList.toggle("ghost", m !== "ice");
  jb.classList.toggle("on", m === "joule"); jb.classList.toggle("ghost", m !== "joule");
  renderProps();
  updateLive();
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
  $("#mode-ice").addEventListener("click", () => setMode("ice"));
  $("#mode-joule").addEventListener("click", () => setMode("joule"));
  $("#run-btn").addEventListener("click", run);
  $("#reset-btn").addEventListener("click", resetAll);
  renderProps();
  updateLive();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { state, run, resetAll, updateLive, draw, equilibriumT, measuredLf, jouleRise, tempColor, makeRng };
}
