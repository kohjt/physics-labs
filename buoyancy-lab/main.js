/* 부력 실험실 — 아르키메데스 원리 */
"use strict";
const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);
if (typeof require !== "undefined" && typeof buoyantForce === "undefined") Object.assign(globalThis, require("./buoyancy.js"));

const state = { fluid: FLUIDS[0], obj: OBJECTS[0], m: 1.0, depth: 0.5, time: 0 };

function cur() {
  const V = volumeOf(state.m, state.obj.rho);
  const st = floatState(state.obj.rho, state.fluid.rho);
  const ratio = submergedRatio(state.obj.rho, state.fluid.rho);
  const Vsub = V * ratio;
  const Fb = buoyantForce(state.fluid.rho, Vsub);
  const W = state.m * 9.8;
  const scale = springScale(state.m, state.obj.rho, state.fluid.rho, Vsub);
  const dis = displacedWaterCheck(state.m, state.obj.rho, state.fluid.rho);
  return { V, st, ratio, Vsub, Fb, W, scale, dis };
}

function updateLive() {
  const c = cur();
  const stTxt = c.st === "sink" ? "침몰" : c.st === "float" ? "부양" : "중립 (둥둥)";
  $("#result-out").innerHTML = `<span class="badge-on ${c.st === "sink" ? "red" : "green"}">${stTxt}</span><br>
    <div class="data-card blue"><div class="dc-label">부력 F_b</div><div class="dc-value">${c.Fb.toFixed(1)}</div><div class="dc-unit">N</div></div>
    <div class="data-card orange"><div class="dc-label">무게 W</div><div class="dc-value">${c.W.toFixed(1)}</div><div class="dc-unit">N</div></div>
    <div class="data-card green"><div class="dc-label">잠긴 비율</div><div class="dc-value">${(c.ratio * 100).toFixed(0)}</div><div class="dc-unit">%</div></div><br>
    물체: ${state.obj.name} (ρ = ${state.obj.rho} kg/m³) · 유체: ${state.fluid.name} (ρ = ${state.fluid.rho} kg/m³)<br>
    부피 V = m/ρ = ${state.m}/${state.obj.rho} = <b>${(c.V * 1000).toFixed(2)} L</b><br>
    잠긴 부피 V_sub = V × ${c.ratio.toFixed(3)} = <b>${(c.Vsub * 1000).toFixed(2)} L</b><br>
    <b>아르키메데스 검증</b>: 흘러넘친 물 무게 = ${c.dis.waterWeight.toFixed(1)} N = 부력 ${c.dis.buoyant.toFixed(1)} N ${c.dis.equal ? "✓" : "✓ (부양: 물 무게 = 물체 무게)"}<br>
    <span class="hint">ρ_물체 ${c.st === "sink" ? ">" : c.st === "float" ? "<" : "="} ρ_유체 → ${stTxt} · 부양 시 잠김 비율 = ρ_물체/ρ_유체</span>`;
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
  glowText("아르키메데스 원리 — F_b = ρ_유체 · g · V_잠김", 24, 40, { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  // 비커
  const bx = 120, by = 110, bw = 340, bh = 340;
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 3; ctx.strokeRect(bx, by, bw, bh);
  // 유체 (잠김 비율에 따른 수위 시각화는 단순화: 유체로 채움)
  ctx.fillStyle = state.fluid.color;
  ctx.globalAlpha = 0.35;
  ctx.fillRect(bx, by, bw, bh);
  ctx.globalAlpha = 1;
  glowText(`${state.fluid.name} ρ = ${state.fluid.rho}`, bx + 8, by + 20, { font: "bold 12px 'Malgun Gothic'", color: "#1e40af" });
  // 물체 (잠긴 비율만큼 유체 아래)
  const objH = 90, objW = 70;
  const subH = objH * c.ratio;
  const oy = by + bh - 20 - objH;
  const ox = bx + bw / 2 - objW / 2;
  ctx.fillStyle = state.obj.color;
  ctx.fillRect(ox, oy + (objH - subH), objW, subH);
  ctx.globalAlpha = 0.55;
  ctx.fillRect(ox, oy, objW, objH - subH);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = "#1e293b"; ctx.lineWidth = 2; ctx.strokeRect(ox, oy, objW, objH);
  glowText(state.obj.name, ox + objW / 2, oy + objH / 2, { font: "bold 12px 'Malgun Gothic'", color: "#fff", align: "center" });
  // 힘 화살표
  const arrowY = oy + objH / 2;
  // W (아래)
  ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(ox - 30, arrowY - 10); ctx.lineTo(ox - 30, arrowY + 60); ctx.stroke();
  glowText(`W = ${c.W.toFixed(1)} N`, ox - 36, arrowY + 78, { font: "bold 11px 'Malgun Gothic'", color: "#dc2626", align: "right" });
  // F_b (위)
  const fbLen = Math.min(80, c.Fb / c.W * 70);
  ctx.strokeStyle = "#16a34a"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(ox + objW + 30, arrowY + 10); ctx.lineTo(ox + objW + 30, arrowY + 10 - fbLen); ctx.stroke();
  glowText(`F_b = ${c.Fb.toFixed(1)} N`, ox + objW + 36, arrowY + 10 - fbLen - 6, { font: "bold 11px 'Malgun Gothic'", color: "#166534" });
  // 흘러넘친 물 표시
  glowText("흘러넘친 물 = 부력 (아르키메데스)", bx, by + bh + 34, { font: "bold 12px 'Malgun Gothic'", color: "#1d4ed8" });
  // 용수철 저울 (우측)
  const sx = 560, sy = 110;
  glowText("용수철 저울 (공기 중 → 유체 속)", sx, sy - 14, { font: "bold 12.5px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 2;
  ctx.strokeRect(sx, sy, 330, 120);
  glowText(`공기 중 무게 W = ${c.scale.W.toFixed(1)} N`, sx + 14, sy + 30, { font: "bold 13px 'Malgun Gothic'", color: "#dc2626" });
  glowText(`유체 속 읽기 = W − F_b = ${c.scale.W.toFixed(1)} − ${c.scale.Fb.toFixed(1)} = ${c.scale.scale.toFixed(1)} N`, sx + 14, sy + 58, { font: "bold 13px 'Malgun Gothic'", color: "#166534" });
  glowText(`부력 = ${c.scale.Fb.toFixed(1)} N (잠긴 부피 ${(c.Vsub * 1000).toFixed(1)} L)`, sx + 14, sy + 86, { font: "12px 'Malgun Gothic'", color: "#1e293b" });
  // 밀도 비교 바
  const gy2 = sy + 160;
  glowText("밀도 비교 (ρ_물체 vs ρ_유체)", sx, gy2 - 10, { font: "bold 12px 'Malgun Gothic'", color: "#1e293b" });
  const maxRho = 8000;
  ctx.fillStyle = state.obj.color; ctx.fillRect(sx, gy2, state.obj.rho / maxRho * 300, 22);
  glowText(`물체 ${state.obj.rho}`, sx + state.obj.rho / maxRho * 300 + 8, gy2 + 16, { font: "bold 11px 'Malgun Gothic'", color: "#1e293b" });
  ctx.fillStyle = "#3b82f6"; ctx.fillRect(sx, gy2 + 30, state.fluid.rho / maxRho * 300, 22);
  glowText(`유체 ${state.fluid.rho}`, sx + state.fluid.rho / maxRho * 300 + 8, gy2 + 46, { font: "bold 11px 'Malgun Gothic'", color: "#1e293b" });
  // 판정
  glowText(c.st === "sink" ? "ρ_물체 > ρ_유체 → 침몰 (부력 < 무게)" : c.st === "float" ? "ρ_물체 < ρ_유체 → 부양 (부력 = 무게)" : "ρ_물체 = ρ_유체 → 중립 (어디서든 정지)",
    sx, gy2 + 80, { font: "bold 12px 'Malgun Gothic'", color: c.st === "sink" ? "#dc2626" : "#166534" });
}
function loop() { state.time += 0.016; draw(); requestAnimationFrame(loop); }
function init() {
  document.querySelectorAll("[data-f]").forEach(b => b.addEventListener("click", () => {
    state.fluid = FLUIDS.find(f => f.id === b.dataset.f); document.querySelectorAll("[data-f]").forEach(x => x.classList.toggle("on", x === b)); updateLive();
  }));
  document.querySelectorAll("[data-o]").forEach(b => b.addEventListener("click", () => {
    state.obj = OBJECTS.find(o => o.id === b.dataset.o); document.querySelectorAll("[data-o]").forEach(x => x.classList.toggle("on", x === b)); updateLive();
  }));
  $("#m-slider").addEventListener("input", ev => { state.m = parseFloat(ev.target.value); $("#m-out").textContent = state.m.toFixed(1) + " kg"; updateLive(); });
  updateLive();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") { document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init(); }
if (typeof module !== "undefined" && module.exports) module.exports = { state, updateLive, draw, cur, buoyantForce, volumeOf, floatState, submergedRatio, springScale, displacedWaterCheck, FLUIDS, OBJECTS };
