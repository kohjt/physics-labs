/* ============================================================
 * 엔트로피 실험실 — 메인 앱
 * 왼쪽 방(뜨거운 기체 N) + 오른쪽 방(차가운 기체 N), 간막이 개폐
 * 섞임 과정: 미시상태 수 → 볼츠만 엔트로피 S = k_B·ln W 실시간 계산
 *   · S(t) 시계열 (0 → 최대)
 *   · 왼쪽 뜨거운 분자 수 a의 스냅샷 누적 히스토그램 ≈ 이항분포 B(N, ½)
 *     (= 동전 N개 던지기와 같은 분포 — 엔트로피 증가의 통계적 이유)
 * ============================================================ */

"use strict";

const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);

const state = {
  N: 60,
  open: false,
  speed: 1,
  hotT: 600,
  coldT: 200,
  demon: false,
  probe: null,
  dragProbe: false,
  demonCount: 0,          // 도깨비가 분자를 옮긴 횟수
  gas: null,
  t: 0,
  sHist: [],
  snapCounts: [],
  snapTotal: 0,
  time: 0,
};

const rng = Math.random;

function buildGas() {
  state.gas = makeGas(state.N, rng, state.hotT, state.coldT);
  state.open = false;
  state.t = 0;
  state.sHist = [];
  state.snapCounts = Array(state.N + 1).fill(0);
  state.snapTotal = 0;
}

/* ---------- 시뮬레이션 스텝 ---------- */
function simStep() {
  const dt = 0.016 * state.speed;
  if (state.demon && state.open) {
    // 맥스웰 도깨비: 매 프레임마다 확실하게 분자 분리 (즉시 교정)
    const moved = demonSort(state.gas);
    if (moved > 0) state.demonCount += moved;
    stepGas(state.gas, dt, true);
  } else {
    stepGas(state.gas, dt, state.open);
  }
  if (state.open) {
    state.t++;
    const { a, c } = countSides(state.gas);
    if (state.t % 8 === 0) { state.snapCounts[a]++; state.snapTotal++; }
    if (state.t % 4 === 0) {
      const s = entropyNorm(state.N, a, c);
      state.sHist.push({ t: state.t, s });
      if (state.sHist.length > 1200) state.sHist = state.sHist.filter((_, i) => i % 2 === 0 || i === state.sHist.length - 1);
    }
    updateEnt();
  }
}

/* 맥스웰 도깨비 스텝: 간막이에서 빠른 분자만 왼쪽→오른쪽, 느린 분자만 오른쪽→왼쪽 통과
 * (엔트로피를 감소시키는 역설적 존재 — 제2법칙 위반 시연) */
function demonStep(dt) {
  const all = [[state.gas.hot, true], [state.gas.cold, false]];
  all.forEach(([arr, isHot]) => {
    arr.forEach(p => {
      const prevX = p.x;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y < 0.02) { p.y = 0.02; p.vy = Math.abs(p.vy); }
      if (p.y > 0.98) { p.y = 0.98; p.vy = -Math.abs(p.vy); }
      if (p.x < 0.02) { p.x = 0.02; p.vx = Math.abs(p.vx); }
      if (p.x > 0.98) { p.x = 0.98; p.vx = -Math.abs(p.vx); }
      // 간막이 통과 판정 (이전 프레임 왼쪽 → 지금 오른쪽 또는 그 반대)
      const speed = Math.hypot(p.vx, p.vy);
      const crossed = (prevX < 0.5 && p.x >= 0.5) || (prevX >= 0.5 && p.x < 0.5);
      if (crossed) {
        const goingRight = prevX < 0.5;
        if (isHot) {
          // 뜨거운 분자: 빠른 것만 왼쪽 → 오른쪽 통과 허용 (차가운 방에서 재가열)
          if (goingRight && speed < 0.5) { p.x = 0.48; p.vx = -Math.abs(p.vx); state.demonCount++; }
          else if (!goingRight && speed >= 0.5) { p.x = 0.52; p.vx = Math.abs(p.vx); state.demonCount++; }
          else { p.x = prevX < 0.5 ? 0.48 : 0.52; p.vx = -p.vx; }
        } else {
          // 차가운 분자: 느린 것만 오른쪽 → 왼쪽 통과 허용 (뜨거운 방에서 재냉각)
          if (!goingRight && speed < 0.5) { p.x = 0.52; p.vx = Math.abs(p.vx); state.demonCount++; }
          else if (goingRight && speed >= 0.5) { p.x = 0.48; p.vx = -Math.abs(p.vx); state.demonCount++; }
          else { p.x = prevX < 0.5 ? 0.52 : 0.48; p.vx = -p.vx; }
        }
      }
    });
  });
}

/* ---------- 엔트로피 계기판 (HTML) ---------- */
function updateEnt() {
  const { a, c } = countSides(state.gas);
  const sKB = entropyKB(state.N, a, c);
  const sMax = entropyMaxKB(state.N);
  const log10W = sKB / Math.LN10;
  const el = $("#ent-out");
  if (!state.open) {
    if (state.t > 0) {
      // 섞던 도중에 닫음 — 현재 상태 고정
      el.innerHTML = `<span class="badge-on blue">간막이 닫힘 (섞던 도중)</span> 현재 상태가 고정되었습니다.<br>
        왼쪽 방: 뜨거운 <b>${a}</b> · 차가운 <b>${c}</b> · S/k<sub>B</sub> = ${sKB.toFixed(2)} (${(sKB / sMax * 100).toFixed(1)}%)<br>
        <span class="hint">이 상태에서 다시 열면 섞임이 계속되고, 초기화하면 처음부터 다시 시작합니다.</span>`;
    } else {
      el.innerHTML = `간막이가 닫혀 있습니다 — <b>간막이 열기</b>를 누르면 두 기체가 스스로 섞입니다.<br>
        초기 상태: 왼쪽 뜨거운 ${state.N} · 오른쪽 차가운 ${state.N}<br>
        초기 엔트로피 S/k<sub>B</sub> = 0 (미시상태 W = 1 — 분자 배치가 정해져 있음)`;
    }
    return;
  }
  el.innerHTML = `왼쪽 방: 뜨거운 <b>${a}</b> · 차가운 <b>${c}</b> (오른쪽: 뜨거운 ${state.N - a} · 차가운 ${state.N - c})<br>
    미시상태 수 W = C(${state.N},${a})·C(${state.N},${c}) ≈ 10<sup>${log10W.toFixed(1)}</sup><br>
    엔트로피 S/k<sub>B</sub> = ln W = <b>${sKB.toFixed(2)}</b> · 최대 대비 <b>${(sKB / sMax * 100).toFixed(1)}%</b><br>
    섞임 완료 시 ΔS = 2N·k<sub>B</sub>·ln 2 ≈ ${mixingEntropyKB(state.N).toFixed(2)} k<sub>B</sub> · 평형 예측: 각 방에 뜨거운 N/2 ≈ ${(state.N / 2).toFixed(0)}개<br>
    <span class="hint">a의 분포는 동전 ${state.N}개 던지기의 이항분포 B(${state.N}, ½)와 같습니다.</span>`;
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

/* 상자 좌표: 정규화 (0,1) → px */
const BOX = { x: 24, y: 60, w: 520, h: 300 };
const px = nx => BOX.x + nx * BOX.w;
const py = ny => BOX.y + ny * BOX.h;

function draw() {
  if (!ctx) return;
  ctx.fillStyle = "#f5f2ea"; ctx.fillRect(0, 0, CW, CH);
  ctx.strokeStyle = "#b0a684"; ctx.lineWidth = 4; ctx.strokeRect(4, 4, CW - 8, CH - 8);
  // 방 온도: 현재 그 방에 "있는" 모든 분자(뜨거운+차가운)의 속력으로 계산
  const allParticles = [...state.gas.hot, ...state.gas.cold];
  const hotT = roomTemp(allParticles, "left", T_REF);
  const coldT = roomTemp(allParticles, "right", T_REF);
  const nLeft = allParticles.filter(p => p.x < 0.5).length;
  const nRight = allParticles.length - nLeft;
  glowText(`왼쪽 방 ${nLeft}개 · T ≈ ${Math.round(hotT)} K (${Math.round(hotT - 273.15)}°C)`,
    24, 34, { font: "bold 13px 'Malgun Gothic'", color: "#b91c1c" });
  glowText(`오른쪽 방 ${nRight}개 · T ≈ ${Math.round(coldT)} K (${Math.round(coldT - 273.15)}°C)`,
    24, 52, { font: "bold 13px 'Malgun Gothic'", color: "#1d4ed8" });
  glowText(`${state.demon ? "😈 맥스웰 도깨비 작동 중!" : state.open ? "간막이 열림" : "간막이 닫힘"} — 속력 ∝ √T`, 440, 34,
    { font: "bold 12px 'Malgun Gothic'", color: state.demon ? "#7c3aed" : "#7c2d12", align: "right" });
  drawBox(hotT, coldT);
  drawEntropyChart();
  drawSnapHist();
}

function drawBox(hotT, coldT) {
  // 두 방 배경 틴트 — 온도에 비례한 색
  const hotF = Math.max(0, Math.min(1, (hotT - 100) / 700));
  const coldF = Math.max(0, Math.min(1, (coldT - 100) / 700));
  ctx.fillStyle = `rgba(${Math.round(100 + hotF * 140)},${Math.round(160 - hotF * 100)},${Math.round(200 - hotF * 180)},.08)`;
  ctx.fillRect(BOX.x, BOX.y, BOX.w / 2, BOX.h);
  ctx.fillStyle = `rgba(${Math.round(100 + coldF * 140)},${Math.round(160 - coldF * 100)},${Math.round(200 - coldF * 180)},.08)`;
  ctx.fillRect(BOX.x + BOX.w / 2, BOX.y, BOX.w / 2, BOX.h);
  ctx.strokeStyle = "#3f3f46"; ctx.lineWidth = 3;
  ctx.strokeRect(BOX.x, BOX.y, BOX.w, BOX.h);
  glowText(`🔥 뜨거운 방 T ≈ ${Math.round(hotT)} K`, BOX.x + 10, BOX.y - 8, { font: "bold 11.5px 'Malgun Gothic'", color: "#b91c1c" });
  glowText(`차가운 방 T ≈ ${Math.round(coldT)} K ❄️`, BOX.x + BOX.w - 10, BOX.y - 8, { font: "bold 11.5px 'Malgun Gothic'", color: "#1d4ed8", align: "right" });
  // 간막이
  if (!state.open) {
    ctx.fillStyle = "#52525b";
    ctx.fillRect(BOX.x + BOX.w / 2 - 5, BOX.y, 10, BOX.h);
  } else {
    ctx.setLineDash([8, 6]); ctx.strokeStyle = "rgba(82,82,91,.5)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px(0.5), BOX.y); ctx.lineTo(px(0.5), BOX.y + BOX.h); ctx.stroke();
    ctx.setLineDash([]);
    glowText("간막이 열림", px(0.5), BOX.y + BOX.h + 18, { font: "bold 11px 'Malgun Gothic'", color: "#52525b", align: "center" });
  }
  // 분자 (온도에 비례한 색·속력)
  const r = Math.max(2.5, Math.min(5, 260 / state.N));
  state.gas.hot.forEach(p => {
    const fT = Math.min(1, (p.T || 600) / 800);
    ctx.fillStyle = `rgb(${Math.round(180 + fT * 60)},${Math.round(80 - fT * 20)},${Math.round(60 - fT * 20)})`;
    ctx.beginPath(); ctx.arc(px(p.x), py(p.y), r, 0, Math.PI * 2); ctx.fill();
  });
  state.gas.cold.forEach(p => {
    const fT = Math.min(1, (p.T || 200) / 800);
    ctx.fillStyle = `rgb(${Math.round(60 + fT * 60)},${Math.round(120 + fT * 40)},${Math.round(220 - fT * 60)})`;
    ctx.beginPath(); ctx.arc(px(p.x), py(p.y), r, 0, Math.PI * 2); ctx.fill();
  });
}

/* S(t) 시계열 */
function drawEntropyChart() {
  const x0 = 580, y0 = 80, w2 = 356, h2 = 250;
  glowText("엔트로피 S(t) — 열린 순간 0 → 섞임 완료 최대 (S_max = 1)", x0, y0 - 14, { font: "bold 13px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1;
  ctx.strokeRect(x0, y0, w2, h2);
  // y 눈금 0~100%
  [0, 25, 50, 75, 100].forEach(pct => {
    const yy = y0 + h2 - pct / 100 * h2;
    ctx.strokeStyle = "rgba(100,116,139,.25)";
    ctx.beginPath(); ctx.moveTo(x0, yy); ctx.lineTo(x0 + w2, yy); ctx.stroke();
    glowText(pct + "%", x0 - 6, yy + 4, { font: "10px 'Malgun Gothic'", color: "#64748b", align: "right" });
  });
  glowText("경과 →", x0 + w2 / 2, y0 + h2 + 36, { font: "11px 'Malgun Gothic'", color: "#475569", align: "center" });
  if (state.sHist.length < 2) {
    glowText("간막이를 열면 S가 0에서 최대로 올라갑니다.", x0 + w2 / 2, y0 + h2 / 2, { font: "12px 'Malgun Gothic'", color: "#64748b", align: "center" });
    return;
  }
  const tMax = Math.max(60, state.sHist[state.sHist.length - 1].t);
  const tToPx = t => x0 + Math.min(1, t / tMax) * w2;
  const sToPx = s => y0 + h2 - Math.max(0, Math.min(1, s)) * h2;
  ctx.strokeStyle = "#b91c1c"; ctx.lineWidth = 2;
  ctx.beginPath();
  let started = false;
  state.sHist.forEach(h2 => {
    started ? ctx.lineTo(tToPx(h2.t), sToPx(h2.s)) : ctx.moveTo(tToPx(h2.t), sToPx(h2.s));
    started = true;
  });
  ctx.stroke();
  glowText("S/S_max", x0 + w2 - 8, sToPx(state.sHist[state.sHist.length - 1].s) - 8,
    { font: "bold 11px 'Malgun Gothic'", color: "#b91c1c", align: "right" });
}

/* 스냅샷 히스토그램: 왼쪽 뜨거운 분자 수 a ≈ 이항분포 B(N, ½) */
function drawSnapHist() {
  const x0 = 580, y0 = 392, w2 = 356, h2 = 140;
  glowText(`왼쪽 뜨거운 분자 수 a 누적 분포 (${state.snapTotal}스냅샷) — 동전 ${state.N}개와 같은 분포`, x0, y0 - 26, { font: "bold 12.5px 'Malgun Gothic'", color: "#1e293b" });
  glowText("점선: 이론 B(N, ½) — 가장 흔한 상태 = 절반 섞임 = 엔트로피 최대", x0, y0 - 10, { font: "10.5px 'Malgun Gothic'", color: "#475569" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1;
  ctx.strokeRect(x0, y0, w2, h2);
  if (state.snapTotal < 5) {
    glowText("간막이를 연 뒤 스냅샷이 쌓이면 이 항아리 모양이 나타납니다.", x0 + w2 / 2, y0 + h2 / 2, { font: "11.5px 'Malgun Gothic'", color: "#64748b", align: "center" });
    return;
  }
  const probs = binomialProbs(state.N);
  const bw = w2 / (state.N + 1);
  const maxP = Math.max(...probs) * 1.2;
  // 이론 점선 곡선
  ctx.strokeStyle = "rgba(30,41,59,.6)"; ctx.lineWidth = 1.6;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  probs.forEach((p, k) => {
    const cx = x0 + bw / 2 + k * bw, yy = y0 + h2 - p / maxP * h2;
    k === 0 ? ctx.moveTo(cx, yy) : ctx.lineTo(cx, yy);
  });
  ctx.stroke();
  ctx.setLineDash([]);
  // 실험 막대
  state.snapCounts.forEach((cnt, k) => {
    if (!cnt) return;
    const f = cnt / state.snapTotal;
    const bh = f / maxP * h2;
    const cx = x0 + bw / 2 + k * bw;
    ctx.fillStyle = "rgba(220,38,38,.7)";
    ctx.fillRect(cx - Math.max(2, bw * 0.36), y0 + h2 - bh, Math.max(4, bw * 0.72), bh);
  });
  // 평형 표시 N/2
  const mx = x0 + bw / 2 + (state.N / 2) * bw;
  ctx.strokeStyle = "rgba(22,101,52,.7)"; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(mx, y0); ctx.lineTo(mx, y0 + h2); ctx.stroke();
  glowText("a = N/2", mx + 4, y0 + 14, { font: "bold 10.5px 'Malgun Gothic'", color: "#166534" });
  glowText("a (왼쪽 뜨거운 분자 수)", x0 + w2 / 2, y0 + h2 + 16, { font: "10.5px 'Malgun Gothic'", color: "#475569", align: "center" });
}

/* ---------- 루프 ---------- */
function loop() {
  // 프레임당 서브스텝 2회 (안정적 반사)
  simStep();
  simStep();
  draw();
  requestAnimationFrame(loop);
}

/* ---------- 초기화 ---------- */
function init() {
  $("#open-btn").addEventListener("click", () => {
    if (!state.open) { state.open = true; state.t = 0; state.sHist = []; state.snapCounts.fill(0); state.snapTotal = 0; }
  });
  $("#close-btn").addEventListener("click", () => {
    state.open = false;
    updateEnt();
  });
  $("#demon-btn").addEventListener("click", () => {
    state.demon = !state.demon;
    if (state.demon) state.open = true;
    const btn = $("#demon-btn");
    btn.textContent = state.demon ? "😈 도깨비 OFF" : "😈 맥스웰 도깨비 ON";
    btn.classList.toggle("on-state", state.demon);
    updateEnt();
  });
  $("#reset-btn").addEventListener("click", () => { buildGas(); updateEnt(); });
  $("#n-slider").addEventListener("input", ev => {
    state.N = parseInt(ev.target.value, 10);
    $("#n-out").textContent = state.N + "개";
    buildGas();
    updateEnt();
  });
  $("#spd-slider").addEventListener("input", ev => {
    state.speed = parseFloat(ev.target.value);
    $("#spd-out").textContent = "×" + state.speed;
  });
  $("#ht-slider").addEventListener("input", ev => {
    state.hotT = parseInt(ev.target.value, 10);
    $("#ht-out").textContent = Math.round(state.hotT) + " K";
    buildGas();
    updateEnt();
  });
  $("#ct-slider").addEventListener("input", ev => {
    state.coldT = parseInt(ev.target.value, 10);
    $("#ct-out").textContent = Math.round(state.coldT) + " K";
    buildGas();
    updateEnt();
  });
  canvas.addEventListener("mousedown", ev => {
    if (state.mode !== "wave" && !state.demon) return;
    const r = canvas.getBoundingClientRect();
    const pxx = (ev.clientX - r.left) * (CW / r.width), pyy = (ev.clientY - r.top) * (CH / r.height);
    if (pxx >= BOX.x && pxx <= BOX.x + BOX.w && pyy >= BOX.y && pyy <= BOX.y + BOX.h) {
      state.probe = { x: toNx(pxx), y: toNy(pyy) };
      state.dragProbe = true;
    }
  });
  canvas.addEventListener("mousemove", ev => {
    if (!state.dragProbe) return;
    const r = canvas.getBoundingClientRect();
    const pxx = (ev.clientX - r.left) * (CW / r.width), pyy = (ev.clientY - r.top) * (CH / r.height);
    if (pxx >= BOX.x && pxx <= BOX.x + BOX.w && pyy >= BOX.y && pyy <= BOX.y + BOX.h) {
      state.probe = { x: toNx(pxx), y: toNy(pyy) };
    }
  });
  window.addEventListener("mouseup", () => { state.dragProbe = false; });
  buildGas();
  updateEnt();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { state, buildGas, simStep, updateEnt, draw, countSidesFn: countSides };
}
