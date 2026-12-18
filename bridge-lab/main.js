/* 브리지 실험실 — 휘트스톤 브리지(03-05) + 내부 저항(03-04) */
"use strict";

const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);

if (typeof require !== "undefined" && typeof bridgeGalvo === "undefined") {
  Object.assign(globalThis, require("./bridge.js"));
}

const state = {
  mode: "bridge",
  R1: 10, R2: 10, Rx: 8, Rs: 8, L: 0.5,        // 브리지 (L = 슬라이드 위치 비)
  EMF: 3, r: 1.5, IL: 0,                        // 내부 저항 (부하 전류)
  records: [],                                  // 내부저항 (I, V) 기록
  time: 0,
};

function cur() {
  if (state.mode === "bridge") {
    const Rs = state.Rs, R1 = Rs * state.L, R2 = Rs * (1 - state.L);
    const g = bridgeGalvo(R1, R2, state.Rx, Rs, 3);
    return { R1, R2, ...g };
  }
  const I = state.IL;
  return { I, V: terminalV(state.EMF, state.r, I) };
}

function updateLive() {
  const el = $("#live-out");
  if (state.mode === "bridge") {
    const c = cur();
    const bal = bridgeBalanced(c.R1, c.R2, state.Rx, state.Rs);
    el.innerHTML = `슬라이드 위치 L₁/L₂ = ${state.L.toFixed(2)} : ${(1 - state.L).toFixed(2)} — R₁ = ${c.R1.toFixed(1)} Ω · R₂ = ${c.R2.toFixed(1)} Ω<br>
      검류계 전류 반영 전위차 ΔV = <b>${Math.abs(c.galvo).toFixed(4)} V</b> ${Math.abs(c.galvo) < 0.001 ? '<span class="ok-text">— 평형! ✔</span>' : ''}<br>
      미지 저항 측정값 Rₓ = Rₛ·L₂/L₁ = ${state.Rs} × ${(1 - state.L).toFixed(2)}/${state.L.toFixed(2)} = <b>${slideWireRx(state.Rs, 1 - state.L, state.L).toFixed(2)} Ω</b><br>
      <span class="hint">실제 Rₓ = ${state.Rx} Ω — 슬라이드를 움직여 평형(ΔV = 0)을 찾으면 측정값이 참값에 가까워집니다.</span>`;
  } else {
    const c = cur();
    el.innerHTML = `단자 전압 V = E − I·r = <b>${c.V.toFixed(2)} V</b> · 전류 I = <b>${(c.I * 1000).toFixed(0)} mA</b><br>
      <span class="hint">전류를 흘릴수록 단자 전압이 떨어진다 — 내부 저항 때문</span>`;
  }
}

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
  if (state.mode === "bridge") drawBridge(); else drawInternal();
}

/* 휘트스톤 브리지 그림 */
function drawBridge() {
  const cx = 300, cy = 270, R = 130;
  const top = cy - R, bot = cy + R, left = cx - 90, right = cx + 90;
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 3;
  ctx.beginPath();
  // 마름모 (4저항)
  ctx.moveTo(cx, top); ctx.lineTo(left, cy); ctx.lineTo(cx, bot); ctx.lineTo(right, cy); ctx.closePath();
  ctx.stroke();
  // 전원 (상하 중간 연결)
  ctx.beginPath(); ctx.moveTo(cx, top); ctx.lineTo(cx, top - 46); ctx.moveTo(cx, bot); ctx.lineTo(cx, bot + 46); ctx.stroke();
  ctx.fillStyle = "#f59e0b"; ctx.fillRect(cx - 26, top - 74, 52, 30);
  glowText("전원 3 V", cx, top - 54, { font: "bold 11px 'Malgun Gothic'", color: "#fff", align: "center" });
  // 검류계 (좌우 중간 연결)
  ctx.beginPath(); ctx.moveTo(left, cy); ctx.lineTo(left - 60, cy); ctx.moveTo(right, cy); ctx.lineTo(right + 60, cy); ctx.stroke();
  const c = cur();
  ctx.strokeStyle = "#16a34a"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(left - 60, cy, 26, 0, Math.PI * 2); ctx.stroke();
  // 바늘 (ΔV 비례 기움)
  const frac = Math.max(-1, Math.min(1, c.galvo * 8));
  const ang = frac * (Math.PI * 0.3);
  ctx.beginPath(); ctx.moveTo(left - 60, cy); ctx.lineTo(left - 60 + Math.sin(ang) * 20, cy - Math.cos(ang) * 20); ctx.stroke();
  glowText("G", left - 60, cy + 42, { font: "bold 13px 'Malgun Gothic'", color: "#16a34a", align: "center" });
  // 슬라이드 와이어 (하단 가로줄)
  const wy = bot + 110;
  ctx.strokeStyle = "#78350f"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(90, wy); ctx.lineTo(560, wy); ctx.stroke();
  const swx = 90 + state.L * 470;
  ctx.fillStyle = "#dc2626";
  ctx.beginPath(); ctx.arc(swx, wy, 8, 0, Math.PI * 2); ctx.fill();
  glowText(`슬라이드 접점 L₁ = ${(state.L * 100).toFixed(0)}%`, swx + 10, wy - 12, { font: "bold 11px 'Malgun Gothic'", color: "#7f1d1d" });
  glowText("← L₁ (표준 저항 쪽)", 100, wy + 20, { font: "10.5px 'Malgun Gothic'", color: "#78350f" });
  glowText("L₂ (미지 Rx 쪽) →", 560, wy + 20, { font: "10.5px 'Malgun Gothic'", color: "#78350f", align: "right" });
  // 저항 라벨
  glowText(`R₁ ${c.R1.toFixed(1)}Ω`, cx - 78, top + 22, { font: "bold 11.5px 'Malgun Gothic'", color: "#1e293b" });
  glowText(`Rₓ ${state.Rx}Ω (미지)`, cx + 14, top + 22, { font: "bold 11.5px 'Malgun Gothic'", color: "#b91c1c" });
  glowText(`R₂ ${c.R2.toFixed(1)}Ω`, cx - 78, bot - 8, { font: "bold 11.5px 'Malgun Gothic'", color: "#1e293b" });
  glowText(`Rₛ ${state.Rs}Ω (표준)`, cx + 14, bot - 8, { font: "bold 11.5px 'Malgun Gothic'", color: "#1d4ed8" });
  // 우측: 측정 과정
  const rx = 620;
  glowText("측정 절차", rx, 90, { font: "bold 13px 'Malgun Gothic'", color: "#1e293b" });
  ["① 슬라이드 접점을 움직여", "  검류계 바늘이 0(평형) 가리키게", "② 평형 조건 R₁/R₂ = Rₓ/Rₛ", "③ 슬라이드 와이어: 비 = 길이 비", "  Rₓ = Rₛ × L₂/L₁", "④ 전류계 오차 영향 없음 — 정밀!"].forEach((n, i) => glowText(n, rx, 114 + i * 36, { font: "12px 'Malgun Gothic'", color: "#475569" }));
  const rxMeas = slideWireRx(state.Rs, 1 - state.L, state.L);
  const okFlag = Math.abs(c.galvo) < 0.001;
  ctx.fillStyle = okFlag ? "rgba(22,163,74,.15)" : "rgba(220,38,38,.1)";
  ctx.fillRect(rx - 8, 350, 330, 52);
  glowText(okFlag ? "평형! 측정값 유효" : "아직 평형 아님 — 계속 조정", rx, 366, { font: "bold 13px 'Malgun Gothic'", color: okFlag ? "#166534" : "#b91c1c" });
  glowText(`측정 Rₓ = ${rxMeas.toFixed(2)} Ω (참값 ${state.Rx} Ω)`, rx, 390, { font: "bold 12px 'Malgun Gothic'", color: "#1e293b" });
}

/* 내부 저항 그림: V–I 그래프 */
function drawInternal() {
  const x0 = 100, y0 = 80, w2 = 460, h2 = 360;
  glowText("V–I 그래프 — 기울기 = −r(내부 저항), 절편 = E(기전력)", x0, y0 - 14, { font: "bold 12.5px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1;
  ctx.strokeRect(x0, y0, w2, h2);
  const Imax = 3;
  const xToPx = I => x0 + I / Imax * w2;
  const yToPx = V => y0 + h2 - V / 3.5 * h2;
  [0, 1, 2, 3].forEach(I => {
    const xx = xToPx(I);
    ctx.strokeStyle = "rgba(100,116,139,.15)";
    ctx.beginPath(); ctx.moveTo(xx, y0); ctx.lineTo(xx, y0 + h2); ctx.stroke();
    glowText(I + "A", xx, y0 + h2 + 16, { font: "10px 'Malgun Gothic'", color: "#64748b", align: "center" });
  });
  [0, 1, 2, 3].forEach(V => {
    const yy = yToPx(V);
    ctx.strokeStyle = "rgba(100,116,139,.2)";
    ctx.beginPath(); ctx.moveTo(x0, yy); ctx.lineTo(x0 + w2, yy); ctx.stroke();
    glowText(V + "V", x0 - 6, yy + 4, { font: "10px 'Malgun Gothic'", color: "#64748b", align: "right" });
  });
  glowText("전류 I (A)", x0 + w2 / 2, y0 + h2 + 34, { font: "bold 11px 'Malgun Gothic'", color: "#475569", align: "center" });
  glowText("단자 전압 V (V)", x0 - 6, y0 - 4, { font: "bold 11px 'Malgun Gothic'", color: "#475569", align: "right" });
  // 이론 직선
  ctx.strokeStyle = "#2563eb"; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(xToPx(0), yToPx(state.EMF));
  ctx.lineTo(xToPx(Math.min(Imax, state.EMF / state.r)), yToPx(0));
  ctx.stroke();
  // 현재 작동점
  const c = cur();
  ctx.fillStyle = "#dc2626";
  ctx.beginPath(); ctx.arc(xToPx(c.I), yToPx(c.V), 6, 0, Math.PI * 2); ctx.fill();
  // 절편·기울기 라벨
  ctx.fillStyle = "rgba(22,163,74,.12)";
  ctx.fillRect(x0 + 10, y0 + 10, 200, 54);
  glowText(`E = ${state.EMF} V (y절편)`, x0 + 20, y0 + 32, { font: "bold 12px 'Malgun Gothic'", color: "#166534" });
  glowText(`r = ${state.r} Ω (기울기 −r)`, x0 + 20, y0 + 54, { font: "bold 12px 'Malgun Gothic'", color: "#166534" });
  // 우측: 측정 방법
  const rx = 620;
  glowText("측정 방법", rx, 90, { font: "bold 13px 'Malgun Gothic'", color: "#1e293b" });
  ["① 전류계(직렬)·전압계(병렬)", "  로 전류를 단계적으로 바꾸며", "  단자 전압 V를 기록", "② V–I 그래프의 직선에서", "  절편 = 기전력 E, 기울기 = −r", "③ 수차: I_sc = E/r", `이 건전지: I_sc = ${(shortCircuit(state.EMF, state.r)).toFixed(1)} A — 새 건전지일수록 큼(위험!)`].forEach((n, i) => glowText(n, rx, 114 + i * 40, { font: "12px 'Malgun Gothic'", color: i === 6 ? "#dc2626" : "#475569" }));
  // 부하 전류 슬라이더 효과 기록
  state.records.forEach((r, i) => {
    ctx.fillStyle = "#dc2626";
    ctx.beginPath(); ctx.arc(xToPx(r.I), yToPx(r.V), 5, 0, Math.PI * 2); ctx.fill();
  });
}

function measure() {
  if (state.mode === "internal") state.records.push({ I: state.IL, V: terminalV(state.EMF, state.r, state.IL) });
}

/* ---------- 컨트롤 ---------- */
function renderProps() {
  const box = $("#mode-props");
  if (state.mode === "bridge") {
    box.innerHTML = `<div class="sup-row"><span>표준 저항 Rₛ</span><input type="range" id="rs-slider" min="2" max="20" step="1" value="${state.Rs}"><b id="rs-out">${state.Rs} Ω</b></div>
      <div class="sup-row"><span>미지 저항 Rₓ (몰래)</span><input type="range" id="rx-slider" min="2" max="20" step="1" value="${state.Rx}"><b id="rx-out">?</b></div>
      <div class="sup-row"><span>슬라이드 L (비율)</span><input type="range" id="l-slider" min="0.1" max="0.9" step="0.01" value="${state.L}"><b id="l-out">${(state.L * 100).toFixed(0)}%</b></div>`;
    $("#rs-slider").addEventListener("input", ev => { state.Rs = parseInt(ev.target.value, 10); $("#rs-out").textContent = state.Rs + " Ω"; updateLive(); });
    $("#rx-slider").addEventListener("input", ev => { state.Rx = parseInt(ev.target.value, 10); updateLive(); });
    $("#l-slider").addEventListener("input", ev => { state.L = parseFloat(ev.target.value); $("#l-out").textContent = (state.L * 100).toFixed(0) + "%"; updateLive(); });
  } else {
    box.innerHTML = `<div class="sup-row"><span>기전력 E</span><input type="range" id="emf-slider" min="1.5" max="6" step="0.1" value="${state.EMF}"><b id="emf-out">${state.EMF.toFixed(1)} V</b></div>
      <div class="sup-row"><span>내부 저항 r</span><input type="range" id="r-slider" min="0.3" max="4" step="0.1" value="${state.r}"><b id="r-out">${state.r.toFixed(1)} Ω</b></div>
      <div class="sup-row"><span>부하 전류 I</span><input type="range" id="il-slider" min="0" max="2.5" step="0.05" value="${state.IL}"><b id="il-out">${(state.IL * 1000).toFixed(0)} mA</b></div>`;
    $("#emf-slider").addEventListener("input", ev => { state.EMF = parseFloat(ev.target.value); $("#emf-out").textContent = state.EMF.toFixed(1) + " V"; updateLive(); });
    $("#r-slider").addEventListener("input", ev => { state.r = parseFloat(ev.target.value); $("#r-out").textContent = state.r.toFixed(1) + " Ω"; updateLive(); });
    $("#il-slider").addEventListener("input", ev => { state.IL = parseFloat(ev.target.value); $("#il-out").textContent = (state.IL * 1000).toFixed(0) + " mA"; updateLive(); });
  }
}

function setMode(m) {
  state.mode = m;
  ["bridge", "internal"].forEach(mm => {
    const b = $("#mode-" + (mm === "internal" ? "internal" : "bridge"));
    b.classList.toggle("on", mm === m); b.classList.toggle("ghost", mm !== m);
  });
  renderProps();
  updateLive();
}

/* ---------- 루프 ---------- */
let lastT = 0;
function loop(t) {
  lastT = t;
  draw();
  requestAnimationFrame(loop);
}

function init() {
  $("#mode-bridge").addEventListener("click", () => setMode("bridge"));
  $("#mode-internal").addEventListener("click", () => setMode("internal"));
  $("#measure-btn").addEventListener("click", measure);
  $("#reset-btn").addEventListener("click", () => { state.records = []; });
  renderProps();
  updateLive();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { state, updateLive, draw, cur, bridgeGalvo, bridgeBalanced, slideWireRx, terminalV, solveInternalR, shortCircuit };
}
