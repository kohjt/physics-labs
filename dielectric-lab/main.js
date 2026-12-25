/* 유전상수 실험실 — C(d)와 κ 측정 (일반물리학실험Ⅱ #18) */
"use strict";
const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);

/* ---------- 물리 ---------- */
const EPS0 = 8.854e-12;
/* 평행판 정전용량: C = ε₀A/d (진공) → 유전체 삽입 시 C = κε₀A/d */
function capacitance(A, d, kappa) { return kappa * EPS0 * A / d; }
/* RC 저역통과 회로에서 V₁/V₂로 C 구하기: C = V₁/(2πfR√(V₂²−V₁²)) */
function capFromVoltages(f, R, V1, V2) {
  const t = V1 / Math.sqrt(Math.max(V2 * V2 - V1 * V1, 1e-20));
  return t / (2 * Math.PI * f * R);
}
/* C = C_단자 + ε_공기ε₀A/d → 1/d에 대한 직선, 기울기 = κε₀A */
function capModel(Cterm, kappa, A, d) { return Cterm + capacitance(A, d, kappa); }
/* 상대 유전상수: (C_삽입 − C_단자)/(C_공기 − C_단자) */
function relativeKappa(Cinsert, Cterm, Cair) { return (Cinsert - Cterm) / (Cair - Cterm); }

const DIELECTRICS = [
  { id: "air", name: "공기 (진공)", kappa: 1.0006, color: "#e2e8f0" },
  { id: "teflon", name: "테플론", kappa: 2.1, color: "#dbeafe" },
  { id: "glass", name: "유리", kappa: 5.0, color: "#bae6fd" },
  { id: "mica", name: "운모", kappa: 5.4, color: "#fde68a" },
  { id: "water", name: "물", kappa: 80, color: "#93c5fd" },
];
if (typeof module !== "undefined" && module.exports) module.exports = { capacitance, capFromVoltages, capModel, relativeKappa, DIELECTRICS, EPS0 };

const state = { mat: DIELECTRICS[1], A: 0.02, d: 5e-3, f: 10000, R: 1e3, V2: 10, Cterm: 2e-12, time: 0 };

function cur() {
  const C = capModel(state.Cterm, state.mat.kappa, state.A, state.d);
  // 회로 전압 분배: V1 = 저항 R 양단 전압 = V2·R/√(R²+Xc²)
  const Xc = 1 / (2 * Math.PI * state.f * C);
  const V1 = state.V2 * state.R / Math.sqrt(state.R * state.R + Xc * Xc);
  const Cmeas = capFromVoltages(state.f, state.R, V1, state.V2);
  const Cair = capModel(state.Cterm, DIELECTRICS[0].kappa, state.A, state.d);
  return { C, Xc, V1, Cmeas, kappaMeas: relativeKappa(Cmeas, state.Cterm, Cair) };
}
function updateLive() {
  const c = cur();
  $("#die-out").innerHTML = `<span class="badge-on blue">${state.mat.name} · κ ≈ ${state.mat.kappa}</span><br>
    <div class="data-card blue"><div class="dc-label">정전용량 C</div><div class="dc-value">${(c.C * 1e12).toFixed(1)}</div><div class="dc-unit">pF</div></div>
    <div class="data-card orange"><div class="dc-label">V₁ (측정)</div><div class="dc-value">${c.V1.toFixed(3)}</div><div class="dc-unit">V</div></div>
    <div class="data-card green"><div class="dc-label">κ (역산)</div><div class="dc-value">${c.kappaMeas.toFixed(2)}</div><div class="dc-unit"></div></div><br>
    C = κ·ε₀·A/d = ${state.mat.kappa}×8.854×10⁻¹²×${state.A}/${state.d} = <b>${(c.C * 1e12).toFixed(1)} pF</b><br>
    측정식: C = V₁/(2πfR√(V₂²−V₁²)) — 저항과 축전기의 임피던스 분배 이용<br>
    C(d) = C_단자 + κε₀A·(1/d) → <b>1/d에 대한 직선</b>, 기울기 = κε₀A<br>
    <span class="hint">d를 줄이면 C가 커져 V₁이 작아진다. 1/d 그래프의 기울기에서 κε₀를 얻고, 진공값 ε₀를 알면 κ를 구한다. 물(κ≈80)처럼 큰 유전체는 같은 전압에서 훨씬 많은 전하를 저장한다.</span>`;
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
  glowText(`유전상수 측정 — ${state.mat.name} · κ = ${state.mat.kappa}`, 24, 40, { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  // 평행판 (간격 시각화)
  const px = 110, py = 110, pw = 260;
  const gapPx = 30 + state.d * 4000;
  ctx.fillStyle = "#94a3b8"; ctx.fillRect(px, py, pw, 16);
  ctx.fillRect(px, py + gapPx + 16, pw, 16);
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 2;
  ctx.strokeRect(px, py, pw, 16); ctx.strokeRect(px, py + gapPx + 16, pw, 16);
  // 유전체
  ctx.fillStyle = state.mat.color; ctx.globalAlpha = .8;
  ctx.fillRect(px + 6, py + 16, pw - 12, gapPx); ctx.globalAlpha = 1;
  glowText(`유전체: ${state.mat.name}`, px + pw / 2, py + gapPx / 2 + 22, { font: "bold 11.5px 'Malgun Gothic'", color: "#334155", align: "center" });
  glowText(`d = ${(state.d * 1000).toFixed(1)} mm`, px + pw + 14, py + gapPx / 2 + 20, { font: "bold 11.5px 'Malgun Gothic'", color: "#475569" });
  glowText(`A = ${(state.A * 1e4).toFixed(0)} cm²`, px, py - 12, { font: "bold 11px 'Malgun Gothic'", color: "#475569" });
  // 회로도 (간단): 함수발생기 - R - 판 - 접지
  const ry = 300;
  glowText("측정 회로", 60, ry - 10, { font: "bold 12px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 2;
  ctx.strokeRect(60, ry, 360, 90);
  ctx.fillStyle = "#94a3b8"; ctx.fillRect(120, ry - 6, 40, 12);
  glowText("R = 1 kΩ", 140, ry - 12, { font: "bold 10.5px 'Malgun Gothic'", color: "#475569", align: "center" });
  ctx.strokeStyle = "#2563eb"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(280, ry - 12); ctx.lineTo(280, ry + 12); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(292, ry - 12); ctx.lineTo(292, ry + 12); ctx.stroke();
  glowText("C", 286, ry + 28, { font: "bold 11px 'Malgun Gothic'", color: "#1d4ed8", align: "center" });
  glowText(`V₁(R 양단) = ${c.V1.toFixed(3)} V`, 300, ry + 60, { font: "bold 11px 'Malgun Gothic'", color: "#b91c1c" });
  glowText(`V₂ = ${state.V2} V (f = ${(state.f / 1000).toFixed(0)} kHz)`, 66, ry + 60, { font: "bold 11px 'Malgun Gothic'", color: "#1e293b" });
  // C–1/d 그래프
  const gx = 520, gy = 110, gw = 380, gh = 300;
  glowText("C – 1/d 그래프 (기울기 = κε₀A, 절편 = C_단자)", gx, gy - 14, { font: "bold 11.5px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1; ctx.strokeRect(gx, gy, gw, gh);
  const dMin = 1e-3, dMax = 10e-3;
  const invMin = 1 / dMax, invMax = 1 / dMin;
  const Cmax = capModel(state.Cterm, 80, state.A, dMin) * 1e12;
  const X = inv => gx + (inv - invMin) / (invMax - invMin) * gw;
  const Y = Cp => gy + gh - Math.min(gh, Cp / Cmax * gh);
  DIELECTRICS.forEach(m => {
    const sel = m.id === state.mat.id;
    ctx.strokeStyle = sel ? m.color === "#e2e8f0" ? "#64748b" : "#1d4ed8" : "rgba(148,163,184,.35)";
    ctx.lineWidth = sel ? 3 : 1.2;
    ctx.beginPath();
    ctx.moveTo(X(invMin), Y(capModel(state.Cterm, m.kappa, state.A, dMax) * 1e12));
    ctx.lineTo(X(invMax), Y(Math.min(Cmax, capModel(state.Cterm, m.kappa, state.A, dMin) * 1e12)));
    ctx.stroke();
    if (sel) glowText(`${m.name} κ=${m.kappa}`, gx + 8, gy + 16, { font: "bold 11px 'Malgun Gothic'", color: "#1d4ed8" });
  });
  ctx.fillStyle = "#dc2626";
  ctx.beginPath(); ctx.arc(X(1 / state.d), Y(c.C * 1e12), 6, 0, Math.PI * 2); ctx.fill();
  [1, 2, 4, 8].forEach(dmm => glowText(`1/${dmm}mm`, X(1 / (dmm * 1e-3)), gy + gh + 16, { font: "9.5px 'Malgun Gothic'", color: "#64748b", align: "center" }));
  glowText("1/d (m⁻¹)", gx + gw / 2, gy + gh + 34, { font: "bold 11px 'Malgun Gothic'", color: "#475569", align: "center" });
  glowText("C (pF)", gx - 6, gy - 4, { font: "bold 11px 'Malgun Gothic'", color: "#475569", align: "right" });
  glowText("κ가 클수록 기울기가 가파르다 — 물(κ=80)은 같은 d에서 80배", gx + gw / 2, gy + gh + 54, { font: "10.5px 'Malgun Gothic'", color: "#64748b", align: "center" });
}
function loop() { state.time += 0.016; draw(); requestAnimationFrame(loop); }
function init() {
  document.querySelectorAll("[data-m]").forEach(b => b.addEventListener("click", () => {
    state.mat = DIELECTRICS.find(m => m.id === b.dataset.m);
    document.querySelectorAll("[data-m]").forEach(x => x.classList.toggle("on", x === b));
    updateLive();
  }));
  $("#d-slider").addEventListener("input", ev => { state.d = parseFloat(ev.target.value) * 1e-3; $("#d-out").textContent = parseFloat(ev.target.value).toFixed(1) + " mm"; updateLive(); });
  $("#a-slider").addEventListener("input", ev => { state.A = parseFloat(ev.target.value) / 1e4; $("#a-out").textContent = ev.target.value + " cm²"; updateLive(); });
  updateLive();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") { document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init(); }
if (typeof module !== "undefined" && module.exports) module.exports = { state, updateLive, draw, cur, capacitance, capFromVoltages, capModel, relativeKappa, DIELECTRICS };
