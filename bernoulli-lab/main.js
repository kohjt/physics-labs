/* 베르누이·토리첼리 실험실 — 물탱크 분출 (일반물리학) */
"use strict";
const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);
if (typeof require !== "undefined" && typeof torricelli === "undefined") Object.assign(globalThis, require("./bernoulli.js"));

const state = { H: 1.0, h: 0.5, time: 0, drops: [] };

function cur() {
  const j = jetRange(state.H, state.h);
  return { ...j, maxX: jetRange(state.H, maxRangeHeight(state.H)).x };
}

function updateLive() {
  const c = cur();
  const best = Math.abs(state.h - state.H / 2) < 0.02;
  $("#ber-out").innerHTML = `<span class="badge-on ${best ? "green" : "blue"}">${best ? "h = H/2 — 최대 거리!" : `구멍 높이 h = ${state.h.toFixed(2)} m`}</span><br>
    <div class="data-card blue"><div class="dc-label">분출 속도 v</div><div class="dc-value">${c.v.toFixed(2)}</div><div class="dc-unit">m/s</div></div>
    <div class="data-card orange"><div class="dc-label">수평 거리 x</div><div class="dc-value">${c.x.toFixed(2)}</div><div class="dc-unit">m</div></div>
    <div class="data-card green"><div class="dc-label">낙하 시간 t</div><div class="dc-value">${c.t.toFixed(2)}</div><div class="dc-unit">s</div></div><br>
    토리첼리: v = √(2gh) = √(2×9.8×${state.h.toFixed(2)}) = <b>${c.v.toFixed(2)} m/s</b><br>
    낙하: t = √(2(H−h)/g) = √(2×${(state.H - state.h).toFixed(2)}/9.8) = ${c.t.toFixed(2)} s<br>
    수평 거리 x = v·t = <b>${c.x.toFixed(2)} m</b><br>
    최대 거리: h = H/2 = ${(state.H / 2).toFixed(2)} m일 때 x = H = <b>${c.maxX.toFixed(2)} m</b><br>
    <span class="hint">베르누이: P + ½ρv² + ρgy = 일정 — 수면(정지, 높은 곳)과 구멍(빠름, 낮은 곳)의 압력이 대기압으로 같으므로 위치 에너지가 운동 에너지로 전환: ½ρv² = ρgh.</span>`;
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
  glowText(`토리첼리 — 수면 H = ${state.H.toFixed(1)} m · 구멍 h = ${state.h.toFixed(2)} m`, 24, 40, { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  // 탱크
  const scale = 260;                       // 1 m → 260 px
  const tx = 120, tyBase = 480;
  const tyTop = tyBase - state.H * scale;
  ctx.strokeStyle = "#475569"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(tx, tyTop); ctx.lineTo(tx, tyBase); ctx.lineTo(tx + 200, tyBase); ctx.lineTo(tx + 200, tyTop); ctx.stroke();
  // 물
  ctx.fillStyle = "rgba(59,130,246,.35)";
  ctx.fillRect(tx + 2, tyTop + 2, 196, state.H * scale - 2);
  // 구멍 위치
  const holeY = tyBase - state.h * scale;
  ctx.fillStyle = "#1e293b"; ctx.fillRect(tx + 196, holeY - 4, 6, 8);
  glowText("h", tx - 10, holeY + 5, { font: "bold 12px 'Malgun Gothic'", color: "#1e293b", align: "right" });
  glowText(`H`, tx - 10, tyTop + 5, { font: "bold 12px 'Malgun Gothic'", color: "#1e293b", align: "right" });
  // 높이 표시
  ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 1; ctx.setLineDash([4, 3]);
  ctx.beginPath(); ctx.moveTo(tx - 20, tyTop); ctx.lineTo(tx, tyTop); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(tx - 20, holeY); ctx.lineTo(tx + 196, holeY); ctx.stroke();
  ctx.setLineDash([]);
  // 분출 궤적 (포물선)
  const vx = c.v * scale * 0.34, vy0 = 0;
  ctx.strokeStyle = "#2563eb"; ctx.lineWidth = 2.5;
  ctx.beginPath();
  const tEnd = c.t;
  let px0 = tx + 202, py0 = holeY;
  for (let i = 0; i <= 40; i++) {
    const t = tEnd * i / 40;
    const x = tx + 202 + vx * t;
    const y = holeY + 0.5 * 9.8 * scale * t * t * 0.34;
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke();
  // 물방울 애니메이션
  state.drops.forEach(d => {
    if (d.t > tEnd) return;
    const x = tx + 202 + vx * d.t;
    const y = holeY + 0.5 * 9.8 * scale * d.t * d.t * 0.34;
    ctx.fillStyle = "rgba(37,99,235,.7)";
    ctx.beginPath(); ctx.arc(x, y, 3.5, 0, Math.PI * 2); ctx.fill();
  });
  // 착지점
  const xLand = tx + 202 + c.x * scale * 0.34;
  ctx.fillStyle = "#dc2626";
  ctx.beginPath(); ctx.arc(xLand, tyBase, 5, 0, Math.PI * 2); ctx.fill();
  glowText(`x = ${c.x.toFixed(2)} m`, xLand, tyBase + 22, { font: "bold 12px 'Malgun Gothic'", color: "#b91c1c", align: "center" });
  glowText(`v = ${c.v.toFixed(2)} m/s`, tx + 210, holeY - 12, { font: "bold 11.5px 'Malgun Gothic'", color: "#1d4ed8" });
  // x–h 그래프 (최대가 h=H/2)
  const gx = 560, gy = 90, gw = 340, gh = 300;
  glowText("구멍 높이 h – 수평 거리 x (h = H/2에서 최대)", gx, gy - 14, { font: "bold 12px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1; ctx.strokeRect(gx, gy, gw, gh);
  const hMax = state.H, xMaxG = state.H * 1.05;
  const xOf = h => gx + h / hMax * gw;
  const yOf = x => gy + gh - x / xMaxG * gh;
  ctx.strokeStyle = "#2563eb"; ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let i = 0; i <= 80; i++) {
    const h = hMax * i / 80;
    const xx = jetRange(state.H, Math.min(h, state.H - 0.001)).x;
    i === 0 ? ctx.moveTo(xOf(h), yOf(0)) : ctx.lineTo(xOf(h), yOf(xx));
  }
  ctx.stroke();
  // 현재 점
  ctx.fillStyle = "#dc2626";
  ctx.beginPath(); ctx.arc(xOf(state.h), yOf(c.x), 7, 0, Math.PI * 2); ctx.fill();
  // 최대점
  const hm = state.H / 2;
  ctx.strokeStyle = "#16a34a"; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(xOf(hm), gy + gh); ctx.lineTo(xOf(hm), yOf(state.H)); ctx.stroke(); ctx.setLineDash([]);
  glowText(`최대 x = H (h = H/2)`, xOf(hm) + 8, yOf(state.H) - 8, { font: "bold 10.5px 'Malgun Gothic'", color: "#166534" });
  [0, 0.5, 1].forEach(f => glowText((f * hMax).toFixed(1) + "m", xOf(f * hMax), gy + gh + 16, { font: "10px 'Malgun Gothic'", color: "#64748b", align: "center" }));
  glowText("h (m)", gx + gw / 2, gy + gh + 34, { font: "bold 11px 'Malgun Gothic'", color: "#475569", align: "center" });
  glowText("x (m)", gx - 6, gy - 4, { font: "bold 11px 'Malgun Gothic'", color: "#475569", align: "right" });
  glowText("v = √(2gh) · x = v·√(2(H−h)/g) — 곡선 꼭대기가 h = H/2", gx + gw / 2, gy + gh + 54, { font: "10.5px 'Malgun Gothic'", color: "#64748b", align: "center" });
}
function loop() {
  state.time += 0.016;
  const c = cur();
  if (Math.random() < 0.25) state.drops.push({ t: 0 });
  state.drops.forEach(d => d.t += 0.02);
  state.drops = state.drops.filter(d => d.t < c.t + 0.4);
  if (state.drops.length > 60) state.drops.shift();
  draw();
  requestAnimationFrame(loop);
}
function init() {
  $("#h-slider").addEventListener("input", ev => { state.h = parseFloat(ev.target.value); $("#h-out").textContent = state.h.toFixed(2) + " m"; state.drops = []; updateLive(); });
  $("#H-slider").addEventListener("input", ev => { state.H = parseFloat(ev.target.value); state.h = Math.min(state.h, state.H - 0.05); $("#H-out").textContent = state.H.toFixed(2) + " m"; $("#h-slider").max = (state.H - 0.05).toFixed(2); updateLive(); });
  updateLive();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") { document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init(); }
if (typeof module !== "undefined" && module.exports) module.exports = { state, updateLive, draw, cur, torricelli, jetRange, maxRangeHeight, continuity };
