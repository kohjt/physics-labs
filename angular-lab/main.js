/* 회전관성·각운동량 실험실 — 두 모드: ① τ–I–α ② I₁ω₁ = I₂ω₂ (일반물리학) */
"use strict";
const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);
if (typeof require !== "undefined" && typeof diskInertia === "undefined") Object.assign(globalThis, require("./angular.js"));

const state = { mode: "torque", m: 2.0, r: 0.3, tau: 1.0, w1: 6.0, r1: 0.35, r2: 0.18, angle: 0, time: 0, omega: 0 };

function cur() {
  const I = diskInertia(state.m, state.r);
  const alpha = angularAccel(state.tau, I);
  const I1 = diskInertia(1.5, state.r1), I2 = diskInertia(1.5, state.r2);
  const w2 = omegaAfter(I1, state.w1, I2);
  return {
    I, alpha, I1, I2, w2,
    L1: angularMomentum(I1, state.w1), L2: angularMomentum(I2, w2),
    ke1: rotKE(I1, state.w1), ke2: rotKE(I2, w2),
    v: linearSpeed(state.omega, state.r),
  };
}

function updateLive() {
  const c = cur();
  const el = $("#ang-out");
  if (state.mode === "torque") {
    el.innerHTML = `<span class="badge-on blue">모드 ① 토크–회전관성</span><br>
      <div class="data-card blue"><div class="dc-label">회전관성 I</div><div class="dc-value">${c.I.toFixed(3)}</div><div class="dc-unit">kg·m²</div></div>
      <div class="data-card orange"><div class="dc-label">각가속도 α</div><div class="dc-value">${c.alpha.toFixed(2)}</div><div class="dc-unit">rad/s²</div></div>
      <div class="data-card green"><div class="dc-label">각속도 ω</div><div class="dc-value">${Math.abs(state.omega).toFixed(2)}</div><div class="dc-unit">rad/s</div></div><br>
      원판 I = ½mr² = ½·${state.m}·${state.r}² = <b>${c.I.toFixed(3)} kg·m²</b><br>
      α = τ/I = ${state.tau}/${c.I.toFixed(3)} = <b>${c.alpha.toFixed(2)} rad/s²</b><br>
      v = ωr = ${Math.abs(state.omega).toFixed(2)} × ${state.r} = ${c.v.toFixed(2)} m/s (테두리 선속도)<br>
      <span class="hint">τ–α 그래프의 기울기 = 회전관성 I. 질량을 축에서 멀리(반경↑) 분포시킬수록 I가 커져 같은 토크로도 각가속도가 작아진다.</span>`;
  } else {
    el.innerHTML = `<span class="badge-on green">모드 ② 각운동량 보존</span><br>
      <div class="data-card blue"><div class="dc-label">I₁ (팔 편)</div><div class="dc-value">${c.I1.toFixed(3)}</div><div class="dc-unit">kg·m²</div></div>
      <div class="data-card orange"><div class="dc-label">I₂ (팔 접음)</div><div class="dc-value">${c.I2.toFixed(3)}</div><div class="dc-unit">kg·m²</div></div>
      <div class="data-card green"><div class="dc-label">ω₂</div><div class="dc-value">${c.w2.toFixed(2)}</div><div class="dc-unit">rad/s</div></div><br>
      ℓ₁ = I₁ω₁ = ${c.I1.toFixed(3)} × ${state.w1} = <b>${c.L1.toFixed(3)} kg·m²/s</b><br>
      ω₂ = I₁ω₁/I₂ = <b>${c.w2.toFixed(2)} rad/s</b> (${(c.w2 / state.w1).toFixed(1)}배 빨라짐)<br>
      회전 KE: ½I₁ω₁² = ${c.ke1.toFixed(2)} J → ½I₂ω₂² = <b>${c.ke2.toFixed(2)} J</b> (팔을 당기며 한 일만큼 증가)<br>
      <span class="hint">외부 토크가 없으면 각운동량 Iω가 보존된다. I가 줄면 ω가 커진다 — 피겨 스케이터 회전·다이빙 감아돌기가 같은 원리. (각운동량은 보존되지만 회전 에너지는 증가 — 팔을 당기는 근육이 일을 함)</span>`;
  }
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
  glowText(state.mode === "torque" ? "회전관성·토크 — τ = Iα" : "각운동량 보존 — I₁ω₁ = I₂ω₂", 24, 40, { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  const cx = 300, cy = 300;
  if (state.mode === "torque") {
    // 원판 (회전)
    const R = 40 + state.r * 400;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(state.angle);
    ctx.fillStyle = "#94a3b8"; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#475569"; ctx.lineWidth = 2; ctx.stroke();
    // 회전 표시 (스포크)
    ctx.strokeStyle = "#334155"; ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(i * Math.PI / 2) * R, Math.sin(i * Math.PI / 2) * R); ctx.stroke();
    }
    ctx.restore();
    // 토크 화살표 (접선)
    ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, R + 18, -0.6, 0.6); ctx.stroke();
    glowText(`τ = ${state.tau} N·m`, cx + R + 50, cy - 20, { font: "bold 12px 'Malgun Gothic'", color: "#dc2626" });
    glowText(`ω = ${Math.abs(state.omega).toFixed(2)} rad/s`, cx, cy + R + 40, { font: "bold 12px 'Malgun Gothic'", color: "#1d4ed8", align: "center" });
    // τ–α 그래프 (우측): 현재 I 기울기 선 + 눈금
    const gx = 520, gy = 110, gw = 380, gh = 300;
    glowText("τ – α 그래프 (기울기 = I)", gx, gy - 14, { font: "bold 12px 'Malgun Gothic'", color: "#1e293b" });
    ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1; ctx.strokeRect(gx, gy, gw, gh);
    const aMax = 20, tMax = 10;
    ctx.strokeStyle = "#1d4ed8"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(gx, gy + gh);
    ctx.lineTo(gx + Math.min(1, tMax / (c.I * aMax)) * gw, gy + gh - Math.min(gh, (tMax / c.I) / aMax * gh));
    ctx.stroke();
    glowText(`I = ${c.I.toFixed(2)} kg·m²`, gx + gw - 8, gy + 22, { font: "bold 11px 'Malgun Gothic'", color: "#1d4ed8", align: "right" });
    glowText("α (rad/s²)", gx + gw / 2, gy + gh + 18, { font: "11px 'Malgun Gothic'", color: "#475569", align: "center" });
    glowText("τ", gx - 6, gy - 4, { font: "11px 'Malgun Gothic'", color: "#475569", align: "right" });
    glowText("질량을 축에서 멀리 → I↑ → 같은 τ에서 α↓ (기울기 가팔라짐)", gx + gw / 2, gy + gh + 38, { font: "10.5px 'Malgun Gothic'", color: "#64748b", align: "center" });
  } else {
    // 스케이터: 팔 편 vs 접음
    const armA = 40 + state.r1 * 450, armB = 40 + state.r2 * 450;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(state.angle);
    // 몸통
    ctx.fillStyle = "#334155"; ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill();
    // 팔 (I₁ 단계: 편 기준 표시)
    ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 7; ctx.globalAlpha = .45;
    ctx.beginPath(); ctx.moveTo(-armA, 0); ctx.lineTo(armA, 0); ctx.stroke();
    ctx.globalAlpha = 1;
    // 현재 팔
    ctx.strokeStyle = "#1d4ed8"; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-armB, 0); ctx.lineTo(armB, 0); ctx.stroke();
    ctx.fillStyle = "#dc2626";
    ctx.beginPath(); ctx.arc(-armB, 0, 7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(armB, 0, 7, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    glowText(`I₁(회색) → I₂(파랑)`, cx, cy + armA + 30, { font: "bold 11.5px 'Malgun Gothic'", color: "#475569", align: "center" });
    glowText(`ω = ${c.w2.toFixed(2)} rad/s`, cx, cy + armA + 52, { font: "bold 13px 'Malgun Gothic'", color: "#1d4ed8", align: "center" });
    // I–ω 그래프 (반비례)
    const gx = 520, gy = 110, gw = 380, gh = 280;
    glowText("I – ω 그래프 (Iω = 일정 → 반비례)", gx, gy - 14, { font: "bold 12px 'Malgun Gothic'", color: "#1e293b" });
    ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1; ctx.strokeRect(gx, gy, gw, gh);
    const Lc = c.L1, Imax = Math.max(c.I1 * 1.6, 0.01), wmax = Math.max(state.w1 * 1.6, 1);
    ctx.strokeStyle = "#16a34a"; ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 1; i <= 60; i++) {
      const Ix = Imax * i / 60, wx = Lc / Ix;
      const px = gx + Ix / Imax * gw, py = gy + gh - wx / wmax * gh;
      i === 1 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.stroke();
    // 현재 점
    ctx.fillStyle = "#dc2626";
    ctx.beginPath(); ctx.arc(gx + c.I2 / Imax * gw, gy + gh - c.w2 / wmax * gh, 7, 0, Math.PI * 2); ctx.fill();
    glowText(`(I₂, ω₂) = (${c.I2.toFixed(2)}, ${c.w2.toFixed(1)})`, gx + c.I2 / Imax * gw + 10, gy + gh - c.w2 / wmax * gh + 4,
      { font: "bold 10.5px 'Malgun Gothic'", color: "#b91c1c" });
    glowText("I (kg·m²)", gx + gw / 2, gy + gh + 18, { font: "11px 'Malgun Gothic'", color: "#475569", align: "center" });
    glowText("ω", gx - 6, gy - 4, { font: "11px 'Malgun Gothic'", color: "#475569", align: "right" });
    glowText("I가 작아질수록 ω가 커진다 — 각운동량 보존", gx + gw / 2, gy + gh + 38, { font: "10.5px 'Malgun Gothic'", color: "#64748b", align: "center" });
  }
}
function loop() {
  state.time += 0.016;
  const c = cur();
  if (state.mode === "torque") {
    state.omega += c.alpha * 0.016;
    if (state.omega > 30) state.omega = 0;   // 리셋
    state.angle += state.omega * 0.016;
  } else {
    state.angle += c.w2 * 0.5 * 0.016;
  }
  draw();
  requestAnimationFrame(loop);
}
function init() {
  document.querySelectorAll("[data-mode]").forEach(b => b.addEventListener("click", () => {
    state.mode = b.dataset.mode; state.omega = 0; state.angle = 0;
    document.querySelectorAll("[data-mode]").forEach(x => x.classList.toggle("on", x === b));
    $("#panel-torque").style.display = state.mode === "torque" ? "" : "none";
    $("#panel-angmom").style.display = state.mode === "angmom" ? "" : "none";
    updateLive();
  }));
  $("#m-slider").addEventListener("input", ev => { state.m = parseFloat(ev.target.value); $("#m-out").textContent = state.m.toFixed(1) + " kg"; state.omega = 0; updateLive(); });
  $("#r-slider").addEventListener("input", ev => { state.r = parseFloat(ev.target.value); $("#r-out").textContent = state.r.toFixed(2) + " m"; state.omega = 0; updateLive(); });
  $("#r1-slider").addEventListener("input", ev => { state.r1 = parseFloat(ev.target.value); $("#r1-out").textContent = state.r1.toFixed(2) + " m"; updateLive(); });
  $("#tau-slider").addEventListener("input", ev => { state.tau = parseFloat(ev.target.value); $("#tau-out").textContent = state.tau.toFixed(1) + " N·m"; updateLive(); });
  $("#w1-slider").addEventListener("input", ev => { state.w1 = parseFloat(ev.target.value); $("#w1-out").textContent = state.w1.toFixed(1) + " rad/s"; updateLive(); });
  $("#r2-slider").addEventListener("input", ev => { state.r2 = parseFloat(ev.target.value); $("#r2-out").textContent = state.r2.toFixed(2) + " m"; updateLive(); });
  updateLive();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") { document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init(); }
if (typeof module !== "undefined" && module.exports) module.exports = { state, updateLive, draw, cur, diskInertia, torque, angularAccel, angularMomentum, omegaAfter, rotKE, linearSpeed };
