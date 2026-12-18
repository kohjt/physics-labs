/* ============================================================
 * 힘과 가속도 실험실 — 메인 앱 (종이테이프 → MBL)
 * 단계(10): 준비 → 조립 → 종이테이프 측정 → v-t 그래프 → MBL 전환 →
 *   MBL 관찰 → 힘-가속도 → 질량-가속도 → 퀴즈 → 보고서
 * ============================================================ */

"use strict";

/* ---------- 좌표/배치 ---------- */
const CW = 960, CH = 520;                                // 실험대 캔버스 (그래프는 별도 캔버스)
const TRACK = { x0: 80, x1: 540, y: 300, len: 1.15 };    // 트랙 (m 단위 x)
const PXPERM = (TRACK.x1 - TRACK.x0) / TRACK.len;        // px per m on track
const GRAPH = { x: 60, y: 50, w: 840, h: 230 };          // 그래프 캔버스 (실험대 밖)
const TAPE_Y = 470, TAPE_X0 = 80, TAPE_PX = 700;         // 테이프 스트립 (px per m)
const TIMER_BOX = { x: 60, y: 210, w: 96, h: 56 };

const TERM = {
  timerSlot: { x: 120, y: 252, label: "타이머 슬롯" },
  cartHook:  { x: 118, y: 284, label: "카트 후크" },
  hangerHook:{ x: 566, y: 326, label: "추 후크" },
  sensorPort:{ x: 78, y: 262, label: "센서 포트" },
  pcPort:    { x: 760, y: 286, label: "컴퓨터 USB" },
  tapePiece: { x: 210, y: 252, label: "종이테이프" },
};
const TASKS = {
  t1: { label: "종이테이프를 타이머 슬롯에 끼우기", hits: ["tapePiece", "timerSlot"] },
  t2: { label: "테이프 끝을 카트 후크에 부착", hits: ["tapePiece", "cartHook"] },
  t3: "PLACEHOLDER",
  t4: { label: "모션 센서를 컴퓨터에 연결 (MBL)", hits: ["sensorPort", "pcPort"] },
};
TASKS.t3 = { label: "실로 카트 후크와 추 후크 연결", hits: ["cartHook", "hangerHook"] };
const STEP_TASKS = { 1: ["t1", "t2", "t3", "t4"] };

const QUIZ = [
  { q: "종이테이프에서 점과 점 사이 간격이 점점 넓어지면?", opts: ["등가속도 운동이다(가속)", "등속 운동이다", "감속 운동이다", "정지해 있다"], a: 0, ex: "같은 시간(0.02 s) 동안 이동 거리가 커진다는 뜻 → 가속 운동." },
  { q: "50 Hz 타이머에서 점 6개 사이(간격 5개)의 시간은?", opts: ["0.1 s", "0.12 s", "0.02 s", "0.3 s"], a: 0, ex: "5 × 0.02 s = 0.1 s 입니다." },
  { q: "v–t 그래프에서 기울기가 나타내는 것은?", opts: ["가속도", "이동 거리", "힘", "질량"], a: 0, ex: "v–t 그래프의 기울기 = 가속도 a = Δv/Δt." },
  { q: "같은 힘을 줄 때 카트 질량을 2배로 하면 가속도는?", opts: ["절반이 된다", "2배가 된다", "4배가 된다", "같다"], a: 0, ex: "F = ma → a = F/m, 질량 2배면 a는 절반." },
  { q: "MBL(모션 센서) 실험의 장점으로 가장 알맞은 것은?", opts: ["실시간으로 자동 기록·그래프를 그려준다", "잡음이 전혀 없다", "종이테이프보다 저렴하다", "이론값만 나온다"], a: 0, ex: "실시간 자동 측정·그래프가 MBL의 핵심 장점 (잡음은 오히려 존재!)" },
];

const SAFETY_ITEMS = [
  "트랙이 실험대에서 밀리지 않도록 고정한 뒤 실험한다",
  "추는 발밑에 두지 않는다 — 낙하 시 손가락·발 주의",
  "카트가 트랙 끝에서 튕겨 나가지 않게 도착 완충(스토퍼)을 둔다",
  "센서·컴퓨터 케이블이 길에 걸리지 않게 정리한다",
];

/* ---------- 상태 ---------- */
const state = {
  mode: "tape",
  freq: 50, fs: 20,
  theta: 3, mu: 0.05, mCart: 0.4, mHang: 0.2,
  asm: { done: {}, sel: null, msg: "", msgT: 0, ok: false },
  run: null,             // simulateRun 결과
  tape: null, sensor: null, vs: null,
  anim: { playing: false, idx: 0, t0: 0 },
  tapeSel: null,         // 선택된 점 index
  table: [],             // 종이테이프 측정 행 {n, dt, ds, v, tm}
  series: { Fa: [], invMa: [] },   // (F,a), (1/m, a) 점
  step: 0, unlocked: 0, done: new Array(10).fill(false),
  hypo: null, checks: {},
  flags: { mblSeen: false, faSeen: false, invMaSeen: false },
  quiz: { answers: {}, passed: false },
  records: [], conclusion: "",
  drag: null, dragCoil: null, hover: null, time: 0,
};

function currentAcc() { return cartAccel({ thetaDeg: state.theta, mu: state.mu, mCart: state.mCart, mHang: state.mHang }); }

function cartXToPx(x, th) {
  // 트랙 위 위치 px (경사 시각화: 오른쪽 끝 고정, 왼쪽 끝 들어올림)
  const rise = Math.sin((state.theta * Math.PI) / 180) * 150;
  const u = (x - 0.05) / (TRACK.len - 0.1);
  const px0 = TRACK.x0, px1 = TRACK.x1;
  const py0 = TRACK.y - rise, py1 = TRACK.y;
  return [px0 + (px1 - px0) * u, py0 + (py1 - py0) * u];
}

/* ---------- 실행 ---------- */
function runExperiment() {
  const acc = currentAcc();
  state.run = simulateRun({ thetaDeg: state.theta, mu: state.mu, mCart: state.mCart, mHang: state.mHang });
  state.tape = state.mode === "tape" ? tapeDots(state.run, state.freq) : tapeDots(state.run, 50);
  if (state.mode === "mbl") {
    state.sensor = sensorSamples(state.run, state.fs, 0.003);
    state.vs = mblVelocity(state.sensor);
  } else { state.sensor = null; state.vs = null; }
  state.anim = { playing: true, idx: 0, t0: performance.now ? performance.now() : Date.now() };
  state.tapeSel = null;
  updateMeas();
  checkAuto();
}

function measuredA() {
  // 테이프: 표 행들로 fit / MBL: 센서 v-t fit
  if (state.mode === "tape") {
    const pts = state.table.filter(r => r.v != null).map(r => [r.tm, r.v / 100]);
    if (pts.length < 2) return null;
    return fitSlope(pts);
  }
  if (state.sensor && state.vs) {
    const pts = [];
    for (let i = 1; i < state.vs.length - 1; i++) {
      if (state.vs[i] != null && state.sensor.ts[i] > 0.15 && state.sensor.xs[i] < 1.0) pts.push([state.sensor.ts[i], state.vs[i]]);
    }
    if (pts.length < 2) return null;
    return fitSlope(pts);
  }
  return null;
}

function updateMeas() {
  const el = document.querySelector("#meas-out");
  if (!el) return;
  const acc = currentAcc();
  const f = measuredA();
  const s = state.run;
  let txt = `이론 a = ${acc.a.toFixed(3)} m/s²${acc.blocked ? " (정지 — 안 미끄러짐)" : ""}`;
  if (s) {
    txt += ` · 실측 a = ${f ? f.m.toFixed(3) + " m/s² (기울기)" : "측정 필요"}`;
    if (acc.tension != null) txt += ` · 장력 T = ${acc.tension.toFixed(2)} N`;
    if (!s.ended && s.x[s.x.length - 1] < 1.0) txt += " · ⚠ 트랙 끝까지 못 감 — 힘을 키우세요";
  }
  el.textContent = txt;
  const fo = document.querySelector("#force-out");
  if (fo) {
    fo.innerHTML = state.mode === "mbl"
      ? (s ? `힘 센서: ${(acc.tension != null ? acc.tension.toFixed(2) + " N (장력)" : "경사면 모드 — 장력 없음")}` : "힘 센서: 실행 대기")
      : "힘 센서는 MBL 모드에서 표시됩니다.";
  }
}

function markDone(i) {
  if (!state.done[i]) { state.done[i] = true; state.unlocked = Math.max(state.unlocked, Math.min(9, i + 1)); }
}

function checkAuto() {
  if (state.mode === "mbl" && state.run) state.flags.mblSeen = true;
  if (state.series.Fa.length >= 3) {
    const f = fitSlope(state.series.Fa);
    if (f.m > 0) state.flags.faSeen = true;
  }
  if (state.series.invMa.length >= 3) state.flags.invMaSeen = true;
}

/* ---------- 캔버스 (실험대 + 그래프 화면 분리) ---------- */
function getCtx(c) { try { return c.getContext("2d"); } catch (e) { return null; } }
let ctx = null, bctx = null, gctx = null;
const canvas = typeof document !== "undefined" ? document.getElementById("bench") : null;
const gcanvas = typeof document !== "undefined" ? document.getElementById("graph") : null;
if (canvas) bctx = getCtx(canvas);
if (gcanvas) gctx = getCtx(gcanvas);
ctx = bctx;

function glowText(txt, x, y, opt) {
  opt = opt || {};
  ctx.save();
  ctx.font = opt.font || "13px 'Malgun Gothic'";
  ctx.textAlign = opt.align || "left";
  ctx.shadowColor = "rgba(255,255,255,.9)";
  ctx.shadowBlur = 5;
  ctx.fillStyle = opt.color || "#1e293b";
  ctx.fillText(txt, x, y);
  ctx.restore();
}
function rrect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function arrowHead([x1, y1], [x2, y2], color, size) {
  size = size || 7;
  const a = Math.atan2(y2 - y1, x2 - x1);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - size * Math.cos(a - 0.45), y2 - size * Math.sin(a - 0.45));
  ctx.lineTo(x2 - size * Math.cos(a + 0.45), y2 - size * Math.sin(a + 0.45));
  ctx.closePath(); ctx.fill();
}

function draw() {
  if (!ctx) return;
  drawBoard();
  drawTrack();
  drawCartAndPulley();
  drawTimer();
  drawTape();
  drawPC();
  drawTerminals();
  drawHUD();
  drawAsmMsg();
}

function drawBoard() {
  ctx.fillStyle = "#eef2f7"; ctx.fillRect(30, 22, CW - 60, CH - 60);
  ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 4; ctx.strokeRect(30, 22, CW - 60, CH - 60);
}

/* 컴퓨터 아이콘 (실제 그래프는 아래 그래프 화면 캔버스에 표시) */
function drawPC() {
  const px = 640, py = 110, pw = 240, ph = 150;
  ctx.fillStyle = "#0f172a"; rrect(px, py, pw, ph, 10); ctx.fill();
  ctx.fillStyle = "#052e16"; rrect(px + 12, py + 12, pw - 24, ph - 46, 6); ctx.fill();
  // 미니 미리보기 파형
  ctx.strokeStyle = "#22d3ee"; ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) {
    const mx = px + 16 + i * (pw - 32) / 40;
    const my = py + ph / 2 - Math.sin(i / 4) * 14 - i * 0.5;
    i === 0 ? ctx.moveTo(mx, my) : ctx.lineTo(mx, my);
  }
  ctx.stroke();
  ctx.fillStyle = "#94a3b8"; ctx.fillRect(px + pw / 2 - 14, py + ph, 28, 12);
  glowText("컴퓨터 — 그래프는 아래 화면에", px + 40, py + ph + 26, { font: "bold 11px 'Malgun Gothic'", color: "#475569" });
  // 센서-컴퓨터 케이블 (t4 조립 완료 시) — 트랙 아래 복도로 배선
  if (state.asm.done.t4) {
    const sp = TERM.sensorPort, pp = TERM.pcPort;
    ctx.strokeStyle = "#7c3aed"; ctx.lineWidth = 3; ctx.setLineDash([8, 5]);
    ctx.beginPath();
    ctx.moveTo(sp.x, sp.y); ctx.lineTo(sp.x, 430); ctx.lineTo(pp.x, 430); ctx.lineTo(pp.x, pp.y);
    ctx.stroke(); ctx.setLineDash([]);
    glowText("센서 케이블 연결됨", 380, 424, { font: "10.5px 'Malgun Gothic'", color: "#5b21b6" });
  }
}

function drawTrack() {
  const rise = Math.sin((state.theta * Math.PI) / 180) * 150;
  const x0 = TRACK.x0, y0 = TRACK.y - rise, x1 = TRACK.x1, y1 = TRACK.y;
  // 경사면 삼각형
  ctx.fillStyle = "rgba(148,163,184,.25)";
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineTo(x1, y0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#334155"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  // 스토퍼
  ctx.fillStyle = "#b91c1c"; ctx.fillRect(x1 - 8, y1 - 16, 10, 20);
  // 경사각 표시
  glowText(`경사각 ${state.theta.toFixed(1)}° · 마찰 μ=${state.mu.toFixed(2)} · 카트 ${state.mCart.toFixed(2)} kg · 추 ${state.mHang.toFixed(2)} kg`,
    x0 + 10, y1 + 22, { font: "bold 12px 'Malgun Gothic'", color: "#334155" });
}

function cartPos() {
  let x = 0.05;
  if (state.run) {
    const idx = state.anim.playing ? state.anim.idx : state.run.x.length - 1;
    x = state.run.x[Math.min(idx, state.run.x.length - 1)];
  }
  return cartXToPx(x, state.theta);
}

function drawCartAndPulley() {
  const [cx, cy] = cartPos();
  const rise = Math.sin((state.theta * Math.PI) / 180) * 150;
  const ang = Math.atan2(TRACK.y - (TRACK.y - rise), TRACK.x1 - TRACK.x0);
  // 카트 (회전)
  ctx.save();
  ctx.translate(cx, cy - 12); ctx.rotate(-ang);
  ctx.fillStyle = "#2563eb"; ctx.fillRect(-26, -14, 52, 20);
  ctx.fillStyle = "#1e40af"; ctx.fillRect(-8, -22, 22, 10);
  ctx.fillStyle = "#0f172a";
  ctx.beginPath(); ctx.arc(-16, 8, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(16, 8, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // 도르래 + 추
  const px = TRACK.x1 + 6, py = TRACK.y - 10;
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(px, py, 10, 0, Math.PI * 2); ctx.stroke();
  if (state.mHang > 0) {
    // 실
    ctx.strokeStyle = "#475569"; ctx.lineWidth = 2;
    const [hx, hy] = cartPos();
    ctx.beginPath(); ctx.moveTo(hx + 24, hy - 16); ctx.lineTo(px, py); ctx.lineTo(px, py + 40 + state.mHang * 60); ctx.stroke();
    // 추
    const my = py + 40 + state.mHang * 60;
    ctx.fillStyle = "#b45309"; ctx.fillRect(px - 12, my, 24, 30 + state.mHang * 20);
    glowText(`${state.mHang.toFixed(2)} kg`, px + 18, my + 16, { font: "bold 11px 'Malgun Gothic'", color: "#7c2d12" });
  } else {
    glowText("추 없음 (경사면 모드)", px - 60, py + 44, { font: "11px 'Malgun Gothic'", color: "#475569" });
  }
  // 모션 센서 (MBL)
  if (state.mode === "mbl") {
    ctx.fillStyle = "#7c3aed"; rrect(TRACK.x0 - 34, TRACK.y - rise - 30, 30, 42, 6); ctx.fill();
    glowText("센서", TRACK.x0 - 30, TRACK.y - rise - 34, { font: "10px 'Malgun Gothic'", color: "#5b21b6", align: "center" });
  }
}

function drawTimer() {
  const b = TIMER_BOX;
  ctx.fillStyle = "#0f172a"; rrect(b.x, b.y, b.w, b.h, 8); ctx.fill();
  glowText("타이머", b.x + 24, b.y + 20, { font: "bold 11px 'Malgun Gothic'", color: "#e2e8f0" });
  glowText(state.mode === "tape" ? `${state.freq} Hz` : "미사용", b.x + 22, b.y + 40, { font: "bold 12px 'Malgun Gothic'", color: "#4ade80" });
  // 스파크 (실행 중 점 찍는 효과)
  if (state.anim.playing && state.mode === "tape") {
    const idx = state.anim.idx;
    const nearTick = state.run && Math.abs((idx * state.run.dt) % (1 / state.freq)) < state.run.dt * 1.5;
    if (nearTick) {
      ctx.fillStyle = "#fde047";
      ctx.beginPath(); ctx.arc(b.x + b.w - 12, b.y + 26, 4 + Math.random() * 3, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function tapeDotPx(d) { return [TAPE_X0 + d.x * TAPE_PX, TAPE_Y]; }

function drawTape() {
  if (!state.tape) {
    glowText("▶ 실행을 누르면 종이테이프(또는 센서 데이터)가 만들어집니다", TAPE_X0, TAPE_Y - 8, { font: "12px 'Malgun Gothic'", color: "#64748b" });
    return;
  }
  // 테이프 배경
  ctx.fillStyle = "#fdf6e3"; ctx.fillRect(TAPE_X0 - 6, TAPE_Y - 22, CW - TAPE_X0 - 50, 44);
  ctx.strokeStyle = "#d6c9a8"; ctx.strokeRect(TAPE_X0 - 6, TAPE_Y - 22, CW - TAPE_X0 - 50, 44);
  // cm 눈금
  for (let cm = 0; cm <= 110; cm += 10) {
    const px = TAPE_X0 + (cm / 100) * TAPE_PX;
    ctx.strokeStyle = "#b0a684"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(px, TAPE_Y - 22); ctx.lineTo(px, TAPE_Y + 22); ctx.stroke();
    glowText(cm + "", px - 8, TAPE_Y + 36, { font: "9.5px 'Malgun Gothic'", color: "#6b6250" });
  }
  const playing = state.anim.playing;
  const idx = state.anim.idx;
  state.tape.dots.forEach((d, i) => {
    if (playing && d.t > state.anim.idx * state.run.dt) return;
    const [px, py] = tapeDotPx(d);
    ctx.fillStyle = "#1e293b";
    ctx.beginPath(); ctx.arc(px, py, state.tapeSel === i || state.hover === i ? 5.5 : 3, 0, Math.PI * 2); ctx.fill();
  });
  glowText(`종이테이프 점 (간격 ${(1 / state.tape.dtTick).toFixed(2) === "0.02" ? "0.02" : (1 / state.tape.dtTick).toFixed(2)} s) — 점을 클릭해 두 개씩 선택하면 구간 측정`, TAPE_X0, TAPE_Y - 30,
    { font: "11.5px 'Malgun Gothic'", color: "#475569" });
  // 선택 점 사이 선
  if (typeof state.tapeSel === "number" && state.tapeSelPair) {
    const [ax, ay] = tapeDotPx(state.tape.dots[state.tapeSel]);
    const [bx, by] = tapeDotPx(state.tape.dots[state.tapeSelPair]);
    ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
  }
}

function drawTerminals() {
  const at = activeTask();
  Object.entries(TERM).forEach(([id, t]) => {
    const active = at && at.hits && at.hits.includes(id);
    const done = state.asm.done.t1 && (id === "timerSlot" || id === "tapePiece") || state.asm.done.t2 && (id === "cartHook" || id === "tapePiece") || state.asm.done.t3 && (id === "cartHook" || id === "hangerHook") || state.asm.done.t4 && (id === "sensorPort" || id === "pcPort");
    ctx.fillStyle = "#cbd5e1"; ctx.beginPath(); ctx.arc(t.x, t.y, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = state.asm.sel === id ? "#2563eb" : active ? "#f59e0b" : done ? "#16a34a" : "#475569";
    ctx.lineWidth = state.asm.sel === id || active ? 3 : 1.5;
    if (active && state.asm.sel !== id) { ctx.beginPath(); ctx.arc(t.x, t.y, 13 + Math.sin(state.time * 5) * 2, 0, Math.PI * 2); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(t.x, t.y, 8, 0, Math.PI * 2); ctx.stroke();
    glowText(t.label, t.x - 14, t.y - 12, { font: "bold 10px 'Malgun Gothic'", color: "#334155", align: "center" });
  });
}

/* ---------- 그래프 패널 (컴퓨터 화면) ---------- */
function graphAxes(x, y, w, h, xLab, yLab, xMax, yMax) {
  ctx.fillStyle = "#03140c"; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "#1f7a4d"; ctx.lineWidth = 1;
  for (let i = 0; i <= 5; i++) { ctx.beginPath(); ctx.moveTo(x + (i * w / 5), y); ctx.lineTo(x + (i * w / 5), y + h); ctx.stroke(); }
  for (let j = 0; j <= 4; j++) { ctx.beginPath(); ctx.moveTo(x, y + (j * h / 4)); ctx.lineTo(x + w, y + (j * h / 4)); ctx.stroke(); }
  ctx.strokeStyle = "#3b9c6d"; ctx.lineWidth = 1.5; ctx.strokeRect(x, y, w, h);
  glowText(yLab, x + 4, y + 14, { font: "bold 10.5px 'Malgun Gothic'", color: "#4ade80" });
  glowText(xLab, x + w - 60, y + h - 5, { font: "10.5px 'Malgun Gothic'", color: "#4ade80" });
  glowText(`최대 ${yMax}`, x + 4, y + h - 5, { font: "9.5px 'Malgun Gothic'", color: "#86efac" });
  glowText(`최대 ${xMax}`, x + w - 86, y + 14, { font: "9.5px 'Malgun Gothic'", color: "#86efac" });
  return (px, py) => [x + (px / xMax) * w, y + h - (py / yMax) * h];
}

/* 시간 창: 실행 중에는 1.2 s 창이 오른쪽으로 이동(스트립차트), 종료 후 전체 표시 */
function graphWindow() {
  const tEnd = state.run ? state.run.t[state.run.t.length - 1] : 2.6;
  const W = 1.2;
  if (state.anim.playing) {
    const tNow = state.run.t[Math.min(state.anim.idx, state.run.t.length - 1)];
    const xMax = Math.min(tEnd, Math.max(W, tNow + 0.04));
    return { xMin: Math.max(0, xMax - W), xMax };
  }
  return { xMin: 0, xMax: Math.max(1.2, tEnd) };
}

function drawGraph() {
  ctx.fillStyle = "#d7dbe0"; rrect(GRAPH.x - 10, GRAPH.y - 26, GRAPH.w + 20, GRAPH.h + 66, 12); ctx.fill();
  ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 2; ctx.stroke();
  glowText(state.mode === "mbl" ? "컴퓨터 화면 (MBL 실시간)" : "컴퓨터 화면 (그래프 분석)", GRAPH.x, GRAPH.y - 10,
    { font: "bold 12px 'Malgun Gothic'", color: "#334155" });
  const inPlay = state.anim.playing;
  const idx = state.anim.idx;
  const win = graphWindow();

  if (state.step === 6 && state.series.Fa.length) {
    const map = graphAxes(GRAPH.x, GRAPH.y, GRAPH.w, GRAPH.h, "F (N)", "a (m/s²)", Math.max(2, state.series.Fa[state.series.Fa.length - 1][0] * 1.2), Math.max(1, state.series.Fa[state.series.Fa.length - 1][1] * 1.4));
    const f = fitSlope(state.series.Fa);
    ctx.strokeStyle = "#22d3ee"; ctx.lineWidth = 2;
    ctx.beginPath();
    const [ax, ay] = map(0, Math.max(0, f.b));
    const [bx, by] = map(Math.max(2, state.series.Fa[state.series.Fa.length - 1][0]), Math.max(0, f.b + f.m * Math.max(2, state.series.Fa[state.series.Fa.length - 1][0])));
    ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    state.series.Fa.forEach(([F, a]) => {
      const [px, py] = map(F, a);
      ctx.fillStyle = "#fde047"; ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill();
    });
    glowText(`기울기 = 1/m ≈ ${f.m.toFixed(2)} (이론 ${state.mCart > 0 ? (1 / state.mCart).toFixed(2) : "-"})`, GRAPH.x + 8, GRAPH.y + 16, { font: "bold 11px 'Malgun Gothic'", color: "#4ade80" });
    return;
  }
  if (state.step === 7 && state.series.invMa.length) {
    const map = graphAxes(GRAPH.x, GRAPH.y, GRAPH.w, GRAPH.h, "1/m (1/kg)", "a (m/s²)", Math.max(2, state.series.invMa[state.series.invMa.length - 1][0] * 1.2), Math.max(1, state.series.invMa[state.series.invMa.length - 1][1] * 1.4));
    const f = fitSlope(state.series.invMa);
    ctx.strokeStyle = "#22d3ee"; ctx.lineWidth = 2;
    state.series.invMa.forEach(([im, a]) => {
      const [px, py] = map(im, a);
      ctx.fillStyle = "#fde047"; ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill();
    });
    glowText(`a ∝ 1/m 확인 — 기울기 ≈ F ${f.m.toFixed(2)}`, GRAPH.x + 8, GRAPH.y + 16, { font: "bold 11px 'Malgun Gothic'", color: "#4ade80" });
    return;
  }

  // ---- 실시간 그래프 (이동 창: 실행 중 창이 오른쪽으로 밀리며 전체가 담김) ----
  const map = graphAxes(GRAPH.x, GRAPH.y, GRAPH.w, GRAPH.h,
    `t (s) — 창 ${win.xMin.toFixed(2)}~${win.xMax.toFixed(2)}`, "x (m) / v (m/s)", win.xMax - win.xMin, 1.5);
  const tNow = state.run ? (inPlay ? state.run.t[Math.min(idx, state.run.t.length - 1)] : state.run.t[state.run.t.length - 1]) : 0;
  // 보조 함수: 창 밖은 잘라내기
  const inWin = t => t >= win.xMin - 0.001 && t <= win.xMax + 0.001;
  const drawSeries = (ts, ys, color, width, opt) => {
    ctx.strokeStyle = color; ctx.lineWidth = width;
    ctx.beginPath();
    let started = false;
    for (let i = 0; i < ts.length; i++) {
      const t = ts[i], yv = ys[i];
      if (yv == null || t > tNow || !inWin(t)) { if (started) { ctx.stroke(); ctx.beginPath(); started = false; } continue; }
      const [px, py] = map(t - win.xMin, Math.max(0, opt.abs ? Math.abs(yv) : Math.max(0, yv)));
      started ? ctx.lineTo(px, py) : (ctx.moveTo(px, py), started = true);
    }
    if (started) ctx.stroke();
  };

  if (state.mode === "mbl" && state.sensor) {
    drawSeries(state.sensor.ts, state.sensor.xs, "#fbbf24", 1.6, {});
    drawSeries(state.sensor.ts, state.vs, "#22d3ee", 2, {});
  } else if (state.run) {
    // 테이프 모드: 시뮬레이션 곡선(잡음 없음) 실시간 표시
    drawSeries(state.run.t, state.run.x, "#fbbf24", 1.6, {});
    drawSeries(state.run.t, state.run.v, "#22d3ee", 2, {});
  } else {
    glowText("▶ 실행을 누르면 실시간 그래프가 그려집니다 (창이 옆으로 이동)", GRAPH.x + 24, GRAPH.y + GRAPH.h / 2, { font: "12px 'Malgun Gothic'", color: "#86efac" });
    return;
  }
  // 테이프 측정 점 + fit선 오버레이
  if (state.table.length) {
    const pts = state.table.filter(r => r.v != null).map(r => [r.tm, r.v / 100]).filter(([t]) => inWin(t));
    if (pts.length >= 2) {
      const f = fitSlope(state.table.filter(r => r.v != null).map(r => [r.tm, r.v / 100]));
      ctx.strokeStyle = "rgba(253,224,71,.8)"; ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]);
      const t1 = Math.max(win.xMin, 0), t2 = win.xMax;
      const [ax, ay] = map(t1 - win.xMin, Math.max(0, f.b + f.m * t1));
      const [bx, by] = map(t2 - win.xMin, Math.max(0, f.b + f.m * t2));
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
      ctx.setLineDash([]);
      glowText(`기울기 a ≈ ${f.m.toFixed(2)} m/s² (이론 ${currentAcc().a.toFixed(2)})`, GRAPH.x + 8, GRAPH.y + 16, { font: "bold 11px 'Malgun Gothic'", color: "#4ade80" });
    }
    pts.forEach(([t, v]) => {
      const [px, py] = map(t - win.xMin, v);
      ctx.fillStyle = "#fde047"; ctx.beginPath(); ctx.arc(px, py, 4.5, 0, Math.PI * 2); ctx.fill();
    });
  }
  glowText("x-t(노랑) · v-t(파랑) — 창이 오른쪽으로 이동해 전체가 담깁니다", GRAPH.x + 8, GRAPH.y + GRAPH.h - 6, { font: "10px 'Malgun Gothic'", color: "#86efac" });
}

function drawHUD() {
  glowText(`단계 ${state.step + 1}/10 — ${STEPS[state.step].short} · 모드: ${state.mode === "tape" ? "종이테이프" : "MBL"}`, 48, 50,
    { font: "bold 13px 'Malgun Gothic'", color: "#1e3a8a" });
}
function drawAsmMsg() {
  if (!state.asm.msg || Date.now() - state.asm.msgT > 2600) return;
  const a = Math.max(0, 1 - (Date.now() - state.asm.msgT - 1800) / 800);
  ctx.save(); ctx.globalAlpha = a;
  glowText(state.asm.msg, CW / 2, 600, { font: "bold 13.5px 'Malgun Gothic'", color: state.asm.ok ? "#166534" : "#991b1b", align: "center" });
  ctx.restore();
}

/* ---------- 루프 ---------- */
let lastT = 0;
function loop(t) {
  const dt = Math.min(0.06, (t - lastT) / 1000 || 0.016);
  lastT = t;
  state.time += dt;
  if (state.anim.playing && state.run) {
    const elapsed = (performance.now ? performance.now() : Date.now()) - state.anim.t0;
    state.anim.idx = Math.min(state.run.t.length - 1, Math.floor(elapsed / state.run.dt));
    if (state.anim.idx >= state.run.t.length - 1) { state.anim.playing = false; updateMeas(); }
  }
  ctx = bctx; draw();          // 실험대
  if (gctx) { ctx = gctx; drawGraph(); }   // 그래프 화면 (실험대 밖)
  requestAnimationFrame(loop);
}

/* ---------- 조립 엔진 ---------- */
function activeTask() {
  const own = STEP_TASKS[state.step];
  if (own) { const id = own.find(t => !state.asm.done[t]); if (id) return { id, ...TASKS[id] }; }
  for (const st of [1]) {
    const id = STEP_TASKS[st].find(t => !state.asm.done[t]);
    if (id) return { id, ...TASKS[id] };
  }
  return null;
}
function setAsmMsg(msg, ok) { state.asm.msg = msg; state.asm.ok = ok; state.asm.msgT = Date.now(); }
function termLabel(id) { return TERM[id] ? TERM[id].label : id; }

function completeTask(id) {
  state.asm.done[id] = true;
  state.asm.sel = null;
  setAsmMsg("✔ 완료: " + TASKS[id].label, true);
  if (STEP_TASKS[1].every(t => state.asm.done[t])) markDone(1);
  updateMeas();
  renderStepContent();
  renderChips();
}

function hitTerminal(px, py, sel) {
  let tHit = null;
  Object.entries(TERM).forEach(([id, t]) => {
    if (Math.hypot(t.x - px, t.y - py) < 18) tHit = id;
  });
  return tHit;
}

function assemblyClick(termId) {
  const task = activeTask();
  if (!task) { setAsmMsg("✔ 모든 조립 과제 완료!", true); return; }
  if (state.asm.sel == null) {
    if (task.hits.includes(termId)) {
      state.asm.sel = termId;
      setAsmMsg(`선택: ${termLabel(termId)} — 상대 단자를 클릭하세요 (${task.label})`, true);
    } else setAsmMsg(`이 과제는 [ ${task.hits.map(h => termLabel(h)).join(" ↔ ")} ] 연결입니다`, false);
  } else {
    if (termId === state.asm.sel) { state.asm.sel = null; return; }
    const pair = [state.asm.sel, termId];
    if (pair.every(t => task.hits.includes(t))) completeTask(task.id);
    else setAsmMsg(`지금 과제는 [ ${task.label} ] 입니다`, false);
  }
}

/* ---------- 테이프 점 측정 ---------- */
function tapeClickDot(i) {
  if (!state.tape) return;
  if (state.tapeSel == null) { state.tapeSel = i; setAsmMsg(`점 #${i} 선택 — 두 번째 점을 클릭하세요`, true); return; }
  if (state.tapeSel === i) { state.tapeSel = null; return; }
  const a = state.tapeSel, b = i;
  const j = Math.max(a, b), k = Math.min(a, b);
  const dtT = (j - k) * state.tape.dtTick;
  const ds = (state.tape.dots[j].x - state.tape.dots[k].x) * 100; // cm
  const v = ds / dtT;
  state.table.push({ n: state.table.length + 1, dt: +dtT.toFixed(3), ds: +ds.toFixed(2), v: +v.toFixed(2), tm: +(((state.tape.dots[j].t + state.tape.dots[k].t) / 2)).toFixed(3) });
  state.tapeSelPair = j; state.tapeSel = null;
  updateMeas();
  renderStepContent();
}
function autoMeasure() {
  if (!state.tape) return;
  state.table = [];
  for (let i = 0; i + 5 < state.tape.dots.length; i += 5) {
    const j = i + 5;
    const ds = (state.tape.dots[j].x - state.tape.dots[i].x) * 100;
    if (ds <= 0.01) break;
    const dtT = 5 * state.tape.dtTick;
    state.table.push({ n: state.table.length + 1, dt: +dtT.toFixed(3), ds: +ds.toFixed(2), v: +(ds / dtT).toFixed(2), tm: +(((state.tape.dots[j].t + state.tape.dots[i].t) / 2)).toFixed(3) });
  }
  updateMeas();
  renderStepContent();
  setAsmMsg(`자동 측정: ${state.table.length}개 구간`, true);
}

/* ============================================================
 * 실험 단계 (10)
 * ============================================================ */
const STEPS = [
  { short: "준비 — 가설·안전", title: "실험 준비: 가설 세우기와 안전 확인" },
  { short: "장치 조립", title: "장치 조립 — 테이프·실·센서 연결" },
  { short: "종이테이프 측정", title: "종이테이프 실험 — 구간 거리와 속도 측정" },
  { short: "v–t 그래프·a", title: "v–t 그래프 — 기울기가 가속도" },
  { short: "MBL 전환", title: "MBL 전환 — 모션 센서 연결과 샘플링" },
  { short: "MBL 관찰", title: "MBL 실시간 그래프 관찰" },
  { short: "힘–가속도", title: "힘–가속도 관계: a ∝ F" },
  { short: "질량–가속도", title: "질량–가속도 관계: a ∝ 1/m" },
  { short: "퀴즈", title: "확인 — 운동 법칙 퀴즈" },
  { short: "보고서", title: "정리 — 결론과 보고서" },
];

function condLabel() {
  const acc = currentAcc();
  const f = measuredA();
  return `${state.mode === "tape" ? "종이테이프 " + state.freq + "Hz" : "MBL " + state.fs + "Hz"} · θ=${state.theta}° μ=${state.mu} · 카트 ${state.mCart.toFixed(2)}kg · 추 ${state.mHang.toFixed(2)}kg · a=${f ? f.m.toFixed(2) : acc.a.toFixed(2)} m/s²`;
}

function addRecord() {
  const f = measuredA();
  const acc = currentAcc();
  let obs = `이론 a ${acc.a.toFixed(2)} m/s²`;
  if (f) obs += `, 실측 a ${f.m.toFixed(2)} m/s²`;
  if (acc.tension != null) obs += `, 장력 ${acc.tension.toFixed(2)} N`;
  if (state.mode === "tape") obs += `, 측정 구간 ${state.table.length}개`;
  state.records.push({ n: state.records.length + 1, step: state.step + 1, cond: condLabel(), obs });
  markDone(state.step);
  renderStepContent();
  renderChips();
}

const $ = s => document.querySelector(s);

function stepReady(body) {
  body.innerHTML = `
    <h2>${STEPS[0].title}</h2>
    <p class="step-goal">실험 목표: 종이테이프 타이머로 등가속도 운동을 직접 측정하고, MBL(모션 센서)로 넘어가 힘·질량과 가속도의 관계를 확인합니다.</p>
    <div class="hypo" id="hypo">
      <label data-v="yes" class="${state.hypo === "yes" ? "on" : ""}"><input type="radio" name="hypo" value="yes" ${state.hypo === "yes" ? "checked" : ""}> 힘(추)이 클수록, 질량이 작을수록 가속도가 커질 것이다</label>
      <label data-v="no" class="${state.hypo === "no" ? "on" : ""}"><input type="radio" name="hypo" value="no"> 가속도는 힘·질량과 관계없이 일정할 것이다</label>
    </div>
    <p class="hint"><b>안전 체크리스트</b> — 모두 확인해야 다음 단계로 갈 수 있습니다.</p>
    <div id="safety-list">${SAFETY_ITEMS.map((s, i) =>
      `<label class="check ${state.checks[i] ? "ok" : ""}"><input type="checkbox" data-i="${i}" ${state.checks[i] ? "checked" : ""}><span>${s}</span></label>`).join("")}</div>
    <div class="safety-note">📖 근거: 교육부·한국과학창의재단 「과학실험 안전 매뉴얼」 — 실험 전 5분 안전지도 절차</div>`;
  body.querySelectorAll("#hypo input").forEach(r => r.addEventListener("change", () => {
    state.hypo = r.value;
    body.querySelectorAll("#hypo label").forEach(l => l.classList.toggle("on", l.dataset.v === r.value));
    checkReadyDone();
  }));
  body.querySelectorAll("#safety-list input").forEach(c => c.addEventListener("change", () => {
    state.checks[c.dataset.i] = c.checked;
    c.closest(".check").classList.toggle("ok", c.checked);
    checkReadyDone();
  }));
}
function checkReadyDone() {
  if (state.hypo && SAFETY_ITEMS.every((_, i) => state.checks[i])) { markDone(0); renderStepContent(); renderChips(); }
}

function taskChecklist(body, stepIdx) {
  const list = STEP_TASKS[stepIdx];
  const cur = activeTask();
  const rows = list.map(id => {
    const t = TASKS[id], ok = state.asm.done[id], act = cur && cur.id === id;
    return `<label class="check ${ok ? "ok" : ""}"><span>${ok ? "✔" : act ? "❍" : "☐"}</span><span>${t.label}</span></label>`;
  }).join("");
  return `<div id="tasks">${rows}</div>
    <p class="hint">실험대에서 <b>단자를 클릭</b>해 연결합니다: 한쪽을 클릭(선택)하면 깜빡이는 상대 단자를 다시 클릭하세요.${cur ? ` 지금 과제: <b>${cur.label}</b>` : " ✔ 조립 완료!"}</p>`;
}

function tableHTML() {
  const rows = state.table.map(r =>
    `<tr><td>${r.n}</td><td>${r.dt.toFixed(3)}</td><td>${r.ds.toFixed(2)}</td><td>${r.v.toFixed(2)}</td><td>${r.tm.toFixed(3)}</td></tr>`).join("");
  return `<table class="tbl"><thead><tr><th>구간</th><th>Δt (s)</th><th>Δs (cm)</th><th>v = Δs/Δt (cm/s)</th><th>중앙 시각 t (s)</th></tr></thead><tbody>${rows}</tbody></table>`;
}

function stepContent(body) {
  if (state.step === 0) return stepReady(body);
  if (state.step === 1) {
    body.innerHTML = `
      <h2>${STEPS[1].title}</h2>
      <p class="step-goal">종이테이프 실험과 MBL 실험에 쓸 장치를 모두 조립합니다.</p>
      ${taskChecklist(body, 1)}`;
    return;
  }
  if (state.step === 2) {
    body.innerHTML = `
      <h2>${STEPS[2].title}</h2>
      <p class="step-goal">경사각·마찰·질량·추를 정하고 <b>▶ 실행</b>을 누르세요. 종이테이프의 점을 <b>두 개씩 클릭</b>해 구간을 측정하거나, <b>자동 측정</b> 버튼으로 전 구간을 채우세요. (구간 3개 이상)</p>
      ${tableHTML()}
      <div class="obs"><b>관찰 포인트</b><ul class="mini"><li>점 간격이 일정하면 등속, 점점 넓어지면 가속</li><li>인접 구간 길이의 차이 = a·(점 간격)² — 모든 구간에서 같아야 함</li></ul></div>
      <button class="btn" id="record-btn" ${state.table.length >= 3 ? "" : "disabled"}>📋 기록하기 (구간 3개 이상)</button>
      ${state.table.length >= 3 ? "" : `<span class="hint"> 구간 ${state.table.length}/3</span>`}`;
    const rb = body.querySelector("#record-btn");
    if (rb) rb.addEventListener("click", addRecord);
    return;
  }
  if (state.step === 3) {
    body.innerHTML = `
      <h2>${STEPS[3].title}</h2>
      <p class="step-goal">오른쪽 컴퓨터 화면의 <b>v–t 점들</b>을 보세요. 점들이 일직선 위에 놓이고 <b>기울기 = 가속도 a</b>입니다. 이론값과 비교해 보세요.</p>
      ${tableHTML()}
      <button class="btn" id="record-btn" ${state.table.length >= 3 ? "" : "disabled"}>📋 기록하기</button>`;
    const rb = body.querySelector("#record-btn");
    if (rb) rb.addEventListener("click", addRecord);
    return;
  }
  if (state.step === 4) {
    body.innerHTML = `
      <h2>${STEPS[4].title}</h2>
      <p class="step-goal">오른쪽 패널에서 <b>측정 방식을 MBL — 모션 센서</b>로 바꾸고 <b>샘플링 주파수</b>를 선택하세요. 센서가 컴퓨터에 연결되어 있어야 합니다(조립 단계).</p>
      <div id="tasks">
        <label class="check ${state.mode === "mbl" ? "ok" : ""}"><span>${state.mode === "mbl" ? "✔" : "☐"}</span><span>측정 방식 → MBL 전환</span></label>
        <label class="check ${state.asm.done.t4 ? "ok" : ""}"><span>${state.asm.done.t4 ? "✔" : "☐"}</span><span>센서–컴퓨터 연결 (조립)</span></label>
        <label class="check ${state.fs !== 20 || state.freq !== 50 ? "ok" : ""}"><span>${state.fs !== 20 ? "✔" : "☐"}</span><span>샘플링 주파수 확인/변경</span></label>
      </div>
      <p class="hint">MBL로 바꾸면 실험대에 모션 센서가 나타나고, 컴퓨터 화면이 실시간 그래프 모드로 바뀝니다.</p>`;
    if (state.mode === "mbl" && state.asm.done.t4) markDone(4);
    return;
  }
  if (state.step === 5) {
    observeStep(body, 5,
      `<b>▶ 실행</b>으로 카트를 움직이면 컴퓨터 화면에 <b>x–t(노랑)와 v–t(파랑)</b>가 실시간으로 그려집니다. 센서 잡음 때문에 점이 흔들리는 것도 관찰하세요. 기울기로 a를 구합니다.`,
      `<p class="hint">진행: MBL 측정 완료 ${state.mode === "mbl" && state.run ? "✔" : "☐"}</p>`);
    return;
  }
  if (state.step === 6) {
    observeStep(body, 6,
      `<b>추 질량을 0.05~0.15 kg씩 바꾸어 3회 이상 실행</b>하세요. 매 실행마다 (힘 F=장력, a) 점이 화면에 쌓입니다. <b>a가 F에 비례</b>하고 기울기 ≈ 1/m인지 확인하세요.`,
      `<p class="hint">진행: (F, a) 점 ${state.series.Fa.length}/3 이상 ${state.flags.faSeen ? "· ✔ a ∝ F 확인" : ""}</p>`);
    return;
  }
  if (state.step === 7) {
    observeStep(body, 7,
      `<b>카트 질량을 3회 이상 바꾸어 실행</b>하세요. (1/m, a) 점이 쌓이고 <b>a ∝ 1/m</b>을 확인합니다. 힘은 추로 유지하세요.`,
      `<p class="hint">진행: (1/m, a) 점 ${state.series.invMa.length}/3 이상 ${state.flags.invMaSeen ? "· ✔ a ∝ 1/m 확인" : ""}</p>`);
    return;
  }
  if (state.step === 8) return stepQuiz(body);
  return stepReport(body);
}

function observeStep(body, idx, html, flagsHtml) {
  body.innerHTML = `
    <h2>${STEPS[idx].title}</h2>
    <p class="step-goal">${html}</p>
    ${flagsHtml || ""}
    <button class="btn" id="record-btn">📋 기록하기 (현재 조건)</button>`;
  body.querySelector("#record-btn").addEventListener("click", addRecord);
}

/* 퀴즈 */
function shuffleQuiz(q) {
  const idx = q.opts.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  return { ...q, opts: idx.map(i => q.opts[i]), a: idx.indexOf(q.a) };
}
let quizQs = [];
function stepQuiz(body) {
  if (!quizQs.length) quizQs = QUIZ.map(shuffleQuiz);
  state.quizQs = quizQs;
  body.innerHTML = `
    <h2>${STEPS[8].title}</h2>
    <p class="step-goal">실험에서 본 내용으로 확인합니다. <b>모두 정답</b>이면 다음 단계가 열립니다.</p>
    <div id="quiz-box">${quizQs.map((q, i) => {
      const ch = state.quiz.answers[i], wrong = ch !== undefined && ch !== q.a;
      return `<div class="quiz">
        <div class="quiz-q">${i + 1}. ${q.q}</div>
        ${q.opts.map((o, oi) => `<label class="opt ${ch === oi && oi !== q.a ? "bad" : ""}"><input type="radio" name="mq${i}" value="${oi}" ${ch === oi ? "checked" : ""}> ${o}</label>`).join("")}
        ${ch !== undefined ? `<div class="quiz-ex">${wrong ? "❌ " : "✅ "}${q.ex}</div>` : ""}
      </div>`;
    }).join("")}
    <div class="step-nav"><button class="btn" id="quiz-submit">채점</button><span id="quiz-result"></span></div></div>`;
  body.querySelectorAll("input[type=radio]").forEach(r => r.addEventListener("change", () => {
    state.quiz.answers[parseInt(r.name.slice(2), 10)] = parseInt(r.value, 10);
    stepQuiz(body);
  }));
  body.querySelector("#quiz-submit").addEventListener("click", () => {
    const okAll = quizQs.every((q, i) => state.quiz.answers[i] === q.a);
    state.quiz.passed = okAll;
    $("#quiz-result").innerHTML = okAll ? `<span class="ok-text">🎉 통과!</span>` : `<span class="bad-text">미통과 — 해설 확인 후 재응시.</span>`;
    if (okAll) { markDone(8); renderStepContent(); renderChips(); }
  });
}

/* 보고서 */
function stepReport(body) {
  body.innerHTML = `
    <h2>${STEPS[9].title}</h2>
    <p class="step-goal">기록한 관찰을 정리하고 결론을 작성하세요. 결론(10자 이상)을 쓰면 실험이 완료됩니다.</p>
    <label class="field"><span>결론</span>
      <textarea id="conclusion" rows="3" placeholder="예: 종이테이프와 MBL 모두 등가속도를 확인했고, a는 힘에 비례·질량에 반비례했다.">${state.conclusion}</textarea></label>
    <div class="report" id="report"></div>
    <div class="step-nav"><button class="btn" id="finish-btn">실험 완료 ✔</button><span id="finish-note" class="hint"></span></div>`;
  const ta = body.querySelector("#conclusion");
  ta.addEventListener("input", () => { state.conclusion = ta.value; renderReport(); });
  body.querySelector("#finish-btn").addEventListener("click", () => {
    if (state.conclusion.trim().length >= 10) {
      markDone(9);
      $("#finish-note").innerHTML = `<span class="ok-text">실험 완료! 수고했어요 🎉</span>`;
      renderChips();
    } else $("#finish-note").innerHTML = `<span class="bad-text">결론을 10자 이상 작성하세요.</span>`;
  });
  renderReport();
}
function renderReport() {
  const el = $("#report");
  if (!el) return;
  el.innerHTML = `<b>보고서 요약 — 힘과 가속도</b> [9과19-01~04 · 12물실02-01~02]<br>
    가설: ${state.hypo === "yes" ? "a ∝ F, a ∝ 1/m" : state.hypo === "no" ? "무관" : "(미작성)"}<br>
    기록 ${state.records.length}건 · 퀴즈 ${state.quiz.passed ? "통과" : "미통과"} · 테이프 구간 ${state.table.length}개 · (F,a) ${state.series.Fa.length}점 · (1/m,a) ${state.series.invMa.length}점<br>
    마지막 관찰: ${state.records.length ? state.records[state.records.length - 1].obs : "(기록 없음)"}<br>
    결론: ${state.conclusion ? state.conclusion : "(미작성)"}`;
}

/* ---------- UI 렌더 ---------- */
function renderChips() {
  const nav = $("#step-chips");
  nav.innerHTML = STEPS.map((s, i) =>
    `<button class="step-chip ${state.done[i] ? "done" : ""} ${i === state.step ? "on" : ""}" data-i="${i}" ${i > state.unlocked ? "disabled" : ""}>${state.done[i] ? "✔ " : ""}${i + 1}. ${s.short}</button>`).join("");
  nav.querySelectorAll(".step-chip").forEach(b => b.addEventListener("click", () => {
    const i = parseInt(b.dataset.i, 10);
    if (i <= state.unlocked) { state.step = i; renderStepContent(); renderChips(); }
  }));
}

function renderStepContent() {
  const body = $("#step-content");
  if (state.step === 8) quizQs = quizQs.length ? quizQs : QUIZ.map(shuffleQuiz);
  stepContent(body);
  if (state.step < 9) {
    const nav = document.createElement("div");
    nav.className = "step-nav";
    nav.innerHTML = `<span class="spacer"></span><button class="btn" id="next-btn" ${state.done[state.step] ? "" : "disabled"}>다음 단계 →</button>`;
    body.appendChild(nav);
    nav.querySelector("#next-btn").addEventListener("click", () => {
      if (state.done[state.step]) { state.step = Math.min(9, state.step + 1); renderStepContent(); renderChips(); }
    });
  }
  checkAuto();
}

function renderControls() {
  $("#theta").value = state.theta; $("#theta-out").textContent = state.theta.toFixed(1) + "°";
  $("#mu").value = state.mu; $("#mu-out").textContent = state.mu.toFixed(2);
  $("#mcart").value = state.mCart; $("#mcart-out").textContent = state.mCart.toFixed(2) + " kg";
  $("#mhang").value = state.mHang; $("#mhang-out").textContent = state.mHang.toFixed(2) + " kg";
  $("#meas-mode").value = state.mode;
  $("#freq-row").classList.toggle("hidden", state.mode !== "tape");
  $("#fs-row").classList.toggle("hidden", state.mode !== "mbl");
}

/* ---------- 상호작용 ---------- */
function pointerPos(ev) {
  const r = canvas.getBoundingClientRect();
  const kx = r.width ? CW / r.width : 1, ky = r.height ? CH / r.height : 1;
  return [(ev.clientX - r.left) * kx, (ev.clientY - r.top) * ky];
}
function initInteractions() {
  canvas.addEventListener("mousedown", ev => {
    const [px, py] = pointerPos(ev);
    const t = hitTerminal(px, py);
    if (t) { assemblyClick(t); return; }
    // 테이프 점
    if (state.tape) {
      for (let i = 0; i < state.tape.dots.length; i++) {
        const [dx, dy] = tapeDotPx(state.tape.dots[i]);
        if (Math.hypot(dx - px, dy - py) < 10) { tapeClickDot(i); return; }
      }
    }
  });
  canvas.addEventListener("mousemove", ev => {
    const [px, py] = pointerPos(ev);
    const tip = $("#tip");
    state.hover = null;
    if (state.tape) {
      for (let i = 0; i < state.tape.dots.length; i++) {
        const [dx, dy] = tapeDotPx(state.tape.dots[i]);
        if (Math.hypot(dx - px, dy - py) < 10) {
          state.hover = i;
          tip.innerHTML = `점 #${i} · t = ${state.tape.dots[i].t.toFixed(2)} s · x = ${(state.tape.dots[i].x * 100).toFixed(1)} cm<br>두 점을 클릭하면 구간이 측정됩니다`;
          tip.style.left = (px + 14) + "px"; tip.style.top = (py + 14) + "px";
          tip.classList.remove("hidden");
          break;
        }
      }
    }
    if (!state.hover) tip.classList.add("hidden");
  });

  $("#run-btn").addEventListener("click", () => {
    runExperiment();
    // 단계별 계열 점 적립
    if (state.step === 6 && state.mHang > 0) {
      const acc = currentAcc();
      const F = acc.tension != null ? acc.tension : state.mHang * G;
      const f = measuredA();
      const a = f ? f.m : acc.a;
      const ex = state.series.Fa.find(p => Math.abs(p[0] - F) < 0.05);
      if (ex) ex[1] = a; else state.series.Fa.push([+F.toFixed(2), +a.toFixed(3)]);
      state.series.Fa.sort((p, q) => p[0] - q[0]);
    }
    if (state.step === 7 && state.mHang > 0) {
      const acc = currentAcc();
      const f = measuredA();
      const a = f ? f.m : acc.a;
      const im = +(1 / state.mCart).toFixed(2);
      const ex = state.series.invMa.find(p => Math.abs(p[0] - im) < 0.05);
      if (ex) ex[1] = a; else state.series.invMa.push([im, +a.toFixed(3)]);
      state.series.invMa.sort((p, q) => p[0] - q[0]);
    }
    renderStepContent();
    updateMeas();
  });
  $("#reset-btn").addEventListener("click", () => { state.run = null; state.tape = null; state.sensor = null; state.anim.playing = false; updateMeas(); });
  $("#auto-btn").addEventListener("click", autoMeasure);
  $("#meas-mode").addEventListener("change", ev => {
    state.mode = ev.target.value;
    renderControls(); updateMeas();
    if (state.step >= 4) renderStepContent();
    setAsmMsg(state.mode === "mbl" ? "MBL 모드 — 모션 센서 사용" : "종이테이프 모드", true);
  });
  $("#tick-freq").addEventListener("change", ev => { state.freq = parseInt(ev.target.value, 10); if (state.run) runExperiment(); updateMeas(); });
  $("#samp-freq").addEventListener("change", ev => { state.fs = parseInt(ev.target.value, 10); if (state.run && state.mode === "mbl") runExperiment(); updateMeas(); });
  [["theta", v => { state.theta = parseFloat(v); }], ["mu", v => { state.mu = parseFloat(v); }],
   ["mcart", v => { state.mCart = parseFloat(v); }], ["mhang", v => { state.mHang = parseFloat(v); }]].forEach(([id, fn]) => {
    $("#" + id).addEventListener("input", ev => { fn(ev.target.value); renderControls(); updateMeas(); });
  });
}

/* ---------- 초기화 ---------- */
let inited = false;
function init() {
  if (inited || !canvas) return;
  inited = true;
  renderControls();
  renderChips();
  renderStepContent();
  initInteractions();
  updateMeas();
  requestAnimationFrame(loop);
}
if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { state, runExperiment, TERM, TASKS, STEP_TASKS, STEPS, activeTask, markDone, checkAuto, measuredA, currentAcc, tapeDotPx, tapeClickDot, autoMeasure, assemblyClick, hitTerminal, cartAccel, draw, drawGraph };
}
