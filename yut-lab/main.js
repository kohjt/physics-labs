/* ============================================================
 * 윷놀이 확률 실험실 — 메인 앱
 * 윷가락 4개(뒷면 2/3·앞면 1/3)를 N번 시행 → 뒷면 개수(0~4)로 모·도·개·걸·윷 누적 횟수
 * 실험적 확률(누적/시행수)을 이론적 확률(이항분포 B(4, 1/3))과 비교
 * ============================================================ */

"use strict";

const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);

const state = {
  counts: [0, 0, 0, 0, 0],          // [모, 도, 개, 걸, 윷] 누적 (k = 뒷면 개수 순)
  trials: 0,
  last: [0, 0, 0, 0],               // 마지막 던짐 윷가락 상태 (1=뒷면)
  lastK: null,
  auto: false,
  hist: [],                         // 수렴 기록 {n, f:[상대도수 5개]}
  time: 0,
};

const rng = Math.random;
const names = YUT_NAMES;
const moves = YUT_MOVES;
const theory = theoryYut();
const fractions = theoryFractions();
const LINE_COLORS = ["#94a3b8", "#f97316", "#22c55e", "#3b82f6", "#ef4444"];

/* ---------- 시행 ---------- */
function runTrials(n) {
  const cpEvery = Math.max(1, Math.floor(n / 8));
  for (let i = 0; i < n; i++) {
    const sticks = [0, 0, 0, 0].map(() => (rng() < YUT_BACK ? 1 : 0));   // 1 = 뒷면(원면) 위
    const k = sticks.reduce((a, b) => a + b, 0);
    state.counts[k]++;
    state.trials++;
    state.last = sticks;
    state.lastK = k;
    if (n > 1 && (i + 1) % cpEvery === 0) recordCheckpoint();
  }
  recordCheckpoint();
  renderTable();
}

function recordCheckpoint() {
  const f = state.counts.map(c => state.trials ? c / state.trials : 0);
  const lastN = state.hist.length ? state.hist[state.hist.length - 1].n : 0;
  if (state.trials > lastN) state.hist.push({ n: state.trials, f });
  if (state.hist.length > 4000) state.hist = state.hist.filter((_, i) => i % 2 === 0 || i === state.hist.length - 1);
}

function resetAll() {
  state.counts = [0, 0, 0, 0, 0];
  state.trials = 0;
  state.lastK = null;
  state.hist = [];
  renderTable();
}

/* ---------- 표·요약 (HTML) ---------- */
function renderTable() {
  const rows = names.map((nm, k) => {
    const c = state.counts[k];
    const fe = state.trials ? (c / state.trials * 100) : 0;
    const th = theory[k] * 100;
    const diff = state.trials ? fe - th : 0;
    return `<tr><td><b>${nm}</b> (${moves[k]}칸)</td><td>${c.toLocaleString()}</td>
      <td>${state.trials ? fe.toFixed(2) : "—"}%</td>
      <td>${th.toFixed(2)}% <span class="hint">(${fractions[k]})</span></td>
      <td>${state.trials ? (diff > 0 ? "+" : "") + diff.toFixed(2) : "—"}%p</td></tr>`;
  }).join("");
  $("#table-out").innerHTML = `<table class="stat"><tr><th>결과</th><th>누적</th><th>실험 확률</th><th>이론 확률</th><th>차이</th></tr>${rows}</table>`;

  const sumEl = $("#sum-out");
  if (!state.trials) { sumEl.innerHTML = "아직 시행 전입니다. [1회] 또는 [1,000회]를 눌러 보세요."; return; }
  const expMove = expectedMove();
  const sampMove = state.counts.reduce((s2, c, k) => s2 + c * moves[k], 0) / state.trials;
  const best = names[state.counts.indexOf(Math.max(...state.counts))];
  sumEl.innerHTML = `총 시행 <b>${state.trials.toLocaleString()}</b>회 · 가장 많은 결과 <b>${best}</b><br>
    기대 이동 칸수(이론) <b>${expMove.toFixed(2)}</b>칸 · 표본 <b>${sampMove.toFixed(2)}</b>칸<br>
    <span class="hint">큰 수의 법칙: 시행 수가 커질수록 실험 확률이 이론 확률에 수렴합니다.</span>`;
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
  glowText(`총 시행 ${state.trials.toLocaleString()}회 — 윷가락 뒷면 2/3 · 앞면 1/3`, 24, 34,
    { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  drawSticks();
  drawHist();
  drawConvergence();
}

function drawSticks() {
  // 마지막 던짐 — 윷가락 4개
  const bx = 60, by = 90, sw = 46, sh = 130, gap = 26;
  state.last.forEach((up, i) => {
    const x = bx + i * (sw + gap);
    ctx.fillStyle = "#a16207";
    rrect(x, by, sw, sh, 14); ctx.fill();
    ctx.strokeStyle = "#78350f"; ctx.lineWidth = 2; rrect(x, by, sw, sh, 14); ctx.stroke();
    if (up) {
      // 뒷면(원면) — 둥근 면 위
      ctx.fillStyle = "#e7d8b0";
      ctx.beginPath(); ctx.ellipse(x + sw / 2, by + 26, sw / 2 - 6, 16, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#a16207"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(x + sw / 2, by + 26, sw / 2 - 6, 16, 0, 0, Math.PI * 2); ctx.stroke();
      glowText("뒤", x + sw / 2, by + 32, { font: "bold 15px 'Malgun Gothic'", color: "#78350f", align: "center" });
      glowText("뒷면 ⌒", x + sw / 2, by + sh + 18, { font: "bold 11px 'Malgun Gothic'", color: "#78350f", align: "center" });
    } else {
      // 앞면(평면) — 밝은 평평한 면 위
      ctx.fillStyle = "#fde68a"; rrect(x + 6, by + 6, sw - 12, 34, 6); ctx.fill();
      glowText("앞", x + sw / 2, by + 30, { font: "bold 15px 'Malgun Gothic'", color: "#92400e", align: "center" });
      glowText("앞면 ↑", x + sw / 2, by + sh + 18, { font: "bold 11px 'Malgun Gothic'", color: "#92400e", align: "center" });
    }
  });
  // 큰 결과
  if (state.lastK != null) {
    const nm = names[state.lastK];
    const big = state.lastK === 4 ? "#dc2626" : state.lastK === 0 ? "#64748b" : "#166534";
    glowText(`${nm} — ${moves[state.lastK]}칸`, 60, 300, { font: "bold 34px 'Malgun Gothic'", color: big });
    glowText(`뒷면 ${state.lastK}개 · C(4,${state.lastK})·(2/3)^${state.lastK}·(1/3)^${4 - state.lastK}`,
      60, 326, { font: "12px 'Malgun Gothic'", color: "#64748b" });
  } else glowText("윷가락을 던져 보세요 — [1회] 버튼", 60, 300, { font: "bold 15px 'Malgun Gothic'", color: "#64748b" });
}

function drawHist() {
  // 히스토그램: 실험 비율 막대 + 이론 눈금
  const x0 = 470, y0 = 90, w2 = 430, h2 = 225;
  glowText("누적 결과 분포 — 실험(막대) vs 이론(눈금선)", x0, y0 - 14, { font: "bold 13px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1;
  ctx.strokeRect(x0, y0, w2, h2);
  // y 눈금 (0~45%)
  const yMaxPct = 45;
  for (let pct = 0; pct <= yMaxPct; pct += 5) {
    const py = y0 + h2 - (pct / yMaxPct) * h2;
    ctx.strokeStyle = pct % 10 === 0 ? "rgba(100,116,139,.5)" : "rgba(100,116,139,.2)";
    ctx.beginPath(); ctx.moveTo(x0, py); ctx.lineTo(x0 + w2, py); ctx.stroke();
    if (pct % 10 === 0) glowText(pct + "%", x0 - 8, py + 4, { font: "10px 'Malgun Gothic'", color: "#64748b", align: "right" });
  }
  const bw = w2 / 5;
  names.forEach((nm, k) => {
    const cx = x0 + k * bw + bw / 2;
    const fe = state.trials ? state.counts[k] / state.trials * 100 : 0;
    const th = theory[k] * 100;
    // 실험 막대
    const bh = Math.min(yMaxPct, fe) / yMaxPct * h2;
    ctx.fillStyle = state.trials ? LINE_COLORS[k] : "rgba(148,163,184,.3)";
    ctx.fillRect(cx - bw * 0.3, y0 + h2 - bh, bw * 0.6, bh);
    // 이론 눈금선
    const ty = y0 + h2 - th / yMaxPct * h2;
    ctx.strokeStyle = "#1e293b"; ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath(); ctx.moveTo(x0 + k * bw + 6, ty); ctx.lineTo(x0 + (k + 1) * bw - 6, ty); ctx.stroke();
    ctx.setLineDash([]);
    glowText(nm, cx, y0 + h2 + 20, { font: "bold 16px 'Malgun Gothic'", color: "#1e293b", align: "center" });
    glowText(state.trials ? fe.toFixed(1) + "%" : "—", cx, y0 + h2 - bh - 6,
      { font: "bold 11px 'Malgun Gothic'", color: "#1e293b", align: "center" });
    glowText(`이론 ${th.toFixed(2)}%`, cx, y0 + h2 + 38, { font: "10.5px 'Malgun Gothic'", color: "#475569", align: "center" });
  });
}

function drawConvergence() {
  // 수렴 그래프: 누적 상대도수 → 이론값 (x: 로그 시행 수)
  const x0 = 470, y0 = 398, w2 = 430, h2 = 140;
  glowText("큰 수의 법칙 — 누적 상대도수의 수렴 (가로축: 시행 수, 로그)", x0, y0 - 14, { font: "bold 13px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1;
  ctx.strokeRect(x0, y0, w2, h2);
  const xMax = Math.max(10, state.trials);
  const xToPx = n => x0 + Math.log10(Math.max(1, n)) / Math.log10(xMax) * w2;
  // x 눈금: 1, 10, 100, …
  for (let e2 = 0; Math.pow(10, e2) <= xMax; e2++) {
    const px = xToPx(Math.pow(10, e2));
    ctx.strokeStyle = "rgba(100,116,139,.35)";
    ctx.beginPath(); ctx.moveTo(px, y0); ctx.lineTo(px, y0 + h2); ctx.stroke();
    glowText(Math.pow(10, e2) >= 1000 ? Math.pow(10, e2) / 1000 + "k" : Math.pow(10, e2) + "",
      px, y0 + h2 + 16, { font: "10px 'Malgun Gothic'", color: "#64748b", align: "center" });
  }
  // y: 0~45%
  const yMaxPct = 45;
  const pctToPx = pct => y0 + h2 - pct / yMaxPct * h2;
  [0, 15, 30, 45].forEach(pct => glowText(pct + "%", x0 - 6, pctToPx(pct) + 4, { font: "10px 'Malgun Gothic'", color: "#64748b", align: "right" }));
  // 이론 점선
  theory.forEach((th, k) => {
    if (th * 100 > yMaxPct) return;
    const py = pctToPx(th * 100);
    ctx.strokeStyle = "rgba(30,41,59,.4)"; ctx.lineWidth = 1;
    ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.moveTo(x0, py); ctx.lineTo(x0 + w2, py); ctx.stroke();
    ctx.setLineDash([]);
  });
  // 실험 선
  if (state.hist.length > 1) {
    names.forEach((nm, k) => {
      if (theory[k] * 100 > yMaxPct) return;
      ctx.strokeStyle = LINE_COLORS[k]; ctx.lineWidth = 1.8;
      ctx.beginPath();
      let started = false;
      state.hist.forEach(h2 => {
        const px = xToPx(h2.n), py = pctToPx(Math.min(yMaxPct, h2.f[k] * 100));
        started ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
        started = true;
      });
      ctx.stroke();
    });
  } else glowText("시행을 누적하면 각 색 선이 점선(이론값)에 가까워집니다.", x0 + w2 / 2, y0 + h2 / 2,
    { font: "12px 'Malgun Gothic'", color: "#64748b", align: "center" });
  // 범례
  names.forEach((nm, k) => {
    const lx = x0 + 12 + k * 58;
    ctx.fillStyle = LINE_COLORS[k]; ctx.fillRect(lx, y0 + h2 - 10, 12, 6);
    glowText(nm, lx + 16, y0 + h2 - 3, { font: "bold 11px 'Malgun Gothic'", color: "#1e293b" });
  });
}

function rrect(x, y, w2, h2, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w2, y, x + w2, y + h2, r);
  ctx.arcTo(x + w2, y + h2, x, y + h2, r);
  ctx.arcTo(x, y + h2, x, y, r);
  ctx.arcTo(x, y, x + w2, y, r);
  ctx.closePath();
}

/* ---------- 루프 ---------- */
function loop(t) {
  state.time += 0.016;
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
  renderTable();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { state, runTrials, resetAll, renderTable, draw, names, theory, moves };
}
