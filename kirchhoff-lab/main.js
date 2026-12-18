/* 키르히호프 실험실 — 2루프 회로 해석 + KCL·KVL 검증 + 전류 방향 화살표 */
"use strict";

const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);

if (typeof require !== "undefined" && typeof millman === "undefined") {
  Object.assign(globalThis, require("./kirchhoff.js"));
}

const state = { E1: 12, E2: 6, R1: 6, R2: 4, R3: 8, time: 0 };

function cur() {
  const m = millman(state.E1, state.R1, state.E2, state.R2, state.R3);
  const kcl = kclCheck(m.I1, m.I2, m.I3);
  const kvL = kvlLeft(state.E1, m.I1, state.R1, m.I3, state.R3);
  const kvR = kvlRight(state.E2, m.I2, state.R2, m.I3, state.R3);
  const pb = powerBalance(state.E1, m.I1, state.E2, m.I2, state.R1, state.R2, state.R3, m.I3);
  const rp = resistorPowers(m.I1, state.R1, m.I2, state.R2, m.I3, state.R3);
  return { ...m, kcl, kvL, kvR, pb, rp };
}

function updateLive() {
  const c = cur();
  const el = $("#kcl-out");
  el.innerHTML = `<span class="badge-on ${c.kcl && c.kvL && c.kvR ? "green" : "red"}">${c.kcl && c.kvL && c.kvR ? "KCL·KVL 모두 성립 ✓" : "검증 실패"}</span><br>
    <div class="data-card blue"><div class="dc-label">I₁ (E₁ 가지)</div><div class="dc-value">${c.I1.toFixed(3)}</div><div class="dc-unit">A</div></div>
    <div class="data-card blue"><div class="dc-label">I₂ (E₂ 가지)</div><div class="dc-value">${c.I2.toFixed(3)}</div><div class="dc-unit">A</div></div>
    <div class="data-card green"><div class="dc-label">I₃ (공유 가지)</div><div class="dc-value">${c.I3.toFixed(3)}</div><div class="dc-unit">A</div></div><br>
    <b>KCL</b>: I₁ + I₂ = ${c.I1.toFixed(3)} + ${c.I2.toFixed(3)} = ${(c.I1 + c.I2).toFixed(3)} = I₃ ${c.kcl ? "✓" : "✗"}<br>
    <b>KVL 좌</b>: E₁ = I₁R₁ + I₃R₃ = ${(c.I1 * state.R1).toFixed(2)} + ${(c.I3 * state.R3).toFixed(2)} = ${(c.I1 * state.R1 + c.I3 * state.R3).toFixed(2)} ≈ ${state.E1} V ${c.kvL ? "✓" : "✗"}<br>
    <b>KVL 우</b>: E₂ = I₂R₂ + I₃R₃ = ${(c.I2 * state.R2).toFixed(2)} + ${(c.I3 * state.R3).toFixed(2)} = ${(c.I2 * state.R2 + c.I3 * state.R3).toFixed(2)} ≈ ${state.E2} V ${c.kvR ? "✓" : "✗"}<br>
    전위 V₃ (공유 노드) = <b>${c.V3.toFixed(3)} V</b><br>
    전력: 공급 = <b>${c.pb.supplied.toFixed(2)} W</b> · 소비 합 = <b>${c.pb.totalConsumed.toFixed(2)} W</b> ${c.pb.balanced ? '<span class="ok-text">— 에너지 보존 ✓</span>' : ""}`;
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
  const c = cur();
  glowText(`2루프 회로 — KCL: I₁+I₂ = I₃ ${c.kcl ? "✓" : "✗"} · KVL 좌/우 ${c.kvL && c.kvR ? "✓" : "✗"}`, 24, 40,
    { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  // 좌 루프
  const lx = 50, ly = 80, lw = 220, lh = 280;
  // 우 루프
  const rx2 = 270, ry2 = 80;
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 3;
  // 좌 루프 박스
  ctx.strokeRect(lx, ly, lw, lh);
  // 우 루프 박스
  ctx.strokeRect(rx2, ly, 220, lh);
  // 전지 E1 (좌)
  ctx.fillStyle = "#f59e0b";
  ctx.fillRect(lx - 8, ly + lh / 2 - 20, 16, 40);
  glowText(`E₁\n${state.E1}V`, lx - 6, ly + lh / 2, { font: "bold 10px 'Malgun Gothic'", color: "#b45309", align: "center" });
  // 전지 E2 (우)
  ctx.fillStyle = "#f59e0b";
  ctx.fillRect(2 * rx2 + lw - 8, ly + lh / 2 - 20, 16, 40);
  glowText(`E₂\n${state.E2}V`, 2 * rx2 + lw + 6, ly + lh / 2, { font: "bold 10px 'Malgun Gothic'", color: "#b45309", align: "center" });
  // 저항 R1 (좌 상단)
  ctx.fillStyle = "#94a3b8";
  ctx.fillRect(lx + lw / 2 - 24, ly - 7, 48, 14);
  glowText(`R₁ ${state.R1}Ω`, lx + lw / 2, ly - 14, { font: "bold 10px 'Malgun Gothic'", color: "#475569", align: "center" });
  // 저항 R2 (우 상단)
  ctx.fillStyle = "#94a3b8";
  ctx.fillRect(rx2 + lw / 2 - 24, ly - 7, 48, 14);
  glowText(`R₂ ${state.R2}Ω`, rx2 + lw / 2, ly - 14, { font: "bold 10px 'Malgun Gothic'", color: "#475569", align: "center" });
  // 저항 R3 (공유 중간 세로)
  ctx.fillStyle = "#dc2626";
  ctx.fillRect(rx2 - 7, ly + lh / 2 - 24, 14, 48);
  glowText(`R₃ ${state.R3}Ω`, rx2 + 2, ly + lh / 2 - 30, { font: "bold 10px 'Malgun Gothic'", color: "#b91c1c", align: "center" });
  // 전류 방향 화살표
  ctx.fillStyle = "#16a34a";
  // I1 (좌루프 상단 오른쪽)
  glowText(`I₁ ${c.I1.toFixed(2)}A →`, lx + lw / 2 - 10, ly + 24, { font: "bold 11px 'Malgun Gothic'", color: "#166534" });
  // I2 (우루프 상단 왼쪽)
  glowText(`← I₂ ${c.I2.toFixed(2)}A`, rx2 + lw / 2 - 10, ly + 24, { font: "bold 11px 'Malgun Gothic'", color: "#166534" });
  // I3 (공유 세로)
  glowText(`I₃ ${c.I3.toFixed(2)}A ↓`, rx2 + 16, ly + lh / 2 + 30, { font: "bold 11px 'Malgun Gothic'", color: "#166534" });
  // 노드 점
  [[rx2, ly], [rx2, ly + lh]].forEach(([nx, ny]) => {
    ctx.fillStyle = "#1e293b";
    ctx.beginPath(); ctx.arc(nx, ny, 6, 0, Math.PI * 2); ctx.fill();
  });
  glowText("노드 A", rx2 - 8, ly - 10, { font: "bold 10.5px 'Malgun Gothic'", color: "#1e293b", align: "right" });
  glowText("노드 B", rx2 - 8, ly + lh + 18, { font: "bold 10.5px 'Malgun Gothic'", color: "#1e293b", align: "right" });
  // KCL·KVL 검증 (하단)
  const by = ly + lh + 30;
  glowText(`KCL: I₁ + I₂ = ${c.I1.toFixed(2)} + ${c.I2.toFixed(2)} = ${(c.I1 + c.I2).toFixed(3)} = I₃ ${c.kcl ? "✓" : "✗"}`, 60, by, { font: "bold 11.5px 'Malgun Gothic'", color: c.kcl ? "#166534" : "#dc2626" });
  glowText(`KVL 좌: ${state.E1} = ${(c.I1 * state.R1).toFixed(2)} + ${(c.I3 * state.R3).toFixed(2)} = ${(c.I1 * state.R1 + c.I3 * state.R3).toFixed(2)} ${c.kvL ? "✓" : "✗"}`, 60, by + 22, { font: "bold 11.5px 'Malgun Gothic'", color: c.kvL ? "#166534" : "#dc2626" });
  glowText(`KVL 우: ${state.E2} = ${(c.I2 * state.R2).toFixed(2)} + ${(c.I3 * state.R3).toFixed(2)} = ${(c.I2 * state.R2 + c.I3 * state.R3).toFixed(2)} ${c.kvR ? "✓" : "✗"}`, 60, by + 44, { font: "bold 11.5px 'Malgun Gothic'", color: c.kvR ? "#166534" : "#dc2626" });
  // 전력 균형
  glowText(`전력: 공급 ${c.pb.supplied.toFixed(2)} W = 소비 ${c.pb.totalConsumed.toFixed(2)} W ${c.pb.balanced ? "✓ 에너지 보존" : "✗"}`, 60, by + 66, { font: "bold 11.5px 'Malgun Gothic'", color: c.pb.balanced ? "#166534" : "#dc2626" });
  // 우측: 해석 방정식
  const rx2b = 620;
  glowText("연립방정식 풀이", rx2b, 90, { font: "bold 13px 'Malgun Gothic'", color: "#1e293b" });
  ["KCL: I₁ + I₂ − I₃ = 0", `KVL좌: ${state.R1}·I₁ + ${state.R3}·I₃ = ${state.E1}`, `KVL우: ${state.R2}·I₂ + ${state.R3}·I₃ = ${state.E2}`, `→ 밀만 정리 V₃ = ${(c.V3).toFixed(3)} V`, `I₁ = (E₁−V₃)/R₁ = ${c.I1.toFixed(3)} A`, `I₂ = (E₂−V₃)/R₂ = ${c.I2.toFixed(3)} A`, `I₃ = V₃/R₃ = ${c.I3.toFixed(3)} A`].forEach((n, i) => glowText(n, rx2b, 120 + i * 36, { font: "12px 'Malgun Gothic'", color: "#475569" }));
  // 전력 소비 막대
  const barY = 360;
  const bars = [["R₁", c.rp.P1], ["R₂", c.rp.P2], ["R₃", c.rp.P3]];
  const maxP = Math.max(...bars.map(b => b[1]), 1) * 1.2;
  bars.forEach(([name, pw], i) => {
    const yy = barY + i * 32;
    glowText(name, rx2b, yy + 12, { font: "bold 11px 'Malgun Gothic'", color: "#1e293b" });
    ctx.fillStyle = "#e7e5e4";
    ctx.fillRect(rx2b + 30, yy, 240, 18);
    const bw2 = pw / maxP * 240;
    if (bw2 > 2) { ctx.fillStyle = ["#f59e0b", "#3b82f6", "#dc2626"][i]; ctx.fillRect(rx2b + 30, yy, bw2, 18); }
    glowText(pw.toFixed(2) + " W", rx2b + 34 + Math.max(bw2, 36), yy + 13, { font: "bold 10px 'Malgun Gothic'", color: "#1e293b" });
  });
}

let lastT = 0;
function loop(t) {
  lastT = t;
  state.time += 0.016;
  draw();
  requestAnimationFrame(loop);
}

function init() {
  [["e1", "E1"], ["e2", "E2"], ["r1", "R1"], ["r2", "R2"], ["r3", "R3"]].forEach(([id, key]) => {
    $("#" + id + "-slider").addEventListener("input", ev => {
      state[key] = parseFloat(ev.target.value);
      $("#" + id + "-out").textContent = state[key] + (id.startsWith("e") ? " V" : " Ω");
      updateLive();
    });
  });
  updateLive();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = { state, updateLive, draw, cur, millman, kclCheck, kvlLeft, kvlRight, powerBalance, solve3x3, resistorPowers, voltageDrop, powerDissipated };
}
