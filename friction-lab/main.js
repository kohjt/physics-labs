/* ============================================================
 * 마찰력 실험실 — 메인 앱
 * 블록 끌기 시뮬레이션: F 슬라이더 → 정지/운동 마찰 전환, 속도·가속도
 * 물리: friction.js — N = mg, μs·N(최대 정지), μk·N(운동), a = (F−μkN)/m
 * ============================================================ */

"use strict";

const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);

/* 노드(테스트) 환경에서 friction.js 로드 */
if (typeof require !== "undefined" && typeof frictionState === "undefined") {
  Object.assign(globalThis, require("./friction.js"));
}

const state = {
  m: 3, surfI: 1, F: 0, mode: "flat", angle: 25,
  block: { x: 120, v: 0, friction: 0, moving: false },
  slopeBlk: { down: 0, v: 0, friction: 0, moving: false },
  time: 0,
};

const surf = () => SURFACES[state.surfI];

function resetPos() {
  state.block = { x: 120, v: 0, friction: 0, moving: false };
  state.slopeBlk = { down: 0, v: 0, friction: 0, moving: false };
}

function updateLiveSlope() {
  const sf = surf();
  const m = state.m;
  const N = slopeNormal(m, state.angle);
  const Fg = slopeGravity(m, state.angle);
  const fMax = slopeMaxStatic(m, sf.us, state.angle);
  const fK = kineticF(m, sf.uk);
  const thCrit = criticalAngle(sf.us);
  const st = slopeState(m, state.angle, sf.us, sf.uk, state.slopeBlk.v, 0);
  const willSlide = state.angle > thCrit;
  const badge = '<span class="badge-on ' + (st.moving ? "green" : "gray") + '">' + (st.moving ? "▶ 미끄러지는 중" : "⏸ 정지") + "</span>";
  const cards = '<div class="data-card blue"><div class="dc-label">N = mg·cosθ</div><div class="dc-value">' + N.toFixed(1) + '</div><div class="dc-unit">N</div></div>'
    + '<div class="data-card orange"><div class="dc-label">mg·sinθ</div><div class="dc-value">' + Fg.toFixed(1) + '</div><div class="dc-unit">N</div></div>'
    + '<div class="data-card red"><div class="dc-label">μs·N 최대</div><div class="dc-value">' + fMax.toFixed(1) + '</div><div class="dc-unit">N</div></div>'
    + '<div class="data-card blue"><div class="dc-label">마찰력</div><div class="dc-value">' + st.friction.toFixed(1) + '</div><div class="dc-unit">N</div></div>';
  const crit = '임계각 θcrit = arctan(μs) = <b>' + thCrit.toFixed(1) + '°</b> ' + (willSlide ? '<span class="bad-text">— θ > θcrit: 미끄러짐!</span>' : '— θ ≤ θcrit: 버팀 ✔');
  const detail = st.moving
    ? '속도 v = <b>' + state.slopeBlk.v.toFixed(2) + ' m/s</b> · a = g(sinθ − μk·cosθ) = <b>' + st.a.toFixed(2) + ' m/s²</b>'
    : 'mg·sinθ (' + Fg.toFixed(1) + ' N) ≤ μs·N (' + fMax.toFixed(1) + ' N) — 정지 마찰이 버팀';
  $("#live-out").innerHTML = badge + ' 접촉면: <b>' + sf.name + '</b> · θ = ' + state.angle + '°<br>' + cards + '<br>' + crit + '<br>' + detail;
}

function updateLive() {
  if (state.mode === "slope") { updateLiveSlope(); return; }
  const k = state.kettle || {};
  const b = state.block, sf = surf();
  const N = normalForce(state.m);
  const fMax = maxStaticF(state.m, sf.us);
  const fK = kineticF(state.m, sf.uk);
  const st = frictionState(state.F, state.m, sf.us, sf.uk, b.v);
  $("#live-out").innerHTML = `<span class="badge-on ${st.moving ? "green" : "gray"}">${st.moving ? "▶ 운동 중" : "⏸ 정지"}</span> 접촉면: <b>${surf().name}</b><br>
    <div class="data-card blue"><div class="dc-label">수직 항력 N</div><div class="dc-value">${N.toFixed(1)}</div><div class="dc-unit">N</div></div>
    <div class="data-card orange"><div class="dc-label">최대 정지 마찰</div><div class="dc-value">${fMax.toFixed(1)}</div><div class="dc-unit">N</div></div>
    <div class="data-card red"><div class="dc-label">운동 마찰</div><div class="dc-value">${fK.toFixed(1)}</div><div class="dc-unit">N</div></div>
    <div class="data-card blue"><div class="dc-label">현재 마찰력</div><div class="dc-value">${st.friction.toFixed(1)}</div><div class="dc-unit">N</div></div><br>
    최대 정지 마찰 μ<sub>s</sub>·N = ${sf.us} × ${N.toFixed(1)} = <b>${fMax.toFixed(1)} N</b> · 운동 마찰 μ<sub>k</sub>·N = <b>${fK.toFixed(1)} N</b><br>
    당기는 힘 F = <b>${state.F} N</b> → 현재 마찰력 = <b>${st.friction.toFixed(1)} N</b> (${st.moving ? "운동 마찰" : "정지 마찰 — F와 같아 균형"})<br>
    ${st.moving ? `속도 v = <b>${b.v.toFixed(2)} m/s</b> · 가속도 a = (F − μ<sub>k</sub>N)/m = <b>${st.a.toFixed(2)} m/s²</b>` : (state.F > 0 ? `F ≤ μ<sub>s</sub>N — 움직이지 않음 (정지 마찰이 버팀)` : "힘을 가해 보세요")}
    <br><span class="hint">F를 최대 정지 마찰(${fMax.toFixed(0)} N) 위로 올리면 움직이기 시작하고, 마찰이 μ<sub>k</sub>N으로 갑자기 줄어듭니다.</span>`;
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

const GND_Y = 380;

function draw() {
  if (!ctx) return;
  ctx.fillStyle = "#f5f2ea"; ctx.fillRect(0, 0, CW, CH);
  ctx.strokeStyle = "#b0a684"; ctx.lineWidth = 4; ctx.strokeRect(4, 4, CW - 8, CH - 8);
  const sf = surf();
  if (state.mode === "slope") { drawSlope(sf); return; }
  glowText("마찰 실험 — " + sf.name + " · m " + state.m + " kg · F " + state.F + " N", 24, 40,
    { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  // 바닥 (접촉면 재료 색 — 눈금 표시)
  ctx.fillStyle = sf.color;
  ctx.fillRect(20, GND_Y, 920, 26);
  ctx.strokeStyle = "#292524"; ctx.lineWidth = 2;
  ctx.strokeRect(20, GND_Y, 920, 26);
  for (let i = 0; i < 920; i += 40) { ctx.strokeStyle = "rgba(0,0,0,.2)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(20 + i, GND_Y); ctx.lineTo(20 + i, GND_Y + 26); ctx.stroke(); }
  // 블록
  const b = state.block;
  const bx = 20 + Math.max(0, Math.min(880, b.x));
  ctx.fillStyle = "#dc2626";
  ctx.fillRect(bx - 32, GND_Y - 64, 64, 64);
  ctx.strokeStyle = "#7f1d1d"; ctx.lineWidth = 2.5;
  ctx.strokeRect(bx - 32, GND_Y - 64, 64, 64);
  glowText(`${state.m} kg`, bx, GND_Y - 26, { font: "bold 13px 'Malgun Gothic'", color: "#fff", align: "center" });
  // 당기는 힘 화살표
  if (state.F > 0) {
    const len = state.F * 2.2;
    ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(bx + 34, GND_Y - 32); ctx.lineTo(bx + 34 + Math.min(300, len), GND_Y - 32); ctx.stroke();
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath(); ctx.moveTo(bx + 34 + Math.min(300, len) + 14, GND_Y - 32); ctx.lineTo(bx + 34 + Math.min(300, len), GND_Y - 41); ctx.lineTo(bx + 34 + Math.min(300, len), GND_Y - 23); ctx.closePath(); ctx.fill();
    glowText(`F = ${state.F} N`, bx + 40 + Math.min(300, len), GND_Y - 38, { font: "bold 12px 'Malgun Gothic'", color: "#b45309" });
  }
  // 마찰력 화살표 (운동 중, 반대 방향)
  if (b.moving && b.friction > 0) {
    const len = b.friction * 2.2;
    ctx.strokeStyle = "#16a34a"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(bx - 34, GND_Y - 16); ctx.lineTo(bx - 34 - Math.min(280, len), GND_Y - 16); ctx.stroke();
    ctx.fillStyle = "#16a34a";
    ctx.beginPath(); ctx.moveTo(bx - 34 - Math.min(280, len) - 12, GND_Y - 16); ctx.lineTo(bx - 34 - Math.min(280, len), GND_Y - 24); ctx.lineTo(bx - 34 - Math.min(280, len), GND_Y - 8); ctx.closePath(); ctx.fill();
    glowText(`마찰 ${b.friction.toFixed(1)} N`, bx - 44 - Math.min(280, len), GND_Y - 24, { font: "bold 11px 'Malgun Gothic'", color: "#166534", align: "right" });
  }
  // 속도 표시
  glowText(`v = ${b.v.toFixed(2)} m/s`, 40, 70, { font: "bold 16px 'Malgun Gothic'", color: b.v > 0 ? "#166534" : "#64748b" });
  glowText(`x = ${b.x.toFixed(0)} cm`, 40, 94, { font: "12px 'Malgun Gothic'", color: "#64748b" });
  // 그래프: F vs 마찰력 (0~Fmax 구간 개념)
  const gx = 620, gy = 60, gw = 300, gh = 240;
  glowText("마찰력 특성 — 정지(=F) → 최대 μs·N → 운동 μk·N", gx, gy - 12, { font: "bold 12px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1;
  ctx.strokeRect(gx, gy, gw, gh);
  const sf2 = surf();
  const fMax = maxStaticF(state.m, sf2.us);
  const fK = kineticF(state.m, sf2.uk);
  const FmaxG = Math.max(60, state.F * 1.2);
  const fToY = f => gy + gh - f / FmaxG * gh;
  const fToX = f => gx + f / FmaxG * gw;
  // 이상 마찰 특성선
  ctx.strokeStyle = "#2563eb"; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(fToX(0), fToY(0));
  ctx.lineTo(fToX(fMax), fToY(fMax));          // 정지: 마찰=F (y=x)
  ctx.lineTo(fToX(fMax), fToY(fK));            // 움직이는 순간 급감
  ctx.lineTo(fToX(FmaxG), fToY(fK));           // 운동: 일정 μk·N
  ctx.stroke();
  // 현재 상태 점
  const curF = state.block.friction;
  ctx.fillStyle = "#dc2626";
  ctx.beginPath(); ctx.arc(fToX(state.F), fToY(curF), 6, 0, Math.PI * 2); ctx.fill();
  glowText(`μs = ${sf2.us} · μk = ${sf2.uk}`, gx + 8, gy + gh - 10, { font: "10.5px 'Malgun Gothic'", color: "#475569" });
  glowText("F (N) →", gx + gw - 6, gy + gh + 16, { font: "10.5px 'Malgun Gothic'", color: "#475569", align: "right" });
  glowText("마찰력 ↑", gx - 6, gy - 4, { font: "10.5px 'Malgun Gothic'", color: "#475569", align: "right" });
}

function drawSlope(sf) {
  const th = state.angle * Math.PI / 180;
  const m = state.m;
  const N = slopeNormal(m, state.angle);
  const Fg = slopeGravity(m, state.angle);
  const fMax = slopeMaxStatic(m, sf.us, state.angle);
  const thCrit = criticalAngle(sf.us);
  const st = slopeState(m, state.angle, sf.us, sf.uk, state.slopeBlk.v, 0);
  const baseX = 100, baseY = 430, slopeLen = 380;
  const topX = baseX + slopeLen * Math.cos(th);
  const topY = baseY - slopeLen * Math.sin(th);
  ctx.fillStyle = sf.color;
  ctx.beginPath(); ctx.moveTo(baseX, baseY); ctx.lineTo(topX, topY); ctx.lineTo(topX, baseY); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#292524"; ctx.lineWidth = 3; ctx.stroke();
  glowText("θ = " + state.angle + "°", baseX + 24, baseY - 10, { font: "bold 13px 'Malgun Gothic'", color: "#7c2d12" });
  const blkFrac = 0.4;
  const blkX = baseX + slopeLen * blkFrac * Math.cos(th);
  const blkY = baseY - slopeLen * blkFrac * Math.sin(th);
  const bobSize = 30 + m * 5;
  ctx.save();
  ctx.translate(blkX, blkY);
  ctx.rotate(-th);
  ctx.fillStyle = "#dc2626";
  ctx.fillRect(-bobSize / 2, -bobSize, bobSize, bobSize);
  ctx.strokeStyle = "#7f1d1d"; ctx.lineWidth = 2; ctx.strokeRect(-bobSize / 2, -bobSize, bobSize, bobSize);
  ctx.restore();
  glowText(m + " kg", blkX + bobSize / 2 + 4, blkY - bobSize / 2, { font: "bold 10.5px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 3.5;
  const dgx = -Math.cos(th), dgy = Math.sin(th);
  const arrowL = Fg * 2;
  ctx.beginPath(); ctx.moveTo(blkX, blkY - bobSize / 2); ctx.lineTo(blkX + dgx * arrowL, blkY - bobSize / 2 + dgy * arrowL); ctx.stroke();
  glowText("mg·sinθ = " + Fg.toFixed(1) + " N", blkX + dgx * arrowL - 10, blkY - bobSize / 2 + dgy * arrowL + 14, { font: "bold 10.5px 'Malgun Gothic'", color: "#dc2626", align: "right" });
  if (st.friction > 0.1) {
    ctx.strokeStyle = "#16a34a"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(blkX, blkY - bobSize / 2); ctx.lineTo(blkX + Math.cos(th) * st.friction * 2, blkY - bobSize / 2 - Math.sin(th) * st.friction * 2); ctx.stroke();
    glowText("마찰 " + st.friction.toFixed(1) + " N", blkX + Math.cos(th) * st.friction * 2 + 8, blkY - bobSize / 2 - Math.sin(th) * st.friction * 2, { font: "bold 10.5px 'Malgun Gothic'", color: "#166534" });
  }
  ctx.strokeStyle = "#2563eb"; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(blkX, blkY - bobSize / 2); ctx.lineTo(blkX + Math.sin(th) * N * 0.6, blkY - bobSize / 2 - Math.cos(th) * N * 0.6); ctx.stroke();
  glowText("N = mg·cosθ", blkX + Math.sin(th) * N * 0.6 + 6, blkY - bobSize / 2 - Math.cos(th) * N * 0.6, { font: "bold 10px 'Malgun Gothic'", color: "#1d4ed8" });
  glowText("θcrit = " + thCrit.toFixed(1) + "°", baseX + slopeLen + 10, topY + 10, { font: "bold 12px 'Malgun Gothic'", color: state.angle > thCrit ? "#dc2626" : "#166534" });
  glowText(state.angle > thCrit ? "미끄러짐!" : "정지", baseX + slopeLen + 10, topY + 28, { font: "bold 13px 'Malgun Gothic'", color: state.angle > thCrit ? "#dc2626" : "#166534" });
  glowText("N = mg·cosθ · mg·sinθ vs μs·N", baseX, baseY + 22, { font: "11px 'Malgun Gothic'", color: "#475569" });
  glowText("미끄러질 때: a = g(sinθ − μk·cosθ)", baseX, baseY + 40, { font: "11px 'Malgun Gothic'", color: "#475569" });
  const gx = 620, gy = 60, gw = 300, gh = 240;
  glowText("θ와 마찰 — 임계각 θcrit 초과 시 미끄러짐", gx, gy - 12, { font: "bold 11.5px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1;
  ctx.strokeRect(gx, gy, gw, gh);
  const thMax = 45;
  const thToX = th2 => gx + th2 / thMax * gw;
  const critX = thToX(thCrit);
  ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 3]);
  ctx.beginPath(); ctx.moveTo(critX, gy); ctx.lineTo(critX, gy + gh); ctx.stroke();
  ctx.setLineDash([]);
  glowText("θcrit", critX + 4, gy + 14, { font: "bold 10px 'Malgun Gothic'", color: "#dc2626" });
  ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let a = 0; a <= thMax; a += 1) {
    const xx = thToX(a), yy = gy + gh - (slopeGravity(m, a) / (m * G_ACC)) * gh * 0.8;
    a === 0 ? ctx.moveTo(xx, yy) : ctx.lineTo(xx, yy);
  }
  ctx.stroke();
  ctx.strokeStyle = "#16a34a"; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let a = 0; a <= thMax; a += 1) {
    const xx = thToX(a), yy = gy + gh - (slopeMaxStatic(m, sf.us, a) / (m * G_ACC)) * gh * 0.8;
    a === 0 ? ctx.moveTo(xx, yy) : ctx.lineTo(xx, yy);
  }
  ctx.stroke();
  glowText("빨강: mg·sinθ (증가)", gx + 8, gy + gh - 24, { font: "10px 'Malgun Gothic'", color: "#dc2626" });
  glowText("초록: μs·N (감소) — 교차 = θcrit", gx + 8, gy + gh - 8, { font: "10px 'Malgun Gothic'", color: "#166534" });
  const curX = thToX(state.angle);
  ctx.fillStyle = "#f59e0b";
  ctx.beginPath(); ctx.arc(curX, gy + gh - (Fg / (m * G_ACC)) * gh * 0.8, 5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(curX, gy + gh - (fMax / (m * G_ACC)) * gh * 0.8, 5, 0, Math.PI * 2); ctx.fill();
}

/* ---------- 루프 ---------- */
let lastT = 0;
function loop(t) {
  const dt = Math.min(0.04, (t - lastT) / 1000 || 0.016);
  lastT = t;
  state.time += dt;
  stepBlock(state.block, state.F, state.m, surf().us, surf().uk, dt);
  draw();
  updateLive();
  requestAnimationFrame(loop);
}

/* ---------- 초기화 ---------- */
function init() {
  const sel = $("#surf-select");
  sel.innerHTML = SURFACES.map((s2, i) => `<option value="${i}" ${i === state.surfI ? "selected" : ""}>${s2.name} (μs ${s2.us} · μk ${s2.uk})</option>`).join("");
  sel.addEventListener("change", ev => { state.surfI = parseInt(ev.target.value, 10); resetPos(); updateLive(); });
  $("#m-slider").addEventListener("input", ev => { state.m = parseFloat(ev.target.value); $("#m-out").textContent = state.m.toFixed(1) + " kg"; updateLive(); });
  $("#f-slider").addEventListener("input", ev => { state.F = parseInt(ev.target.value, 10); $("#f-out").textContent = state.F + " N"; updateLive(); });
  document.querySelectorAll(".quick-btns .qbtn[data-f]").forEach(b => b.addEventListener("click", () => {
    state.F = parseFloat(b.dataset.f);
    $("#f-slider").value = state.F;
    $("#f-out").textContent = state.F + " N";
    document.querySelectorAll(".quick-btns .qbtn[data-f]").forEach(x => x.classList.toggle("on", x === b));
    updateLive();
  }));
  $("#zero-btn").addEventListener("click", resetPos);
  $("#btn-flat").addEventListener("click", () => setMode2("flat"));
  $("#btn-slope").addEventListener("click", () => setMode2("slope"));
  $("#slope-slider").addEventListener("input", ev => { state.angle = parseInt(ev.target.value, 10); $("#slope-out").textContent = state.angle + "°"; resetPos(); updateLive(); });
  function setMode2(m) {
    state.mode = m;
    const fb = $("#btn-flat"), sb = $("#btn-slope");
    fb.classList.toggle("on", m === "flat"); fb.classList.toggle("ghost", m !== "flat");
    sb.classList.toggle("on", m === "slope"); sb.classList.toggle("ghost", m !== "slope");
    $("#slope-ctl").style.display = m === "slope" ? "" : "none";
    const fRow = $("#f-slider").closest(".ctrl-row");
    if (fRow) fRow.style.display = m === "flat" ? "" : "none";
    const qb = $("#f-slider").closest(".quick-btns");
    if (qb) qb.style.display = m === "flat" ? "" : "none";
    resetPos();
    updateLive();
  }
  setMode2("flat");
  updateLive();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { state, resetPos, updateLive, draw, normalForce, maxStaticF, kineticF, frictionState, stepBlock, SURFACES };
}
