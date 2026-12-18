/* 도플러 실험실 — 이동 음원 파동면 애니메이션 + 주파수 변화 (12역에03-03) */
"use strict";
const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);
if (typeof require !== "undefined" && typeof dopplerObserved === "undefined") Object.assign(globalThis, require("./doppler.js"));

const state = {
  f: 300, v: 340, vs: 60,        // Hz, m/s, 음원 속도
  sx: 0, time: 0, wavefronts: [], // 음원 위치, 파동면 원들
  emitting: true,
};

function cur() {
  const fObsA = dopplerObserved(state.f, state.v, 0, state.vs, true);   // 접근 (전방)
  const fObsR = dopplerObserved(state.f, state.v, 0, state.vs, false);  // 멀어짐 (후방)
  const lambdaA = dopplerWavelength(state.f, state.v, state.vs, true);
  const lambdaR = dopplerWavelength(state.f, state.v, state.vs, false);
  const mach = machNumber(state.vs, state.v);
  const cone = machConeAngle(state.vs, state.v);
  return { fObsA, fObsR, lambdaA, lambdaR, mach, cone, supersonic: isSupersonic(state.vs, state.v) };
}

function emit() {
  state.wavefronts.push({ x: state.sx, t: state.time, r: 0 });
  if (state.wavefronts.length > 14) state.wavefronts.shift();
}

function updateLive() {
  const c = cur();
  $("#dop-out").innerHTML = `<span class="badge-on ${c.supersonic ? "red" : "green"}">${c.supersonic ? "💥 초음속 — 소닉붐!" : "아음속"}</span><br>
    <div class="data-card green"><div class="dc-label">전방 (접근)</div><div class="dc-value">${c.fObsA.toFixed(0)}</div><div class="dc-unit">Hz</div></div>
    <div class="data-card blue"><div class="dc-label">후방 (멀어짐)</div><div class="dc-value">${c.fObsR.toFixed(0)}</div><div class="dc-unit">Hz</div></div>
    <div class="data-card orange"><div class="dc-label">마하 수</div><div class="dc-value">${c.mach.toFixed(2)}</div><div class="dc-unit"></div></div><br>
    원래 주파수 f = ${state.f} Hz · 음속 v = ${state.v} m/s · 음원 속도 v_s = ${state.vs} m/s<br>
    전방 파장 λ' = (v−v_s)/f = <b>${c.lambdaA.toFixed(3)} m</b> (압축) · 후방 = <b>${c.lambdaR.toFixed(3)} m</b> (신장)<br>
    f' = f·v/(v−v_s) = ${state.f}×${state.v}/(${state.v}−${state.vs}) = <b>${c.fObsA.toFixed(0)} Hz</b> (전방 — 높아짐)<br>
    ${c.cone !== null ? `마하 원뿔 각도 sin θ = v/v_s → θ = ${(c.cone * 180 / Math.PI).toFixed(0)}°` : ""}<br>
    <span class="hint">음원이 접근하면 파동면이 압축되어 파장↓·주파수↑ (높은 소리), 멀어지면 신장되어 주파수↓ (낮은 소리).</span>`;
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
  glowText("도플러 효과 — 이동 음원의 파동면", 24, 40, { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  const cx = 480, cy = 280, pxPerM = 0.55;
  // 파동면 원들 (음원이 놓였던 지점에서 퍼짐)
  state.wavefronts.forEach(w => {
    const wx = cx + (w.x - state.sx) * pxPerM;
    const r = (state.time - w.t) * state.v * pxPerM;
    if (r <= 0) return;
    ctx.strokeStyle = "rgba(37,99,235,.45)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(wx, cy, r, 0, Math.PI * 2); ctx.stroke();
  });
  // 음원 (자동차/비행기)
  const sx2 = cx + state.sx * pxPerM;
  ctx.fillStyle = c.supersonic ? "#dc2626" : "#f59e0b";
  ctx.beginPath();
  ctx.moveTo(sx2 - 18, cy + 8); ctx.lineTo(sx2 - 10, cy - 10); ctx.lineTo(sx2 + 12, cy - 10); ctx.lineTo(sx2 + 20, cy + 8); ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#1e293b"; ctx.lineWidth = 2; ctx.stroke();
  glowText("음원 →", sx2 + 24, cy, { font: "bold 12px 'Malgun Gothic'", color: c.supersonic ? "#dc2626" : "#b45309" });
  // 관측자 (전방·후방)
  const oxF = cx + 300, oxR = cx - 300;
  ctx.fillStyle = "#16a34a"; ctx.beginPath(); ctx.arc(oxF, cy, 8, 0, Math.PI * 2); ctx.fill();
  glowText(`전방 관측자\n${c.fObsA.toFixed(0)} Hz`, oxF, cy - 20, { font: "bold 11px 'Malgun Gothic'", color: "#166534", align: "center" });
  ctx.fillStyle = "#2563eb"; ctx.beginPath(); ctx.arc(oxR, cy, 8, 0, Math.PI * 2); ctx.fill();
  glowText(`후방 ${c.fObsR.toFixed(0)} Hz`, oxR, cy - 20, { font: "bold 11px 'Malgun Gothic'", color: "#1d4ed8", align: "center" });
  // 좌표 안내
  glowText("파동면: 음원이 지나간 자리에서 퍼짐 — 접근 쪽(오른쪽) 촘촘, 후방 촉촉촉", cx, CH - 30, { font: "11.5px 'Malgun Gothic'", color: "#475569", align: "center" });
  // 주파수 비교 바
  const gy2 = 460;
  glowText("주파수 변화 (f = " + state.f + " Hz)", cx - 200, gy2 - 10, { font: "bold 12px 'Malgun Gothic'", color: "#1e293b" });
  const fMax = Math.max(c.fObsA, state.f) * 1.1;
  ctx.fillStyle = "#16a34a"; ctx.fillRect(cx + 60, gy2 - 6, c.fObsA / fMax * 180, 18);
  glowText(`전방 ${c.fObsA.toFixed(0)} Hz`, cx + 250, gy2 + 6, { font: "bold 11px 'Malgun Gothic'", color: "#166534" });
  ctx.fillStyle = "#2563eb"; ctx.fillRect(cx + 60, gy2 + 20, c.fObsR / fMax * 180, 18);
  glowText(`후방 ${c.fObsR.toFixed(0)} Hz`, cx + 250, gy2 + 32, { font: "bold 11px 'Malgun Gothic'", color: "#1d4ed8" });
  ctx.fillStyle = "#94a3b8"; ctx.fillRect(cx + 60, gy2 + 46, state.f / fMax * 180, 18);
  glowText(`원래 ${state.f} Hz`, cx + 250, gy2 + 58, { font: "bold 11px 'Malgun Gothic'", color: "#475569" });
}
function loop() {
  state.time += 0.016;
  state.sx += state.vs * 0.016 * 1.0;    // 음원 이동 (px 계수)
  if (Math.floor(state.time * state.f / 60) !== state.wavefronts.length && state.time % 0.3 < 0.02) emit();
  if (state.sx > 200) { state.sx = -100; state.wavefronts = []; }
  updateLive(); draw();
  requestAnimationFrame(loop);
}
function init() {
  $("#f-slider").addEventListener("input", ev => { state.f = parseInt(ev.target.value, 10); $("#f-out").textContent = state.f + " Hz"; });
  $("#vs-slider").addEventListener("input", ev => { state.vs = parseInt(ev.target.value, 10); $("#vs-out").textContent = state.vs + " m/s"; });
  emit(); updateLive();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") { document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init(); }
if (typeof module !== "undefined" && module.exports) module.exports = { state, updateLive, draw, cur, emit, dopplerObserved, dopplerWavelength, machNumber, machConeAngle, isSupersonic };
