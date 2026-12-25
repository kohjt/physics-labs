/* 손 반응 시간 측정 실험실 (일반물리학실험Ⅰ #2) */
"use strict";
const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);

const G = 9.8;
/* 낙하 거리 → 시간: h = ½gt² → t = √(2h/g) */
function fallTime(h, g) { g = g || G; return Math.sqrt(2 * h / g); }
/* 시간 → 거리 */
function fallDistance(t, g) { g = g || G; return 0.5 * g * t * t; }
/* 통계 */
function mean(a) { return a.reduce((s, v) => s + v, 0) / (a.length || 1); }
function stdev(a) {
  if (a.length < 2) return 0;
  const m = mean(a);
  return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1));
}
if (typeof module !== "undefined" && module.exports) module.exports = { fallTime, fallDistance, mean, stdev, G };

const state = { dropT: 0, dropping: false, h: 0, trials: [], t0: 0, time: 0, signal: false };
function updateLive() {
  const ts = state.trials;
  const m = mean(ts), sd = stdev(ts);
  $("#rt-out").innerHTML = `<span class="badge-on ${ts.length >= 5 ? "green" : "blue"}">측정 ${ts.length}회</span><br>
    <div class="data-card blue"><div class="dc-label">평균 반응시간</div><div class="dc-value">${(m * 1000).toFixed(0)}</div><div class="dc-unit">ms</div></div>
    <div class="data-card orange"><div class="dc-label">표준편차</div><div class="dc-value">${(sd * 1000).toFixed(1)}</div><div class="dc-unit">ms</div></div>
    <div class="data-card green"><div class="dc-label">낙하 거리(평균)</div><div class="dc-value">${(fallDistance(m) * 100).toFixed(1)}</div><div class="dc-unit">cm</div></div><br>
    t = √(2h/g) — 자를 놓은 순간부터 잡을 때까지 낙하 거리 h로 반응시간 계산<br>
    사람의 평균 반응시간은 약 <b>200~250 ms</b> (자 낙하로 환산하면 20~30 cm)<br>
    표준편차가 크면 집중력·연습 효과가 큼 — 여러 번 재서 평균을 쓴다<br>
    <span class="hint">측정 원리: 실험자가 자를 놓는 순간(신호)을 보고 손으로 잡는다. 이 사이 자유낙하한 거리 h를 읽으면 t = √(2h/g). 시각 자극 → 뇌 처리 → 근육 반응의 총 지연이 반응시간이다.</span>`;
}
const canvas = typeof document !== "undefined" ? document.getElementById("bench") : null;
let ctx = null;
if (canvas) { try { ctx = canvas.getContext("2d"); } catch (e) { ctx = null; } }
function glowText(t, x, y, o) { o = o || {}; ctx.save(); ctx.font = o.font || "13px 'Malgun Gothic'"; ctx.textAlign = o.align || "left"; ctx.fillStyle = o.color || "#1e293b"; ctx.fillText(t, x, y); ctx.restore(); }
function draw() {
  if (!ctx) return;
  ctx.fillStyle = "#f5f2ea"; ctx.fillRect(0, 0, CW, CH);
  ctx.strokeStyle = "#b0a684"; ctx.lineWidth = 4; ctx.strokeRect(4, 4, CW - 8, CH - 8);
  glowText("손 반응 시간 측정 — 자유낙하 이용", 24, 40, { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  // 자(ruler)
  const rx = 300, ry = 90;
  ctx.fillStyle = "#fef3c7"; ctx.fillRect(rx, ry, 46, 300);
  ctx.strokeStyle = "#b45309"; ctx.lineWidth = 2; ctx.strokeRect(rx, ry, 46, 300);
  for (let i = 0; i <= 30; i++) {
    const y = ry + i * 10;
    ctx.strokeStyle = "#92400e"; ctx.lineWidth = i % 5 === 0 ? 1.6 : 1;
    ctx.beginPath(); ctx.moveTo(rx, y); ctx.lineTo(rx + (i % 5 === 0 ? 24 : 12), y); ctx.stroke();
    if (i % 5 === 0) glowText(String(i), rx + 28, y + 4, { font: "9px 'Malgun Gothic'", color: "#92400e" });
  }
  glowText("자 (cm)", rx - 44, ry - 8, { font: "bold 11px 'Malgun Gothic'", color: "#92400e", align: "center" });
  // 손 (아래)
  const handY = ry + Math.min(300, Math.max(30, (state.signal ? state.h : 0) * 900));
  ctx.fillStyle = "#fbbf24";
  ctx.beginPath(); ctx.ellipse(rx - 34, handY, 26, 16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#b45309"; ctx.lineWidth = 2; ctx.stroke();
  glowText("손", rx - 34, handY + 30, { font: "bold 10.5px 'Malgun Gothic'", color: "#92400e", align: "center" });
  if (state.dropping) {
    glowText("낙하 중...", rx + 80, handY - 20, { font: "bold 13px 'Malgun Gothic'", color: "#dc2626" });
  }
  // 안내
  glowText(state.dropping ? "지금 잡으세요! (화면 클릭)" : "▶ 시작 버튼을 누르고, 자가 떨어지면 화면을 클릭", 480, ry + 330,
    { font: "bold 13px 'Malgun Gothic'", color: state.dropping ? "#dc2626" : "#475569", align: "center" });
  // 측정 기록
  const gx = 560, gy = 90, gw = 340, gh = 250;
  glowText("측정 기록 (반응시간)", gx, gy - 12, { font: "bold 11.5px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1; ctx.strokeRect(gx, gy, gw, gh);
  const maxT = 0.5;
  state.trials.forEach((t, i) => {
    const x = gx + 20 + i * Math.min(28, (gw - 40) / 12);
    const hgt = Math.min(gh - 10, t / maxT * gh);
    ctx.fillStyle = "#2563eb";
    ctx.fillRect(x, gy + gh - hgt, 10, hgt);
    glowText(`${(t * 1000).toFixed(0)}`, x + 5, gy + gh + 14, { font: "8.5px 'Malgun Gothic'", color: "#64748b", align: "center" });
  });
  if (state.trials.length) {
    const m = mean(state.trials);
    ctx.strokeStyle = "#dc2626"; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(gx, gy + gh - m / maxT * gh); ctx.lineTo(gx + gw, gy + gh - m / maxT * gh); ctx.stroke(); ctx.setLineDash([]);
    glowText(`평균 ${(m * 1000).toFixed(0)} ms`, gx + gw - 6, gy + gh - m / maxT * gh - 6, { font: "bold 10.5px 'Malgun Gothic'", color: "#b91c1c", align: "right" });
  }
  glowText("t = √(2h/g)", 90, CH - 40, { font: "bold 13px 'Malgun Gothic'", color: "#475569" });
}
function loop() {
  state.time += 0.016;
  if (state.dropping) {
    const el = (performance_now() - state.t0) / 1000;
    state.h = fallDistance(el);
    if (state.h > 0.35) { state.dropping = false; state.h = 0; }
  }
  draw(); requestAnimationFrame(loop);
}
function performance_now() { return typeof performance !== "undefined" ? performance.now() : Date.now(); }
function init() {
  const capture = () => {
    if (!state.dropping) return;
    const el = (performance_now() - state.t0) / 1000;
    state.dropping = false;
    if (el > 0.05 && el < 1.2) state.trials.push(el);
    state.h = 0;
    updateLive();
  };
  $("#start-btn").addEventListener("click", (e) => {
    e.stopPropagation();
    state.dropping = false; state.h = 0;
    state.t0 = performance_now() + 900;      // 0.9초 뒤 낙하 시작
    state.dropping = true;
    setTimeout(() => { state.t0 = performance_now(); }, 900);
    state.trialsSnapshot = true;
  });
  $("#reset-btn").addEventListener("click", (e) => { e.stopPropagation(); state.trials = []; updateLive(); });
  document.addEventListener("click", (e) => { if (e.target.id !== "start-btn" && e.target.id !== "reset-btn") capture(); });
  updateLive();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") { document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init(); }
if (typeof module !== "undefined" && module.exports) module.exports = { state, updateLive, draw, fallTime, fallDistance, mean, stdev };
