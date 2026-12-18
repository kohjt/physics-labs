/* ============================================================
 * 옴의 법칙 실험실 — 메인 앱
 * 회로 시각화(전자 이동·전류계·전압계·전구) + V–I 측정 그래프
 * 물리: circuit.js — V = IR, 직렬(전류 동일·전압 분배), 병렬(전압 동일·전류 분배)
 * ============================================================ */

"use strict";

const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);

const state = {
  mode: "single",               // single | series | parallel
  V: 6,                         // 전원 전압 [V] (1~12)
  R1: 6,                        // 저항 1 [Ω] (1~20)
  R2: 6,                        // 저항 2 [Ω]
  records: [],                  // [{V, I}]
  electrons: [],                // 전자 시각화 {t} — 회로 루프 매개변수 0~1
  time: 0,
};

/* ---------- 회로 해석 ---------- */
function cur() { return solveCircuit(state.mode, state.V, state.R1, state.R2); }

function measure() {
  const s = cur();
  state.records.push({ V: state.V, I: s.I });
}

/* ---------- 계기판 (HTML) ---------- */
function updateState() {
  const s = cur();
  const el = $("#state-out");
  const modeName = state.mode === "series" ? "직렬 연결" : state.mode === "parallel" ? "병렬 연결" : "저항 1개";
  let detail = "";
  if (state.mode === "series") {
    detail = `저항 합성: R = R₁ + R₂ = ${state.R1} + ${state.R2} = <b>${s.Rtot.toFixed(1)} Ω</b><br>
      전류 동일: I₁ = I₂ = <b>${s.I.toFixed(2)} A</b><br>
      전압 분배: V₁ = ${s.V1.toFixed(2)} V · V₂ = ${s.V2.toFixed(2)} V (합 = ${state.V} V)`;
  } else if (state.mode === "parallel") {
    detail = `저항 합성: 1/R = 1/${state.R1} + 1/${state.R2} → R = <b>${s.Rtot.toFixed(2)} Ω</b> (각 저항보다 작음)<br>
      전압 동일: V₁ = V₂ = <b>${state.V} V</b><br>
      전류 분배: I₁ = ${s.I1.toFixed(2)} A · I₂ = ${s.I2.toFixed(2)} A (합 = ${s.I.toFixed(2)} A)`;
  } else {
    detail = `옴의 법칙: I = V/R = ${state.V} / ${state.R1} = <b>${s.I.toFixed(2)} A</b><br>
      전력 P = V·I = ${(state.V * s.I).toFixed(2)} W`;
  }
  el.innerHTML = `<b>${modeName}</b> — 합성저항 <b>${s.Rtot.toFixed(2)} Ω</b> · 총 전류 <b>${s.I.toFixed(2)} A</b> · 전력 ${s.P.toFixed(2)} W<br>
    ${detail}<br><span class="hint">기록 ${state.records.length}점 — V–I 그래프의 기울기 = 1/R</span>`;
  renderProps();
}

function renderProps() {
  const box = $("#mode-props");
  const modeName = { single: "저항 1개", series: "직렬 연결", parallel: "병렬 연결" }[state.mode];
  const rowR1 = `<div class="ctrl-box">
    <div class="ctrl-title">⚡ 회로 조건 — ${modeName}</div>
    <div class="ctrl-row"><label>전원 V</label><input type="range" id="v-slider" class="nicer" min="1" max="12" step="1" value="${state.V}"><span class="val" id="v-out">${state.V} V</span></div>
    <div class="ctrl-row"><label>저항 R₁</label><input type="range" id="r1-slider" class="nicer" min="1" max="20" step="1" value="${state.R1}"><span class="val" id="r1-out">${state.R1} Ω</span></div>`;
  const rowR2 = state.mode === "single" ? "</div>" :
    `<div class="ctrl-row"><label>저항 R₂</label><input type="range" id="r2-slider" class="nicer" min="1" max="20" step="1" value="${state.R2}"><span class="val" id="r2-out">${state.R2} Ω</span></div>
    <div class="quick-btns">
      <button class="qbtn" data-v="3">3 V</button>
      <button class="qbtn" data-v="6">6 V</button>
      <button class="qbtn" data-v="9">9 V</button>
      <button class="qbtn" data-v="12">12 V</button>
    </div></div>`;
  box.innerHTML = rowR1 + rowR2;
  $("#v-slider").addEventListener("input", ev => { state.V = parseInt(ev.target.value, 10); $("#v-out").textContent = state.V + " V"; updateState(); });
  $("#r1-slider").addEventListener("input", ev => { state.R1 = parseInt(ev.target.value, 10); $("#r1-out").textContent = state.R1 + " Ω"; updateState(); });
  document.querySelectorAll(".quick-btns .qbtn").forEach(b => b.addEventListener("click", () => {
    state.V = parseInt(b.dataset.v, 10);
    $("#v-slider").value = state.V;
    $("#v-out").textContent = state.V + " V";
    document.querySelectorAll(".quick-btns .qbtn").forEach(x => x.classList.toggle("on", x === b));
    updateState();
  }));
  const r2 = $("#r2-slider");
  if (r2) r2.addEventListener("input", ev => { state.R2 = parseInt(ev.target.value, 10); $("#r2-out").textContent = state.R2 + " Ω"; updateState(); });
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

/* 회로 루프 경로 (사각형) — mode에 따라 저항 위치 배치 */
const LOOP = { x0: 90, y0: 120, x1: 460, y1: 400 };

function draw() {
  if (!ctx) return;
  ctx.fillStyle = "#f5f2ea"; ctx.fillRect(0, 0, CW, CH);
  ctx.strokeStyle = "#b0a684"; ctx.lineWidth = 4; ctx.strokeRect(4, 4, CW - 8, CH - 8);
  const s = cur();
  const modeName = state.mode === "series" ? "직렬 연결" : state.mode === "parallel" ? "병렬 연결" : "저항 1개";
  glowText(`${modeName} — V ${state.V} V · R합 ${s.Rtot.toFixed(1)} Ω · I ${s.I.toFixed(2)} A`, 24, 34,
    { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  drawCircuit(s);
  drawGraph();
}

function drawCircuit(s) {
  const L = LOOP;
  const by = (L.y0 + L.y1) / 2;
  let ePath = null;               // 전자 애니메이션 경로 (복수 선분)
  if (state.mode === "parallel") {
    // ★ 진짜 병렬: 두 저항이 같은 노드 쌍(A·B)에 연결
    //   노드 A 레일(왼쪽)·노드 B 레일(오른쪽), R₁ 위 가지·R₂ 아래 가지,
    //   전지는 +가 A 레일 중간에, −는 아래 회귀선으로 B 레일에 연결
    const yT = by - 85, yB = by + 85;
    const ax = L.x0 + 80, bx = L.x1 - 60;
    ctx.strokeStyle = "#334155"; ctx.lineWidth = 3;
    ctx.beginPath();
    // 노드 A 레일 / 노드 B 레일
    ctx.moveTo(ax, yT); ctx.lineTo(ax, yB);
    ctx.moveTo(bx, yT); ctx.lineTo(bx, yB);
    // 위 가지 (R₁) / 아래 가지 (R₂)
    ctx.moveTo(ax, yT); ctx.lineTo(bx, yT);
    ctx.moveTo(ax, yB); ctx.lineTo(bx, yB);
    // 전지 + 리드 (A 레일 중간 T분기) / 전지 − 회귀선 (아래 돌아 B 레일)
    ctx.moveTo(L.x0, by - 13); ctx.lineTo(ax, by - 13);
    ctx.moveTo(L.x0, by + 13); ctx.lineTo(L.x0, yB + 42); ctx.lineTo(bx, yB + 42); ctx.lineTo(bx, yB);
    ctx.stroke();
    // T-분기점 표시
    [[ax, by - 13], [bx, yB]].forEach(([jxx, jyy]) => {
      ctx.fillStyle = "#334155";
      ctx.beginPath(); ctx.arc(jxx, jyy, 5.5, 0, Math.PI * 2); ctx.fill();
    });
    glowText("분기점 A", ax + 10, by - 13 - 8, { font: "bold 10.5px 'Malgun Gothic'", color: "#334155" });
    glowText("합류점 B", bx - 10, yB + 18, { font: "bold 10.5px 'Malgun Gothic'", color: "#334155", align: "right" });
    // 전지
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(L.x0 - 14, by - 26, 28, 52);
    glowText("−", L.x0 - 6, by + 20, { font: "bold 15px 'Malgun Gothic'", color: "#fff" });
    glowText("+", L.x0 + 4, by - 12, { font: "bold 15px 'Malgun Gothic'", color: "#fff" });
    glowText(`${state.V} V`, L.x0 - 12, by + 52, { font: "bold 12px 'Malgun Gothic'", color: "#b45309" });
    // 전자 경로
    ePath = [[L.x0, by - 13], [ax, by - 13], [ax, yT], [bx, yT], [bx, yB], [bx, yB + 42], [L.x0, yB + 42], [L.x0, by + 13]];
    // 저항 (위 가지 R₁ — A→B, 아래 가지 R₂ — A→B)
    drawResistor((ax + bx) / 2, yT, "R₁", state.R1, s.V1, true);
    drawResistor((ax + bx) / 2, yB, "R₂", state.R2, s.V2, false);
    // 전류계 (회귀선 — 총 전류)
    drawMeter((L.x0 + bx) / 2, yB + 42, "A", s.I, s.I.toFixed(2) + " A", "#16a34a");
    // 전압계 (R₁ 병렬 연결 — R₁에 걸린 전압)
    drawMeter((ax + bx) / 2 - 130, yT - 54, "V", s.V1, s.V1.toFixed(2) + " V", "#b91c1c");
    // 전구 발광 (R₁ 주위)
    const glow = Math.min(1, (s.V1 * s.I1) / 36);
    if (glow > 0.03) {
      ctx.fillStyle = `rgba(253,224,71,${glow * 0.55})`;
      ctx.beginPath(); ctx.arc((ax + bx) / 2, yT, 30, 0, Math.PI * 2); ctx.fill();
    }
    drawElectrons(spdSafe(s.I), ePath);
    return;
  }
  // 단일·직렬: 단일 루프 사각형
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 3;
  ctx.strokeRect(L.x0, L.y0, L.x1 - L.x0, L.y1 - L.y0);
  ctx.fillStyle = "#f59e0b";
  ctx.fillRect(L.x0 - 14, by - 26, 28, 52);
  glowText("−", L.x0 - 6, by + 20, { font: "bold 15px 'Malgun Gothic'", color: "#fff" });
  glowText("+", L.x0 + 4, by - 12, { font: "bold 15px 'Malgun Gothic'", color: "#fff" });
  glowText(`${state.V} V`, L.x0 - 12, by + 52, { font: "bold 12px 'Malgun Gothic'", color: "#b45309" });
  const perim = 2 * (L.x1 - L.x0) + 2 * (L.y1 - L.y0);
  drawElectrons(spdSafe(s.I), null, perim);
  if (state.mode === "single") drawResistor((L.x0 + L.x1) / 2, L.y0, "R₁", state.R1, s.V1, true);
  else {
    drawResistor(L.x0 + (L.x1 - L.x0) * 0.35, L.y0, "R₁", state.R1, s.V1, true);
    drawResistor(L.x0 + (L.x1 - L.x0) * 0.7, L.y0, "R₂", state.R2, s.V2, true);
  }
  drawMeter(L.x1 + 46, by, "A", s.I, s.I.toFixed(2) + " A", "#16a34a");
  const vx = (L.x0 + L.x1) / 2;
  drawMeter(vx - 130, L.y0 - 54, "V", s.V1, s.V1.toFixed(2) + " V", "#b91c1c");
  const glow = Math.min(1, (s.V1 * s.I1) / 36);
  const rx = state.mode === "series" ? L.x0 + (L.x1 - L.x0) * 0.35 : (L.x0 + L.x1) / 2;
  if (glow > 0.03) {
    ctx.fillStyle = `rgba(253,224,71,${glow * 0.55})`;
    ctx.beginPath(); ctx.arc(rx, L.y0, 30, 0, Math.PI * 2); ctx.fill();
  }
}

function spdSafe(I) { return electronSpeed(I); }

function loopPoint(d, perim) {
  const L = LOOP, w2 = L.x1 - L.x0, h2 = L.y1 - L.y0;
  if (d < w2) return [L.x0 + d, L.y0];
  d -= w2;
  if (d < h2) return [L.x1, L.y0 + d];
  d -= h2;
  if (d < w2) return [L.x1 - d, L.y1];
  d -= w2;
  return [L.x0, L.y1 - d];
}

/* 전자 이동 — 닫힌 경로(사각형 또는 복수 선분)를 따라 이동 */
function drawElectrons(spd, poly, perim) {
  const nE = 22;
  if (poly) {
    // 폴리라인 총 길이
    let total = 0;
    const segs = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      segs.push({ a, b, len });
      total += len;
    }
    for (let i = 0; i < nE; i++) {
      let d = ((state.time * spd * 0.15 + i / nE) % 1) * total;
      for (const sg of segs) {
        if (d <= sg.len) {
          const f = d / sg.len;
          ctx.fillStyle = "#1d4ed8";
          ctx.beginPath(); ctx.arc(sg.a[0] + (sg.b[0] - sg.a[0]) * f, sg.a[1] + (sg.b[1] - sg.a[1]) * f, 4, 0, Math.PI * 2); ctx.fill();
          break;
        }
        d -= sg.len;
      }
    }
  } else {
    const L = LOOP;
    for (let i = 0; i < nE; i++) {
      const d = ((state.time * spd * 0.15 + i / nE) % 1) * perim;
      const pt = loopPoint(d, perim);
      ctx.fillStyle = "#1d4ed8";
      ctx.beginPath(); ctx.arc(pt[0], pt[1], 4, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawResistor(x, y, label, R, Vr, vAbove) {
  ctx.fillStyle = "#e7e5e4";
  ctx.fillRect(x - 34, y - 14, 68, 28);
  ctx.strokeStyle = "#57534e"; ctx.lineWidth = 2;
  ctx.strokeRect(x - 34, y - 14, 68, 28);
  // 색띠 (저항값 표시)
  ctx.fillStyle = ["#b91c1c", "#f97316", "#eab308", "#22c55e", "#3b82f6"][Math.min(4, Math.floor(R / 4))];
  ctx.fillRect(x - 22, y - 12, 8, 24);
  ctx.fillRect(x + 14, y - 12, 8, 24);
  glowText(`${label} ${R}Ω`, x, y - 22, { font: "bold 11.5px 'Malgun Gothic'", color: "#1e293b", align: "center" });
  if (state.mode !== "single") glowText(`${Vr.toFixed(1)} V`, x, y + (vAbove ? -38 : 30), { font: "bold 10.5px 'Malgun Gothic'", color: "#b91c1c", align: "center" });
}

function drawMeter(x, y, unit, val, txt, color) {
  const mx = unit === "A" ? 3 : 12;
  const frac = Math.max(-1, Math.min(1, val / mx));
  const ang = frac * (Math.PI * 0.35);            // 0 → 위, + → 오른쪽 기움
  const nx = x + Math.sin(ang) * 24, ny = y - Math.cos(ang) * 24;
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.arc(x, y, 30, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(x, y, 30, 0, Math.PI * 2); ctx.stroke();
  // 눈금 호
  ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(x, y, 26, -Math.PI / 2 - Math.PI * 0.35, -Math.PI / 2 + Math.PI * 0.35); ctx.stroke();
  // 바늘
  ctx.strokeStyle = color; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(nx, ny); ctx.stroke();
  glowText(unit, x, y + 16, { font: "bold 13px 'Malgun Gothic'", color, align: "center" });
  glowText(txt, x, y + 48, { font: "bold 12px 'Malgun Gothic'", color: "#1e293b", align: "center" });
}

/* V–I 그래프 */
function drawGraph() {
  const x0 = 540, y0 = 90, w2 = 380, h2 = 380;
  glowText("측정 기록 — V vs I (원점을 지나는 직선, 기울기 = 1/R)", x0, y0 - 14, { font: "bold 12.5px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1;
  ctx.strokeRect(x0, y0, w2, h2);
  const Imax = Math.max(2, ...state.records.map(r => r.I), cur().I) * 1.1;
  const Vmax = 14;
  const xToPx = v => x0 + v / Vmax * w2;
  const yToPx = i => y0 + h2 - i / Imax * h2;
  [0, 1, 2, 3, 4].forEach(i => {
    if (i > Imax) return;
    const yy = yToPx(i);
    ctx.strokeStyle = "rgba(100,116,139,.2)";
    ctx.beginPath(); ctx.moveTo(x0, yy); ctx.lineTo(x0 + w2, yy); ctx.stroke();
    glowText(i + "", x0 - 6, yy + 4, { font: "10px 'Malgun Gothic'", color: "#64748b", align: "right" });
  });
  for (let v = 0; v <= 12; v += 3) {
    const xx = xToPx(v);
    ctx.strokeStyle = "rgba(100,116,139,.15)";
    ctx.beginPath(); ctx.moveTo(xx, y0); ctx.lineTo(xx, y0 + h2); ctx.stroke();
    glowText(v + "V", xx, y0 + h2 + 16, { font: "10px 'Malgun Gothic'", color: "#64748b", align: "center" });
  }
  glowText("전압 V (V)", x0 + w2 / 2, y0 + h2 + 34, { font: "bold 11px 'Malgun Gothic'", color: "#475569", align: "center" });
  glowText("전류 I (A)", x0 - 6, y0 - 4, { font: "bold 11px 'Malgun Gothic'", color: "#475569", align: "right" });
  // 이론 직선
  const s = cur();
  ctx.strokeStyle = "rgba(30,41,59,.55)"; ctx.lineWidth = 1.8;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(xToPx(0), yToPx(0));
  ctx.lineTo(xToPx(12), yToPx(Math.min(Imax, 12 / s.Rtot)));
  ctx.stroke();
  ctx.setLineDash([]);
  // 측정 점
  state.records.forEach(r => {
    ctx.fillStyle = "#dc2626";
    ctx.beginPath(); ctx.arc(xToPx(r.V), yToPx(r.I), 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(xToPx(r.V), yToPx(r.I), 5, 0, Math.PI * 2); ctx.stroke();
  });
  if (!state.records.length) glowText("전압을 바꿔 가며 [측정] — 직선의 기울기 1/R 확인", x0 + w2 / 2, y0 + h2 / 2, { font: "12px 'Malgun Gothic'", color: "#64748b", align: "center" });
}

/* ---------- 루프 ---------- */
let lastT = 0;
function loop(t) {
  const dt = Math.min(0.05, (t - lastT) / 1000 || 0.016);
  lastT = t;
  state.time += dt;
  draw();
  updateState();
  requestAnimationFrame(loop);
}

/* ---------- 초기화 ---------- */
function init() {
  $("#mode-single").addEventListener("click", () => setMode("single"));
  $("#mode-series").addEventListener("click", () => setMode("series"));
  $("#mode-parallel").addEventListener("click", () => setMode("parallel"));
  $("#measure-btn").addEventListener("click", measure);
  $("#reset-btn").addEventListener("click", () => { state.records = []; });
  updateState();
  if (canvas) requestAnimationFrame(loop);
}
function setMode(m) {
  state.mode = m;
  state.records = [];
  ["single", "series", "parallel"].forEach(mm => {
    const b = $("#mode-" + mm);
    b.classList.toggle("on", mm === m); b.classList.toggle("ghost", mm !== m);
  });
  updateState();
}
if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { state, measure, setMode, updateState, draw, cur };
}
