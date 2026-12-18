/* ============================================================
 * 기체 실험실 — 메인 앱
 * 실린더 피스톤 시각화(입자 모형) + 보일/샤를 실험 모드 + 측정 기록 그래프
 * 물리: gas.js — PV = nRT (보일 반비례·샤를 정비례를 데이터로 확인)
 * ============================================================ */

"use strict";

const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);

const state = {
  mode: "boyle",                 // boyle(부피→압력) | charles(온도→부피)
  n: 1.6,                        // 몰수 [mol] — 부피 10~80 L에서 압력 50~400 kPa 범위
  V: 40,                         // 부피 [L] (10~80)
  Tc: 27,                        // 온도 [°C] (캔버스 기본)
  Pfix: 120,                     // 샤를 모드 고정 압력 [kPa]
  parts: [],
  records: [],                   // 측정 기록 (모드별) [{x, y}]
  time: 0,
};

const rng = Math.random;

function rebuild() {
  state.parts = makeParticles(N_VIS, state.Tc, rng);
}
function syncParticles() {
  // 부피가 바뀌면 벽 밖 입자 재배치
  const xMax = state.mode === "charles" ? volToX(volume(state.n, state.Pfix, toK(state.Tc))) : volToX(state.V);
  state.parts.forEach(p => { if (p.x > xMax - 0.02) p.x = xMax - 0.03; });
}
/* 부피 [L] (10~80) → 상자 xMax (0.25~0.95) */
function volToX(V) { return 0.25 + (V - 10) / 70 * 0.7; }
function xToVol(x) { return 10 + (x - 0.25) / 0.7 * 70; }

function curState() {
  if (state.mode === "boyle") {
    const T = toK(state.Tc);
    return { V: state.V, T, P: pressure(state.n, state.V, T) };
  }
  const T = toK(state.Tc);
  const V = volume(state.n, state.Pfix, T);
  return { V, T, P: state.Pfix };
}

/* ---------- 측정·기록 ---------- */
function measure() {
  const s = curState();
  const x = state.mode === "boyle" ? s.V : toC(s.T);
  const y = state.mode === "boyle" ? s.P : s.V;
  state.records.push({ x, y });
}

/* ---------- 계기판 (HTML) ---------- */
function updateState() {
  const s = curState();
  const el = $("#state-out");
  const lawTxt = state.mode === "boyle"
    ? `보일 법칙 P·V = ${((s.P * s.V)).toFixed(0)} kPa·L (온도 ${toC(s.T).toFixed(0)}°C 고정 — 일정해야 함)`
    : `샤를 법칙 V/T = ${(s.V / s.T).toFixed(3)} L/K (압력 ${state.Pfix} kPa 고정 — 일정해야 함)`;
  el.innerHTML = `부피 V = <b>${s.V.toFixed(1)} L</b> · 온도 T = <b>${s.T.toFixed(1)} K (${toC(s.T).toFixed(0)}°C)</b> · 압력 P = <b>${s.P.toFixed(1)} kPa</b><br>
    몰수 n = ${state.n} mol · 기록 ${state.records.length}점<br>${lawTxt}<br>
    <span class="hint">입자 수 ${state.parts.length}개 · 속력 ∝ √T — 온도가 높을수록 빠르게 움직입니다.</span>`;
  renderProps();
}

function renderProps() {
  const box = $("#mode-props");
  if (state.mode === "boyle") {
    box.innerHTML = `<div class="ctrl-box">
      <div class="ctrl-title">🔬 보일 실험 — 부피 → 압력</div>
      <div class="ctrl-row"><label>부피 V</label><input type="range" id="v-slider" class="nicer" min="10" max="80" step="1" value="${state.V}"><span class="val" id="v-out">${state.V} L</span></div>
      <div class="ctrl-row"><label>온도 고정</label><input type="range" id="t-slider" class="nicer" min="0" max="100" step="5" value="${state.Tc}"><span class="val" id="t-out">${state.Tc}°C</span></div>
      <div class="quick-btns">
        <button class="qbtn" data-v="10">10 L</button>
        <button class="qbtn" data-v="20">20 L</button>
        <button class="qbtn" data-v="40">40 L</button>
        <button class="qbtn" data-v="80">80 L</button>
      </div>
    </div>`;
    $("#v-slider").addEventListener("input", ev => {
      state.V = parseInt(ev.target.value, 10);
      $("#v-out").textContent = state.V + " L";
      syncParticles(); updateState();
    });
    $("#t-slider").addEventListener("input", ev => {
      state.Tc = parseInt(ev.target.value, 10);
      $("#t-out").textContent = state.Tc + "°C";
      rebuild(); updateState();
    });
    document.querySelectorAll(".quick-btns .qbtn").forEach(b => b.addEventListener("click", () => {
      state.V = parseInt(b.dataset.v, 10);
      $("#v-slider").value = state.V;
      $("#v-out").textContent = state.V + " L";
      document.querySelectorAll(".quick-btns .qbtn").forEach(x => x.classList.toggle("on", x === b));
      syncParticles(); updateState();
    }));
  } else {
    box.innerHTML = `<div class="ctrl-box">
      <div class="ctrl-title">🔬 샤를 실험 — 온도 → 부피</div>
      <div class="ctrl-row"><label>온도 T</label><input type="range" id="t-slider" class="nicer" min="-20" max="120" step="5" value="${state.Tc}"><span class="val" id="t-out">${state.Tc}°C</span></div>
      <div class="ctrl-row"><label>압력 고정</label><input type="range" id="p-slider" class="nicer" min="80" max="200" step="5" value="${state.Pfix}"><span class="val" id="p-out">${state.Pfix} kPa</span></div>
      <div class="quick-btns">
        <button class="qbtn" data-t="-20">−20° (얼음)</button>
        <button class="qbtn" data-t="27">27° (상온)</button>
        <button class="qbtn" data-t="100">100° (끓는 물)</button>
      </div>
    </div>`;
    $("#t-slider").addEventListener("input", ev => {
      state.Tc = parseInt(ev.target.value, 10);
      $("#t-out").textContent = state.Tc + "°C";
      rebuild(); updateState();
    });
    $("#p-slider").addEventListener("input", ev => {
      state.Pfix = parseInt(ev.target.value, 10);
      $("#p-out").textContent = state.Pfix + " kPa";
      updateState();
    });
    document.querySelectorAll(".quick-btns .qbtn").forEach(b => b.addEventListener("click", () => {
      state.Tc = parseInt(b.dataset.t, 10);
      $("#t-slider").value = state.Tc;
      $("#t-out").textContent = state.Tc + "°C";
      document.querySelectorAll(".quick-btns .qbtn").forEach(x => x.classList.toggle("on", x === b));
      rebuild(); updateState();
    }));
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

/* 실린더 그리기 영역 (위쪽) — 그래프는 아래에 배치해 겹침 없음 */
const CYL = { x: 60, y: 70, w: 360, h: 230 };

function draw() {
  if (!ctx) return;
  ctx.fillStyle = "#f5f2ea"; ctx.fillRect(0, 0, CW, CH);
  ctx.strokeStyle = "#b0a684"; ctx.lineWidth = 4; ctx.strokeRect(4, 4, CW - 8, CH - 8);
  const s = curState();
  glowText(`${state.mode === "boyle" ? "보일 실험 — 부피 → 압력 (온도 고정)" : "샤를 실험 — 온도 → 부피 (압력 고정)"} · P ${s.P.toFixed(1)} kPa · V ${s.V.toFixed(1)} L · ${toC(s.T).toFixed(0)}°C`,
    24, 34, { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  drawCylinder(s);
  drawGraph();
}

function drawCylinder(s) {
  const xMax = volToX(s.V);
  const cw = xMax * CYL.w;
  // 실린더 벽
  ctx.fillStyle = "#52525b";
  ctx.fillRect(CYL.x - 10, CYL.y - 10, 10, CYL.h + 20);
  ctx.fillRect(CYL.x + CYL.w, CYL.y - 10, 10, CYL.h + 20);
  ctx.fillStyle = "rgba(147,197,253,.25)";
  ctx.fillRect(CYL.x, CYL.y, CYL.w, CYL.h);
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1;
  ctx.strokeRect(CYL.x, CYL.y, CYL.w, CYL.h);
  // 기체 입자
  state.parts.forEach(p => {
    ctx.fillStyle = "#2563eb";
    ctx.beginPath(); ctx.arc(CYL.x + p.x * CYL.w, CYL.y + p.y * CYL.h, 3.2, 0, Math.PI * 2); ctx.fill();
  });
  // 피스톤
  const px = CYL.x + cw;
  ctx.fillStyle = "#f59e0b";
  ctx.fillRect(px - 6, CYL.y - 10, 12, CYL.h + 20);
  ctx.strokeStyle = "#b45309"; ctx.lineWidth = 2;
  ctx.strokeRect(px - 6, CYL.y - 10, 12, CYL.h + 20);
  // 피스톤 막대
  ctx.fillStyle = "#92400e";
  ctx.fillRect(px + 6, CYL.y + CYL.h / 2 - 6, Math.max(10, 930 - px), 12);
  // 압력 화살표 표시
  glowText(`압력 ${s.P.toFixed(1)} kPa`, px + 12, CYL.y - 18, { font: "bold 12px 'Malgun Gothic'", color: "#b45309" });
  glowText(`부피 ${s.V.toFixed(0)} L`, CYL.x + cw / 2, CYL.y + CYL.h + 34, { font: "bold 12px 'Malgun Gothic'", color: "#1e40af", align: "center" });
  glowText(`${toC(s.T).toFixed(0)}°C — 분자 속력 ∝ √T`, CYL.x, CYL.y + CYL.h + 58, { font: "11px 'Malgun Gothic'", color: "#475569" });
}

/* 측정 그래프 — 실린더 아래 전체 폭으로 배치 (피스톤 막대와 겹치지 않음) */
function drawGraph() {
  const x0 = 60, y0 = 390, w2 = 860, h2 = 150;
  const boyle = state.mode === "boyle";
  glowText(boyle ? "측정 기록 — P vs V (반비례 곡선) + 이론 곡선" : "측정 기록 — V vs T (정비례 직선) + 이론 직선",
    x0, y0 - 14, { font: "bold 12.5px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1;
  ctx.strokeRect(x0, y0, w2, h2);
  const s = curState();
  const PVc = s.P * s.V;                        // PV 상수 (이론 — 보일)
  if (boyle) {
    // x: V 0~85, y: P 0~max
    const Pmax = Math.max(PVc / 10, ...state.records.map(r => r.y), 50) * 1.1;
    const Vmax = 85;
    const xToPx = v => x0 + v / Vmax * w2;
    const yToPx = p => y0 + h2 - p / Pmax * h2;
    [0, 10, 20, 30, 40, 50].forEach(p => {
      if (p > Pmax) return;
      const yy = yToPx(p);
      ctx.strokeStyle = "rgba(100,116,139,.2)";
      ctx.beginPath(); ctx.moveTo(x0, yy); ctx.lineTo(x0 + w2, yy); ctx.stroke();
      glowText(p + "", x0 - 6, yy + 4, { font: "10px 'Malgun Gothic'", color: "#64748b", align: "right" });
    });
    for (let v = 0; v <= Vmax; v += 10) {
      const xx = xToPx(v);
      ctx.strokeStyle = "rgba(100,116,139,.15)";
      ctx.beginPath(); ctx.moveTo(xx, y0); ctx.lineTo(xx, y0 + h2); ctx.stroke();
      glowText(v + "", xx, y0 + h2 + 16, { font: "10px 'Malgun Gothic'", color: "#64748b", align: "center" });
    }
    glowText("부피 V (L)", x0 + w2 / 2, y0 + h2 + 34, { font: "bold 11px 'Malgun Gothic'", color: "#475569", align: "center" });
    glowText("압력 P (kPa)", x0 + 8, y0 + 16, { font: "bold 11px 'Malgun Gothic'", color: "#475569" });
    // 이론 곡선 (쌍곡선)
    ctx.strokeStyle = "rgba(30,41,59,.55)"; ctx.lineWidth = 1.8;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    for (let v = 12; v <= Vmax; v += 1) {
      const p = PVc / v;
      if (p > Pmax) continue;
      const xx = xToPx(v), yy = yToPx(p);
      v === 12 ? ctx.moveTo(xx, yy) : ctx.lineTo(xx, yy);
    }
    ctx.stroke();
    ctx.setLineDash([]);
  } else {
    // x: T (°C, −40~140), y: V (0~90)
    const Vmax = Math.max(90, ...state.records.map(r => r.y), s.V) * 1.05;
    const Tmin = -40, Tmax = 140;
    const xToPx = t => x0 + (t - Tmin) / (Tmax - Tmin) * w2;
    const yToPx = v => y0 + h2 - v / Vmax * h2;
    for (let v = 0; v <= Vmax; v += 20) {
      const yy = yToPx(v);
      ctx.strokeStyle = "rgba(100,116,139,.2)";
      ctx.beginPath(); ctx.moveTo(x0, yy); ctx.lineTo(x0 + w2, yy); ctx.stroke();
      glowText(v + "", x0 - 6, yy + 4, { font: "10px 'Malgun Gothic'", color: "#64748b", align: "right" });
    }
    for (let t = Tmin; t <= Tmax; t += 40) {
      const xx = xToPx(t);
      ctx.strokeStyle = "rgba(100,116,139,.15)";
      ctx.beginPath(); ctx.moveTo(xx, y0); ctx.lineTo(xx, y0 + h2); ctx.stroke();
      glowText(t + "°", xx, y0 + h2 + 16, { font: "10px 'Malgun Gothic'", color: "#64748b", align: "center" });
    }
    glowText("온도 (°C)", x0 + w2 / 2, y0 + h2 + 34, { font: "bold 11px 'Malgun Gothic'", color: "#475569", align: "center" });
    glowText("부피 V (L)", x0 + 8, y0 + 16, { font: "bold 11px 'Malgun Gothic'", color: "#475569" });
    // 이론 직선 (−273.15°C에서 V=0로 외삽)
    ctx.strokeStyle = "rgba(30,41,59,.55)"; ctx.lineWidth = 1.8;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    const Vk = volume(state.n, state.Pfix, 1);      // 1K 부피
    ctx.moveTo(xToPx(-273.15), yToPx(0));
    ctx.lineTo(xToPx(140), yToPx(Vk * (140 + 273.15)));
    ctx.stroke();
    ctx.setLineDash([]);
    glowText("0 K (−273.15°C) 외삽", xToPx(-273.15) + 6, y0 + h2 - 10, { font: "10px 'Malgun Gothic'", color: "#475569" });
  }
  // 측정 점
  state.records.forEach(r => {
    let xx, yy;
    if (boyle) { xx = x0 + r.x / 85 * w2; yy = y0 + h2 - r.y / Math.max(PVc / 10 * 1.1, 50) * h2; }
    else {
      const Vmax2 = Math.max(90, ...state.records.map(q => q.y), s.V) * 1.05;
      xx = x0 + (r.x + 40) / 180 * w2;
      yy = y0 + h2 - r.y / Vmax2 * h2;
    }
    ctx.fillStyle = "#dc2626";
    ctx.beginPath(); ctx.arc(xx, yy, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(xx, yy, 5, 0, Math.PI * 2); ctx.stroke();
  });
  if (!state.records.length) glowText("슬라이더로 상태를 바꾸고 [측정]을 눌러 점을 쌓으세요", x0 + w2 / 2, y0 + h2 / 2, { font: "12px 'Malgun Gothic'", color: "#64748b", align: "center" });
}

/* ---------- 루프 ---------- */
let lastT = 0;
function loop(t) {
  const dt = Math.min(0.05, (t - lastT) / 1000 || 0.016);
  lastT = t;
  state.time += dt;
  const s = curState();
  stepParticles(state.parts, dt * 2, volToX(s.V), state.Tc);
  draw();
  updateState();
  requestAnimationFrame(loop);
}

/* ---------- 초기화 ---------- */
function init() {
  $("#mode-boyle").addEventListener("click", () => setMode("boyle"));
  $("#mode-charles").addEventListener("click", () => setMode("charles"));
  $("#measure-btn").addEventListener("click", measure);
  $("#reset-btn").addEventListener("click", () => { state.records = []; });
  rebuild();
  updateState();
  if (canvas) requestAnimationFrame(loop);
}
function setMode(m) {
  state.mode = m;
  state.records = [];
  const bb = $("#mode-boyle"), cb = $("#mode-charles");
  bb.classList.toggle("on", m === "boyle"); bb.classList.toggle("ghost", m !== "boyle");
  cb.classList.toggle("on", m === "charles"); cb.classList.toggle("ghost", m !== "charles");
  rebuild();
  updateState();
}
if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { state, measure, setMode, updateState, draw, curState };
}
