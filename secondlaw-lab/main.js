/* 열역학 제2법칙 실험실 — 4가지 시나리오의 엔트로피 분석 */
"use strict";

const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);

if (typeof require !== "undefined" && typeof naturalFlow === "undefined") {
  Object.assign(globalThis, require("./secondlaw.js"));
}

const SCENARIOS = [
  { id: "natural", name: "① 자연 열흐름", icon: "🌡️", desc: "고온 → 저온 (자발적)" },
  { id: "reverse", name: "② 역방향 열흐름", icon: "🚫", desc: "저온 → 고온 (자발 불가)" },
  { id: "allwork", name: "③ 100% 일 변환", icon: "🚫", desc: "열 → 전부 일 (불가능)" },
  { id: "engine", name: "④ 열기관 (정상)", icon: "⚙️", desc: "고온 → 일 + 저온 (가능!)" },
];

const state = {
  T_H: 800, T_C: 300, Q: 500, eff: 60,
  scen: "natural",
  result: null,
  time: 0,
};

function compute() {
  const Q = state.Q, TH = state.T_H, TC = state.T_C;
  if (state.scen === "natural") return naturalFlow(Q, TH, TC);
  if (state.scen === "reverse") return reverseFlow(Q, TH, TC);
  if (state.scen === "allwork") return allToWork(Q, TH);
  return heatEngine(Q, TH, TC, state.eff / 100);
}

function updateResult() {
  const r = compute();
  state.result = r;
  const el = $("#result-out");
  const scen = SCENARIOS.find(s => s.id === state.scen);
  const verdict = r.possible
    ? `<span class="badge-on green">✓ 가능 — ΔS ≥ 0 (제2법칙 성립)</span>`
    : `<span class="badge-on red">✗ 불가능 — ΔS &lt; 0 (제2법칙 위반!)</span>`;

  let detail = "";
  if (state.scen === "natural") {
    detail = `뜨거운 열원(대)이 잃은 엔트로피: ΔS_H = −Q/T_H = −${state.Q}/${state.T_H} = <b>${r.dS_H.toFixed(3)}</b> J/K<br>
      차가운 열원(소)이 얻은 엔트로피: ΔS_C = Q/T_C = ${state.Q}/${state.T_C} = <b>${r.dS_C.toFixed(3)}</b> J/K<br>
      T_C &lt; T_H이므로 Q/T_C &gt; Q/T_H → 얻은 것 > 잃은 것 → <b>ΔS > 0 항상 성립</b><br>
      <span class="hint">같은 열이라도 낮은 온도에서 받으면 엔트로피가 더 많이 증가 (Q/T에서 T가 분모)</span>`;
  } else if (state.scen === "reverse") {
    const Wmin = minWorkForReverse(state.Q, state.T_H, state.T_C);
    detail = `차가운 열원(대)이 잃은 엔트로피: ΔS_C = −Q/T_C = −${state.Q}/${state.T_C} = <b>${r.dS_C.toFixed(3)}</b> J/K<br>
      뜨거운 열원(소)이 얻은 엔트로피: ΔS_H = Q/T_H = ${state.Q}/${state.T_H} = <b>${r.dS_H.toFixed(3)}</b> J/K<br>
      T_C &lt; T_H이므로 Q/T_H &lt; Q/T_C → 잃은 것 > 얻은 것 → <b>ΔS &lt; 0 제2법칙 위반!</b><br>
      <span class="ok-text">냉장고로 만들려면 외부 일 W ≥ ${Wmin.toFixed(0)} J 투입 필요 — 그래야 ΔS ≥ 0</span>`;
  } else if (state.scen === "allwork") {
    detail = `뜨거운 열원(대)이 잃은 엔트로피: ΔS_H = −Q/T_H = −${state.Q}/${state.T_H} = <b>${r.dS_H.toFixed(3)}</b> J/K<br>
      차가운 열원으로 버린 열: Q_C = <b>0</b> — 아무것도 버리지 않음!<br>
      ΔS_C = 0 (버린 열이 없으므로)<br>
      총 ΔS = −Q/T_H + 0 = <b>${r.dS.toFixed(3)}</b> J/K &lt; 0 — <b>엔트로피 감소! 제2법칙 위반!</b><br>
      <span class="hint">모든 열을 일로 바꾸면 차가운 열원으로 가는 엔트로피 증가분이 사라져 총 ΔS가 음수</span>`;
  } else {
    const etaC = carnotEff(state.T_H, state.T_C);
    const eta = state.eff / 100;
    const okEngine = eta <= etaC;
    detail = `열기관: Q_H = ${state.Q} J 흡수 → W = ${state.Q}×${eta} = <b>${r.work.toFixed(0)} J</b> 추출<br>
      버린 열 Q_C = Q_H − W = <b>${(state.Q - r.work).toFixed(0)} J</b> → 차가운 열원으로<br>
      ΔS = −Q_H/T_H + Q_C/T_C = −${state.Q}/${state.T_H} + ${(state.Q - r.work).toFixed(0)}/${state.T_C} = <b>${r.dS.toFixed(3)}</b> J/K<br>
      ${okEngine ? `<span class="ok-text">η ≤ η_Carnot(${(etaC * 100).toFixed(1)}%) → ΔS ≥ 0 — 제2법칙 성립!</span>`
        : `<span class="bad-text">η > η_Carnot(${(etaC * 100).toFixed(1)}%) → ΔS &lt; 0 — 불가능!</span>`}`;
  }

  el.innerHTML = `<span class="badge-on blue">${scen.icon} ${scen.name}</span> ${verdict}<br>
    총 엔트로피 변화 ΔS_total = <b>${r.dS >= 0 ? "+" : ""}${r.dS.toFixed(3)} J/K</b><br>${detail}`;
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
  const scen = SCENARIOS.find(s => s.id === state.scen);
  const r = state.result || compute();
  glowText(`${scen.icon} ${scen.name} — ${scen.desc}`, 24, 40,
    { font: "bold 14px 'Malgun Gothic'", color: r.possible ? "#166534" : "#dc2626" });
  drawReservoirs(r);
  drawEntropyBars(r);
}

/* 열원 + 화살표 시각화 */
function drawReservoirs(r) {
  const hx = 80, hy = 100, hw = 120, hh = 160;
  const cx = 680, cy = 100, cw2 = 120, ch2 = 160;
  const midY = hy + hh / 2;
  // 뜨거운 열원 (왼쪽)
  ctx.fillStyle = "#dc2626";
  rrect(hx, hy, hw, hh, 8); ctx.fill();
  ctx.strokeStyle = "#7f1d1d"; ctx.lineWidth = 2.5; rrect(hx, hy, hw, hh, 8); ctx.stroke();
  glowText("🔥 뜨거운", hx + hw / 2, hy + hh / 2 - 14, { font: "bold 13px 'Malgun Gothic'", color: "#fff", align: "center" });
  glowText("열원 T_H", hx + hw / 2, hy + hh / 2 + 8, { font: "bold 12px 'Malgun Gothic'", color: "#fecaca", align: "center" });
  glowText(`${state.T_H} K`, hx + hw / 2, hy + hh / 2 + 28, { font: "bold 13px 'Malgun Gothic'", color: "#fff", align: "center" });
  // 엔트로피 변화 표시 (열원 아래)
  glowText(`ΔS_H = ${r.dS_H.toFixed(2)} J/K`, hx + hw / 2, hy + hh + 24, { font: "bold 11.5px 'Malgun Gothic'", color: r.dS_H < 0 ? "#dc2626" : "#166534", align: "center" });
  // 차가운 열원 (오른쪽)
  ctx.fillStyle = "#2563eb";
  rrect(cx, cy, cw2, ch2, 8); ctx.fill();
  ctx.strokeStyle = "#1d4ed8"; ctx.lineWidth = 2.5; rrect(cx, cy, cw2, ch2, 8); ctx.stroke();
  glowText("❄️ 차가운", cx + cw2 / 2, cy + ch2 / 2 - 14, { font: "bold 13px 'Malgun Gothic'", color: "#fff", align: "center" });
  glowText("열원 T_C", cx + cw2 / 2, cy + ch2 / 2 + 8, { font: "bold 12px 'Malgun Gothic'", color: "#bfdbfe", align: "center" });
  glowText(`${state.T_C} K`, cx + cw2 / 2, cy + ch2 / 2 + 28, { font: "bold 13px 'Malgun Gothic'", color: "#fff", align: "center" });
  glowText(`ΔS_C = ${r.dS_C.toFixed(2)} J/K`, cx + cw2 / 2, cy + ch2 + 24, { font: "bold 11.5px 'Malgun Gothic'", color: r.dS_C < 0 ? "#dc2626" : "#166534", align: "center" });
  // 열 흐름 화살표
  const flowDir = state.scen === "reverse" ? -1 : 1;
  const arrowW = 8 + (state.Q / 2000) * 16;
  const flowColor = state.scen === "reverse" ? "#dc2626" : "#f59e0b";
  if (state.scen !== "allwork") {
    ctx.strokeStyle = flowColor; ctx.lineWidth = arrowW;
    ctx.beginPath(); ctx.moveTo(hx + hw + 8, midY); ctx.lineTo(cx - 8, midY); ctx.stroke();
    ctx.fillStyle = flowColor;
    const tipX = flowDir > 0 ? cx - 8 : hx + hw + 8;
    const tipDir = flowDir > 0 ? 1 : -1;
    ctx.beginPath();
    ctx.moveTo(tipX + tipDir * 14, midY);
    ctx.lineTo(tipX, midY - 8); ctx.lineTo(tipX, midY + 8); ctx.closePath(); ctx.fill();
    glowText(`Q = ${state.Q} J`, (hx + hw + cx) / 2, midY - arrowW / 2 - 8, { font: "bold 12px 'Malgun Gothic'", color: flowColor, align: "center" });
  }
  // 열기관 모드: W 화살표 (위로)
  if (state.scen === "engine") {
    const wLen = 30 + r.work / 10;
    ctx.strokeStyle = "#16a34a"; ctx.lineWidth = 8;
    const wx = (hx + hw + cx) / 2;
    ctx.beginPath(); ctx.moveTo(wx, 85); ctx.lineTo(wx, 85 - wLen); ctx.stroke();
    ctx.fillStyle = "#16a34a";
    ctx.beginPath(); ctx.moveTo(wx, 85 - wLen - 14); ctx.lineTo(wx - 10, 85 - wLen); ctx.lineTo(wx + 10, 85 - wLen); ctx.closePath(); ctx.fill();
    glowText(`W = ${r.work.toFixed(0)} J`, wx + 14, 85 - wLen, { font: "bold 13px 'Malgun Gothic'", color: "#166534" });
    // Q_C 화살표 (아래로 — 차가운 열원으로)
    ctx.strokeStyle = "#2563eb"; ctx.lineWidth = 6;
    const qcLen = 40 + (r.Q_C || 0) / 10;
    ctx.beginPath(); ctx.moveTo(wx, 300); ctx.lineTo(wx, 300 + qcLen); ctx.stroke();
    glowText(`Q_C = ${(r.Q_C || 0).toFixed(0)} J (버림)`, wx + 14, 300 + qcLen / 2, { font: "bold 11px 'Malgun Gothic'", color: "#1d4ed8" });
  }
  // 100% 일 변환 모드: W 화살표만 (Q_C 없음!)
  if (state.scen === "allwork") {
    ctx.strokeStyle = "#16a34a"; ctx.lineWidth = 10;
    const wx = (hx + hw + cx) / 2;
    ctx.beginPath(); ctx.moveTo(wx, 60); ctx.lineTo(wx, 30); ctx.stroke();
    glowText(`W = ${r.work} J (100%)`, wx + 14, 38, { font: "bold 13px 'Malgun Gothic'", color: "#166534" });
    // 빨간 X 표시 — Q_C가 없어서 불가능
    ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 4;
    const x1 = wx - 20, y1 = cy + ch2 / 2;
    ctx.beginPath(); ctx.moveTo(x1 - 15, y1 - 15); ctx.lineTo(x1 + 15, y1 + 15); ctx.moveTo(x1 + 15, y1 - 15); ctx.lineTo(x1 - 15, y1 + 15); ctx.stroke();
    glowText("Q_C = 0 → 불가능!", wx, y1 + 34, { font: "bold 13px 'Malgun Gothic'", color: "#dc2626", align: "center" });
  }
  // 역방향 모드: 빨간 X 표시
  if (state.scen === "reverse") {
    ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 5;
    const mx2 = (hx + hw + cx) / 2, my2 = midY - 30;
    ctx.beginPath(); ctx.moveTo(mx2 - 20, my2 - 20); ctx.lineTo(mx2 + 20, my2 + 20); ctx.moveTo(mx2 + 20, my2 - 20); ctx.lineTo(mx2 - 20, my2 + 20); ctx.stroke();
    glowText("자발적 불가능!", mx2, my2 - 34, { font: "bold 14px 'Malgun Gothic'", color: "#dc2626", align: "center" });
  }
}

/* 엔트로피 막대 (ΔS_H + ΔS_C = ΔS_total) */
function drawEntropyBars(r) {
  const gx = 40, gy = 340, gw = 880, gh = 170;
  glowText("엔트로피 분석 — ΔS_total = ΔS_H + ΔS_C", gx, gy - 12, { font: "bold 13px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1;
  ctx.strokeRect(gx, gy, gw, gh);
  const items = [
    { label: "ΔS_H (뜨거운 열원)", v: r.dS_H, color: r.dS_H < 0 ? "#dc2626" : "#94a3b8" },
    { label: "ΔS_C (차가운 열원)", v: r.dS_C, color: r.dS_C < 0 ? "#dc2626" : "#60a5fa" },
    { label: "ΔS_total (총)", v: r.dS, color: r.dS >= 0 ? "#16a34a" : "#dc2626" },
  ];
  const maxV = Math.max(...items.map(it => Math.abs(it.v)), 0.1) * 1.15;
  items.forEach((it, i) => {
    const yy = gy + 16 + i * 48;
    glowText(it.label, gx + 10, yy + 14, { font: "bold 11.5px 'Malgun Gothic'", color: "#1e293b" });
    // 중심축 (0 기준선)
    const zeroX = gx + 10 + (gw - 20) / 2;
    ctx.strokeStyle = "rgba(100,116,139,.3)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(zeroX, yy + 4); ctx.lineTo(zeroX, yy + 32); ctx.stroke();
    // 막대 (0 기준 좌우)
    const bw = Math.abs(it.v) / maxV * ((gw - 20) / 2);
    const isNeg = it.v < 0;
    ctx.fillStyle = it.color;
    if (isNeg) ctx.fillRect(zeroX - bw, yy + 8, bw, 22);
    else ctx.fillRect(zeroX, yy + 8, bw, 22);
    glowText(`${it.v >= 0 ? "+" : ""}${it.v.toFixed(3)} J/K`, zeroX + (isNeg ? -bw - 8 : bw + 8), yy + 24,
      { font: "bold 12px 'Malgun Gothic'", color: isNeg ? "#dc2626" : "#166534", align: isNeg ? "right" : "left" });
  });
  // 판정
  const verdictY = gy + gh - 8;
  if (r.possible) {
    ctx.fillStyle = "rgba(22,163,74,.1)";
    ctx.fillRect(gx + 10, verdictY - 16, gw - 20, 22);
    glowText("✓ ΔS_total ≥ 0 — 제2법칙 성립 → 이 과정은 자발적으로 일어날 수 있습니다", gx + 16, verdictY, { font: "bold 12px 'Malgun Gothic'", color: "#166534" });
  } else {
    ctx.fillStyle = "rgba(220,38,38,.1)";
    ctx.fillRect(gx + 10, verdictY - 16, gw - 20, 22);
    glowText("✗ ΔS_total < 0 — 제2법칙 위반 → 이 과정은 자발적으로 일어날 수 없습니다!", gx + 16, verdictY, { font: "bold 12px 'Malgun Gothic'", color: "#dc2626" });
  }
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
  lastT = t;
  state.time += 0.016;
  draw();
  requestAnimationFrame(loop);
}

function init() {
  const btnBox = $("#scen-btns");
  btnBox.innerHTML = SCENARIOS.map(s => `<button class="qbtn ${s.id === state.scen ? "on" : ""}" data-s="${s.id}">${s.icon} ${s.name.split("①")[1] || s.name.split("②")[1] || s.name.split("③")[1] || s.name.split("④")[1]}</button>`).join("");
  btnBox.querySelectorAll(".qbtn").forEach(b => b.addEventListener("click", () => {
    state.scen = b.dataset.s;
    btnBox.querySelectorAll(".qbtn").forEach(x => x.classList.toggle("on", x === b));
    $("#eff-row").style.display = state.scen === "engine" ? "" : "none";
    updateResult();
  }));
  $("#th-slider").addEventListener("input", ev => { state.T_H = parseInt(ev.target.value, 10); $("#th-out").textContent = state.T_H + " K"; updateResult(); });
  $("#tc-slider").addEventListener("input", ev => { state.T_C = parseInt(ev.target.value, 10); $("#tc-out").textContent = state.T_C + " K"; updateResult(); });
  $("#q-slider").addEventListener("input", ev => { state.Q = parseInt(ev.target.value, 10); $("#q-out").textContent = state.Q + " J"; updateResult(); });
  $("#eff-slider").addEventListener("input", ev => { state.eff = parseInt(ev.target.value, 10); $("#eff-out").textContent = state.eff + "%"; updateResult(); });
  $("#run-btn").addEventListener("click", updateResult);
  updateResult();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = { state, updateResult, draw, compute, naturalFlow, reverseFlow, allToWork, heatEngine, carnotEff, minWorkForReverse, reverseFlowWithWork };
}
