/* ============================================================
 * 동전 확률 실험실 — 메인 앱
 * 동전 N개(앞·뒤 1/2)를 한 번 던져 앞면 개수 k(0~N)를 누적
 * 누적 분포를 이항분포 B(N, 1/2)와 비교 + 평균·분산 비교
 * ============================================================ */

"use strict";

const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);

const state = {
  n: 10,                            // 동전 개수
  counts: [],                       // counts[k] = 앞면 k개 누적
  trials: 0,
  last: null,                       // 마지막 던짐 앞면 개수
  auto: false,
  time: 0,
};

const rng = Math.random;
let probs = [];                     // 이론 확률 (N 변경 시 갱신)

function ensureCounts() {
  probs = binomialProbs(state.n);
  if (state.counts.length !== state.n + 1) {
    state.counts = Array.from({ length: state.n + 1 }, () => 0);
    state.trials = 0;
    state.last = null;
  }
}

/* ---------- 시행 ---------- */
function runTrials(n2) {
  ensureCounts();
  for (let i = 0; i < n2; i++) {
    const k = tossCoins(rng, state.n);
    state.counts[k]++;
    state.trials++;
    state.last = k;
  }
  renderTable();
}

function resetAll() {
  state.counts = Array.from({ length: state.n + 1 }, () => 0);
  state.trials = 0;
  state.last = null;
  renderTable();
}

function setN(n2) {
  state.n = n2;
  state.counts = Array.from({ length: n2 + 1 }, () => 0);
  state.trials = 0;
  state.last = null;
  probs = binomialProbs(n2);
  renderTable();
}

/* ---------- 표·요약 (HTML) ---------- */
function renderTable() {
  ensureCounts();
  const rows = state.counts.map((c, k) => {
    const fe = state.trials ? c / state.trials * 100 : 0;
    const th = probs[k] * 100;
    const diff = state.trials ? fe - th : 0;
    return `<tr><td><b>${k}</b>개</td><td>${c.toLocaleString()}</td>
      <td>${state.trials ? fe.toFixed(2) : "—"}%</td>
      <td>${th.toFixed(2)}%</td>
      <td>${state.trials ? (diff > 0 ? "+" : "") + diff.toFixed(2) : "—"}%p</td></tr>`;
  }).join("");
  $("#table-out").innerHTML = `<table class="stat"><tr><th>앞 개수</th><th>누적</th><th>실험 확률</th><th>이론 확률</th><th>차이</th></tr>${rows}</table>`;

  const sumEl = $("#sum-out");
  if (!state.trials) { sumEl.innerHTML = "아직 시행 전입니다. [1회] 또는 [1,000회]를 눌러 보세요."; return; }
  const st = sampleStats(state.counts);
  const meanTh = state.n * 0.5, varTh = state.n * 0.25;
  sumEl.innerHTML = `총 시행 <b>${state.trials.toLocaleString()}</b>회 (N=${state.n})<br>
    앞면 개수 평균 — 표본 <b>${st.mean.toFixed(3)}</b> vs 이론 N/2 = <b>${meanTh.toFixed(1)}</b><br>
    분산 — 표본 <b>${st.varr.toFixed(3)}</b> vs 이론 N/4 = <b>${varTh.toFixed(2)}</b><br>
    <span class="hint">큰 수의 법칙: 시행이 쌓일수록 표본 평균·분산이 이론값에 수렴합니다.</span>`;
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

function draw() {
  if (!ctx) return;
  ctx.fillStyle = "#f5f2ea"; ctx.fillRect(0, 0, CW, CH);
  ctx.strokeStyle = "#b0a684"; ctx.lineWidth = 4; ctx.strokeRect(4, 4, CW - 8, CH - 8);
  glowText(`동전 ${state.n}개 던지기 — 앞·뒤 확률 1/2 · 총 시행 ${state.trials.toLocaleString()}회`, 24, 34,
    { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  drawLast();
  drawHist();
  drawEnvelope();
}

/* 마지막 던짐 — 동전 N개 일렬 (앞면 ● / 뒷면 ○) */
function drawLast() {
  const n2 = state.n;
  const x0 = 50, y0 = 80, maxW = 860;
  const cd = Math.min(30, maxW / n2);
  const r = cd * 0.42;
  glowText("마지막 시행 — ● 앞면 ○ 뒷면", x0, y0 - 12, { font: "bold 12.5px 'Malgun Gothic'", color: "#1e293b" });
  for (let i = 0; i < n2; i++) {
    const cx = x0 + cd / 2 + i * cd;
    const head = state.last != null && i < state.last;   // 앞면 k개를 왼쪽에 표시
    ctx.beginPath(); ctx.arc(cx, y0 + 20, r, 0, Math.PI * 2);
    ctx.fillStyle = head ? "#fbbf24" : "#e7e5e4";
    ctx.fill();
    ctx.strokeStyle = head ? "#b45309" : "#a8a29e";
    ctx.lineWidth = 1.5; ctx.stroke();
    glowText(head ? "앞" : "뒷", cx, y0 + 25, { font: `bold ${Math.max(9, r * 0.8)}px 'Malgun Gothic'`, color: head ? "#92400e" : "#78716c", align: "center" });
  }
  if (state.last != null) {
    glowText(`앞면 ${state.last}개 / 뒷면 ${state.n - state.last}개 — 이항계수 C(${state.n},${state.last}) = ${comb(state.n, state.last).toLocaleString()}`,
      x0, y0 + 62, { font: "bold 15px 'Malgun Gothic'", color: "#166534" });
  } else glowText("동전을 던져 보세요 — [1회] 버튼", x0, y0 + 62, { font: "bold 15px 'Malgun Gothic'", color: "#64748b" });
}

/* 히스토그램: 실험 막대 + 이론 곡선 */
function drawHist() {
  const x0 = 60, y0 = 200, w2 = 850, h2 = 250;
  glowText("앞면 개수 분포 — 실험(막대) vs 이론(이항분포 곡선)", x0, y0 - 14, { font: "bold 13px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1;
  ctx.strokeRect(x0, y0, w2, h2);
  const n2 = state.n;
  const bw = w2 / (n2 + 1);
  const maxP = Math.max(0.12, Math.max(...probs) * 1.15);
  const pToPx = p => y0 + h2 - p / maxP * h2;
  // 이론 곡선 (정 다각형 모양)
  ctx.strokeStyle = "#1e293b"; ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  probs.forEach((p, k) => {
    const px = x0 + bw / 2 + k * bw, py = pToPx(p);
    k === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  });
  ctx.stroke();
  ctx.setLineDash([]);
  // 실험 막대
  state.counts.forEach((c, k) => {
    const fe = state.trials ? c / state.trials : 0;
    const bh = fe / maxP * h2;
    const cx = x0 + bw / 2 + k * bw;
    ctx.fillStyle = k === state.last ? "#f59e0b" : "rgba(59,130,246,.75)";
    ctx.fillRect(cx - bw * 0.36, y0 + h2 - bh, bw * 0.72, bh);
    glowText(state.trials ? (fe * 100).toFixed(1) : "—", cx, y0 + h2 - bh - 5,
      { font: "10px 'Malgun Gothic'", color: "#334155", align: "center" });
    glowText(k + "", cx, y0 + h2 + 18, { font: "bold 12px 'Malgun Gothic'", color: "#1e293b", align: "center" });
  });
  glowText("앞면 개수 k", x0 + w2 / 2, y0 + h2 + 40, { font: "bold 12px 'Malgun Gothic'", color: "#475569", align: "center" });
  glowText((maxP * 100).toFixed(0) + "%", x0 - 8, y0 + 4, { font: "10px 'Malgun Gothic'", color: "#64748b", align: "right" });
  glowText("점선 = 이론 P(k) = C(N,k)/2ᴺ — 시행이 쌓이면 막대가 점선에 가까워집니다", x0 + w2, y0 - 40,
    { font: "11px 'Malgun Gothic'", color: "#475569", align: "right" });
}

/* 대칭성·중심 표시 */
function drawEnvelope() {
  const x0 = 60, y0 = 200, w2 = 850, h2 = 250;
  const n2 = state.n;
  const bw = w2 / (n2 + 1);
  const meanTh = n2 / 2;
  // 이론 평균 세로선
  const mx = x0 + bw / 2 + meanTh * bw;
  ctx.strokeStyle = "rgba(220,38,38,.7)"; ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 3]);
  ctx.beginPath(); ctx.moveTo(mx, y0); ctx.lineTo(mx, y0 + h2); ctx.stroke();
  ctx.setLineDash([]);
  glowText(`이론 평균 N/2 = ${meanTh}`, mx + 6, y0 + 16, { font: "bold 11px 'Malgun Gothic'", color: "#dc2626" });
  // 표본 평균 세로선
  if (state.trials) {
    const st = sampleStats(state.counts);
    const sx = x0 + bw / 2 + st.mean * bw;
    ctx.strokeStyle = "rgba(22,101,52,.8)"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(sx, y0); ctx.lineTo(sx, y0 + h2); ctx.stroke();
    glowText(`표본 평균 ${st.mean.toFixed(2)}`, sx + 6, y0 + 52, { font: "bold 11px 'Malgun Gothic'", color: "#166534" });
  }
}

/* ---------- 루프 ---------- */
function loop() {
  if (state.auto) runTrials(4);
  draw();
  requestAnimationFrame(loop);
}

/* ---------- 초기화 ---------- */
function init() {
  ["run-1", "run-10", "run-100", "run-1000"].forEach((id, i) => {
    $("#" + id).addEventListener("click", () => runTrials([1, 10, 100, 1000][i]));
  });
  $("#auto-btn").addEventListener("click", () => {
    state.auto = !state.auto;
    $("#auto-btn").textContent = state.auto ? "⏸ 자동 중지" : "▶ 자동 시행";
    $("#auto-btn").classList.toggle("on-state", state.auto);
  });
  $("#reset-btn").addEventListener("click", resetAll);
  $("#n-slider").addEventListener("input", ev => {
    const n2 = parseInt(ev.target.value, 10);
    $("#n-out").textContent = n2 + "개";
    setN(n2);
  });
  setN(10);
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { state, runTrials, resetAll, setN, renderTable, draw, probs: () => probs };
}
