/* 수소 스펙트럼 실험실 — 발머 계열·에너지 준위 (12전양03-04) */
"use strict";
const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);
if (typeof require !== "undefined" && typeof rydberg === "undefined") Object.assign(globalThis, require("./spectrum.js"));

const state = { series: 2, n2max: 8, time: 0 };

const SERIES = [
  { n1: 1, name: "라이머", range: "자외선", icon: "⚫" },
  { n1: 2, name: "발머", range: "가시광선", icon: "🌈" },
  { n1: 3, name: "파셴", range: "적외선", icon: "🔴" },
];

function cur() {
  const s = SERIES.find(x => x.n1 === state.series);
  const lines = seriesLines(state.series, state.n2max).filter(l => l.lam > 100 && l.lam < 2000);
  return { s, lines };
}

function updateLive() {
  const c = cur();
  const vis = c.lines.filter(l => l.lam >= 380 && l.lam <= 780);
  $("#spec-out").innerHTML = `<span class="badge-on blue">${c.s.icon} ${c.s.name} 계열 — ${c.s.range}</span><br>
    <div class="data-card blue"><div class="dc-label">줄 수</div><div class="dc-value">${c.lines.length}</div><div class="dc-unit"></div></div>
    <div class="data-card green"><div class="dc-label">가시광선</div><div class="dc-value">${vis.length}</div><div class="dc-unit">줄</div></div><br>
    <b>리드버그 공식</b>: 1/λ = R(1/n₁² − 1/n₂²) · R = 1.097×10⁷ m⁻¹<br>
    전이 n₂ → n₁ = ${state.series}: ΔE = −13.6/n₁² − (−13.6/n₂²) = <b>${transitionEnergy(state.series, state.series + 1).toFixed(2)} eV</b> (첫 줄)<br>
    ${vis.map(l => `${l.n2}→${state.series}: λ = ${l.lam.toFixed(0)} nm (${lambdaToRGB(l.lam) ? "가시" : "?"})`).join(" · ") || "가시광선 없음"}<br>
    <span class="hint">수소 원자의 에너지 준위는 E_n = −13.6/n² eV — 불연속! 전자가 높은 준위에서 낮은 준위로 떨어질 때 빛을 내는데, 그 빛의 파장은 특정 값만 존재 (선 스펙트럼).</span>`;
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
  glowText("수소 원자 스펙트럼 — 에너지 준위와 방출선", 24, 40, { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  // 에너지 준위 다이어그램 (좌)
  const ex = 80, ey = 80, ew = 300, eh = 400;
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1; ctx.strokeRect(ex, ey, ew, eh);
  glowText("에너지 준위 (E_n = −13.6/n² eV)", ex + ew / 2, ey - 12, { font: "bold 12px 'Malgun Gothic'", color: "#1e293b", align: "center" });
  const yOf = E => ey + eh - ((E + 13.6) / 13.6) * eh * 0.85 - 20;
  // 준위 선들
  for (let n = 1; n <= 6; n++) {
    const E = energyLevel(n);
    const yy = yOf(E);
    ctx.strokeStyle = "#334155"; ctx.lineWidth = n === 1 ? 2.5 : 1.5;
    ctx.beginPath(); ctx.moveTo(ex + 30, yy); ctx.lineTo(ex + ew - 30, yy); ctx.stroke();
    glowText(`n=${n}  ${E.toFixed(2)} eV`, ex + 34, yy - 5, { font: "bold 11px 'Malgun Gothic'", color: "#1e293b" });
  }
  // 전이 화살표 (n₂ → n₁)
  c.lines.slice(0, 5).forEach(l => {
    const y1 = yOf(energyLevel(l.n1));
    const y2 = yOf(energyLevel(l.n2));
    const rgb = lambdaToRGB(l.lam) || [128, 128, 128];
    ctx.strokeStyle = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
    ctx.lineWidth = 2.5;
    const ax = ex + 180 + (l.n2 - l.n1 - 1) * 22;
    ctx.beginPath(); ctx.moveTo(ax, y2); ctx.lineTo(ax, y1 - 6); ctx.stroke();
    // 화살촉
    ctx.beginPath(); ctx.moveTo(ax, y1 - 6); ctx.lineTo(ax - 5, y1 - 14); ctx.lineTo(ax + 5, y1 - 14); ctx.closePath();
    ctx.fillStyle = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`; ctx.fill();
  });
  // 스펙트럼 (우측 하단 — 분광기 화면)
  const sx = 440, sy = 300, sw = 460, sh = 180;
  glowText("분광기 화면 — 방출선", sx + sw / 2, sy - 12, { font: "bold 12px 'Malgun Gothic'", color: "#1e293b", align: "center" });
  // 검은 배경 + 색 띠
  ctx.fillStyle = "#0f0f0f"; ctx.fillRect(sx, sy, sw, sh);
  // 가시광선 범위 축 (연속 배경 약하게)
  for (let px = 0; px < sw; px++) {
    const lam = 380 + px / sw * 400;
    if (lam > 780) break;
    const rgb = lambdaToRGB(lam);
    ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},.12)`;
    ctx.fillRect(sx + px, sy, 1, sh);
  }
  // 스펙트럼 선
  c.lines.forEach(l => {
    if (l.lam < 380 || l.lam > 780) return;
    const px = sx + (l.lam - 380) / 400 * sw;
    const rgb = lambdaToRGB(l.lam);
    ctx.fillStyle = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
    ctx.fillRect(px - 2, sy, 4, sh);
    glowText(`${l.lam.toFixed(0)}`, px, sy + sh + 14, { font: "9.5px 'Malgun Gothic'", color: "#94a3b8", align: "center" });
  });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1; ctx.strokeRect(sx, sy, sw, sh);
  glowText("380 nm", sx, sy + sh + 26, { font: "9.5px 'Malgun Gothic'", color: "#475569" });
  glowText("780 nm", sx + sw, sy + sh + 26, { font: "9.5px 'Malgun Gothic'", color: "#475569", align: "right" });
  // 파장 축 안내
  glowText("가시광선 밖(자외·적외) 선은 표시 안 함 — 분광기 범위", sx, sy - 28, { font: "10.5px 'Malgun Gothic'", color: "#64748b" });
  // 우측 상단: 스펙트럼 설명 카드
  const ix = 440, iy = 70;
  glowText("선 스펙트럼 의미", ix, iy - 8, { font: "bold 12px 'Malgun Gothic'", color: "#1e293b" });
  ["① 전자 준위가 불연속 (−13.6/n² eV)", "② 낮은 준위로 떨어질 때 빛 방출", "③ ΔE = E_낮음 − E_높음 → 파장 결정", "④ λ = 1240/ΔE[nm·eV] — 특정 값만!", "⑤ 원자마다 고유 스펙트럼 (지문 같은 역할)"].forEach((n, i) =>
    glowText(n, ix, iy + 16 + i * 26, { font: "11.5px 'Malgun Gothic'", color: "#475569" }));
  const vis = c.lines.filter(l => l.lam >= 380 && l.lam <= 780);
  if (vis.length) {
    glowText(`발머 가시광선 4줄: ${vis.map(l => l.lam.toFixed(0)).join(" · ")} nm`, ix, iy + 16 + 5 * 26 + 10, { font: "bold 11.5px 'Malgun Gothic'", color: "#166534" });
  }
}
function loop() { state.time += 0.016; draw(); requestAnimationFrame(loop); }
function init() {
  document.querySelectorAll("[data-s]").forEach(b => b.addEventListener("click", () => {
    state.series = parseInt(b.dataset.s, 10);
    document.querySelectorAll("[data-s]").forEach(x => x.classList.toggle("on", x === b));
    updateLive();
  }));
  updateLive();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") { document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init(); }
if (typeof module !== "undefined" && module.exports) module.exports = { state, updateLive, draw, cur, rydberg, seriesLines, energyLevel, transitionEnergy, balmerVisible, lambdaToRGB, SERIES };
