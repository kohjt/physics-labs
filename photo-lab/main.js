/* ============================================================
 * 광전효과 실험실 — 메인 앱
 * 광자→전자 시각화 + 전류계 + K_max–ν 그래프(기울기 = h)
 * 물리: photo.js — E = hν, K_max = hν − φ, 임계 파장 λ₀ = hc/φ
 * ============================================================ */

"use strict";

const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);

const state = {
  nm: 400,               // 파장 [nm]
  intensity: 60,         // 세기 [%]
  metal: METALS[0],      // 음극 금속
  records: [],           // [{nu, ke}] (10¹⁴ Hz, eV)
  photons: [],           // 날아가는 광자 {x, y, v}
  electrons: [],         // 방출 전자 {x, y, vx, vy}
  time: 0,
};

const rng = Math.random;

function syncMetalSelect() {
  const sel = $("#metal-select");
  sel.innerHTML = METALS.map(m => `<option value="${m.name}" ${m.name === state.metal.name ? "selected" : ""}>${m.name} (φ = ${m.phi} eV)</option>`).join("");
  sel.addEventListener("change", ev => {
    state.metal = METALS.find(m => m.name === ev.target.value) || METALS[0];
    state.records = [];
    updatePE();
  });
}

/* ---------- 계기판 ---------- */
function updatePE() {
  const nm = state.nm, phi = state.metal.phi;
  const E = photonEnergyEv(nm);
  const ke = maxKE(nm, phi);
  const lam0 = thresholdWavelength(phi);
  const cur = photocurrent(nm, phi, state.intensity / 100);
  const el = $("#pe-out");
  const nu = frequency(nm) / 1e14;
  el.innerHTML = `광자 에너지 E = hc/λ = 1240/${nm} = <b>${E.toFixed(2)} eV</b> (ν = ${nu.toFixed(2)}×10¹⁴ Hz)<br>
    금속 일함수 φ = <b>${phi} eV</b> (${state.metal.name}) · 임계 파장 λ₀ = 1240/φ = <b>${lam0.toFixed(0)} nm</b><br>
    ${ke > 0
      ? `방출! 최대 운동에너지 K_max = E − φ = <b>${ke.toFixed(2)} eV</b> · 정지 전압 V₀ = <b>${stoppingVoltage(nm, phi).toFixed(2)} V</b>`
      : `미방출: E (${E.toFixed(2)} eV) < φ (${phi} eV) — 세기 ${state.intensity}%여도 전자 0개 (문턱 효과!)`}
    <br>광전류 = <b>${(cur * 100).toFixed(0)}%</b> <span class="hint">(문턱 초과 시 세기에 비례)</span><br>
    <span class="hint">파장을 λ₀(${lam0.toFixed(0)} nm)보다 길게 해 보세요 — 세기와 무관하게 전류 0이 되는지 확인!</span>`;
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

/* 장면: 왼쪽 광원 → 금속판(중앙) → 전자(오른쪽 전극으로) */
const MET = { x: 300, y: 120, w: 26, h: 300 };
const ANODE_X = 430;

function draw() {
  if (!ctx) return;
  ctx.fillStyle = "#f5f2ea"; ctx.fillRect(0, 0, CW, CH);
  ctx.strokeStyle = "#b0a684"; ctx.lineWidth = 4; ctx.strokeRect(4, 4, CW - 8, CH - 8);
  const phi = state.metal.phi;
  const ke = maxKE(state.nm, phi);
  glowText(`광전효과 — λ ${state.nm} nm (${photonEnergyEv(state.nm).toFixed(2)} eV) · ${state.metal.name} φ = ${phi} eV · ${ke > 0 ? `방출 (K_max ${ke.toFixed(2)} eV)` : "미방출 (문턱 미달)"}`,
    24, 34, { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  drawScene(ke);
  drawGraph();
}

function drawScene(ke) {
  const phi = state.metal.phi;
  // 진공관
  ctx.fillStyle = "rgba(226,232,240,.35)";
  rrect(110, 70, 380, 420, 18); ctx.fill();
  ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 3;
  rrect(110, 70, 380, 420, 18); ctx.stroke();
  glowText("진공관", 130, 92, { font: "11px 'Malgun Gothic'", color: "#64748b" });
  // 광원 (왼쪽)
  const col = lightColor(state.nm);
  ctx.fillStyle = col;
  rrect(60, 250, 46, 60, 8); ctx.fill();
  ctx.strokeStyle = "#475569"; ctx.lineWidth = 2;
  rrect(60, 250, 46, 60, 8); ctx.stroke();
  glowText(`${state.nm} nm`, 83, 330, { font: "bold 11px 'Malgun Gothic'", color: "#1e293b", align: "center" });
  glowText(`세기 ${state.intensity}%`, 83, 348, { font: "10.5px 'Malgun Gothic'", color: "#64748b", align: "center" });
  // 광선 (광원 → 금속판): 세기에 비례한 빔 두께
  const beamW = 4 + state.intensity / 100 * 22;
  ctx.strokeStyle = col; ctx.lineWidth = beamW; ctx.globalAlpha = 0.5;
  ctx.beginPath(); ctx.moveTo(106, 280); ctx.lineTo(MET.x, MET.y + MET.h / 2); ctx.stroke();
  ctx.globalAlpha = 1;
  glowText(`광자 (E = ${photonEnergyEv(state.nm).toFixed(2)} eV)`, 106, 258, { font: "bold 10.5px 'Malgun Gothic'", color: "#475569" });
  // 광자 알갱이 (빔을 따라 이동)
  if (state.intensity > 0) {
    const nPhoton = Math.max(1, Math.round(state.intensity / 20));
    for (let i = 0; i < nPhoton; i++) {
      const t = ((state.time * 0.9 + i / nPhoton) % 1);
      const px2 = 106 + t * (MET.x - 106), py2 = 280;
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(px2, py2, 4, 0, Math.PI * 2); ctx.fill();
    }
  }
  // 금속 음극판
  ctx.fillStyle = state.metal.color;
  ctx.fillRect(MET.x, MET.y, MET.w, MET.h);
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 2;
  ctx.fillRect(MET.x, MET.y, MET.w, MET.h); ctx.strokeRect(MET.x, MET.y, MET.w, MET.h);
  glowText(`음극 (${state.metal.name})`, MET.x + 13, MET.y - 10, { font: "bold 11.5px 'Malgun Gothic'", color: "#1e293b", align: "center" });
  // 양극판 (오른쪽)
  ctx.fillStyle = "#6b7280";
  ctx.fillRect(ANODE_X, MET.y, 10, MET.h);
  glowText("양극 (+)", ANODE_X + 5, MET.y - 10, { font: "bold 11.5px 'Malgun Gothic'", color: "#1e293b", align: "center" });
  // 방출 전자 (KE에 비례 속력 — 문턱 미달이면 없음)
  state.electrons.forEach(e2 => {
    ctx.fillStyle = "#16a34a";
    ctx.beginPath(); ctx.arc(e2.x, e2.y, 3.5, 0, Math.PI * 2); ctx.fill();
  });
  if (ke > 0) glowText("방출 전자 e⁻ →", MET.x + 44, MET.y - 24, { font: "bold 11px 'Malgun Gothic'", color: "#166534" });
  else glowText("방출 없음 — ν < ν₀", MET.x + 44, MET.y - 24, { font: "bold 11px 'Malgun Gothic'", color: "#dc2626" });
  // 전류계 — 광전류(세기 비율)를 눈금 값과 함께 표시
  const cur = photocurrent(state.nm, phi, state.intensity / 100);
  drawMeter(502, 300, cur, `${(cur * 100).toFixed(0)}%`, "#16a34a");
  glowText("전류계", 502, 344, { font: "bold 11.5px 'Malgun Gothic'", color: "#1e293b", align: "center" });
  glowText(`(${(cur * 50).toFixed(1)} μA)`, 502, 360, { font: "bold 10.5px 'Malgun Gothic'", color: "#166534", align: "center" });
  glowText("문턱: λ₀ = " + thresholdWavelength(phi).toFixed(0) + " nm", 502, 386, { font: "bold 11px 'Malgun Gothic'", color: phi >= photonEnergyEv(state.nm) ? "#dc2626" : "#16a34a", align: "center" });
}

function drawMeter(x, y, val, txt, color) {
  const frac = Math.max(0, Math.min(1, val));
  const ang = (frac - 0.5) * (Math.PI * 0.7);
  const nx = x + Math.sin(ang) * 24, ny = y - Math.cos(ang) * 24;
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.arc(x, y, 32, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(x, y, 32, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(x, y, 27, -Math.PI / 2 - Math.PI * 0.35, -Math.PI / 2 + Math.PI * 0.35); ctx.stroke();
  // 눈금 숫자 (0 — 100)
  glowText("0", x - 26, y + 12, { font: "9px 'Malgun Gothic'", color: "#64748b", align: "center" });
  glowText("100", x + 26, y + 12, { font: "9px 'Malgun Gothic'", color: "#64748b", align: "center" });
  // 바늘
  ctx.strokeStyle = color; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(nx, ny); ctx.stroke();
  // 값 (다이얼 안)
  glowText(txt, x, y + 20, { font: "bold 11px 'Malgun Gothic'", color: "#1e293b", align: "center" });
}

/* K_max–ν 그래프 (기울기 = h) */
function drawGraph() {
  const x0 = 540, y0 = 90, w2 = 380, h2 = 380;
  glowText("K_max vs 진동수 ν — 문턱 ν₀ 이하 0, 이상 기울기 h인 직선", x0, y0 - 14, { font: "bold 12.5px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1;
  ctx.strokeRect(x0, y0, w2, h2);
  const phi = state.metal.phi;
  const line = keLine(phi);                    // {nu0, nuMax, kAtMax}
  const nuMaxView = 15, keMaxView = Math.max(4, line.kAtMax * 1.15, ...state.records.map(r => r.ke));
  const xToPx = nu => x0 + nu / nuMaxView * w2;
  const yToPx = ke => y0 + h2 - ke / keMaxView * h2;
  // 눈금
  [0, 5, 10, 15].forEach(nu => {
    const xx = xToPx(nu);
    ctx.strokeStyle = "rgba(100,116,139,.15)";
    ctx.beginPath(); ctx.moveTo(xx, y0); ctx.lineTo(xx, y0 + h2); ctx.stroke();
    glowText(nu + "", xx, y0 + h2 + 16, { font: "10px 'Malgun Gothic'", color: "#64748b", align: "center" });
  });
  for (let ke = 0; ke <= keMaxView; ke += 1) {
    const yy = yToPx(ke);
    ctx.strokeStyle = "rgba(100,116,139,.2)";
    ctx.beginPath(); ctx.moveTo(x0, yy); ctx.lineTo(x0 + w2, yy); ctx.stroke();
    glowText(ke + "", x0 - 6, yy + 4, { font: "10px 'Malgun Gothic'", color: "#64748b", align: "right" });
  }
  glowText("ν (10¹⁴ Hz)", x0 + w2 / 2, y0 + h2 + 34, { font: "bold 11px 'Malgun Gothic'", color: "#475569", align: "center" });
  glowText("K_max (eV)", x0 - 6, y0 - 4, { font: "bold 11px 'Malgun Gothic'", color: "#475569", align: "right" });
  // 이론 직선: ν₀까지 0, 이후 기울기 h (eV·s)
  const h_eVs = 4.135667696e-15;
  ctx.strokeStyle = "rgba(30,41,59,.6)"; ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(xToPx(0), yToPx(0));
  ctx.lineTo(xToPx(line.nu0), yToPx(0));
  ctx.stroke();
  ctx.setLineDash([]);
  // ν ≥ ν₀ 구간: K_max = hν − φ (기울기 h — 플랑크 상수 측정 그래프)
  ctx.strokeStyle = "#b91c1c"; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(xToPx(line.nu0), yToPx(0));
  ctx.lineTo(xToPx(nuMaxView), yToPx(nuMaxView * 1e14 * h_eVs - phi));
  ctx.stroke();
  // ν₀ 마커
  ctx.strokeStyle = "rgba(220,38,38,.6)"; ctx.lineWidth = 1.2;
  ctx.setLineDash([3, 3]);
  ctx.beginPath(); ctx.moveTo(xToPx(line.nu0), y0); ctx.lineTo(xToPx(line.nu0), y0 + h2); ctx.stroke();
  ctx.setLineDash([]);
  glowText(`ν₀ = ${line.nu0.toFixed(2)}`, xToPx(line.nu0) + 6, y0 + 16, { font: "bold 10.5px 'Malgun Gothic'", color: "#dc2626" });
  // 측정 점
  state.records.forEach(r => {
    ctx.fillStyle = "#dc2626";
    ctx.beginPath(); ctx.arc(xToPx(r.nu), yToPx(r.ke), 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(xToPx(r.nu), yToPx(r.ke), 5, 0, Math.PI * 2); ctx.stroke();
  });
  if (!state.records.length) glowText("파장·금속을 바꿔 가며 [측정] — 직선 기울기 = h(플랑크 상수)", x0 + w2 / 2, y0 + h2 / 2, { font: "12px 'Malgun Gothic'", color: "#64748b", align: "center" });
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

/* ---------- 측정 ---------- */
function measure() {
  const phi = state.metal.phi;
  const ke = maxKE(state.nm, phi);
  state.records.push({ nu: frequency(state.nm) / 1e14, ke });
}

/* ---------- 루프 ---------- */
let lastT = 0;
function loop(t) {
  const dt = Math.min(0.05, (t - lastT) / 1000 || 0.016);
  lastT = t;
  state.time += dt;
  // 전자 방출 시각화: 문턱 초과 시 금속 표면에서 전자 생성 (속력 ∝ √K_max)
  const ke = maxKE(state.nm, state.metal.phi);
  if (state.intensity > 0 && ke > 0 && rng() < state.intensity / 100 * 0.35) {
    const sp = electronSpeedNorm(state.nm, state.metal.phi);
    state.electrons.push({ x: MET.x + MET.w + 4, y: MET.y + 40 + rng() * (MET.h - 80), vx: 0.2 + sp * 0.5, vy: (rng() - 0.5) * 0.1 });
  }
  state.electrons.forEach(e2 => { e2.x += e2.vx * dt * 60 * 0.2; e2.y += e2.vy * dt * 40; });
  state.electrons = state.electrons.filter(e2 => e2.x < ANODE_X);
  draw();
  requestAnimationFrame(loop);
}

/* ---------- 초기화 ---------- */
function init() {
  syncMetalSelect();
  $("#nm-slider").addEventListener("input", ev => {
    state.nm = parseInt(ev.target.value, 10);
    $("#nm-out").textContent = state.nm + " nm";
    updatePE();
  });
  $("#int-slider").addEventListener("input", ev => {
    state.intensity = parseInt(ev.target.value, 10);
    $("#int-out").textContent = state.intensity + "%";
    updatePE();
  });
  $("#measure-btn").addEventListener("click", measure);
  $("#reset-btn").addEventListener("click", () => { state.records = []; });
  updatePE();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { state, measure, updatePE, draw };
}
