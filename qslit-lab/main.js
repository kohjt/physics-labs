/* 전자 이중 슬릿 실험실 — 물질파 간섭·관측 효과 (12전양03-01, 교육과정 모의실험 명시) */
"use strict";
const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);
if (typeof require !== "undefined" && typeof electronVelocity === "undefined") Object.assign(globalThis, require("./qslit.js"));

const state = { V: 50, L: 1.0, d: 1e-6, observed: false, hits: [], time: 0, auto: true };

function cur() {
  const v = electronVelocity(state.V);
  const lam = debroglieWavelength(9.109e-31, v);
  const spacing = fringeSpacing(lam, state.L, state.d);
  return { v, lam, spacing };
}

function updateLive() {
  const c = cur();
  $("#qs-out").innerHTML = `<span class="badge-on ${state.observed ? "red" : "green"}">${state.observed ? "관측 중 — 간섭 소멸!" : "무관측 — 간섭 발생"}</span><br>
    <div class="data-card blue"><div class="dc-label">드 브로이 λ</div><div class="dc-value">${(c.lam * 1e9).toFixed(3)}</div><div class="dc-unit">nm</div></div>
    <div class="data-card orange"><div class="dc-label">무늬 간격</div><div class="dc-value">${(c.spacing * 1e6).toFixed(1)}</div><div class="dc-unit">µm</div></div>
    <div class="data-card green"><div class="dc-label">전자 속도</div><div class="dc-value">${(c.v / 1e6).toFixed(2)}</div><div class="dc-unit">Mm/s</div></div><br>
    가속 전압 V = ${state.V} V → v = √(2eV/m) = ${(c.v / 1e6).toFixed(2)} × 10⁶ m/s<br>
    λ = h/(mv) = 6.626×10⁻³⁴/(9.109×10⁻³¹ × ${(c.v / 1e6).toFixed(2)}×10⁶) = <b>${(c.lam * 1e9).toFixed(3)} nm</b><br>
    Δy = λL/d = λ×${state.L}/${(state.d * 1e9).toFixed(0)}nm = <b>${(c.spacing * 1e6).toFixed(1)} µm</b><br>
    도착 전자: <b>${state.hits.length}개</b> — 하나씩 쏴도 시간이 지나면 간섭 무늬가 축적!<br>
    <span class="hint">${state.observed ? "슬릿에 관측 장치를 두면 전자가 어느 슬릿을 지나는지 알게 되고, 파동 성분이 무너져(cos⁺항 소멸) 단일 슬릿 회절만 남는다." : "전자는 하나씩 도착하지만 장기적으로 간섭 무늬(cos²) 형태로 쌓인다 — 파동과 입자의 이중성!"}</span>`;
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
  glowText("전자 이중 슬릿 — 물질파 간섭 (하나씩 쏴도 간섭 무늬가 만들어진다)", 24, 40, { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  // 실험 장치 (좌→우: 전자총, 슬릿, 스크린)
  const ex = 40, ey = 120, ew = 420, eh = 360;
  // 전자총
  ctx.fillStyle = "#7c2d12"; ctx.fillRect(ex, ey + eh / 2 - 15, 40, 30);
  glowText("전자총", ex + 20, ey + eh / 2 + 36, { font: "bold 11px 'Malgun Gothic'", color: "#7c2d12", align: "center" });
  // 슬릿
  const slitX = ex + 180;
  ctx.fillStyle = "#334155"; ctx.fillRect(slitX - 3, ey + 20, 6, eh - 40);
  const gap = 24;
  ctx.fillStyle = "#f5f2ea";
  ctx.fillRect(slitX - 3, ey + eh / 2 - gap / 2 - 30, 6, 30);
  ctx.fillRect(slitX - 3, ey + eh / 2 + gap / 2, 6, 30);
  glowText("이중 슬릿 d", slitX, ey - 8, { font: "bold 11px 'Malgun Gothic'", color: "#1e293b", align: "center" });
  if (state.observed) {
    ctx.fillStyle = "#dc2626"; ctx.fillRect(slitX - 8, ey + eh / 2 - gap / 2 - 36, 16, 8);
    ctx.fillRect(slitX - 8, ey + eh / 2 + gap / 2 + 28, 16, 8);
    glowText("👁 관측기", slitX, ey + eh + 20, { font: "bold 11px 'Malgun Gothic'", color: "#dc2626", align: "center" });
  }
  // 스크린
  const scrX = ex + 380;
  ctx.fillStyle = "#94a3b8"; ctx.fillRect(scrX, ey + 10, 12, eh - 20);
  // 전자 도착 누적
  state.hits.forEach(h => {
    const py = ey + eh / 2 - h / (6 * c.spacing * 1e6 / 1) * (eh / 2 - 20);
    ctx.fillStyle = "rgba(124,45,18,.6)";
    ctx.beginPath(); ctx.arc(scrX + 14, ey + eh / 2 + Math.max(-(eh / 2 - 20), Math.min(eh / 2 - 20, (h / c.spacing) * (eh / 2 - 20) * 0.02)), 1.8, 0, Math.PI * 2); ctx.fill();
  });
  // 간섭 무늬 예측 곡선 (스크린 오른쪽)
  const gx = scrX + 40, gy = ey, gw = 180, gh = eh;
  glowText("이론 강도 I(y)", gx + gw / 2, gy - 8, { font: "bold 11px 'Malgun Gothic'", color: "#1e293b", align: "center" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1; ctx.strokeRect(gx, gy, gw, gh);
  ctx.strokeStyle = state.observed ? "#dc2626" : "#16a34a"; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let py = 0; py <= gh; py++) {
    const yy = (py - gh / 2) / (gh / 2) * (6 * c.spacing);
    const I = state.observed ? intensityObserved(yy, c.lam, state.L, state.d / 4) : intensity(yy, c.lam, state.L, state.d, state.d / 4);
    const px = gx + I * (gw - 10);
    py === 0 ? ctx.moveTo(px, gy + py) : ctx.lineTo(px, gy + py);
  }
  ctx.stroke();
  glowText(state.observed ? "관측: 회절만 (간섭 소멸)" : "무관측: cos² 간섭 무늬", gx + gw / 2, gy + gh + 18, { font: "bold 11px 'Malgun Gothic'", color: state.observed ? "#dc2626" : "#166534", align: "center" });
  // 스크린 무늬 막대
  const hy = ey + eh + 40;
  glowText("스크린 누적 패턴 (위→아래가 y 방향)", 60, hy - 12, { font: "bold 12px 'Malgun Gothic'", color: "#1e293b" });
  const hb = 60, hw = 420;
  const bins = 40;
  const cnt = new Array(bins).fill(0);
  state.hits.forEach(h => {
    const bin = Math.floor((h / (c.spacing * 6)) * bins / 2 + bins / 2);
    if (bin >= 0 && bin < bins) cnt[bin]++;
  });
  const maxC = Math.max(...cnt, 1);
  cnt.forEach((cc, i) => {
    const bh2 = cc / maxC * 50;
    ctx.fillStyle = "#7c2d12";
    ctx.fillRect(60 + i * (hw / bins), hy + 60 - bh2, hw / bins - 2, bh2);
  });
  ctx.strokeStyle = "#64748b"; ctx.strokeRect(60, hy + 10, hw, 50);
}
function loop() {
  state.time += 0.016;
  if (state.auto && state.hits.length < 3000) {
    for (let i = 0; i < 2; i++) {
      const c = cur();
      const y = state.observed ? electronHit(c.lam, state.L, state.d * 2, state.d / 4) : electronHit(c.lam, state.L, state.d, state.d / 4);
      state.hits.push(y);
    }
  }
  updateLive(); draw();
  requestAnimationFrame(loop);
}
function init() {
  $("#v-slider").addEventListener("input", ev => { state.V = parseInt(ev.target.value, 10); $("#v-out").textContent = state.V + " V"; state.hits = []; });
  $("#obs-btn").addEventListener("click", () => { state.observed = !state.observed; $("#obs-btn").textContent = state.observed ? "👁 관측 중지" : "👁 관측 장치 설치"; $("#obs-btn").classList.toggle("on", state.observed); state.hits = []; updateLive(); });
  $("#clear-btn").addEventListener("click", () => { state.hits = []; });
  updateLive();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") { document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init(); }
if (typeof module !== "undefined" && module.exports) module.exports = { state, updateLive, draw, cur, electronHit, intensity, intensityObserved, electronVelocity, debroglieWavelength, fringeSpacing };
