/* 프랑크-헤르츠 실험실 — 네온 원자 충돌 시각화 + 전류 곡선 + 에너지 준위 */
"use strict";

const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);

if (typeof require !== "undefined" && typeof currentModel === "undefined") {
  Object.assign(globalThis, require("./frank.js"));
}

const state = {
  V: 8, dV: 16.6,
  sweepTo: null,
  atoms: [],               // 네온 원자 시각화 {x, y, excited, ionized, flashT}
  electrons: [],           // 날아가는 전자 {x, y, vx, E, collided}
  photons: [],             // 방출 광자 {x, y, life, color}
  time: 0,
};

/* 네온 원자 초기 배치 (관 안에 5개) */
function buildAtoms() {
  state.atoms = [];
  const xs = [200, 330, 460, 590, 720];
  xs.forEach((x, i) => {
    state.atoms.push({ x, y: 260 + (i % 2 === 0 ? -30 : 30), excited: false, ionized: false, flashT: 0 });
  });
}
buildAtoms();

function updateLive() {
  const el = $("#live-out");
  const I = currentModel(state.V, state.dV);
  const valleys = valleyPositions(state.dV);
  const ctype = collisionType(state.V);
  const elV = state.V;
  el.innerHTML = `가속 전압 V = <b>${state.V.toFixed(1)} V</b> → 전자 에너지 <b>${state.V.toFixed(1)} eV</b> · 전류 = <b>${(I * 100).toFixed(1)}%</b><br>
    ${ctype === "ionization"
      ? `<span class="badge-on red">⚡ 전리! 외각 전자 튀어나감 (E ≥ 21.6 eV)</span>`
      : ctype === "excitation"
      ? `<span class="badge-on blue">⚡ 들뜸! 외각 전자 점프 (E ≥ 16.6 eV) — 주황빛 585 nm 방출!</span>`
      : `<span class="badge-on gray">탄성 충돌 — 에너지 양도 없음 (E < 16.6 eV)</span>`}<br>
    네온 준위: 들뜬 <b>16.6 eV</b> · 전리 <b>21.6 eV</b> · 방출 주황빛 <b>585 nm</b><br>
    골 위치: ${valleys.slice(0, 4).join(" V · ")} V …<br>
    <span class="hint">골 간격 = 들뜬 에너지 16.6 eV — 원자 에너지는 연속이 아닌 준위!</span>`;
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
  const ctype = collisionType(state.V);
  const I = currentModel(state.V, state.dV);
  glowText(`프랑크-헤르츠 (네온) — V ${state.V.toFixed(1)} V · 전자 ${state.V.toFixed(1)} eV · ${ctype === "ionization" ? "전리!" : ctype === "excitation" ? "들뜸!" : "탄성 충돌"}`, 24, 40,
    { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  drawTube();
  drawCurve();
}

/* 관 + 네온 원자 + 전자 시각화 */
function drawTube() {
  const ctype = collisionType(state.V);
  // 진공관
  ctx.fillStyle = "rgba(226,232,240,.25)";
  ctx.beginPath(); ctx.ellipse(450, 280, 360, 150, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(450, 280, 360, 150, 0, 0, Math.PI * 2); ctx.stroke();
  glowText("네온 증기 관", 130, 155, { font: "11px 'Malgun Gothic'", color: "#64748b" });
  // 음극 (왼쪽)
  ctx.fillStyle = "#dc2626";
  ctx.fillRect(105, 255, 14, 50);
  glowText("음극 (−)", 112, 320, { font: "bold 11px 'Malgun Gothic'", color: "#b91c1c", align: "center" });
  glowText(`${state.V} V`, 112, 336, { font: "bold 10.5px 'Malgun Gothic'", color: "#b91c1c", align: "center" });
  // 양극 (오른쪽)
  ctx.fillStyle = "#334155";
  ctx.fillRect(780, 255, 14, 50);
  glowText("양극 (+)", 787, 320, { font: "bold 11px 'Malgun Gothic'", color: "#334155", align: "center" });
  // 전자 날아가는 애니메이션
  state.electrons.forEach(e2 => {
    ctx.fillStyle = "#16a34a";
    ctx.beginPath(); ctx.arc(e2.x, e2.y, 4, 0, Math.PI * 2); ctx.fill();
    glowText(`${e2.E.toFixed(0)} eV`, e2.x, e2.y - 10, { font: "9px 'Malgun Gothic'", color: "#166534", align: "center" });
  });
  // 네온 원자들
  state.atoms.forEach(a2 => {
    drawNeonAtom(a2.x, a2.y, a2.excited, a2.ionized, a2.flashT);
  });
  // 광자 방출
  state.photons.forEach(p => {
    ctx.fillStyle = `rgba(255,108,0,${p.life * 0.8})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, 8, 0, Math.PI * 2); ctx.fill();
    glowText("585 nm", p.x, p.y - 14, { font: "bold 9.5px 'Malgun Gothic'", color: "#ff6c00", align: "center" });
  });
  state.photons.forEach(p => { p.x += 2; p.y -= 1.5; p.life -= 0.015; });
  state.photons = state.photons.filter(p => p.life > 0);
}

/* 네온 원자 그리기: 핵 + 껍질 전자 (2·8) + 들뜬/전리 상태 */
function drawNeonAtom(x, y, excited, ionized, flashT) {
  const r = 22;
  // 방출 플래시
  if (flashT > 0) {
    ctx.fillStyle = `rgba(255,108,0,${flashT * 0.4})`;
    ctx.beginPath(); ctx.arc(x, y, r + 14, 0, Math.PI * 2); ctx.fill();
  }
  // 원자 본체 (기저 = 파랑, 들뜸 = 주황, 전리 = 빨강)
  ctx.fillStyle = ionized ? "#dc2626" : excited ? "#f97316" : "#3b82f6";
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = ionized ? "#7f1d1d" : excited ? "#c2410c" : "#1d4ed8"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  // 핵 라벨
  glowText("Ne", x, y + 4, { font: "bold 11px 'Malgun Gothic'", color: "#fff", align: "center" });
  // 껍질 1 (2개)
  ctx.fillStyle = ionized ? "#fca5a5" : "#93c5fd";
  ctx.beginPath(); ctx.arc(x - 8, y - 8, 3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 8, y + 8, 3, 0, Math.PI * 2); ctx.fill();
  // 껍질 2 (외각 8개 — 전리/들뜸에 따라 표시)
  const nOuter = ionized ? 7 : 8;   // 전리되면 1개 빠짐
  ctx.fillStyle = excited ? "#fdba74" : "#60a5fa";
  for (let i = 0; i < nOuter; i++) {
    const ang = i / nOuter * Math.PI * 2 + state.time * 0.8;
    const ex = x + Math.cos(ang) * 15, ey = y + Math.sin(ang) * 15;
    ctx.beginPath(); ctx.arc(ex, ey, 2.5, 0, Math.PI * 2); ctx.fill();
  }
  // 전리된 전자 (날아가는 파란 점)
  if (ionized) {
    ctx.fillStyle = "#93c5fd";
    ctx.beginPath(); ctx.arc(x + 30, y - 30, 3.5, 0, Math.PI * 2); ctx.fill();
    glowText("e⁻ 튀어나감", x + 34, y - 36, { font: "bold 9.5px 'Malgun Gothic'", color: "#60a5fa" });
  }
  // 들뜸 표시
  if (excited) glowText("e⁻ 점프!", x, y + 34, { font: "bold 9.5px 'Malgun Gothic'", color: "#c2410c", align: "center" });
}

/* 전류 곡선 */
function drawCurve() {
  const x0 = 560, y0 = 90, w2 = 360, h2 = 340;
  glowText("전류 I vs 가속 전압 V — 네온 들뜬 에너지 골", x0, y0 - 14, { font: "bold 12.5px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1;
  ctx.strokeRect(x0, y0, w2, h2);
  const Vmax = 90, Imax = currentModel(Vmax, state.dV) * 1.15;
  const xToPx = V => x0 + V / Vmax * w2;
  const yToPx = I2 => y0 + h2 - I2 / Imax * h2;
  [0, 20, 40, 60, 80].forEach(V => {
    const xx = xToPx(V);
    ctx.strokeStyle = "rgba(100,116,139,.15)";
    ctx.beginPath(); ctx.moveTo(xx, y0); ctx.lineTo(xx, y0 + h2); ctx.stroke();
    glowText(V + "V", xx, y0 + h2 + 16, { font: "10px 'Malgun Gothic'", color: "#64748b", align: "center" });
  });
  glowText("가속 전압 V (V)", x0 + w2 / 2, y0 + h2 + 34, { font: "bold 11px 'Malgun Gothic'", color: "#475569", align: "center" });
  glowText("전류 I", x0 - 6, y0 - 4, { font: "bold 11px 'Malgun Gothic'", color: "#475569", align: "right" });
  // 곡선
  ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 2.5;
  ctx.beginPath();
  curveSamples(state.dV, Vmax).forEach((p, i) => {
    const xx = xToPx(p.V), yy = yToPx(p.I);
    i === 0 ? ctx.moveTo(xx, yy) : ctx.lineTo(xx, yy);
  });
  ctx.stroke();
  // 골 마커
  const valleys = valleyPositions(state.dV);
  valleys.slice(0, 5).forEach(v => {
    ctx.strokeStyle = "rgba(220,38,38,.5)"; ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(xToPx(v), y0); ctx.lineTo(xToPx(v), y0 + h2); ctx.stroke();
    ctx.setLineDash([]);
    glowText(v + "V", xToPx(v) - 4, y0 + h2 + 16, { font: "bold 9.5px 'Malgun Gothic'", color: "#dc2626", align: "center" });
  });
  // 들뜬/전리 경계선
  ctx.strokeStyle = "rgba(249,115,22,.6)"; ctx.lineWidth = 1.2;
  ctx.setLineDash([3, 3]);
  const excX = xToPx(16.6), ionX = xToPx(21.6);
  ctx.beginPath(); ctx.moveTo(excX, y0); ctx.lineTo(excX, y0 + h2); ctx.stroke();
  ctx.strokeStyle = "rgba(220,38,38,.5)";
  ctx.beginPath(); ctx.moveTo(ionX, y0); ctx.lineTo(ionX, y0 + h2); ctx.stroke();
  ctx.setLineDash([]);
  glowText("들뜸 16.6", excX + 4, y0 + 28, { font: "bold 9.5px 'Malgun Gothic'", color: "#ea580c" });
  glowText("전리 21.6", ionX + 4, y0 + 42, { font: "bold 9.5px 'Malgun Gothic'", color: "#dc2626" });
  // 현재 점
  const I = currentModel(state.V, state.dV);
  ctx.fillStyle = "#dc2626";
  ctx.beginPath(); ctx.arc(xToPx(state.V), yToPx(I), 6, 0, Math.PI * 2); ctx.fill();
  // 우측: 네온 에너지 준위
  const rx = 680;
  glowText("네온 에너지 준위", rx, 90, { font: "bold 13px 'Malgun Gothic'", color: "#1e293b" });
  const lvX = rx + 70;
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(lvX, 420); ctx.lineTo(lvX + 130, 420); ctx.stroke();
  glowText("기저 (0 eV)", lvX + 140, 424, { font: "bold 11px 'Malgun Gothic'", color: "#334155" });
  const e1Y = 420 - 16.6 / 30 * 300;
  ctx.strokeStyle = "#ea580c"; ctx.lineWidth = 3;
  ctx.setLineDash([6, 3]);
  ctx.beginPath(); ctx.moveTo(lvX, e1Y); ctx.lineTo(lvX + 130, e1Y); ctx.stroke();
  ctx.setLineDash([]);
  glowText("들뜬 (16.6 eV)", lvX + 140, e1Y + 4, { font: "bold 11px 'Malgun Gothic'", color: "#ea580c" });
  const e2Y = 420 - 21.6 / 30 * 300;
  ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 3;
  ctx.setLineDash([6, 3]);
  ctx.beginPath(); ctx.moveTo(lvX, e2Y); ctx.lineTo(lvX + 130, e2Y); ctx.stroke();
  ctx.setLineDash([]);
  glowText("전리 (21.6 eV)", lvX + 140, e2Y + 4, { font: "bold 11px 'Malgun Gothic'", color: "#dc2626" });
  ctx.strokeStyle = "#ff6c00"; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(lvX + 65, e1Y); ctx.lineTo(lvX + 65, 420); ctx.stroke();
  ctx.fillStyle = "#ff6c00";
  ctx.beginPath(); ctx.arc(lvX + 65, 420, 4, 0, Math.PI * 2); ctx.fill();
  glowText("585 nm", lvX + 72, (e1Y + 420) / 2, { font: "bold 11px 'Malgun Gothic'", color: "#ff6c00" });
  glowText("주황빛!", lvX + 72, (e1Y + 420) / 2 + 18, { font: "bold 10px 'Malgun Gothic'", color: "#ea580c" });
}

/* ---------- 전자 애니메이션 스텝 ---------- */
function simStep(dt) {
  state.time += dt;
  // 전자 방출 (음극에서)
  if (state.electrons.length < 3 && Math.random() < 0.1) {
    state.electrons.push({ x: 120, y: 280, vx: 3 + state.V * 0.15, E: state.V, collided: false });
  }
  state.electrons.forEach(e2 => {
    e2.x += e2.vx * dt;
    // 네온 원자와 충돌 판정
    state.atoms.forEach(a2 => {
      if (e2.collided) return;
      const dist = Math.hypot(e2.x - a2.x, e2.y - a2.y);
      if (dist < 30 && !e2.collided) {
        e2.collided = true;
        const type = collisionType(e2.E);
        if (type === "excitation" || type === "ionization") {
          a2.excited = type === "excitation";
          a2.ionized = type === "ionization";
          a2.flashT = 1;
          state.photons.push({ x: a2.x, y: a2.y - 10, life: 1 });
          e2.vx *= 0.3;                       // 에너지 잃어 느려짐
        }
      }
    });
  });
  state.electrons = state.electrons.filter(e2 => e2.x < 800 && e2.collided === false || e2.x < 700);
  // 원자 플래시 감쇠
  state.atoms.forEach(a2 => { if (a2.flashT > 0) a2.flashT -= 0.02; });
  // 원자 리셋 (3초 후)
  state.atoms.forEach(a2 => {
    if (a2.flashT <= 0 && (a2.excited || a2.ionized) && Math.random() < 0.01) {
      a2.excited = false; a2.ionized = false;
    }
  });
}

/* ---------- 루프 ---------- */
let lastT = 0;
function loop(t) {
  const dt = Math.min(0.04, (t - lastT) / 1000 || 0.016);
  lastT = t;
  simStep(dt);
  draw();
  requestAnimationFrame(loop);
}
function init() {
  $("#v-slider").addEventListener("input", ev => { state.V = parseFloat(ev.target.value); $("#v-out").textContent = state.V.toFixed(1) + " V"; updateLive(); });
  $("#sweep-btn").addEventListener("click", () => { sweepV = 1; });
  $("#reset-btn").addEventListener("click", () => { sweepV = null; state.V = 8; $("#v-slider").value = 8; $("#v-out").textContent = "8.0 V"; buildAtoms(); updateLive(); });
  updateLive();
  if (canvas) requestAnimationFrame(loop);
}
let sweepV = null;
function loopSweep() {
  const dt = 0.016;
  state.time += dt;
  simStep(dt);
  if (sweepV !== null) {
    sweepV += dt * 8;
    if (sweepV > 90) sweepV = 90;
    state.V = +sweepV.toFixed(1);
    $("#v-slider").value = state.V;
    $("#v-out").textContent = state.V.toFixed(1) + " V";
    updateLive();
  }
  draw();
  requestAnimationFrame(loop);
}
if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = { state, updateLive, draw, currentModel, valleyPositions, collisionType, buildAtoms };
}
