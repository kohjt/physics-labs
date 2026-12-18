/* 열기관 실험실 — 산키 흐름(좌) + P-V 사이클(우상) + 효율 비교(우하) + 제2법칙 설명(좌하) */
"use strict";

const CW = 960, CH = 630;
const $ = s2 => document.querySelector(s2);

if (typeof require !== "undefined" && typeof carnotEff === "undefined") {
  Object.assign(globalThis, require("./heatengine.js"));
}

const state = { T_H: 800, T_C: 300, Q_H: 1000, engine: "carnot", time: 0 };

function calc() {
  const eng = ENGINES.find(e => e.id === state.engine);
  const etaC = carnotEff(state.T_H, state.T_C);
  const eta = actualEff(state.T_H, state.T_C, eng.factor, eng.heat);
  const W = workOut(state.Q_H, eta);
  const Q_C = wasteQ(state.Q_H, eta);
  const dS = entropyGen(state.Q_H, state.T_H, Q_C, state.T_C);
  const T_eng = engineTemp(state.T_H, state.T_C);
  return { eng, etaC, eta, W, Q_C, dS, T_eng };
}

function updateLive() {
  const c = calc();
  $("#live-out").innerHTML = `<span class="badge-on blue">${c.eng.icon} ${c.eng.name}</span><br>
    <div class="data-card blue"><div class="dc-label">카르노 η_C</div><div class="dc-value">${(c.etaC * 100).toFixed(1)}</div><div class="dc-unit">%</div></div>
    <div class="data-card green"><div class="dc-label">실제 η</div><div class="dc-value">${(c.eta * 100).toFixed(1)}</div><div class="dc-unit">%</div></div>
    <div class="data-card orange"><div class="dc-label">일 W</div><div class="dc-value">${c.W.toFixed(0)}</div><div class="dc-unit">J/s</div></div>
    <div class="data-card red"><div class="dc-label">버린 열 Q_C</div><div class="dc-value">${c.Q_C.toFixed(0)}</div><div class="dc-unit">J/s</div></div><br>
    기관 내부 온도 = <b>${c.T_eng.toFixed(0)} K</b> · 엔트로피 생성 ΔS = <b>${c.dS.toFixed(4)} J/K/s</b> ≥ 0 <span class="ok-text">제2법칙 ✔</span><br>
    <span class="hint">${c.eng.desc}</span>`;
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
  const c = calc();
  glowText(`열기관 — ${c.eng.icon} ${c.eng.name} · η = ${(c.eta * 100).toFixed(1)}% (카르노 ${(c.etaC * 100).toFixed(1)}%)`, 24, 36,
    { font: "bold 13.5px 'Malgun Gothic'", color: "#7c2d12" });
  drawFlow(c);
  drawPV(c);
  drawEffChart(c);
  draw2ndLaw(c);
}

/* ===== 좌측 상단: 열의 흐름 산키 다이어그램 ===== */
function drawFlow(c) {
  const hx = 35, hy = 65, hw = 55, hh = 90;
  const ex = 185, ey = 85, ew = 70, eh = 70;
  const cx = 345, cy = 110, cw2 = 55, ch2 = 90;
  // 뜨거운 열원
  ctx.fillStyle = "#dc2626";
  rrect(hx, hy, hw, hh, 5); ctx.fill();
  glowText("🔥", hx + hw / 2, hy + hh / 2 - 4, { font: "bold 13px 'Malgun Gothic'", color: "#fff", align: "center" });
  glowText("T_H", hx + hw / 2, hy + hh / 2 + 12, { font: "bold 10px 'Malgun Gothic'", color: "#fecaca", align: "center" });
  glowText(`${state.T_H}K`, hx + hw / 2, hy + hh / 2 + 24, { font: "bold 9.5px 'Malgun Gothic'", color: "#fecaca", align: "center" });
  // 열기관
  ctx.fillStyle = "#f59e0b";
  rrect(ex, ey, ew, eh, 5); ctx.fill();
  glowText("⚙️", ex + ew / 2, ey + 18, { font: "bold 13px 'Malgun Gothic'", color: "#fff", align: "center" });
  glowText("열기관", ex + ew / 2, ey + 34, { font: "bold 10.5px 'Malgun Gothic'", color: "#fff", align: "center" });
  glowText(`${c.T_eng.toFixed(0)} K`, ex + ew / 2, ey + 48, { font: "bold 9.5px 'Malgun Gothic'", color: "#fef3c7", align: "center" });
  glowText(`η ${(c.eta * 100).toFixed(0)}%`, ex + ew / 2, ey + 62, { font: "bold 10px 'Malgun Gothic'", color: "#fff", align: "center" });
  // 피스톤
  const pistonY = ey + 10 + Math.sin(state.time * 4) * 8;
  ctx.fillStyle = "#92400e";
  ctx.fillRect(ex + 8, pistonY, ew - 16, 10);
  // 차가운 열원
  ctx.fillStyle = "#2563eb";
  rrect(cx, cy, cw2, ch2, 5); ctx.fill();
  glowText("❄️", cx + cw2 / 2, cy + ch2 / 2 - 4, { font: "bold 13px 'Malgun Gothic'", color: "#fff", align: "center" });
  glowText("T_C", cx + cw2 / 2, cy + ch2 / 2 + 12, { font: "bold 10px 'Malgun Gothic'", color: "#bfdbfe", align: "center" });
  glowText(`${state.T_C}K`, cx + cw2 / 2, cy + ch2 / 2 + 24, { font: "bold 9.5px 'Malgun Gothic'", color: "#bfdbfe", align: "center" });
  // 흐름 화살표 (폭 ∝ 에너지)
  const wQH = 5 + (state.Q_H / 5000) * 12;
  const wW = 5 + (c.W / 5000) * 12;
  const wQC = 5 + (c.Q_C / 5000) * 12;
  ctx.strokeStyle = "#dc2626"; ctx.lineWidth = wQH;
  ctx.beginPath(); ctx.moveTo(hx + hw, hy + hh / 2); ctx.lineTo(ex - 3, ey + eh / 2); ctx.stroke();
  glowText(`Q_H=${state.Q_H}`, (hx + hw + ex) / 2, hy + hh / 2 - wQH / 2 - 4, { font: "bold 9.5px 'Malgun Gothic'", color: "#dc2626", align: "center" });
  ctx.strokeStyle = "#16a34a"; ctx.lineWidth = wW;
  ctx.beginPath(); ctx.moveTo(ex + ew / 2, ey); ctx.lineTo(ex + ew / 2, ey - 30); ctx.stroke();
  glowText(`W=${c.W.toFixed(0)}J/s`, ex + ew / 2 + 5, ey - 24, { font: "bold 10px 'Malgun Gothic'", color: "#166534" });
  ctx.strokeStyle = "#2563eb"; ctx.lineWidth = wQC;
  ctx.beginPath(); ctx.moveTo(ex + ew, ey + eh / 2); ctx.lineTo(cx - 3, cy + ch2 / 2); ctx.stroke();
  glowText(`Q_C=${c.Q_C.toFixed(0)}`, (ex + ew + cx) / 2, (ey + eh / 2 + cy + ch2 / 2) / 2 - wQC / 2 - 4, { font: "bold 9.5px 'Malgun Gothic'", color: "#1d4ed8", align: "center" });
  // 에너지 보존 + 엔트로피
  glowText(`Q_H = W + Q_C`, 35, 370, { font: "bold 12px 'Malgun Gothic'", color: "#166534" });
  glowText(`${state.Q_H} = ${c.W.toFixed(0)} + ${c.Q_C.toFixed(0)} ✔`, 35, 388, { font: "bold 12px 'Malgun Gothic'", color: "#166534" });
  glowText(`ΔS = ${c.dS >= 0 ? "+" : ""}${c.dS.toFixed(4)} J/K/s ≥ 0`, 35, 412, { font: "bold 11.5px 'Malgun Gothic'", color: "#7c3aed" });
}

/* ===== 좌측 하단: 열역학 제2법칙 설명 ===== */
function draw2ndLaw(c) {
  const lx = 35, ly = 435;
  ctx.fillStyle = "rgba(124,58,237,.08)";
  rrect(lx - 6, ly - 16, 420, 110, 8); ctx.fill();
  ctx.strokeStyle = "rgba(124,58,237,.3)"; ctx.lineWidth = 1;
  rrect(lx - 6, ly - 16, 420, 110, 8); ctx.stroke();
  glowText("열역학 제2법칙", lx, ly - 2, { font: "bold 13px 'Malgun Gothic'", color: "#7c3aed" });
  const lines = [
    `① 열은 고온(T_H=${state.T_H}K) → 저온(T_C=${state.T_C}K)으로만 자발 흐름`,
    `② 일부 열은 일 W로 변환 (W = Q_H × η = ${c.W.toFixed(0)} J/s)`,
    `③ 나머지는 반드시 저온으로 버림 (Q_C = ${c.Q_C.toFixed(0)} J/s)`,
    `④ 100% 효율 불가능 — Q_C = 0이면 ΔS < 0 (제2법칙 위반)`,
    `⑤ 엔트로피 생성 ΔS = ${c.dS.toFixed(4)} ≥ 0 (항상 성립)`,
  ];
  lines.forEach((ln, i) => glowText(ln, lx, ly + 16 + i * 18, { font: "10.5px 'Malgun Gothic'", color: i === 4 ? "#7c3aed" : "#475569" }));
}

/* ===== 우측 상단: P-V 사이클 다이어그램 ===== */
function drawPV(c) {
  const x0 = 490, y0 = 55, w2 = 420, h2 = 215;
  const cycleData = pvCycle(state.engine);
  const hasPV = !cycleData.noCycle && cycleData.pts.length > 2;
  glowText(hasPV ? `P-V 다이어그램 — ${c.eng.name} 사이클` : "열기관이 아니므로 P-V 사이클 없음", x0, y0 - 12,
    { font: "bold 12px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1;
  ctx.strokeRect(x0, y0, w2, h2);
  if (!hasPV) {
    glowText("연료 전지·전기 모터는", x0 + w2 / 2, y0 + h2 / 2 - 14, { font: "12px 'Malgun Gothic'", color: "#64748b", align: "center" });
    glowText("열기관이 아니므로 P-V 사이클이 없습니다", x0 + w2 / 2, y0 + h2 / 2 + 8, { font: "12px 'Malgun Gothic'", color: "#64748b", align: "center" });
    return;
  }
  const pts = cycleData.pts, labels = cycleData.labels, procs = cycleData.procs;
  const vAll = pts.map(p => p[0]), pAll = pts.map(p => p[1]);
  const vMin = Math.min(...vAll), vMax = Math.max(...vAll);
  const pMin = Math.min(...pAll), pMax = Math.max(...pAll);
  const vPad = (vMax - vMin) * 0.08, pPad = (pMax - pMin) * 0.08;
  const xToPx = V => x0 + 12 + (V - vMin + vPad) / (vMax - vMin + 2 * vPad) * (w2 - 24);
  const yToPx = P => y0 + h2 - 12 - (P - pMin + pPad) / (pMax - pMin + 2 * pPad) * (h2 - 24);
  // 면적 (= 일)
  ctx.fillStyle = "rgba(245,158,11,.15)";
  ctx.beginPath();
  pts.forEach((p, i) => { i === 0 ? ctx.moveTo(xToPx(p[0]), yToPx(p[1])) : ctx.lineTo(xToPx(p[0]), yToPx(p[1])); });
  ctx.closePath(); ctx.fill();
  // 경로
  ctx.strokeStyle = c.eng.color; ctx.lineWidth = 2.5;
  ctx.beginPath();
  pts.forEach((p, i) => { i === 0 ? ctx.moveTo(xToPx(p[0]), yToPx(p[1])) : ctx.lineTo(xToPx(p[0]), yToPx(p[1])); });
  ctx.stroke();
  // 꼭짓점 + 라벨
  labels.forEach(lb => {
    ctx.fillStyle = "#1e293b";
    ctx.beginPath(); ctx.arc(xToPx(lb[0]), yToPx(lb[1]), 4, 0, Math.PI * 2); ctx.fill();
    glowText(lb[2], xToPx(lb[0]) + 9, yToPx(lb[1]) - 7, { font: "bold 11px 'Malgun Gothic'", color: "#1e293b" });
  });
  // 과정 라벨 (하단 한 줄)
  const procStr = procs.map((p, i) => `${i + 1})${p}`).join(" → ");
  glowText(procStr, x0 + w2 / 2, y0 + h2 + 14, { font: "9.5px 'Malgun Gothic'", color: "#64748b", align: "center" });
  glowText("내부 면적 = 1사이클 일 W", x0 + w2 / 2, y0 + h2 + 28, { font: "bold 10.5px 'Malgun Gothic'", color: "#b45309", align: "center" });
  // 축 라벨
  glowText("V →", x0 + w2 - 6, y0 + h2 - 4, { font: "bold 10px 'Malgun Gothic'", color: "#64748b", align: "right" });
  glowText("P ↑", x0 + 4, y0 + 12, { font: "bold 10px 'Malgun Gothic'", color: "#64748b" });
}

/* ===== 우측 하단: 효율 비교 막대 (열기관 / 비열기관 그룹 분리 — 간격 확보) ===== */
function drawEffChart(c) {
  const gx = 490, gy = 330, gw = 420, gh = 280;
  glowText("에너지 변환 효율 비교", gx, gy - 12, { font: "bold 12px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1;
  ctx.strokeRect(gx, gy, gw, gh);
  const all = ENGINES.map(e2 => ({ e2, eff: actualEff(state.T_H, state.T_C, e2.factor, e2.heat) }));
  const maxEff = Math.max(...all.map(a => a.eff), 0.01) * 1.1;
  // 그룹 1: 열기관 (온도에 따라 변함) — 5개
  glowText("열기관 — 카르노 제약 (ΔS ≥ 0)", gx + 8, gy + 16, { font: "bold 10px 'Malgun Gothic'", color: "#7c2d12" });
  all.filter(a => a.e2.heat !== false).forEach((a, i) => {
    drawEffBar(a.e2, a.eff, gx + 6, gy + 26 + i * 28, gw - 12, maxEff, c);
  });
  // 간격 20px 후 점선 구분선
  const divY = gy + 26 + 5 * 28 + 10;
  ctx.strokeStyle = "#94a3b8"; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(gx + 6, divY); ctx.lineTo(gx + gw - 6, divY); ctx.stroke();
  ctx.setLineDash([]);
  // 그룹 2: 비열기관 (온도 무관 고정) — 2개, 구분선 아래 22px 간격
  glowText("비열기관 — 에너지 직접 변환 (온도 무관, 카르노 제약 없음)", gx + 8, divY + 16, { font: "bold 10px 'Malgun Gothic'", color: "#1d4ed8" });
  all.filter(a => a.e2.heat === false).forEach((a, i) => {
    drawEffBar(a.e2, a.eff, gx + 6, divY + 26 + i * 28, gw - 12, maxEff, c);
  });
  glowText("열기관: T_C↓ or T_H↑ → 효율↑ · 비열기관: 온도와 무관하게 고정", gx + gw / 2, gy + gh + 18,
    { font: "10.5px 'Malgun Gothic'", color: "#166534", align: "center" });
}

function drawEffBar(e2, eff, x, y, w2, maxEff, c) {
  const selected = e2.id === state.engine;
  glowText(`${e2.icon} ${e2.name.split("(")[0].trim()}`, x, y + 11,
    { font: `${selected ? "bold" : "normal"} 9.5px 'Malgun Gothic'`, color: selected ? "#7c2d12" : "#475569" });
  ctx.fillStyle = selected ? "#e0f2fe" : "#f1f5f9";
  ctx.fillRect(x + 2, y + 15, w2 - 4, 14);
  const bw = eff / maxEff * (w2 - 4);
  if (bw > 2) { ctx.fillStyle = e2.color; ctx.fillRect(x + 2, y + 15, bw, 14); }
  glowText((eff * 100).toFixed(1) + "%", x + 6 + Math.max(bw, 32), y + 26, { font: "bold 10px 'Malgun Gothic'", color: "#1e293b" });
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

let lastT = 0;
function loop(t) {
  const dt = Math.min(0.04, (t - lastT) / 1000 || 0.016);
  lastT = t;
  state.time += dt;
  draw();
  requestAnimationFrame(loop);
}

function init() {
  $("#th-slider").addEventListener("input", ev => { state.T_H = parseInt(ev.target.value, 10); $("#th-out").textContent = state.T_H + " K"; updateLive(); });
  $("#tc-slider").addEventListener("input", ev => { state.T_C = parseInt(ev.target.value, 10); $("#tc-out").textContent = state.T_C + " K"; updateLive(); });
  $("#qh-slider").addEventListener("input", ev => { state.Q_H = parseInt(ev.target.value, 10); $("#qh-out").textContent = state.Q_H + " J/s"; updateLive(); });
  const btnBox = $("#engine-btns");
  btnBox.innerHTML = ENGINES.map(e2 => `<button class="qbtn" data-e="${e2.id}">${e2.icon} ${e2.name.split("(")[0].trim()}</button>`).join("");
  btnBox.querySelectorAll(".qbtn").forEach(b => b.addEventListener("click", () => {
    state.engine = b.dataset.e;
    btnBox.querySelectorAll(".qbtn").forEach(x => x.classList.toggle("on", x === b));
    updateLive();
  }));
  btnBox.querySelector("[data-e='carnot']").classList.add("on");
  updateLive();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = { state, updateLive, draw, calc, carnotEff, actualEff, entropyGen, ENGINES, pvCycle, workOut, wasteQ, secondLawCheck, engineTemp };
}
