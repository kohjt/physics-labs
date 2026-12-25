/* 자기 히스테리시스 실험실 — B-H 곡선·보자력 (일반물리학실험Ⅱ #23) */
"use strict";
const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);

/* ---------- 물리 ---------- */
const MU0 = 4 * Math.PI * 1e-7;
/* 히스테리시스 모델: B(H) = Bs·tanh((H ± Hc)/H0) — 잔류자기·보자력 포함 */
function hystB(H, Bs, Hc, H0) {
  // 상승/하강 분기: 이력 현상을 만드는 간단한 모델
  const up = Bs * Math.tanh((H + Hc) / H0);
  const down = Bs * Math.tanh((H - Hc) / H0);
  return { up, down };
}
/* 잔류자기 B_R = B(H=0) */
function remanence(Bs, Hc, H0) { return Bs * Math.tanh(Hc / H0); }
/* 보자력 H_C: B=0 이 되는 H (하강 곡선) */
function coercivity(Hc, H0) { return Hc - H0 * Math.atanh(0) ; }
/* 히스테리시스 손실(면적, 임의단위): 4·B_R·H_C 근사 */
function hystLoss(Br, Hc) { return 4 * Br * Hc; }
/* 투자율: μ = B/H */
function permeability(B, H) { return H !== 0 ? B / H : 0; }

const MATERIALS = [
  { id: "soft", name: "연철 (무른 자성체)", Bs: 1.5, Hc: 60, H0: 120, color: "#2563eb" },
  { id: "silicon", name: "규소강 (변압기 철심)", Bs: 1.8, Hc: 30, H0: 200, color: "#16a34a" },
  { id: "hard", name: "경질 자성체 (영구자석)", Bs: 1.2, Hc: 700, H0: 400, color: "#dc2626" },
];
if (typeof module !== "undefined" && module.exports) module.exports = { hystB, remanence, coercivity, hystLoss, permeability, MATERIALS, MU0 };

const state = { mat: MATERIALS[1], Hmax: 300, time: 0, phase: 0 };

function cur() {
  const Br = remanence(state.mat.Bs, state.mat.Hc, state.mat.H0);
  const Hc = state.mat.Hc;
  return { Br, Hc, loss: hystLoss(Br, Hc) };
}
function updateLive() {
  const c = cur();
  const soft = state.mat.Hc < 100;
  $("#hy-out").innerHTML = `<span class="badge-on ${soft ? "blue" : "red"}">${state.mat.name}</span><br>
    <div class="data-card blue"><div class="dc-label">잔류자기 B_R</div><div class="dc-value">${c.Br.toFixed(2)}</div><div class="dc-unit">T</div></div>
    <div class="data-card orange"><div class="dc-label">보자력 H_C</div><div class="dc-value">${c.Hc.toFixed(0)}</div><div class="dc-unit">A/m</div></div>
    <div class="data-card green"><div class="dc-label">손실(면적)</div><div class="dc-value">${(c.loss / 1000).toFixed(1)}</div><div class="dc-unit">kJ/m³</div></div><br>
    B_R = 자기장을 0으로 해도 남는 자기장 → <b>영구자석의 세기</b><br>
    H_C = 자기장을 0으로 만드는 역방향 자기장 → <b>자기장을 지우는 난이도</b><br>
    히스테리시스 손실 = B-H 곡선 내부 <b>면적</b> (한 사이클당 열로 손실)<br>
    <span class="hint">${soft ? "무른 자성체(규소강·연철): 좁은 곡선 → 손실 작음 → 변압기·모터 철심 (자화·소자 쉬움)" : "경질 자성체: 넓은 곡선 → 손실 크지만 한 번 자화하면 유지 → 영구자석·기억매체"}</span>`;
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
  glowText(`자기 히스테리시스 — ${state.mat.name}`, 24, 40, { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  // B-H 곡선
  const gx = 130, gy = 90, gw = 480, gh = 380;
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1; ctx.strokeRect(gx, gy, gw, gh);
  const hMax = Math.max(state.Hmax, state.mat.Hc * 2);
  const bMax = state.mat.Bs * 1.15;
  const X = H => gx + gw / 2 + H / hMax * gw / 2;
  const Y = B => gy + gh / 2 - B / bMax * gh / 2;
  // 축
  ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(gx, Y(0)); ctx.lineTo(gx + gw, Y(0)); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(X(0), gy); ctx.lineTo(X(0), gy + gh); ctx.stroke();
  glowText("H (A/m) →", gx + gw - 4, Y(0) - 8, { font: "bold 11px 'Malgun Gothic'", color: "#475569", align: "right" });
  glowText("B (T)", X(0) + 6, gy + 14, { font: "bold 11px 'Malgun Gothic'", color: "#475569" });
  // 곡선 (상승 + 하강)
  const { Bs, Hc, H0 } = state.mat;
  [["up", state.mat.color], ["down", state.mat.color]].forEach(([k, col]) => {
    ctx.strokeStyle = col; ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i <= 200; i++) {
      const H = -hMax + 2 * hMax * i / 200;
      const B = hystB(H, Bs, Hc, H0)[k];
      const px = X(H), py = Y(B);
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.stroke();
  });
  // 잔류자기·보자력 표시
  ctx.fillStyle = "#dc2626";
  ctx.beginPath(); ctx.arc(X(0), Y(c.Br), 5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(X(c.Hc), Y(0), 5, 0, Math.PI * 2); ctx.fill();
  glowText(`B_R = ${c.Br.toFixed(2)} T`, X(0) + 10, Y(c.Br) - 8, { font: "bold 11px 'Malgun Gothic'", color: "#b91c1c" });
  glowText(`H_C = ${c.Hc.toFixed(0)}`, X(c.Hc) + 8, Y(0) + 18, { font: "bold 11px 'Malgun Gothic'", color: "#b91c1c" });
  // 곡선 내부 음영 (손실 면적)
  ctx.fillStyle = "rgba(37,99,235,.08)";
  ctx.beginPath();
  for (let i = 0; i <= 100; i++) {
    const H = -hMax + 2 * hMax * i / 100;
    const px = X(H), py = Y(hystB(H, Bs, Hc, H0).up);
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  for (let i = 100; i >= 0; i--) {
    const H = -hMax + 2 * hMax * i / 100;
    ctx.lineTo(X(H), Y(hystB(H, Bs, Hc, H0).down));
  }
  ctx.closePath(); ctx.fill();
  // 우측: 재료 비교
  const rx = 650;
  glowText("재료별 곡선 비교", rx, 90, { font: "bold 12px 'Malgun Gothic'", color: "#1e293b" });
  MATERIALS.forEach((m, i) => {
    const y = 120 + i * 88;
    const sel = m.id === state.mat.id;
    ctx.strokeStyle = sel ? m.color : "rgba(148,163,184,.5)";
    ctx.lineWidth = sel ? 2.5 : 1.3;
    ctx.beginPath();
    for (let k = 0; k <= 80; k++) {
      const H = -600 + 1200 * k / 80;
      const B = hystB(H, m.Bs, m.Hc, m.H0).up;
      const px = rx + 8 + (H + 600) / 1200 * 250, py = y + 40 - B / 2 * 40;
      k === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.stroke();
    glowText(m.name.split(" ")[0], rx + 8, y + 58, { font: sel ? "bold 10.5px 'Malgun Gothic'" : "10px 'Malgun Gothic'", color: sel ? m.color : "#94a3b8" });
  });
  // 설명
  glowText("넓은 곡선 = 손실 큼(영구자석) · 좁은 곡선 = 손실 작음(철심)", rx, 400, { font: "11px 'Malgun Gothic'", color: "#475569" });
  glowText("면적 = 한 사이클당 열로 손실되는 에너지", rx, 422, { font: "11px 'Malgun Gothic'", color: "#475569" });
}
function loop() {
  state.time += 0.016;
  state.phase += 0.02;
  draw(); requestAnimationFrame(loop);
}
function init() {
  document.querySelectorAll("[data-m]").forEach(b => b.addEventListener("click", () => {
    state.mat = MATERIALS.find(m => m.id === b.dataset.m);
    document.querySelectorAll("[data-m]").forEach(x => x.classList.toggle("on", x === b));
    updateLive();
  }));
  $("#h-slider").addEventListener("input", ev => { state.Hmax = parseInt(ev.target.value, 10); $("#h-out").textContent = state.Hmax + " A/m"; });
  updateLive();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") { document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init(); }
if (typeof module !== "undefined" && module.exports) module.exports = { state, updateLive, draw, cur, hystB, remanence, hystLoss, MATERIALS };
