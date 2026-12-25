/* 연산증폭기 실험실 — 반전·비반전·적분·미분 회로 (일반물리학실험Ⅱ #22) */
"use strict";
const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);

/* ---------- 물리 ---------- */
/* 반전 증폭: V_out = −(Rf/Rin)·V_in */
function invertingGain(Rf, Rin) { return -Rf / Rin; }
/* 비반전 증폭: V_out = (1 + Rf/R1)·V_in */
function noninvertingGain(Rf, R1) { return 1 + Rf / R1; }
/* 전류-전압 변환기: V_out = −I_in·Rf */
function transimpedance(Iin, Rf) { return -Iin * Rf; }
/* 적분기 전달함수 크기: |V_out/V_in| = 1/(2πfRC) */
function integratorGain(f, R, C) { return 1 / (2 * Math.PI * f * R * C); }
/* 미분기: |V_out/V_in| = 2πfRC */
function differentiatorGain(f, R, C) { return 2 * Math.PI * f * R * C; }
/* 차단 주파수 */
function cutoffFreq(R, C) { return 1 / (2 * Math.PI * R * C); }
if (typeof module !== "undefined" && module.exports) module.exports = { invertingGain, noninvertingGain, transimpedance, integratorGain, differentiatorGain, cutoffFreq };

const state = { mode: "inv", Rf: 47e3, Rin: 10e3, R1: 10e3, C: 100e-9, Vin: 0.5, f: 100, Iin: 20e-6, time: 0 };

function cur() {
  const g = state.mode === "inv" ? invertingGain(state.Rf, state.Rin)
    : state.mode === "noninv" ? noninvertingGain(state.Rf, state.R1)
    : state.mode === "ti" ? transimpedance(state.Iin, state.Rf) / state.Vin
    : state.mode === "int" ? integratorGain(state.f, state.Rin, state.C)
    : differentiatorGain(state.f, state.Rin, state.C);
  const Vout = state.mode === "ti" ? transimpedance(state.Iin, state.Rf) : state.Vin * g;
  const fc = cutoffFreq(state.Rin, state.C);
  return { g, Vout, fc };
}
function updateLive() {
  const c = cur();
  const names = { inv: "반전 증폭기", noninv: "비반전 증폭기", ti: "전류-전압 변환기", int: "적분 회로", diff: "미분 회로" };
  const formula = {
    inv: `V_out = −(R_f/R_in)·V_in = −(${(state.Rf / 1e3).toFixed(0)}k/${(state.Rin / 1e3).toFixed(0)}k)×${state.Vin} = <b>${c.Vout.toFixed(3)} V</b>`,
    noninv: `V_out = (1+R_f/R₁)·V_in = (1+${(state.Rf / 1e3).toFixed(0)}k/${(state.R1 / 1e3).toFixed(0)}k)×${state.Vin} = <b>${c.Vout.toFixed(3)} V</b>`,
    ti: `V_out = −I_in·R_f = −${(state.Iin * 1e6).toFixed(0)}µA × ${(state.Rf / 1e3).toFixed(0)}kΩ = <b>${c.Vout.toFixed(3)} V</b>`,
    int: `|V_out/V_in| = 1/(2πf R C) = 1/(2π×${state.f}×${(state.Rin / 1e3).toFixed(0)}k×${(state.C * 1e9).toFixed(0)}n) = <b>${c.g.toFixed(3)}</b> (f↑ → 이득↓)`,
    diff: `|V_out/V_in| = 2πf R C = 2π×${state.f}×${(state.Rin / 1e3).toFixed(0)}k×${(state.C * 1e9).toFixed(0)}n = <b>${c.g.toFixed(3)}</b> (f↑ → 이득↑)`,
  };
  $("#op-out").innerHTML = `<span class="badge-on blue">${names[state.mode]}</span><br>
    <div class="data-card blue"><div class="dc-label">이득 |A|</div><div class="dc-value">${Math.abs(c.g).toFixed(2)}</div><div class="dc-unit">배</div></div>
    <div class="data-card ${c.Vout < 0 ? "red" : "green"}"><div class="dc-label">V_out</div><div class="dc-value">${c.Vout.toFixed(3)}</div><div class="dc-unit">V</div></div>
    <div class="data-card orange"><div class="dc-label">차단 f_c</div><div class="dc-value">${(c.fc / 1000).toFixed(1)}</div><div class="dc-unit">kHz</div></div><br>
    ${formula[state.mode]}<br>
    <span class="hint">이상 OP앰프: 입력 전류 0(입력 임피던스 ∞), 두 입력 전압 같음(가상 단락), 출력 임피던스 0. 이 두 규칙만 쓰면 모든 회로의 이득을 유도할 수 있다.</span>`;
}
const canvas = typeof document !== "undefined" ? document.getElementById("bench") : null;
let ctx = null;
if (canvas) { try { ctx = canvas.getContext("2d"); } catch (e) { ctx = null; } }
function glowText(t, x, y, o) { o = o || {}; ctx.save(); ctx.font = o.font || "13px 'Malgun Gothic'"; ctx.textAlign = o.align || "left"; ctx.fillStyle = o.color || "#1e293b"; ctx.fillText(t, x, y); ctx.restore(); }
function draw() {
  if (!ctx) return;
  ctx.fillStyle = "#f5f2ea"; ctx.fillRect(0, 0, CW, CH);
  ctx.strokeStyle = "#b0a684"; ctx.lineWidth = 4; ctx.strokeRect(4, 4, CW - 8, CH - 8);
  const c = cur();
  glowText("연산증폭기 — 이상 OP앰프 규칙으로 이득 유도", 24, 40, { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  // OP앰프 삼각형
  const tx = 420, ty = 150, tw = 150, th = 150;
  ctx.beginPath();
  ctx.moveTo(tx, ty); ctx.lineTo(tx, ty + th); ctx.lineTo(tx + tw, ty + th / 2); ctx.closePath();
  ctx.fillStyle = "#e2e8f0"; ctx.fill();
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 2.5; ctx.stroke();
  glowText("−", tx + 16, ty + 46, { font: "bold 16px 'Malgun Gothic'", color: "#1e293b" });
  glowText("+", tx + 16, ty + 108, { font: "bold 16px 'Malgun Gothic'", color: "#1e293b" });
  glowText("741", tx + 62, ty + th / 2 + 6, { font: "bold 12px 'Malgun Gothic'", color: "#475569", align: "center" });
  // 입력/출력
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(tx - 110, ty + 50); ctx.lineTo(tx + 4, ty + 50); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(tx - 110, ty + 105); ctx.lineTo(tx + 4, ty + 105); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(tx + tw, ty + th / 2); ctx.lineTo(tx + tw + 150, ty + th / 2); ctx.stroke();
  glowText(`V_in = ${state.Vin} V`, tx - 116, ty + 44, { font: "bold 11.5px 'Malgun Gothic'", color: "#1e293b", align: "right" });
  glowText(`V_out = ${c.Vout.toFixed(2)} V`, tx + tw + 156, ty + th / 2 + 4, { font: "bold 12px 'Malgun Gothic'", color: c.Vout < 0 ? "#b91c1c" : "#166534" });
  // 피드백 (위쪽으로 되돌아가는 선)
  if (state.mode !== "ti") {
    ctx.strokeStyle = "#2563eb"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(tx + tw + 40, ty + th / 2); ctx.lineTo(tx + tw + 40, ty - 40); ctx.lineTo(tx + 60, ty - 40); ctx.lineTo(tx + 60, ty + 44); ctx.stroke();
    const rfLabel = state.mode === "noninv" ? `R_f ${(state.Rf / 1e3).toFixed(0)}k` : state.mode === "int" || state.mode === "diff" ? `C ${(state.C * 1e9).toFixed(0)}n` : `R_f ${(state.Rf / 1e3).toFixed(0)}k`;
    ctx.fillStyle = "#dbeafe"; ctx.fillRect(tx + 130, ty - 48, 84, 16);
    glowText(rfLabel, tx + 172, ty - 36, { font: "bold 10.5px 'Malgun Gothic'", color: "#1d4ed8", align: "center" });
  }
  // 입력 저항
  if (state.mode === "inv" || state.mode === "int" || state.mode === "diff") {
    ctx.fillStyle = "#94a3b8"; ctx.fillRect(tx - 70, ty + 43, 44, 14);
    glowText(state.mode === "inv" ? `R_in ${(state.Rin / 1e3).toFixed(0)}k` : `R ${(state.Rin / 1e3).toFixed(0)}k`, tx - 48, ty + 34, { font: "bold 10.5px 'Malgun Gothic'", color: "#475569", align: "center" });
  }
  // 전달 곡선 (아래)
  const gx = 110, gy = 350, gw = 740, gh = 130;
  glowText(state.mode === "int" ? "주파수 응답 |이득| — 적분기 (f↑ → 이득↓)" : state.mode === "diff" ? "주파수 응답 |이득| — 미분기 (f↑ → 이득↑)" : "입출력 관계 (직선, 기울기 = 이득)", gx, gy - 12, { font: "bold 11.5px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1; ctx.strokeRect(gx, gy, gw, gh);
  if (state.mode === "int" || state.mode === "diff") {
    const fMin = 10, fMax = 1e5;
    const gAt = f => state.mode === "int" ? integratorGain(f, state.Rin, state.C) : differentiatorGain(f, state.Rin, state.C);
    const gMin = 1e-3, gMax = 1e3;
    ctx.strokeStyle = "#1d4ed8"; ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i <= 200; i++) {
      const f = fMin * Math.pow(fMax / fMin, i / 200);
      const g = Math.max(gMin, Math.min(gMax, gAt(f)));
      const X = gx + Math.log10(f / fMin) / Math.log10(fMax / fMin) * gw;
      const Y = gy + gh - Math.log10(g / gMin) / Math.log10(gMax / gMin) * gh;
      i === 0 ? ctx.moveTo(X, Y) : ctx.lineTo(X, Y);
    }
    ctx.stroke();
    // 차단 주파수 표시
    const Xc = gx + Math.log10(c.fc / fMin) / Math.log10(fMax / fMin) * gw;
    if (Xc > gx && Xc < gx + gw) {
      ctx.strokeStyle = "#dc2626"; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(Xc, gy); ctx.lineTo(Xc, gy + gh); ctx.stroke(); ctx.setLineDash([]);
      glowText(`f_c = ${(c.fc / 1000).toFixed(1)} kHz`, Xc + 6, gy + 16, { font: "bold 10.5px 'Malgun Gothic'", color: "#b91c1c" });
    }
    [10, 100, 1000, 10000, 100000].forEach(f => {
      const X = gx + Math.log10(f / fMin) / Math.log10(fMax / fMin) * gw;
      glowText(f >= 1000 ? (f / 1000) + "k" : f + "", X, gy + gh + 16, { font: "9.5px 'Malgun Gothic'", color: "#64748b", align: "center" });
    });
    glowText("f (Hz, 로그)", gx + gw / 2, gy + gh + 34, { font: "10.5px 'Malgun Gothic'", color: "#475569", align: "center" });
  } else {
    const vMax = 3;
    ctx.strokeStyle = "#1d4ed8"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(gx + gw / 2, gy + gh); ctx.lineTo(gx + gw / 2 + c.g / 10 * gw / 2, gy); ctx.stroke();
    glowText(`기울기 = ${c.g.toFixed(2)} (${c.g < 0 ? "반전: 출력이 입력과 반대" : "비반전: 같은 위상"})`, gx + gw / 2, gy + gh + 26, { font: "bold 11px 'Malgun Gothic'", color: "#1d4ed8", align: "center" });
  }
}
function loop() { state.time += 0.016; draw(); requestAnimationFrame(loop); }
function init() {
  document.querySelectorAll("[data-mode]").forEach(b => b.addEventListener("click", () => {
    state.mode = b.dataset.mode;
    document.querySelectorAll("[data-mode]").forEach(x => x.classList.toggle("on", x === b));
    updateLive();
  }));
  $("#rf-slider").addEventListener("input", ev => { state.Rf = parseFloat(ev.target.value) * 1e3; $("#rf-out").textContent = ev.target.value + " kΩ"; updateLive(); });
  $("#rin-slider").addEventListener("input", ev => { state.Rin = parseFloat(ev.target.value) * 1e3; $("#rin-out").textContent = ev.target.value + " kΩ"; updateLive(); });
  $("#vin-slider").addEventListener("input", ev => { state.Vin = parseFloat(ev.target.value); $("#vin-out").textContent = state.Vin.toFixed(2) + " V"; updateLive(); });
  $("#f-slider").addEventListener("input", ev => { state.f = parseFloat(ev.target.value); $("#f-out").textContent = state.f + " Hz"; updateLive(); });
  updateLive();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") { document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init(); }
if (typeof module !== "undefined" && module.exports) module.exports = { state, updateLive, draw, cur, invertingGain, noninvertingGain, transimpedance, integratorGain, differentiatorGain, cutoffFreq };
