/* 전위차계 실험실 — V_x = V₀·l_x/l₀ (일반물리학: 기전력 비교) */
"use strict";
const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);

/* ---------- 물리 엔진 ---------- */
/* 균일 저항선 위 전압: V = V₀ · l/l₀ */
function potentiometerVoltage(V0, l, l0) { return V0 * l / l0; }
/* 평형 길이: l_x = l₀ · E_x/V₀ */
function balanceLength(V0, l0, Ex) { return l0 * Ex / V0; }
/* 검류계 전류 방향 판정 (단순화): 부족/과다 */
function galvanometer(contactV, Ex) {
  if (Math.abs(contactV - Ex) < 0.005) return 0;
  return contactV > Ex ? 1 : -1;
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = { potentiometerVoltage, balanceLength, galvanometer };
}

const state = { V0: 2.0, l0: 1.0, Ex: 1.2, l: 0.6, time: 0 };

function cur() {
  const Vc = potentiometerVoltage(state.V0, state.l, state.l0);
  const lb = balanceLength(state.V0, state.l0, state.Ex);
  return { Vc, lb, g: galvanometer(Vc, state.Ex), balanced: Math.abs(Vc - state.Ex) < 0.005 };
}

function updateLive() {
  const c = cur();
  $("#pot-out").innerHTML = `<span class="badge-on ${c.balanced ? "green" : "blue"}">${c.balanced ? "⚖️ 평형 — 검류계 0" : (c.g > 0 ? "검류계 → (접점 전압 큼)" : "검류계 ← (접점 전압 작음)")}</span><br>
    <div class="data-card blue"><div class="dc-label">접점 전압 V</div><div class="dc-value">${c.Vc.toFixed(3)}</div><div class="dc-unit">V</div></div>
    <div class="data-card orange"><div class="dc-label">미지 기전력 E_x</div><div class="dc-value">${state.Ex.toFixed(2)}</div><div class="dc-unit">V</div></div>
    <div class="data-card green"><div class="dc-label">평형 길이 l_x</div><div class="dc-value">${c.lb.toFixed(3)}</div><div class="dc-unit">m</div></div><br>
    V = V₀·l/l₀ = ${state.V0} × ${state.l.toFixed(3)}/${state.l0} = <b>${c.Vc.toFixed(3)} V</b><br>
    평형 조건: V₀·l_x/l₀ = E_x → l_x = l₀·E_x/V₀ = ${state.l0}×${state.Ex}/${state.V0} = <b>${c.lb.toFixed(3)} m</b><br>
    검류계가 0이 되는 접점 위치를 찾으면 <b>E_x = V₀·l_x/l₀</b>로 기전력을 구한다<br>
    <span class="hint">전위차계는 전지에서 <b>전류를 빼내지 않고</b>(평형 시 전류 0) 기전력을 측정 — 내부저항의 영향 없이 정확히 잰다. 표준전지와 미지전지를 비교해 미지 기전력을 구하는 원리.</span>`;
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
  glowText(`전위차계 — V₀ ${state.V0} V · 저항선 l₀ ${state.l0} m · 미지 기전력 E_x ${state.Ex} V`, 24, 40, { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  // 회로: 구동 전지 + 균일 저항선 (수평) + 검류계 + 미지 전지
  const wx = 140, wy = 140, wlen = 520;
  // 저항선
  ctx.strokeStyle = "#8b5cf6"; ctx.lineWidth = 2;
  for (let i = 0; i < 46; i++) {
    const x = wx + i * (wlen / 46);
    ctx.beginPath(); ctx.moveTo(x, wy - 8); ctx.lineTo(x, wy + 8); ctx.stroke();
  }
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + wlen, wy); ctx.stroke();
  glowText("균일 저항선 (l₀)", wx + wlen / 2, wy - 24, { font: "bold 11.5px 'Malgun Gothic'", color: "#475569", align: "center" });
  // 구동 전지 (왼쪽)
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx, wy + 150); ctx.lineTo(wx + 380, wy + 150); ctx.stroke();
  // 전지 기호
  ctx.strokeStyle = "#b45309"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(wx - 12, wy + 70); ctx.lineTo(wx + 12, wy + 70); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(wx - 6, wy + 80); ctx.lineTo(wx + 6, wy + 80); ctx.stroke();
  glowText(`V₀ = ${state.V0} V`, wx - 20, wy + 76, { font: "bold 11.5px 'Malgun Gothic'", color: "#b45309", align: "right" });
  // 접점 (슬라이더)
  const cx2 = wx + state.l / state.l0 * wlen;
  ctx.fillStyle = "#dc2626";
  ctx.beginPath(); ctx.moveTo(cx2, wy); ctx.lineTo(cx2 - 7, wy - 14); ctx.lineTo(cx2 + 7, wy - 14); ctx.closePath(); ctx.fill();
  glowText(`l = ${state.l.toFixed(2)} m`, cx2, wy - 34, { font: "bold 11px 'Malgun Gothic'", color: "#b91c1c", align: "center" });
  // 검류계
  const gx2 = cx2, gy2 = wy + 150;
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(cx2, wy); ctx.lineTo(cx2, wy + 60); ctx.stroke();
  ctx.beginPath(); ctx.arc(gx2, wy + 80, 20, 0, Math.PI * 2); ctx.stroke();
  glowText("G", gx2, wy + 85, { font: "bold 13px 'Malgun Gothic'", color: "#1e293b", align: "center" });
  // 바늘 (평형이면 중앙)
  const needle = c.balanced ? 0 : (c.g > 0 ? 1 : -1) * 0.6;
  ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(gx2, wy + 80);
  ctx.lineTo(gx2 + Math.sin(needle) * 16, wy + 80 - Math.cos(needle) * 16); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx2, wy + 100); ctx.lineTo(cx2, wy + 150); ctx.stroke();
  // 미지 전지 (E_x)
  ctx.beginPath(); ctx.moveTo(cx2, gy2); ctx.lineTo(wx + 380, gy2); ctx.stroke();
  ctx.strokeStyle = "#16a34a"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(wx + 250, gy2 - 12); ctx.lineTo(wx + 250, gy2 + 12); ctx.stroke();
  glowText(`E_x = ${state.Ex} V`, wx + 258, gy2 - 16, { font: "bold 11.5px 'Malgun Gothic'", color: "#166534" });
  // 평형점 표시
  const lbx = wx + c.lb / state.l0 * wlen;
  ctx.strokeStyle = "#16a34a"; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(lbx, wy - 46); ctx.lineTo(lbx, wy + 20); ctx.stroke(); ctx.setLineDash([]);
  glowText(`l_x = ${c.lb.toFixed(2)} m`, lbx, wy - 52, { font: "bold 11px 'Malgun Gothic'", color: "#166534", align: "center" });
  // 평형 판정 박스
  ctx.strokeStyle = c.balanced ? "#16a34a" : "#94a3b8"; ctx.lineWidth = 2;
  ctx.strokeRect(60, 400, 840, 70);
  glowText(c.balanced ? "⚖️ 평형! 검류계 전류 0 — 이때 E_x = V₀·l_x/l₀" : "접점을 움직여 검류계가 0이 되는 l_x를 찾으세요", 480, 428, { font: "bold 13px 'Malgun Gothic'", color: c.balanced ? "#166534" : "#475569", align: "center" });
  glowText(`V(접점) = ${c.Vc.toFixed(3)} V vs E_x = ${state.Ex} V → ${c.balanced ? "일치" : "불일치"}`, 480, 452, { font: "12px 'Malgun Gothic'", color: "#475569", align: "center" });
  glowText("V_x = V₀·l_x/l₀ — 평형 길이로 미지 기전력 측정", 60, CH - 34, { font: "12px 'Malgun Gothic'", color: "#475569" });
}
function loop() { state.time += 0.016; draw(); requestAnimationFrame(loop); }
function init() {
  $("#l-slider").addEventListener("input", ev => { state.l = parseFloat(ev.target.value); $("#l-out").textContent = state.l.toFixed(2) + " m"; updateLive(); });
  $("#ex-slider").addEventListener("input", ev => { state.Ex = parseFloat(ev.target.value); $("#ex-out").textContent = state.Ex.toFixed(2) + " V"; updateLive(); });
  $("#v0-slider").addEventListener("input", ev => { state.V0 = parseFloat(ev.target.value); $("#v0-out").textContent = state.V0.toFixed(1) + " V"; updateLive(); });
  updateLive();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") { document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init(); }
if (typeof module !== "undefined" && module.exports) module.exports = { state, updateLive, draw, cur, potentiometerVoltage, balanceLength, galvanometer };
