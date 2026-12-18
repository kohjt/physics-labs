/* 호지킨-헉슬리 신경회로 실험실 — 활동전위·이온 전류·게이트 변수 */
"use strict";

const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);

if (typeof require !== "undefined" && typeof hhStep === "undefined") {
  Object.assign(globalThis, require("./neuron.js"));
}

const state = {
  V: -65, I_ext: 10, dur: 30,
  running: true, time: 0,
  s: null, trace: [], dt: 0.02,
  lastI: 0,
};

function reset() {
  const V0 = state.V;
  state.s = {
    V: V0,
    m: alpha_m(V0) / (alpha_m(V0) + beta_m(V0)),
    h: alpha_h(V0) / (alpha_h(V0) + beta_h(V0)),
    n: alpha_n(V0) / (alpha_n(V0) + beta_n(V0)),
  };
  state.trace = [{ t: 0, V: state.s.V, m: state.s.m, h: state.s.h, n: state.s.n }];
  state.time = 0;
}

function updateLive() {
  const tr = state.trace;
  const vMax = Math.max(...tr.map(p => p.V));
  const spiked = vMax > 0;
  const el = $("#neuron-out");
  el.innerHTML = `<span class="badge-on ${spiked ? "green" : "blue"}">${spiked ? "⚡ 활동전위 발생!" : "휴지 상태"}</span><br>
    <div class="data-card blue"><div class="dc-label">막전위 V</div><div class="dc-value">${state.s.V.toFixed(1)}</div><div class="dc-unit">mV</div></div>
    <div class="data-card orange"><div class="dc-label">m (Na 활성)</div><div class="dc-value">${state.s.m.toFixed(3)}</div><div class="dc-unit"></div></div>
    <div class="data-card green"><div class="dc-label">n (K 활성)</div><div class="dc-value">${state.s.n.toFixed(3)}</div><div class="dc-unit"></div></div>
    <div class="data-card red"><div class="dc-label">h (Na 불활성)</div><div class="dc-value">${state.s.h.toFixed(3)}</div><div class="dc-unit"></div></div><br>
    최대 전위: <b>${vMax.toFixed(1)} mV</b> · 역치 ≈ −55 mV<br>
    <span class="hint">Na⁺ 유입 (m³h·탈분극) → K⁺ 유출 (n⁴·재분극) → 불응기 (h 낮아짐)</span>`;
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
  glowText(`호지킨-헉슬리 뉴런 — I_ext ${state.I_ext} μA/cm² (역치 ≈ 6.3)`, 24, 40, { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });

  // 상단: 막전위 그래프
  drawVoltageTrace();
  // 하단: 이온 전류·게이트 변수
  drawGates();
  // 우측: 등가 회로
  drawCircuit();
}

function drawVoltageTrace() {
  const gx = 60, gy = 60, gw = 620, gh = 230;
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1;
  ctx.strokeRect(gx, gy, gw, gh);
  glowText("막전위 V(t)", gx + 6, gy + 16, { font: "bold 12px 'Malgun Gothic'", color: "#1e293b" });
  // 역치선
  const vMax = 60, vMin = -90;
  const yOf = V => gy + gh - (V - vMin) / (vMax - vMin) * gh;
  ctx.strokeStyle = "#dc2626"; ctx.setLineDash([4, 3]); ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(gx, yOf(-55)); ctx.lineTo(gx + gw, yOf(-55)); ctx.stroke();
  ctx.setLineDash([]);
  glowText("역치 -55 mV", gx + gw - 6, yOf(-55) - 4, { font: "10.5px 'Malgun Gothic'", color: "#dc2626", align: "right" });
  // 0 mV선
  ctx.strokeStyle = "rgba(100,116,139,.3)";
  ctx.beginPath(); ctx.moveTo(gx, yOf(0)); ctx.lineTo(gx + gw, yOf(0)); ctx.stroke();
  // V 트레이스
  const tr = state.trace;
  if (tr.length > 2) {
    const maxT = Math.max(tr[tr.length - 1].t, state.dur * 1.2);
    ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 2;
    ctx.beginPath();
    tr.forEach((p, i) => {
      const px = gx + p.t / maxT * gw;
      const py = yOf(Math.max(vMin, Math.min(vMax, p.V)));
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    });
    ctx.stroke();
  }
  glowText(`${Math.round(state.time)} ms`, gx + gw / 2, gy + gh + 18, { font: "11px 'Malgun Gothic'", color: "#475569", align: "center" });
  glowText("+60", gx - 6, gy + 10, { font: "10px 'Malgun Gothic'", color: "#64748b", align: "right" });
  glowText("-90", gx - 6, gy + gh, { font: "10px 'Malgun Gothic'", color: "#64748b", align: "right" });
}

function drawGates() {
  const gx = 60, gy = 330, gw = 620, gh = 170;
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1;
  ctx.strokeRect(gx, gy, gw, gh);
  glowText("게이트 변수 m·h·n (0~1)", gx + 6, gy + 16, { font: "bold 12px 'Malgun Gothic'", color: "#1e293b" });
  const tr = state.trace;
  if (tr.length > 2) {
    const maxT = Math.max(tr[tr.length - 1].t, state.dur * 1.2);
    const yOf = v => gy + gh - v * gh;
    [["m", "#f59e0b"], ["h", "#dc2626"], ["n", "#16a34a"]].forEach(([key, color], idx) => {
      ctx.strokeStyle = color; ctx.lineWidth = 1.8;
      ctx.beginPath();
      tr.forEach((p, i) => {
        const px = gx + p.t / maxT * gw;
        const py = yOf(p[key]);
        i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      });
      ctx.stroke();
      glowText(key, gx + gw - 30, gy + 20 + idx * 16, { font: "bold 11px 'Malgun Gothic'", color });
    });
  }
}

/* HH 등가 회로: 위(막 안)·아래(막 밖) 버스 사이에 C_m과 이온 채널 3개가 병렬 연결
 * 각 채널 가지 = 저항(g·게이트) + 전지(구동 전력 E) 직렬 — 키르히호프 전류 법칙 */
function drawCircuit() {
  const bx1 = 700, bx2 = 930;            // 버스 x 범위
  const yTop = 118, yBot = 278;          // 위·아래 버스 y
  glowText("HH 등가 회로 — 병렬 (KCL)", 700, 78, { font: "bold 12px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 2.5;
  // 위·아래 버스 (막 안/밖)
  ctx.beginPath(); ctx.moveTo(bx1, yTop); ctx.lineTo(bx2, yTop); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(bx1, yBot); ctx.lineTo(bx2, yBot); ctx.stroke();
  glowText("막 안쪽", bx2 - 4, yTop - 6, { font: "bold 9.5px 'Malgun Gothic'", color: "#475569", align: "right" });
  glowText("막 바깥", bx2 - 4, yBot + 16, { font: "bold 9.5px 'Malgun Gothic'", color: "#475569", align: "right" });
  // I_ext 전류 주입 (왼쪽에서 위 버스로 화살표)
  ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(bx1 - 34, yTop - 28); ctx.lineTo(bx1 - 34, yTop - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(bx1 - 34, yTop - 4); ctx.lineTo(bx1 - 39, yTop - 12); ctx.lineTo(bx1 - 29, yTop - 12); ctx.closePath();
  ctx.fillStyle = "#dc2626"; ctx.fill();
  ctx.beginPath(); ctx.moveTo(bx1 - 34, yTop - 4); ctx.lineTo(bx1, yTop - 4); ctx.lineTo(bx1, yTop); ctx.stroke();
  glowText(`I_ext=${state.I_ext}`, bx1 - 40, yTop - 32, { font: "bold 10px 'Malgun Gothic'", color: "#dc2626", align: "right" });
  // 가지 정의: [x, 색, 저항라벨, 전지라벨, E값(mV)]
  const branches = [
    [730, "#2563eb", "C_m", null, null],
    [795, "#f59e0b", "g_Na·m³h", "E_Na", HH.E_Na],
    [858, "#16a34a", "g_K·n⁴", "E_K", HH.E_K],
    [915, "#94a3b8", "g_L", "E_L", HH.E_L],
  ];
  branches.forEach(([x, color, rLabel, eLabel, E]) => {
    ctx.strokeStyle = "#334155"; ctx.lineWidth = 2.5;
    // 세로 가지 (위 버스 → 저항 위)
    ctx.beginPath(); ctx.moveTo(x, yTop); ctx.lineTo(x, yTop + 28); ctx.stroke();
    if (eLabel === null) {
      // 커패시터: 두 평행 수평 판
      ctx.beginPath(); ctx.moveTo(x - 12, yTop + 34); ctx.lineTo(x + 12, yTop + 34); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 12, yTop + 42); ctx.lineTo(x + 12, yTop + 42); ctx.stroke();
      ctx.strokeStyle = "#2563eb"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x, yTop + 42); ctx.lineTo(x, yBot); ctx.stroke();
      glowText("C_m", x + 16, yTop + 41, { font: "bold 11px 'Malgun Gothic'", color: "#1d4ed8" });
    } else {
      // 저항 (세로 박스)
      ctx.fillStyle = color;
      ctx.fillRect(x - 6, yTop + 28, 12, 40);
      ctx.strokeStyle = "#1e293b"; ctx.lineWidth = 1.5;
      ctx.strokeRect(x - 6, yTop + 28, 12, 40);
      // 저항 아래 → 전지 위 연결선
      ctx.strokeStyle = "#334155"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(x, yTop + 68); ctx.lineTo(x, yBot - 52); ctx.stroke();
      // 전지 (긴 판 = +, 짧은 판 = −)
      ctx.beginPath(); ctx.moveTo(x - 9, yBot - 46); ctx.lineTo(x + 9, yBot - 46); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 4, yBot - 38); ctx.lineTo(x + 4, yBot - 38); ctx.stroke();
      // 전지 아래 → 아래 버스
      ctx.beginPath(); ctx.moveTo(x, yBot - 38); ctx.lineTo(x, yBot); ctx.stroke();
      // 라벨: 저항 오른쪽 + 전지 위쪽 (가지 중심 정렬)
      glowText(rLabel, x + 10, yTop + 50, { font: "bold 9.5px 'Malgun Gothic'", color: color === "#94a3b8" ? "#475569" : color });
      glowText(`${eLabel} ${E > 0 ? "+" : ""}${E}`, x, yBot - 56, { font: "9.5px 'Malgun Gothic'", color: "#475569", align: "center" });
    }
  });
  // 하단: KCL 수식
  glowText("KCL: C·dV/dt = I_ext − I_Na − I_K − I_L", 700, yBot + 44, { font: "bold 11px 'Malgun Gothic'", color: "#475569" });
  glowText("각 가지 = 채널 저항 + 전지 (직렬)", 700, yBot + 64, { font: "10.5px 'Malgun Gothic'", color: "#64748b" });
  glowText("Na⁺ 유입(← 탈분극) · K⁺ 유출(→ 재분극)", 700, yBot + 84, { font: "bold 10px 'Malgun Gothic'", color: "#7c2d12" });
}

let lastT = 0;
function loop(t) {
  lastT = t;
  if (state.running) {
    // 실시간 적분 (여러 스텝)
    for (let i = 0; i < 20; i++) {
      const I = state.time < state.dur ? state.I_ext : 0;
      state.s = hhStep(state.s, I, state.dt);
      state.time += state.dt;
      state.trace.push({ t: state.time, V: state.s.V, m: state.s.m, h: state.s.h, n: state.s.n });
      if (state.trace.length > 3000) state.trace.shift();
    }
    updateLive();
  }
  draw();
  requestAnimationFrame(loop);
}

function init() {
  $("#i-slider").addEventListener("input", ev => { state.I_ext = parseFloat(ev.target.value); $("#i-out").textContent = state.I_ext + " μA"; reset(); updateLive(); });
  $("#dur-slider").addEventListener("input", ev => { state.dur = parseFloat(ev.target.value); $("#dur-out").textContent = state.dur + " ms"; reset(); });
  $("#reset-btn").addEventListener("click", () => { reset(); updateLive(); });
  $("#pause-btn").addEventListener("click", () => { state.running = !state.running; $("#pause-btn").textContent = state.running ? "⏸ 일시정지" : "▶ 재생"; });
  reset();
  updateLive();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = { state, updateLive, draw, reset, hhStep, simulate, hasSpike, thresholdCurrent, kclMembrane, refractoryCheck };
}
