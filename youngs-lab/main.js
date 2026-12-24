/* 영률 실험실 — 금속 와이어 신장으로 영률 측정 (일반물리학) */
"use strict";
const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);
if (typeof require !== "undefined" && typeof stress === "undefined") Object.assign(globalThis, require("./youngs.js"));

const state = { mat: MATERIALS[0], d: 1.0, L: 2.0, F: 100, time: 0 };

function cur() {
  const A = wireArea(state.d / 1000);          // mm → m
  const dL = elongation(state.F, state.L, state.mat.Y, A);
  const sg = stress(state.F, A);
  const ep = strain(dL, state.L);
  return { A, dL, sg, ep, yielded: isYielded(dL, state.L), Yback: dL > 0 ? youngsModulus(state.F, A, state.L, dL) : 0 };
}

function updateLive() {
  const c = cur();
  $("#young-out").innerHTML = `<span class="badge-on ${c.yielded ? "red" : "green"}">${c.yielded ? "⚠️ 항복점 초과 — 소성 변형!" : "탄성 구간"}</span><br>
    <div class="data-card blue"><div class="dc-label">응력 σ</div><div class="dc-value">${(c.sg / 1e6).toFixed(1)}</div><div class="dc-unit">MPa</div></div>
    <div class="data-card orange"><div class="dc-label">변형률 ε</div><div class="dc-value">${(c.ep * 100).toFixed(3)}</div><div class="dc-unit">%</div></div>
    <div class="data-card green"><div class="dc-label">신장 ΔL</div><div class="dc-value">${(c.dL * 1000).toFixed(3)}</div><div class="dc-unit">mm</div></div><br>
    단면적 A = πd²/4 = π(${state.d}mm)²/4 = ${(c.A * 1e6).toFixed(3)} mm² · 길이 L₀ = ${state.L} m<br>
    σ = F/A = ${state.F} N / ${(c.A * 1e6).toFixed(3)} mm² = <b>${(c.sg / 1e6).toFixed(2)} MPa</b><br>
    ε = ΔL/L₀ = ${(c.dL * 1000).toFixed(3)} mm / ${state.L} m = <b>${(c.ep * 100).toFixed(4)} %</b><br>
    영률 Y = σ/ε = ${(state.mat.Y / 1e9).toFixed(1)} GPa (${state.mat.name}) — 역산값 ${(c.Yback / 1e9).toFixed(1)} GPa ✓<br>
    <span class="hint">Y = (F/A)/(ΔL/L) — 응력–변형률 그래프의 <b>기울기 = 영률</b>. 금속은 수백 GPa로 매우 뻣뻣하고(변형이 0.1% 미만), 고무는 수십 MPa로 잘 늘어난다.</span>`;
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
  glowText(`영률 측정 — ${state.mat.name} 와이어 · F = ${state.F} N`, 24, 40, { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  // 와이어 (세로, 위 고정 → 아래 추)
  const wx = 150, wy = 90, wLen = 260;
  const stretch = Math.min(60, c.dL * 1e3 * 200);   // 시각화 배율
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 2;
  ctx.fillStyle = "#94a3b8"; ctx.fillRect(wx - 30, wy - 12, 60, 10);   // 지지대
  ctx.strokeStyle = state.mat.color; ctx.lineWidth = Math.max(2, state.d * 2.5);
  ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx, wy + wLen + stretch); ctx.stroke();
  // 추
  ctx.fillStyle = "#dc2626";
  ctx.fillRect(wx - 22, wy + wLen + stretch, 44, 34);
  glowText(`${state.F} N`, wx, wy + wLen + stretch + 52, { font: "bold 11.5px 'Malgun Gothic'", color: "#b91c1c", align: "center" });
  glowText(`ΔL = ${(c.dL * 1000).toFixed(3)} mm`, wx + 40, wy + wLen + stretch - 6, { font: "bold 11px 'Malgun Gothic'", color: "#166534" });
  glowText(`L₀ = ${state.L} m · d = ${state.d} mm`, wx, wy - 24, { font: "bold 11px 'Malgun Gothic'", color: "#475569", align: "center" });
  // 응력-변형률 그래프
  const gx = 430, gy = 90, gw = 440, gh = 300;
  glowText("응력 σ – 변형률 ε (기울기 = 영률 Y)", gx, gy - 14, { font: "bold 12px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1; ctx.strokeRect(gx, gy, gw, gh);
  const epMax = 0.004, sgMax = Math.max(state.mat.Y * epMax, 1) * 1.15;
  const xOf = e => gx + e / epMax * gw;
  const yOf = s2 => gy + gh - s2 / sgMax * gh;
  // 다른 재료 비교선
  MATERIALS.forEach(m => {
    const sel = m.id === state.mat.id;
    ctx.strokeStyle = sel ? m.color : "rgba(148,163,184,.35)";
    ctx.lineWidth = sel ? 3 : 1.3;
    ctx.beginPath(); ctx.moveTo(xOf(0), yOf(0));
    const eEnd = Math.min(epMax, sgMax / m.Y);
    ctx.lineTo(xOf(eEnd), yOf(m.Y * eEnd));
    ctx.stroke();
    if (sel) glowText(`${m.name} Y=${(m.Y / 1e9).toFixed(1)}GPa`, xOf(eEnd) - 4, yOf(m.Y * eEnd) - 8,
      { font: "bold 10.5px 'Malgun Gothic'", color: m.color, align: "right" });
  });
  // 현재 측정점
  if (c.ep <= epMax && c.sg <= sgMax) {
    ctx.fillStyle = "#dc2626";
    ctx.beginPath(); ctx.arc(xOf(c.ep), yOf(c.sg), 6, 0, Math.PI * 2); ctx.fill();
  }
  [0, 0.001, 0.002, 0.003, 0.004].forEach(e => {
    glowText((e * 100).toFixed(1) + "%", xOf(e), gy + gh + 16, { font: "10px 'Malgun Gothic'", color: "#64748b", align: "center" });
  });
  glowText("변형률 ε (%)", gx + gw / 2, gy + gh + 34, { font: "bold 11px 'Malgun Gothic'", color: "#475569", align: "center" });
  glowText("응력 σ", gx - 6, gy - 4, { font: "bold 11px 'Malgun Gothic'", color: "#475569", align: "right" });
  glowText("항복점 (0.2%) — 넘으면 영구 변형", xOf(0.002), gy + 20, { font: "bold 10.5px 'Malgun Gothic'", color: "#dc2626", align: "center" });
  ctx.strokeStyle = "#dc2626"; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(xOf(0.002), gy); ctx.lineTo(xOf(0.002), gy + gh); ctx.stroke(); ctx.setLineDash([]);
  // 공식
  glowText("Y = (F/A)/(ΔL/L) = 응력/변형률 · F–ΔL 그래프 기울기 = Y·A/L₀", 60, CH - 40, { font: "12px 'Malgun Gothic'", color: "#475569" });
}
function loop() { state.time += 0.016; draw(); requestAnimationFrame(loop); }
function init() {
  document.querySelectorAll("[data-m]").forEach(b => b.addEventListener("click", () => {
    state.mat = MATERIALS.find(m => m.id === b.dataset.m);
    document.querySelectorAll("[data-m]").forEach(x => x.classList.toggle("on", x === b));
    updateLive();
  }));
  $("#f-slider").addEventListener("input", ev => { state.F = parseInt(ev.target.value, 10); $("#f-out").textContent = state.F + " N"; updateLive(); });
  $("#d-slider").addEventListener("input", ev => { state.d = parseFloat(ev.target.value); $("#d-out").textContent = state.d.toFixed(1) + " mm"; updateLive(); });
  $("#l-slider").addEventListener("input", ev => { state.L = parseFloat(ev.target.value); $("#l-out").textContent = state.L.toFixed(1) + " m"; updateLive(); });
  updateLive();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") { document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init(); }
if (typeof module !== "undefined" && module.exports) module.exports = { state, updateLive, draw, cur, stress, strain, youngsModulus, elongation, wireArea, MATERIALS, isYielded };
