/* 테브냉·노턴 실험실 — 원본 회로 + 등가 회로 비교 + P_L vs R_L 그래프 */
"use strict";

const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);

if (typeof require !== "undefined" && typeof thevenin === "undefined") {
  Object.assign(globalThis, require("./thevenin.js"));
}

const state = { Vs: 12, Rs: 4, RL: 4, mode: "thevenin", time: 0 };

function updateEq() {
  const cmp = compareEquivalence(state.Vs, state.Rs, state.RL);
  const tv = cmp.vth, nt = cmp.norton;
  const el = $("#eq-out");
  const mp = maxPowerTransfer(state.Vs, state.Rs);
  el.innerHTML = `<span class="badge-on ${cmp.equivalent ? "green" : "red"}">${cmp.equivalent ? "등가 ✓" : "불일치"}</span><br>
    <div class="data-card blue"><div class="dc-label">테브냉</div><div class="dc-value">${tv.Vth.toFixed(1)}</div><div class="dc-unit">V</div></div>
    <div class="data-card blue"><div class="dc-label">R_th</div><div class="dc-value">${tv.Rth.toFixed(1)}</div><div class="dc-unit">Ω</div></div>
    <div class="data-card orange"><div class="dc-label">노턴 I_N</div><div class="dc-value">${nt.IN.toFixed(2)}</div><div class="dc-unit">A</div></div>
    <div class="data-card orange"><div class="dc-label">R_N</div><div class="dc-value">${nt.RN.toFixed(1)}</div><div class="dc-unit">Ω</div></div><br>
    부하 전류 I_L = <b>${tv.IL.toFixed(3)} A</b> (테브냉) = <b>${nt.IL.toFixed(3)} A</b> (노턴) — 동일!<br>
    부하 전압 V_L = <b>${tv.VL.toFixed(2)} V</b> · 부하 전력 P_L = <b>${tv.PL.toFixed(2)} W</b><br>
    <span class="hint">R_L = R_th = ${state.Rs} Ω일 때 최대 전력 P_max = V_th²/(4R_th) = ${(mp.PL).toFixed(2)} W (효율 50%)</span>`;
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
  glowText(`테브냉·노턴 등가 회로 — V_s ${state.Vs} V · R_s ${state.Rs} Ω · R_L ${state.RL} Ω`, 24, 40,
    { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  drawOriginal();
  drawThevenin();
  drawNorton();
  drawPowerGraph();
}

/* 회로 공용: 전원 기호 (세로 가지용) */
function drawSourceSymbol(x, midY, src) {
  ctx.fillStyle = "#f5f2ea";
  ctx.fillRect(x - 2, midY - 16, 4, 32);
  if (src.type === "battery") {
    ctx.strokeStyle = "#b45309"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(x - 9, midY - 8); ctx.lineTo(x + 9, midY - 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 4, midY); ctx.lineTo(x + 4, midY); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 9, midY + 8); ctx.lineTo(x + 9, midY + 8); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(x, midY, 12, 0, Math.PI * 2); ctx.fillStyle = "#f5f2ea"; ctx.fill();
    ctx.strokeStyle = "#b45309"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(x, midY, 12, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, midY + 7); ctx.lineTo(x, midY - 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, midY - 7); ctx.lineTo(x - 4, midY - 1); ctx.lineTo(x + 4, midY - 1); ctx.closePath();
    ctx.fillStyle = "#b45309"; ctx.fill();
  }
}
function drawSourceLabels(x, midY, src) {
  glowText(`${src.label1}`, x - 13, midY - 4, { font: "bold 10.5px 'Malgun Gothic'", color: "#b45309", align: "right" });
  glowText(`${src.label2}`, x - 13, midY + 12, { font: "bold 10px 'Malgun Gothic'", color: "#b45309", align: "right" });
}
/* 세로 저항 박스 (가지 위에 얹힘) */
function drawVResistor(x, midY, label, color, labelColor, labelSide) {
  ctx.fillStyle = "#94a3b8";
  ctx.fillRect(x - 6, midY - 24, 12, 48);
  ctx.strokeStyle = "#475569"; ctx.lineWidth = 1.5;
  ctx.strokeRect(x - 6, midY - 24, 12, 48);
  const lx = labelSide === "left" ? x - 11 : x + 11;
  glowText(label, lx, midY + 4, { font: "bold 10px 'Malgun Gothic'", color: labelColor, align: labelSide === "left" ? "right" : "left" });
}

/* 회로 그리기 — topology "loop": 직렬 루프(테브냉·원본) / "parallel": 3병렬 가지(노턴) */
function drawCircuit(topology, x, y, w2, h2, title, titleColor, src, midLabel, IL, RLlabel) {
  glowText(title, x + w2 / 2, y - 32, { font: "bold 12px 'Malgun Gothic'", color: titleColor, align: "center" });
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 2.5;
  const midY = y + h2 / 2;
  if (topology === "loop") {
    ctx.strokeRect(x, y, w2, h2);
    // 상단 저항
    ctx.fillStyle = "#94a3b8"; ctx.fillRect(x + w2 / 2 - 24, y - 6, 48, 12);
    ctx.strokeStyle = "#475569"; ctx.lineWidth = 1.5; ctx.strokeRect(x + w2 / 2 - 24, y - 6, 48, 12);
    glowText(midLabel, x + w2 / 2, y - 12, { font: "bold 10px 'Malgun Gothic'", color: "#475569", align: "center" });
    // 하단 R_L
    ctx.fillStyle = "#dc2626"; ctx.fillRect(x + w2 / 2 - 24, y + h2 - 6, 48, 12);
    ctx.strokeStyle = "#b91c1c"; ctx.lineWidth = 1.5; ctx.strokeRect(x + w2 / 2 - 24, y + h2 - 6, 48, 12);
    glowText(RLlabel, x + w2 / 2, y + h2 + 18, { font: "bold 10px 'Malgun Gothic'", color: "#b91c1c", align: "center" });
    // 좌측 전원
    drawSourceSymbol(x, midY, src);
    drawSourceLabels(x, midY, src);
  } else {
    // 병렬: 위·아래 수평 버스 + 3개 세로 가지 (전원 | R | R_L)
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w2, y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, y + h2); ctx.lineTo(x + w2, y + h2); ctx.stroke();
    // 중앙 가지: R_N
    ctx.beginPath(); ctx.moveTo(x + w2 / 2, y); ctx.lineTo(x + w2 / 2, y + h2); ctx.stroke();
    drawVResistor(x + w2 / 2, midY, midLabel, "#94a3b8", "#475569", "left");
    // 우측 가지: R_L
    ctx.beginPath(); ctx.moveTo(x + w2, y); ctx.lineTo(x + w2, y + h2); ctx.stroke();
    ctx.fillStyle = "#dc2626"; ctx.fillRect(x + w2 - 6, midY - 24, 12, 48);
    ctx.strokeStyle = "#b91c1c"; ctx.lineWidth = 1.5; ctx.strokeRect(x + w2 - 6, midY - 24, 12, 48);
    glowText(RLlabel, x + w2 - 11, midY + 4, { font: "bold 10px 'Malgun Gothic'", color: "#b91c1c", align: "right" });
    // 좌측 가지: 전원
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + h2); ctx.stroke();
    drawSourceSymbol(x, midY, src);
    drawSourceLabels(x, midY, src);
    // 터미널 점 (위·아래 버스)
    [[x + w2 / 2, y], [x + w2 / 2, y + h2], [x + w2, y], [x + w2, y + h2]].forEach(([px, py]) => {
      ctx.fillStyle = "#1e293b"; ctx.beginPath(); ctx.arc(px, py, 3.5, 0, Math.PI * 2); ctx.fill();
    });
    // 단자 라벨
    glowText("A", x + w2 / 2, y - 8, { font: "bold 10.5px 'Malgun Gothic'", color: "#1e293b", align: "center" });
    glowText("B", x + w2 / 2, y + h2 + 16, { font: "bold 10.5px 'Malgun Gothic'", color: "#1e293b", align: "center" });
    // I_L: R_L 가지 위쪽에 아래 방향 화살표 (부하로 흐르는 전류)
    ctx.strokeStyle = "#166534"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(x + w2, y + 6); ctx.lineTo(x + w2, y + 36); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + w2, y + 36); ctx.lineTo(x + w2 - 5, y + 28); ctx.lineTo(x + w2 + 5, y + 28); ctx.closePath();
    ctx.fillStyle = "#166534"; ctx.fill();
    if (IL) glowText(IL, x + w2 - 12, y + 32, { font: "bold 11px 'Malgun Gothic'", color: "#166534", align: "right" });
  }
  // 전류 화살표 (루프 위상만: 우측 변 위쪽, 시계 방향)
  if (topology === "loop") {
    ctx.strokeStyle = "#166534"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(x + w2, midY - 40); ctx.lineTo(x + w2, midY - 70); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + w2, midY - 70); ctx.lineTo(x + w2 - 5, midY - 62); ctx.lineTo(x + w2 + 5, midY - 62); ctx.closePath();
    ctx.fillStyle = "#166534"; ctx.fill();
    if (IL) glowText(IL, x + w2 + 8, midY - 54, { font: "bold 11px 'Malgun Gothic'", color: "#166534" });
  }
}

/* 원본 회로 (왼쪽): 전지 V_s + 직렬 R_s + R_L (단일 루프) */
function drawOriginal() {
  drawCircuit("loop", 60, 110, 130, 210, "원본 회로", "#1e293b",
    { type: "battery", label1: "V_s", label2: `${state.Vs}V` },
    `R_s ${state.Rs}Ω`, "", `R_L ${state.RL}Ω`);
}

/* 테브냉 등가: V_th + 직렬 R_th + R_L (단일 루프) */
function drawThevenin() {
  const tv = thevenin(state.Vs, state.Rs, state.RL);
  drawCircuit("loop", 250, 110, 130, 210, "테브냉 등가", "#1d4ed8",
    { type: "battery", label1: "V_th", label2: `${tv.Vth.toFixed(1)}V` },
    `R_th ${tv.Rth}Ω`, `I_L ${tv.IL.toFixed(2)}A`, `R_L ${state.RL}Ω`);
}

/* 노턴 등가: I_N ∥ R_N ∥ R_L (3병렬 가지) */
function drawNorton() {
  const nt = norton(state.Vs, state.Rs, state.RL);
  drawCircuit("parallel", 440, 110, 150, 210, "노턴 등가 (병렬)", "#ea580c",
    { type: "source", label1: "I_N", label2: `${nt.IN.toFixed(2)}A` },
    `R_N ${nt.RN}Ω`, `I_L ${nt.IL.toFixed(2)}A`, `R_L ${state.RL}Ω`);
}

/* P_L vs R_L 그래프 (최대 전력 전달) */
function drawPowerGraph() {
  const x0 = 650, y0 = 80, w2 = 260, h2 = 360;
  glowText("P_L vs R_L — 최대 전력 전달 (R_L = R_th)", x0, y0 - 12, { font: "bold 12px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1;
  ctx.strokeRect(x0, y0, w2, h2);
  const pts = loadSweep(state.Vs, state.Rs, 0.5, 20, 100);
  const PLmax = Math.max(...pts.map(p => p.PL));
  const RLmax = 20;
  const xToPx = RL => x0 + RL / RLmax * w2;
  const yToPx = PL => y0 + h2 - PL / (PLmax * 1.1) * h2;
  [0, 2, 4, 6, 8, 10].forEach(PL => {
    if (PL > PLmax * 1.1) return;
    const yy = yToPx(PL);
    ctx.strokeStyle = "rgba(100,116,139,.2)";
    ctx.beginPath(); ctx.moveTo(x0, yy); ctx.lineTo(x0 + w2, yy); ctx.stroke();
    glowText(PL + "W", x0 - 6, yy + 4, { font: "10px 'Malgun Gothic'", color: "#64748b", align: "right" });
  });
  [0, 4, 8, 12, 16, 20].forEach(RL => {
    const xx = xToPx(RL);
    ctx.strokeStyle = "rgba(100,116,139,.15)";
    ctx.beginPath(); ctx.moveTo(xx, y0); ctx.lineTo(xx, y0 + h2); ctx.stroke();
    glowText(RL + "Ω", xx, y0 + h2 + 16, { font: "10px 'Malgun Gothic'", color: "#64748b", align: "center" });
  });
  glowText("부하 저항 R_L (Ω)", x0 + w2 / 2, y0 + h2 + 34, { font: "bold 11px 'Malgun Gothic'", color: "#475569", align: "center" });
  glowText("P_L (W)", x0 - 6, y0 - 4, { font: "bold 11px 'Malgun Gothic'", color: "#475569", align: "right" });
  // 곡선
  ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 2.5;
  ctx.beginPath();
  pts.forEach((p, i) => { i === 0 ? ctx.moveTo(xToPx(p.RL), yToPx(p.PL)) : ctx.lineTo(xToPx(p.RL), yToPx(p.PL)); });
  ctx.stroke();
  // 최대 전력 지점
  const mp = maxPowerTransfer(state.Vs, state.Rs);
  ctx.strokeStyle = "#16a34a"; ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 3]);
  ctx.beginPath(); ctx.moveTo(xToPx(mp.RL), y0 + h2); ctx.lineTo(xToPx(mp.RL), yToPx(mp.PL)); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "#16a34a";
  ctx.beginPath(); ctx.arc(xToPx(mp.RL), yToPx(mp.PL), 6, 0, Math.PI * 2); ctx.fill();
  glowText(`P_max ${mp.PL.toFixed(2)} W`, xToPx(mp.RL) + 8, yToPx(mp.PL) - 8, { font: "bold 11px 'Malgun Gothic'", color: "#166534" });
  // 현재 점
  const tv = thevenin(state.Vs, state.Rs, state.RL);
  ctx.fillStyle = "#dc2626";
  ctx.beginPath(); ctx.arc(xToPx(state.RL), yToPx(tv.PL), 6, 0, Math.PI * 2); ctx.fill();
  glowText(`R_L = ${state.RL}Ω`, xToPx(state.RL), y0 + h2 + 32, { font: "bold 10.5px 'Malgun Gothic'", color: "#dc2626", align: "center" });
}

function loop() {
  state.time += 0.016;
  draw();
  requestAnimationFrame(loop);
}
function init() {
  $("#vs-slider").addEventListener("input", ev => { state.Vs = parseInt(ev.target.value, 10); $("#vs-out").textContent = state.Vs + " V"; updateEq(); });
  $("#rs-slider").addEventListener("input", ev => { state.Rs = parseFloat(ev.target.value); $("#rs-out").textContent = state.Rs.toFixed(1) + " Ω"; updateEq(); });
  $("#rl-slider").addEventListener("input", ev => { state.RL = parseFloat(ev.target.value); $("#rl-out").textContent = state.RL.toFixed(1) + " Ω"; updateEq(); });
  document.querySelectorAll(".quick-btns .qbtn").forEach(b => b.addEventListener("click", () => {
    state.RL = parseFloat(b.dataset.rl);
    $("#rl-slider").value = state.RL;
    $("#rl-out").textContent = state.RL.toFixed(1) + " Ω";
    document.querySelectorAll(".quick-btns .qbtn").forEach(x => x.classList.toggle("on", x === b));
    updateEq();
  }));
  updateEq();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = { state, updateEq, draw, thevenin, norton, compareEquivalence, maxPowerTransfer, loadSweep, loadLine, powerGaindB };
}
