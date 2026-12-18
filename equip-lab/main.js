/* 등전위선 실험실 — 전하 배치 프리셋, 전위 지도, 등전위선, 탐침 측정 */
"use strict";

const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);

const state = {
  preset: "dipole",
  charges: PRESETS.dipole,
  step: 2,                 // 등전위 간격 [kV]
  probe: { x: 0.5, y: 0.5 },
  drag: false,
  time: 0,
};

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

/* 좌표: (0,1) 정규화 → 패널 */
const AR = { x: 40, y: 60, w: 520, h: 440 };
const px = nx => AR.x + nx * AR.w;
const py = ny => AR.y + (1 - ny) * AR.h;
const toNx = pxx => (pxx - AR.x) / AR.w;
const toNy = pyy => 1 - (pyy - AR.y) / AR.h;

function draw() {
  if (!ctx) return;
  ctx.fillStyle = "#f5f2ea"; ctx.fillRect(0, 0, CW, CH);
  ctx.strokeStyle = "#b0a684"; ctx.lineWidth = 4; ctx.strokeRect(4, 4, CW - 8, CH - 8);
  glowText(`등전위 지도 — ${presetName()} · 등전위선 간격 ${state.step} kV`, 24, 40,
    { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  // 전위 배경 (파랑 낮음 → 빨강 높음)
  const img = ctx.createImageData ? null : null;   // 스텁 호환 — 밴드 방식 사용
  const bands = 14;
  const Vmin = -8, Vmax = 8;
  for (let i = 0; i < bands; i++) {
    const v0 = Vmin + (Vmax - Vmin) * i / bands;
    const c = bandColor((v0 + 8) / 16);
    ctx.fillStyle = c;
    // 밴드 영역: 격자 스캔이 아닌 등전위선으로 대체 — 배경은 은은한 색
    ctx.globalAlpha = 0.06;
    ctx.fillRect(AR.x, AR.y, AR.w, AR.h);
    ctx.globalAlpha = 1;
    break;                                          // 배경 단일 틴트
  }
  ctx.fillStyle = "rgba(147,197,253,.12)";
  ctx.fillRect(AR.x, AR.y, AR.w, AR.h);
  ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 2;
  ctx.strokeRect(AR.x, AR.y, AR.w, AR.h);
  // 등전위선들
  for (let v = -8; v <= 8; v += state.step) {
    if (Math.abs(v) < 1e-9) continue;
    const pts = traceEquipotential(v, state.charges, [0.02, 0.98], [0.02, 0.98], state.step * 0.06);
    ctx.fillStyle = "rgba(30,41,59,.8)";
    pts.forEach(p => { ctx.beginPath(); ctx.arc(px(p[0]), py(p[1]), 1.6, 0, Math.PI * 2); ctx.fill(); });
    glowText(v + " kV", px(0.02), py(0.02 + (v + 8) / 16 * 0.02), { font: "9px 'Malgun Gothic'", color: "#64748b" });
  }
  // 전기력선 (수직 관계 표시)
  ctx.strokeStyle = "rgba(124,58,237,.55)"; ctx.lineWidth = 1.2;
  state.charges.forEach(c2 => {
    for (let a = 0; a < 12; a++) {
      const ang = a / 12 * Math.PI * 2;
      const line = traceFieldLine(c2.x + Math.cos(ang) * 0.03, c2.y + Math.sin(ang) * 0.03, state.charges, 260, 0.012);
      ctx.beginPath();
      let started = false;
      line.forEach(p => {
        if (p[0] < -0.05 || p[0] > 1.05 || p[1] < -0.05 || p[1] > 1.05) return;
        started ? ctx.lineTo(px(p[0]), py(p[1])) : ctx.moveTo(px(p[0]), py(p[1]));
        started = true;
      });
      ctx.stroke();
    }
  });
  // 전하
  state.charges.forEach(c2 => {
    ctx.fillStyle = c2.q > 0 ? "#dc2626" : "#2563eb";
    ctx.beginPath(); ctx.arc(px(c2.x), py(c2.y), 16, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#1e293b"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(px(c2.x), py(c2.y), 16, 0, Math.PI * 2); ctx.stroke();
    glowText(c2.q > 0 ? "+" : "−", px(c2.x), py(c2.y) + 5, { font: "bold 15px 'Malgun Gothic'", color: "#fff", align: "center" });
    glowText(c2.label, px(c2.x), py(c2.y) + 32, { font: "bold 10.5px 'Malgun Gothic'", color: "#1e293b", align: "center" });
  });
  // 탐침
  const P2 = state.probe;
  ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(px(P2.x) - 8, py(P2.y)); ctx.lineTo(px(P2.x) + 8, py(P2.y)); ctx.moveTo(px(P2.x), py(P2.y) - 8); ctx.lineTo(px(P2.x), py(P2.y) + 8); ctx.stroke();
  const V = potential(P2.x, P2.y, state.charges);
  const E = fieldVec(P2.x, P2.y, state.charges);
  const Em = Math.hypot(E.x, E.y);
  glowText(`탐침: V = ${V.toFixed(2)} kV · |E| ∝ ${Em.toFixed(2)}`, px(P2.x) + 14, py(P2.y) - 10, { font: "bold 11px 'Malgun Gothic'", color: "#b45309" });
  // E 화살표 (탐침)
  if (Em > 0.01) {
    const len = 34;
    ctx.strokeStyle = "#7c3aed"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(px(P2.x), py(P2.y)); ctx.lineTo(px(P2.x) + E.x / Em * len, py(P2.y) - E.y / Em * len); ctx.stroke();
    glowText("E", px(P2.x) + E.x / Em * len + 8, py(P2.y) - E.y / Em * len, { font: "bold 12px 'Malgun Gothic'", color: "#7c3aed" });
  }
  // 우측 설명 패널
  const rx = 590;
  glowText("전기장 ⟂ 등전위선 — 화살표와 점선의 관계", rx, 80, { font: "bold 13px 'Malgun Gothic'", color: "#1e293b" });
  const notes = [
    "점선(점): 등전위선 — 같은 전위",
    "보라선: 전기력선 — 수직으로 만남",
    "전하 → 등전위선: 방사형 원",
    "쌍극자: 뒤틀린 대칭 곡선",
    "등전위선 촘촘 = 전기장 강함",
    "전기력선 방향으로 전위가 낮아짐",
    "시험기로 등전위선: 전위차 0인 선",
  ];
  notes.forEach((n, i) => glowText(n, rx, 104 + i * 38, { font: "12px 'Malgun Gothic'", color: "#475569" }));
  const info = potentialDiff(P2.x, P2.y, state.charges[0].x, state.charges[0].y, state.charges);
  glowText(`탐침 ↔ 첫 전하 전위차: ΔV = ${info.toFixed(2)} kV`, rx, 416, { font: "bold 12px 'Malgun Gothic'", color: "#b45309" });
  glowText("탐침을 등전위선 위로 이동 — ΔV가 같게 유지됨", rx, 440, { font: "11px 'Malgun Gothic'", color: "#166534" });
}

function presetName() {
  return { dipole: "쌍극자 (+ −)", like: "같은 부호 (+ +)", single: "점전하 (+)", plates: "평행판 모사 (+ + / − −)" }[state.preset];
}

function bandColor(f) {
  const r = Math.round(37 + f * (220 - 37));
  const b = Math.round(235 - f * (235 - 80));
  return `rgb(${r},120,${b})`;
}

/* ---------- 상호작용 ---------- */
function initInteractions() {
  canvas.addEventListener("mousedown", ev => {
    const r = canvas.getBoundingClientRect();
    const pxx = (ev.clientX - r.left) * (CW / r.width), pyy = (ev.clientY - r.top) * (CH / r.height);
    if (pxx >= AR.x && pxx <= AR.x + AR.w && pyy >= AR.y && pyy <= AR.y + AR.h) {
      state.probe = { x: toNx(pxx), y: toNy(pyy) };
      state.drag = true;
    }
  });
  canvas.addEventListener("mousemove", ev => {
    if (!state.drag) return;
    const r = canvas.getBoundingClientRect();
    const pxx = (ev.clientX - r.left) * (CW / r.width), pyy = (ev.clientY - r.top) * (CH / r.height);
    state.probe = { x: Math.max(0, Math.min(1, toNx(pxx))), y: Math.max(0, Math.min(1, toNy(pyy))) };
  });
  window.addEventListener("mouseup", () => { state.drag = false; });
}

/* ---------- 초기화 ---------- */
function init() {
  const box = $("#preset-btns");
  const names = { dipole: "쌍극자", like: "+ +", single: "점전하", plates: "평행판 모사" };
  box.innerHTML = Object.keys(PRESETS).map(k => `<button class="btn small ${k === state.preset ? "" : "ghost"}" data-p="${k}">${names[k]}</button>`).join("");
  box.querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
    state.preset = b.dataset.p;
    state.charges = PRESETS[b.dataset.p];
    box.querySelectorAll("button").forEach(x => x.classList.toggle("ghost", x !== b));
  }));
  $("#step-slider").addEventListener("input", ev => {
    state.step = parseFloat(ev.target.value);
    $("#step-out").textContent = state.step + " kV";
  });
  initInteractions();
  if (canvas) requestAnimationFrame(loop);
}
let lastT = 0;
function loop(t) {
  lastT = t;
  draw();
  requestAnimationFrame(loop);
}
if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { state, draw, potential, fieldVec, potentialDiff, traceEquipotential, traceFieldLine, PRESETS };
}
