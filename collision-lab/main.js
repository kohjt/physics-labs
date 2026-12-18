/* ============================================================
 * 충돌 실험실 — 메인 앱
 * 에어트랙 위 두 글라이더 1차원 충돌 애니메이션 + 전후 운동량·KE 바 + 충격량
 * 물리: collision.js — 운동량 보존(e 무관), KE 손실 = (1−e²)·μ·v_rel²/2
 * ============================================================ */

"use strict";

const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);

/* 노드(테스트) 환경에서 collision.js 로드 */
if (typeof require !== "undefined" && typeof collide1D === "undefined") {
  Object.assign(globalThis, require("./collision.js"));
}

const state = {
  m1: 2, v1: 3, m2: 2, v2: 0, e: 1,
  gliders: null,            // [{x, v, m, id}]
  phase: "ready",           // ready | moving | done
  before: null, after: null,
  time: 0,
};

function resetSim() {
  state.gliders = [
    { id: 1, m: state.m1, x: 2.5, v: state.v1 },
    { id: 2, m: state.m2, x: 9.5, v: state.v2 },
  ];   // 단위: m (1 m = 70 px)
  state.phase = "ready";
  state.before = { p: totalP(state.m1, state.v1, state.m2, state.v2), ke: totalKE(state.m1, state.v1, state.m2, state.v2) };
  state.after = null;
  updateLive();
}

function runCollision() {
  resetSim();
  state.phase = "moving";
}

function updateLive() {
  const el = $("#live-out");
  if (state.phase !== "done") {
    const b = state.before || { p: totalP(state.m1, state.v1, state.m2, state.v2), ke: totalKE(state.m1, state.v1, state.m2, state.v2) };
    el.innerHTML = `<span class="badge-on gray">충돌 전</span> <div class="data-card blue"><div class="dc-label">총 운동량 p</div><div class="dc-value">${b.p.toFixed(2)}</div><div class="dc-unit">kg·m/s</div></div><div class="data-card orange"><div class="dc-label">총 KE</div><div class="dc-value">${b.ke.toFixed(2)}</div><div class="dc-unit">J</div></div><br><span class="hint">[충돌 실행]을 누르세요</span>`;
    return;
  }
  const a = state.after;
  if (!a || a.p0 === undefined) {
    el.innerHTML = "측정 오류 — 다시 실행하세요.";
    return;
  }
  el.innerHTML = `<span class="badge-on green">충돌 후 — 운동량 보존 ✔</span><br>
    <div class="data-card blue"><div class="dc-label">p 충돌 전</div><div class="dc-value">${a.p0.toFixed(2)}</div><div class="dc-unit">kg·m/s</div></div>
    <div class="data-card blue"><div class="dc-label">p 충돌 후</div><div class="dc-value">${a.p1.toFixed(2)}</div><div class="dc-unit">kg·m/s</div></div><br>
    <div class="data-card orange"><div class="dc-label">KE 충돌 전</div><div class="dc-value">${a.ke0.toFixed(2)}</div><div class="dc-unit">J</div></div>
    <div class="data-card orange"><div class="dc-label">KE 충돌 후</div><div class="dc-value">${a.ke1.toFixed(2)}</div><div class="dc-unit">J</div></div>
    ${a.keLoss > 0.001 ? `<div class="data-card red"><div class="dc-label">KE 손실</div><div class="dc-value">${a.keLoss.toFixed(2)}</div><div class="dc-unit">J</div></div>` : ""}<br>
    충격량: J₁ = <b>${a.J1.toFixed(2)}</b> kg·m/s · J₂ = <b>${(-a.J1).toFixed(2)}</b> kg·m/s <span class="hint">(작용·반작용)</span><br>
    <span class="hint">e를 바꿔도 운동량은 항상 보존 — KE만 손실됩니다.</span>`;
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

const TRACK_Y = 250;
const pxPerM = 70;

function draw() {
  if (!ctx) return;
  ctx.fillStyle = "#f5f2ea"; ctx.fillRect(0, 0, CW, CH);
  ctx.strokeStyle = "#b0a684"; ctx.lineWidth = 4; ctx.strokeRect(4, 4, CW - 8, CH - 8);
  glowText(`에어트랙 1차원 충돌 — m₁ ${state.m1} kg · v₁ ${state.v1} m/s / m₂ ${state.m2} kg · v₂ ${state.v2} m/s · e ${state.e}`, 24, 40,
    { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  // 트랙
  ctx.fillStyle = "#52525b";
  ctx.fillRect(30, TRACK_Y + 30, 900, 12);
  for (let i = 0; i < 900; i += 60) { ctx.fillStyle = "rgba(255,255,255,.25)"; ctx.fillRect(30 + i, TRACK_Y + 34, 30, 4); }
  glowText("에어트랙 (마찰 없음)", 850, TRACK_Y + 64, { font: "11px 'Malgun Gothic'", color: "#64748b", align: "right" });
  // 글라이더
  (state.gliders || [{ id: 1, m: state.m1, x: 2.5, v: state.v1 }, { id: 2, m: state.m2, x: 9.5, v: state.v2 }]).forEach(g => {
    const px = 30 + g.x * pxPerM;
    const w = 30 + g.m * 10;
    ctx.fillStyle = g.id === 1 ? "#dc2626" : "#2563eb";
    ctx.fillRect(px - w / 2, TRACK_Y - 46 + 30 - 14, w, 60);
    ctx.strokeStyle = "#1e293b"; ctx.lineWidth = 2;
    ctx.strokeRect(px - w / 2, TRACK_Y - 16, w, 60);
    glowText(`${g.m.toFixed(1)}kg`, px, TRACK_Y + 16, { font: "bold 11px 'Malgun Gothic'", color: "#1e293b", align: "center" });
    glowText(`v ${g.v.toFixed(1)}`, px, TRACK_Y - 28, { font: "bold 11.5px 'Malgun Gothic'", color: g.id === 1 ? "#b91c1c" : "#1d4ed8", align: "center" });
    // 속도 화살표
    if (Math.abs(g.v) > 0.05) {
      const dir = Math.sign(g.v), len = Math.abs(g.v) * 26;
      ctx.strokeStyle = g.id === 1 ? "#ef4444" : "#3b82f6"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(px, TRACK_Y - 60); ctx.lineTo(px + dir * len, TRACK_Y - 60); ctx.stroke();
      ctx.fillStyle = dir > 0 ? "#ef4444" : "#3b82f6";
      ctx.beginPath(); ctx.moveTo(px + dir * (len + 10), TRACK_Y - 60); ctx.lineTo(px + dir * len, TRACK_Y - 67); ctx.lineTo(px + dir * len, TRACK_Y - 53); ctx.closePath(); ctx.fill();
    }
  });
  // 충돌 후 p·KE 실시간 계산 (draw에 표시하되 state.after는 건드리지 않음)
  if (state.gliders) {
    const pNow = totalP(state.gliders[0].m, state.gliders[0].v, state.gliders[1].m, state.gliders[1].v);
    const keNow = totalKE(state.gliders[0].m, state.gliders[0].v, state.gliders[1].m, state.gliders[1].v);
    state.after = state.after || { p0: state.before.p, ke0: state.before.ke, p1: pNow, ke1: keNow, keLoss: 0, J1: 0, live: true };
    state.after.p1Live = pNow;
    state.after.ke1Live = keNow;
  }
  // 충돌 전후 운동량 바
  const gx = 560, gy = 100, gw = 360, gh = 300;
  glowText("운동량·운동에너지 비교 (충돌 전 → 후)", gx, gy - 12, { font: "bold 12.5px 'Malgun Gothic'", color: "#1e293b" });
  const p0 = state.before ? state.before.p : totalP(state.m1, state.v1, state.m2, state.v2);
  const ke0 = state.before ? state.before.ke : totalKE(state.m1, state.v1, state.m2, state.v2);
  const rows = [];
  if (state.after && state.after.p0 !== undefined) {
    rows.push({ label: "p 충돌 전", v: Math.abs(state.after.p0), color: "#94a3b8" });
    rows.push({ label: "p 충돌 후", v: Math.abs(state.after.p1), color: "#16a34a" });
    rows.push({ label: "KE 충돌 전", v: state.after.ke0, color: "#fbbf24" });
    rows.push({ label: "KE 충돌 후", v: state.after.ke1, color: "#f59e0b" });
  } else {
    rows.push({ label: "p 충돌 전", v: Math.abs(p0), color: "#94a3b8" });
    rows.push({ label: "KE 충돌 전", v: ke0, color: "#fbbf24" });
  }
  const maxV = Math.max(...rows.map(r => r.v), 1) * 1.1;
  rows.forEach((r, i) => {
    const yy = gy + 24 + i * 56;
    glowText(r.label, gx + 10, yy + 14, { font: "bold 11.5px 'Malgun Gothic'", color: "#1e293b" });
    ctx.fillStyle = "#e7e5e4";
    ctx.fillRect(gx + 10, yy + 22, gw - 20, 22);
    const bw = r.v / maxV * (gw - 20);
    if (bw > 2) { ctx.fillStyle = r.color; ctx.fillRect(gx + 10, yy + 22, bw, 22); }
    glowText(r.v.toFixed(2), gx + 18 + Math.max(bw, 30), yy + 37, { font: "bold 11px 'Malgun Gothic'", color: "#1e293b" });
  });
  glowText("p의 막대가 전후로 같으면 운동량 보존 ✔", gx + gw / 2, gy + gh - 6, { font: "11px 'Malgun Gothic'", color: "#166534", align: "center" });
}

/* ---------- 스텝 ---------- */
function simStep(dt) {
  if (state.phase !== "moving") return;
  const gs = state.gliders;
  gs.forEach(g => { g.x += g.v * dt; });
  const w1 = 30 + gs[0].m * 10, w2 = 30 + gs[1].m * 10;
  const gap = (gs[1].x - gs[0].x) - (w1 + w2) / (2 * pxPerM);
  if (gap <= 0 && (gs[0].v - gs[1].v) > 0) {
    const r = collide1D(gs[0].m, gs[0].v, gs[1].m, gs[1].v, state.e);
    gs[0].v = r.v1p; gs[1].v = r.v2p;
    state.after = {
      p0: state.before.p, ke0: state.before.ke,
      p1: totalP(gs[0].m, gs[0].v, gs[1].m, gs[1].v),
      ke1: totalKE(gs[0].m, gs[0].v, gs[1].m, gs[1].v),
      keLoss: keLoss(gs[0].m, state.v1, gs[1].m, state.v2, state.e),
      J1: impulse1(gs[0].m, state.v1, gs[1].m, state.v2, state.e),
    };
    state.phase = "done";
    updateLive();
  }
  // 벽 반사 — 충돌 후에도 계속 움직이며 화면 안에 유지
  if (Math.abs(gs[0].x - 5) > 12.5 || Math.abs(gs[1].x - 5) > 12.5) {
    gs.forEach(g => { g.v = -g.v; g.x = Math.max(0.3, Math.min(9.7, g.x)); });
  }
  if (state.phase === "done" && !state.after) state.after = {
    p0: state.before.p, ke0: state.before.ke,
    p1: totalP(gs[0].m, gs[0].v, gs[1].m, gs[1].v),
    ke1: totalKE(gs[0].m, gs[0].v, gs[1].m, gs[1].v),
    keLoss: 0, J1: 0,
  };
}

/* ---------- 루프 ---------- */
let lastT = 0;
function loop(t) {
  const dt = Math.min(0.04, (t - lastT) / 1000 || 0.016);
  lastT = t;
  state.time += dt;
  simStep(dt);
  draw();
  requestAnimationFrame(loop);
}

/* ---------- 초기화 ---------- */
function init() {
  $("#run-btn").addEventListener("click", runCollision);
  $("#reset-btn").addEventListener("click", resetSim);
  ["m1", "v1", "m2", "v2", "e"].forEach(k => {
    $("#" + k + "-slider").addEventListener("input", ev => {
      const v = parseFloat(ev.target.value);
      state[k] = k === "e" ? v : k.startsWith("m") ? v : v;
      $("#" + k + "-out").textContent = k === "e" ? v.toFixed(1) : (k.startsWith("m") ? v.toFixed(1) + " kg" : v.toFixed(1) + " m/s");
      resetSim();
    });
  });
  resetSim();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { state, runCollision, resetSim, updateLive, draw, simStep, collide1D, totalP, totalKE, keLoss, impulse1, restitution };
}
