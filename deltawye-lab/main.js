/* 델타-와이 실험실 — Δ ↔ Y 등가 변환 + 두 단자 등가 저항 확인 */
"use strict";

const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);

if (typeof require !== "undefined" && typeof deltaToWye === "undefined") {
  Object.assign(globalThis, require("./deltawye.js"));
}

const state = { R12: 6, R23: 3, R31: 6, show: "delta", time: 0 };

function cur() {
  const w = deltaToWye(state.R12, state.R23, state.R31);
  const rt = roundTrip(state.R12, state.R23, state.R31);
  const rAB_d = resistanceAB_delta(state.R12, state.R23, state.R31);
  const rAB_w = resistanceAB_wye(w.R1, w.R2, w.R3);
  return { w, rt, rAB_d, rAB_w, equal: Math.abs(rAB_d - rAB_w) < 1e-9 };
}

function updateLive() {
  const c = cur();
  const el = $("#conv-out");
  el.innerHTML = `<span class="badge-on ${c.equal ? "green" : "red"}">${c.equal ? "등가 ✓ — 두 단자 저항 동일" : "불일치"}</span><br>
    <b>Δ (델타)</b>: R₁₂ = ${state.R12} Ω · R₂₃ = ${state.R23} Ω · R₃₁ = ${state.R31} Ω<br>
    <b>Y (와이)</b>: R₁ = ${c.w.R1.toFixed(3)} Ω · R₂ = ${c.w.R2.toFixed(3)} Ω · R₃ = ${c.w.R3.toFixed(3)} Ω<br>
    A-B 등가 저항: Δ = <b>${c.rAB_d.toFixed(3)} Ω</b> · Y = <b>${c.rAB_w.toFixed(3)} Ω</b> — 동일! ${c.equal ? "✓" : "✗"}<br>
    <span class="hint">Δ → Y: R₁ = R₁₂·R₃₁/(R₁₂+R₂₃+R₃₁), ... &nbsp; Y → Δ: R₁₂ = (R₁R₂+R₂R₃+R₃R₁)/R₃</span>`;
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
  glowText("델타(Δ) ↔ 와이(Y) 등가 변환 — 두 단자 저항이 같음을 확인", 24, 40, { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });

  /* 회전 저항 박스: (cx,cy) 중심, angle 라디안, 박스 48×12 + 바깥쪽 라벨 */
  function drawResistorBox(cx, cy, angle, label, labelColor) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(-24, -6, 48, 12);
    ctx.strokeStyle = "#475569"; ctx.lineWidth = 1.5;
    ctx.strokeRect(-24, -6, 48, 12);
    ctx.restore();
    // 라벨: 박스에서 법선 방향으로 밀어내기 (삼각형/별 바깥쪽)
    const nx = Math.sin(angle), ny = -Math.cos(angle);
    glowText(label, cx + nx * 34, cy + ny * 34 + 4, { font: "bold 10px 'Malgun Gothic'", color: labelColor, align: "center" });
  }

  /* Δ 회로: 정점 A(좌상) B(우상) C(하단), 각 변 중앙에 저항 */
  const ax = 170, ay = 150, bx = 400, by = 150, cx = 285, cy = 330;
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.lineTo(cx, cy); ctx.closePath(); ctx.stroke();
  // 정점 점 + 라벨
  [[ax, ay, "A", -14, 0], [bx, by, "B", 14, 0], [cx, cy, "C", 0, 22]].forEach(([px, py, nm, ox, oy]) => {
    ctx.fillStyle = "#1e293b"; ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill();
    glowText(nm, px + ox, py + oy + 4, { font: "bold 13px 'Malgun Gothic'", color: "#1e293b", align: "center" });
  });
  // R12: A-B 변 (수평)
  drawResistorBox((ax + bx) / 2, ay, 0, `R₁₂ ${state.R12}Ω`, "#475569");
  // R23: B-C 변 (우하단, -135° 방향 — 박스를 변 방향으로)
  const angBC = Math.atan2(cy - by, cx - bx);   // ≈ 119° → 박스 각도
  drawResistorBox((bx + cx) / 2, (by + cy) / 2, angBC, `R₂₃ ${state.R23}Ω`, "#475569");
  // R31: C-A 변 (좌하단)
  const angCA = Math.atan2(ay - cy, ax - cx);
  drawResistorBox((cx + ax) / 2, (cy + ay) / 2, angCA, `R₃₁ ${state.R31}Ω`, "#475569");
  glowText("델타 (Δ)", (ax + bx) / 2, cy + 34, { font: "bold 12px 'Malgun Gothic'", color: "#1d4ed8", align: "center" });
  glowText(`A-B 등가: ${c.rAB_d.toFixed(2)} Ω`, (ax + bx) / 2, cy + 54, { font: "bold 11px 'Malgun Gothic'", color: "#166534", align: "center" });

  // 변환 화살표
  glowText("⟶  변환  ⟶", 490, 240, { font: "bold 14px 'Malgun Gothic'", color: "#16a34a", align: "center" });

  /* Y 회로: 중심에서 3방향(위·우하·좌하, 120°)으로 뻗는 별 */
  const ox2 = 660, oy2 = 240, arm = 110;
  const dirs = [
    { ang: -Math.PI / 2, name: "A", R: c.w.R1, tag: "R₁" },      // 위
    { ang: Math.PI / 6, name: "B", R: c.w.R2, tag: "R₂" },       // 우하 (30°)
    { ang: 5 * Math.PI / 6, name: "C", R: c.w.R3, tag: "R₃" },   // 좌하 (150°)
  ];
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 3;
  dirs.forEach(d2 => {
    const tx = ox2 + Math.cos(d2.ang) * arm, ty = oy2 + Math.sin(d2.ang) * arm;
    ctx.beginPath(); ctx.moveTo(ox2, oy2); ctx.lineTo(tx, ty); ctx.stroke();
    // 중간 저항 박스 (팔 방향)
    const mx = ox2 + Math.cos(d2.ang) * arm * 0.55, my = oy2 + Math.sin(d2.ang) * arm * 0.55;
    ctx.save();
    ctx.translate(mx, my); ctx.rotate(d2.ang);
    ctx.fillStyle = "#94a3b8"; ctx.fillRect(-24, -6, 48, 12);
    ctx.strokeStyle = "#475569"; ctx.lineWidth = 1.5; ctx.strokeRect(-24, -6, 48, 12);
    ctx.restore();
    // 라벨: 팔의 바깥쪽
    glowText(`${d2.tag} ${d2.R.toFixed(2)}Ω`, ox2 + Math.cos(d2.ang) * arm * 0.55 + Math.cos(d2.ang + Math.PI / 2) * 30,
      oy2 + Math.sin(d2.ang) * arm * 0.55 + Math.sin(d2.ang + Math.PI / 2) * 30 + 4,
      { font: "bold 10px 'Malgun Gothic'", color: "#475569", align: "center" });
    // 터미널 점 + 라벨
    ctx.fillStyle = "#1e293b"; ctx.beginPath(); ctx.arc(tx, ty, 5, 0, Math.PI * 2); ctx.fill();
    glowText(d2.name, ox2 + Math.cos(d2.ang) * (arm + 16), oy2 + Math.sin(d2.ang) * (arm + 16) + 5,
      { font: "bold 13px 'Malgun Gothic'", color: "#1e293b", align: "center" });
  });
  // 중심 노드
  ctx.fillStyle = "#1e293b"; ctx.beginPath(); ctx.arc(ox2, oy2, 6, 0, Math.PI * 2); ctx.fill();
  glowText("공통 노드", ox2 + 12, oy2 - 10, { font: "bold 10px 'Malgun Gothic'", color: "#1e293b" });
  glowText("와이 (Y)", ox2, oy2 + arm + 44, { font: "bold 12px 'Malgun Gothic'", color: "#ea580c", align: "center" });
  glowText(`A-B 등가: ${c.rAB_w.toFixed(2)} Ω`, ox2, oy2 + arm + 64, { font: "bold 11px 'Malgun Gothic'", color: "#166534", align: "center" });

  // 공식 하단
  const fy = 440;
  glowText(`Δ → Y:  R₁ = R₁₂·R₃₁/S = ${state.R12}·${state.R31}/${(state.R12 + state.R23 + state.R31)} = ${c.w.R1.toFixed(3)} Ω`, 60, fy, { font: "12px 'Malgun Gothic'", color: "#475569" });
  glowText(`Y → Δ:  R₁₂ = (R₁R₂+R₂R₃+R₃R₁)/R₃ = ${((c.w.R1 * c.w.R2 + c.w.R2 * c.w.R3 + c.w.R3 * c.w.R1) / c.w.R3).toFixed(3)} Ω`, 60, fy + 22, { font: "12px 'Malgun Gothic'", color: "#475569" });
  glowText(`왕복 검증: Δ → Y → Δ = 원본과 ${c.rt.ok ? "동일 ✓" : "불일치 ✗"}`, 60, fy + 44, { font: "bold 12px 'Malgun Gothic'", color: c.rt.ok ? "#166534" : "#dc2626" });
  // 대칭 특수 케이스
  const sym = symmetricDelta(9);
  glowText(`대칭 Δ (R=9Ω) → Y: R/3 = ${sym.R1.toFixed(1)} Ω · 대칭 Y (R=3Ω) → Δ: 3R = ${symmetricWye(3).R12} Ω`, 60, fy + 66, { font: "11.5px 'Malgun Gothic'", color: "#7c2d12" });
}

function loop() {
  state.time += 0.016;
  draw();
  requestAnimationFrame(loop);
}

function init() {
  [["r12", "R12"], ["r23", "R23"], ["r31", "R31"]].forEach(([id, key]) => {
    $("#" + id + "-slider").addEventListener("input", ev => {
      state[key] = parseFloat(ev.target.value);
      $("#" + id + "-out").textContent = state[key] + " Ω";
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
  module.exports = { state, updateLive, draw, cur, deltaToWye, wyeToDelta, roundTrip, resistanceAB_delta, resistanceAB_wye, symmetricDelta, symmetricWye, seriesR, parallelR };
}
