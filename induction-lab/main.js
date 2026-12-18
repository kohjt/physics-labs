/* ============================================================
 * 전자기 유도 실험실 — 메인 앱
 * 단계(10): 준비 → 조립(코일↔오실로스코프) → 오실로스코프 조작 →
 *   낙하·파형 관찰 → 감은 수 비교 → 코일 위치 → 속도 계산 →
 *   낙하 높이 비교 → 퀴즈 → 보고서
 * ============================================================ */

"use strict";

/* ---------- 좌표/배치 ---------- */
const CW = 960, CHB = 520, CHS = 340, D2R = Math.PI / 180;
const TUBE = { cx: 250, topY: 50, botY: 470, w: 56, zTop: 1.0 };
const SCOPE = { x: 90, y: 50, w: 560, h: 220 };            // 오실로스코프 화면 (별도 캔버스)
const SCOPE_BODY = { x: 40, y: 36, w: 660, h: 254 };
const DIVX = 10, DIVY = 8;
const CELLW = SCOPE.w / DIVX, CELLH = SCOPE.h / DIVY;

const VDIVS = [0.05, 0.1, 0.2, 0.5, 1, 2];
const TDIVS = [5, 10, 20, 50, 100];

function zToY(z) { return TUBE.botY - (z / TUBE.zTop) * (TUBE.botY - TUBE.topY); }
function yToZ(y) { return ((TUBE.botY - y) / (TUBE.botY - TUBE.topY)) * TUBE.zTop; }

/* 단자/버튼 위치 — cv: 어느 캔버스에 있는지 */
const TERM = {
  c1A: { label: "코일1 A", dyn: true, cv: "bench" }, c1B: { label: "코일1 B", dyn: true, cv: "bench" },
  c2A: { label: "코일2 A", dyn: true, cv: "bench" }, c2B: { label: "코일2 B", dyn: true, cv: "bench" },
  ch1In: { x: 55, y: 100, label: "CH1+", cv: "scope" }, ch1Com: { x: 55, y: 140, label: "CH1−", cv: "scope" },
  ch2In: { x: 55, y: 210, label: "CH2+", cv: "scope" }, ch2Com: { x: 55, y: 250, label: "CH2−", cv: "scope" },
};
const COIL_TERMS = ["c1A", "c1B", "c2A", "c2B"];
const PROBE_REST = { probeR: { x: 340, y: 306 }, probeK: { x: 420, y: 306 }, probeR2: { x: 500, y: 306 }, probeK2: { x: 580, y: 306 } };
const PROBE_INFO = {
  probeR: { name: "빨강(CH1+)", ch: "ch1In", color: "#dc2626" },
  probeK: { name: "검정(CH1−)", ch: "ch1Com", color: "#111827" },
  probeR2: { name: "빨강(CH2+)", ch: "ch2In", color: "#ea580c" },
  probeK2: { name: "검정(CH2−)", ch: "ch2Com", color: "#334155" },
};
const KNOB_DEFS = [
  { id: "v1", x: 730, y: 50, w: 210, h: 40, label: "CH1 V/div" },
  { id: "v2", x: 730, y: 100, w: 210, h: 40, label: "CH2 V/div" },
  { id: "t", x: 730, y: 150, w: 210, h: 40, label: "T/div" },
  { id: "src", x: 730, y: 200, w: 210, h: 40, label: "TRIG SRC" },
  { id: "mode", x: 730, y: 250, w: 210, h: 40, label: "AUTO/NORM" },
];
const BTN = { run: { x: 90, y: 300, w: 100, h: 26 }, single: { x: 200, y: 300, w: 100, h: 26 }, drop: null };

/* 조립 과제 */
const TASKS = {
  t1: { label: "빨강 리드(CH1+) → 코일1 A단자", hits: ["probeR", "c1A"] },
  t2: { label: "검정 리드(CH1−) → 코일1 B단자", hits: ["probeK", "c1B"] },
  t3: { label: "빨강 리드(CH2+) → 코일2 A단자", hits: ["probeR2", "c2A"] },
  t4: { label: "검정 리드(CH2−) → 코일2 B단자", hits: ["probeK2", "c2B"] },
};
const STEP_TASKS = { 1: ["t1", "t2", "t3", "t4"] };
const PROBE_MOVE = { t1: ["probeR", "c1A"], t2: ["probeK", "c1B"], t3: ["probeR2", "c2A"], t4: ["probeK2", "c2B"] };

const QUIZ = [
  { q: "코일에 나타나는 파형이 +피크와 −피크 두 개인 이유는?", opts: ["자석이 접근할 때와 멀어질 때 자속 변화 방향이 반대라서", "오실로스코프가 오작동해서", "코일에 전류가 두 번 흐르는 채널이 있어서", "자석에 N극과 S극이 하나씩 있어서"], a: 0, ex: "접근할 때 자속이 증가(+), 빠져나가며 감소(−) — 렌츠 법칙에 따라 부호가 반대가 됩니다." },
  { q: "코일의 감은 수를 2배로 늘리면 유도 기전력(피크)은?", opts: ["약 2배가 된다", "절반이 된다", "변하지 않는다", "4배가 된다"], a: 0, ex: "emf = −N·dΦ/dt — 감은 수 N에 비례합니다." },
  { q: "두 코일의 파형 피크 시간차로 구할 수 있는 것은?", opts: ["자석의 평균 속력 (거리 ÷ 시간차)", "자석의 자기 세기", "코일의 저항", "오실로스코프의 눈금"], a: 0, ex: "코일 사이 거리를 시간차로 나누면 평균 속력입니다." },
  { q: "자석을 더 높은 곳에서 떨어뜨리면 피크는?", opts: ["커진다 — 통과 속도가 빨라져 dΦ/dt가 커져서", "작아진다", "같다", "부호만 바뀐다"], a: 0, ex: "높이가 높을수록 착하 속도가 커져 자속 변화가 빨라집니다." },
  { q: "코일을 통로 아래쪽으로 옮기면 파형은 화면에서 어떻게 달라질까요?", opts: ["시간이 늦은 쪽(뒤쪽)으로 이동한다", "크기가 2배가 된다", "왼쪽으로 이동한다", "사라진다"], a: 0, ex: "자석이 늦게 도착하므로 유도 기전력도 늦게 나타납니다." },
];

const SAFETY_ITEMS = [
  "네오디뮴 자석은 강력합니다 — 손가락 끼임·깨짐(박리) 주의, 전자기기에서 떨어뜨려 보관",
  "아크릴 통로를 실험대 끝에 두지 말고 고정한 뒤 실험한다",
  "자석은 통로 위에서 놓아 떨어뜨린다 — 손가락을 통로 입구에 대고 있지 않는다",
  "오실로스코프는 관찰용 — 출력 단자에 아무것도 연결하지 않는다",
];

/* ---------- 상태 ---------- */
const state = {
  magnet: { m: 1.6, releaseZ: 0.95, mass: 0.02 },
  coil: { n1: 120, n2: 120, z1: 0.62, z2: 0.32, R: 0.022 },
  scope: { v1i: 2, v2i: 2, ti: 2, src: "ch1", auto: true, run: true },
  trig: { level: 0.1 },
  conn: { pos: { probeR: null, probeK: null, probeR2: null, probeK2: null } },
  asm: { done: {}, sel: null, msg: "", msgT: 0, ok: false },
  cap: null, capStale: false,
  anim: { playing: false, idx: 0, t0: 0 },
  drag: null, dragCoil: null, hover: null, time: 0,
  step: 0, unlocked: 0, done: new Array(10).fill(false),
  hypo: null, checks: {},
  flags: { knobV1: false, knobT: false, trigMoved: false, sawRatio: false, sawPos: false, sawHeight: false },
  quiz: { answers: {}, passed: false },
  records: [], conclusion: "",
  dirty: true,
};

const VDIV = () => VDIVS[state.scope.v1i];
const VDIV2 = () => VDIVS[state.scope.v2i];
const TDIV = () => TDIVS[state.scope.ti];

/* 채널→코일 매핑: 같은 코일의 A·B에 각각 연결되어야 측정 */
function channelCoil(ch) {
  const p = state.conn.pos;
  if (ch === 1) {
    if (p.probeR === "c1A" && p.probeK === "c1B") return 1;
    if (p.probeR === "c2A" && p.probeK === "c2B") return 2;
    return 0;
  }
  if (p.probeR2 === "c1A" && p.probeK2 === "c1B") return 1;
  if (p.probeR2 === "c2A" && p.probeK2 === "c2B") return 2;
  return 0;
}

function coilTermPos(id) {
  const z = id.startsWith("c1") ? state.coil.z1 : state.coil.z2;
  const y = zToY(z);
  const side = id.endsWith("A") ? -45 : 45;
  return { x: TUBE.cx + side, y };
}
function probeTipPos(probe) {
  const at = state.conn.pos[probe];
  return at ? coilTermPos(at) : PROBE_REST[probe];
}

/* 파라미터 변경 → 캡처 무효 표시 */
function invalidate() { state.capStale = true; updateMeasure(); updateCoilInfo(); updateBanner(); }

function markDone(i) {
  if (!state.done[i]) { state.done[i] = true; state.unlocked = Math.max(state.unlocked, Math.min(9, i + 1)); }
}

function checkAuto() {
  if (state.scope.v1i !== 2) state.flags.knobV1 = true;
  if (state.scope.ti !== 2) state.flags.knobT = true;
  if (state.trig.level !== 0.1) state.flags.trigMoved = true;
}

/* ---------- 낙하 실행 ---------- */
function runDrop() {
  const c = circuitSummary();
  state.cap = simulateDrop({
    m: state.magnet.m, mass: state.magnet.mass, R: state.coil.R,
    z1: state.coil.z1, z2: state.coil.z2, N1: state.coil.n1, N2: state.coil.n2,
    releaseZ: state.magnet.releaseZ,
    Rload1: c.ch1 ? 1e6 : 1e18, Rload2: c.ch2 ? 1e6 : 1e18,
  });
  state.capStale = false;
  state.anim = { playing: true, idx: 0, t0: performance.now ? performance.now() : Date.now() };
  checkAuto(); // 이전 lastDrop과 비교해 관찰 플래그 갱신 (새 lastDrop으로 덮기 전)
  state.lastDrop = { n1: state.coil.n1, z1: state.coil.z1, z2: state.coil.z2, releaseZ: state.magnet.releaseZ, peak1: state.cap.peak1 };
  updateMeasure();
  updateBanner();
}

function updateBanner() {
  const el = typeof document !== "undefined" && document.querySelector("#stale-banner");
  if (el) el.classList.toggle("hidden", !state.capStale);
}

function circuitSummary() {
  return { ch1: channelCoil(1), ch2: channelCoil(2) };
}

function measureText() {
  const ms = measure(state.cap);
  if (!ms) return "측정: 아직 없음 — ▶ 낙하를 누르세요";
  const c = circuitSummary();
  let s = `CH1 Vpp ${ms.vpp1.toFixed(2)} V · CH2 Vpp ${ms.vpp2.toFixed(2)} V · 피크 시간차 ${ms.dPeak.toFixed(0)} ms`;
  if (ms.speed !== null) s += ` → 평균 속력 ${ms.speed.toFixed(2)} m/s`;
  if (!c.ch1 || !c.ch2) s += " (⚠ 채널 연결 확인)";
  return s;
}

function updateMeasure() { const el = typeof document !== "undefined" && document.querySelector("#measure-out"); if (el) el.textContent = measureText(); }

function updateCoilInfo() {
  const el = typeof document !== "undefined" && document.querySelector("#coil-out");
  if (!el) return;
  const c = circuitSummary();
  el.innerHTML = `코일1: ${state.coil.n1}턴 @ ${state.coil.z1.toFixed(2)} m (저항 ${(state.coil.n1 * 0.1).toFixed(0)} Ω)<br>` +
    `코일2: ${state.coil.n2}턴 @ ${state.coil.z2.toFixed(2)} m (저항 ${(state.coil.n2 * 0.1).toFixed(0)} Ω)<br>` +
    `연결: CH1→${c.ch1 ? "코일" + c.ch1 : "미연결"} · CH2→${c.ch2 ? "코일" + c.ch2 : "미연결"}`;
}

/* ---------- 캔버스 (실험대 + 오실로스코프 화면 분리) ---------- */
function getCtx(c) { try { return c.getContext("2d"); } catch (e) { return null; } }
let ctx = null, bctx = null, sctx = null;
const canvas = typeof document !== "undefined" ? document.getElementById("bench") : null;
const scopeCanvas = typeof document !== "undefined" ? document.getElementById("scope") : null;
if (canvas) bctx = getCtx(canvas);
if (scopeCanvas) sctx = getCtx(scopeCanvas);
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
  if (!bctx) return;
  ctx = bctx;
  drawBoard();
  drawTube();
  drawCoils();
  drawBenchPlugs();
  drawMagnet();
  drawHUD();
  drawAsmMsg();
}

function drawBoard() {
  ctx.fillStyle = "#eef2f7"; ctx.fillRect(30, 22, CW - 60, CHB - 60);
  ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 4; ctx.strokeRect(30, 22, CW - 60, CHB - 60);
  glowText("아크릴 통로 (위에서 자석을 떨어뜨립니다) — 세로 실험 장치 · 오실로스코프는 아래 화면", 44, 44, { font: "bold 12px 'Malgun Gothic'", color: "#475569" });
}

function drawTube() {
  const { cx, topY, botY, w } = TUBE;
  ctx.fillStyle = "rgba(180,220,240,.35)";
  ctx.fillRect(cx - w / 2, topY, w, botY - topY);
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 3;
  ctx.strokeRect(cx - w / 2, topY, w, botY - topY);
  // 눈금 (m)
  ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 1;
  for (let z = 0; z <= 1.001; z += 0.1) {
    const y = zToY(z);
    ctx.beginPath(); ctx.moveTo(cx - w / 2 - 8, y); ctx.lineTo(cx - w / 2, y); ctx.stroke();
    glowText(z.toFixed(1) + " m", cx - w / 2 - 34, y + 4, { font: "10.5px 'Malgun Gothic'", color: "#475569" });
  }
  // 낙하 위치 표시선
  const ry = zToY(state.magnet.releaseZ);
  ctx.setLineDash([5, 4]); ctx.strokeStyle = "rgba(220,38,38,.55)"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(cx - w / 2 - 60, ry); ctx.lineTo(cx + w / 2, ry); ctx.stroke();
  ctx.setLineDash([]);
  glowText("낙하 위치", cx - w / 2 - 108, ry - 6, { font: "11px 'Malgun Gothic'", color: "#991b1b" });
}

function coilTurns(n) { return Math.max(3, Math.round(n / 12)); }

function drawCoils() {
  [["c1", state.coil.z1, state.coil.n1, 1], ["c2", state.coil.z2, state.coil.n2, 2]].forEach(([id, z, n, num]) => {
    const y = zToY(z), h = 16 + coilTurns(n) * 2.2;
    const { cx, w } = TUBE;
    // 코일 띠 (동선 감김)
    ctx.fillStyle = "#b45309";
    ctx.fillRect(cx - w / 2 - 6, y - h / 2, w + 12, h);
    ctx.strokeStyle = "#7c2d12"; ctx.lineWidth = 1.5;
    for (let i = 0; i < coilTurns(n); i++) {
      const yy = y - h / 2 + (i + 0.5) * (h / coilTurns(n));
      ctx.beginPath(); ctx.moveTo(cx - w / 2 - 6, yy); ctx.lineTo(cx + w / 2 + 6, yy); ctx.stroke();
    }
    ctx.strokeRect(cx - w / 2 - 6, y - h / 2, w + 12, h);
    glowText(`코일${num}: ${n}턴 @ ${z.toFixed(2)}m`, cx + w / 2 + 14, y - 4, { font: "bold 12px 'Malgun Gothic'", color: "#7c2d12" });
    // A/B 단자
    const pa = coilTermPos(id + "A"), pb = coilTermPos(id + "B");
    [["A", pa], ["B", pb]].forEach(([L, p]) => {
      const at = activeTask();
      const active = at && at.hits && at.hits.includes(id + L);
      ctx.fillStyle = "#cbd5e1"; ctx.beginPath(); ctx.arc(p.x, p.y, 8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = state.asm.sel === id + L ? "#2563eb" : active ? "#f59e0b" : "#475569";
      ctx.lineWidth = state.asm.sel === id + L || active ? 3 : 1.5;
      if (active && state.asm.sel !== id + L) { ctx.beginPath(); ctx.arc(p.x, p.y, 13 + Math.sin(state.time * 5) * 2, 0, Math.PI * 2); ctx.stroke(); }
      ctx.beginPath(); ctx.arc(p.x, p.y, 8, 0, Math.PI * 2); ctx.stroke();
      glowText(L, p.x - 4, p.y - 11, { font: "bold 10px 'Malgun Gothic'", color: "#334155" });
    });
  });
}

/* 벤치: 연결된 프로브의 플러그(코일 단자에 꽂힘)와 펄스 */
function drawBenchPlugs() {
  const at = activeTask();
  Object.keys(PROBE_INFO).forEach(pid => {
    const info = PROBE_INFO[pid];
    const atPos = state.conn.pos[pid];
    if (!atPos) return;                       // 미연결 프로브는 오실로스코프 화면에 있음
    const p = coilTermPos(atPos);
    // 플러그 + 아래로 짧은 케이블 스텁
    ctx.strokeStyle = info.color; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y + 26); ctx.stroke();
    ctx.fillStyle = info.color; ctx.beginPath(); ctx.arc(p.x, p.y, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5; ctx.stroke();
    if (at && at.hits && at.hits.includes(pid)) {
      ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(p.x, p.y, 15 + Math.sin(state.time * 5) * 2, 0, Math.PI * 2); ctx.stroke();
    }
  });
  // 코일 단자 펄스
  if (at && at.hits) {
    at.hits.forEach(id => {
      if (!COIL_TERMS.includes(id)) return;
      const p = coilTermPos(id);
      ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(p.x, p.y, 13 + Math.sin(state.time * 5) * 2, 0, Math.PI * 2); ctx.stroke();
    });
  }
}

function drawMagnet() {
  let z = state.magnet.releaseZ;
  if (state.cap && state.anim.playing) z = capZAt(state.anim.idx);
  else if (state.cap && !state.anim.playing && state.anim.idx > 0) z = capZAt(state.anim.idx);
  const { cx, w } = TUBE;
  const y = zToY(Math.max(-0.02, z));
  // 자석 (원통: 빨강 N / 파랑 S)
  const mh = 26;
  ctx.fillStyle = "#dc2626"; ctx.fillRect(cx - w / 2 + 8, y - mh / 2, w - 16, mh / 2);
  ctx.fillStyle = "#2563eb"; ctx.fillRect(cx - w / 2 + 8, y, w - 16, mh / 2);
  ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 2;
  ctx.strokeRect(cx - w / 2 + 8, y - mh / 2, w - 16, mh);
  glowText("N", cx - 4, y - 3, { font: "bold 10px 'Malgun Gothic'", color: "#fff", align: "center" });
  glowText("S", cx - 4, y + 11, { font: "bold 10px 'Malgun Gothic'", color: "#fff", align: "center" });
  if (!state.anim.playing && !state.cap) {
    glowText(`m = ${state.magnet.m.toFixed(1)} A·m²`, cx + w / 2 + 14, y + 4, { font: "11px 'Malgun Gothic'", color: "#334155" });
  }
}

function capZAt(idx) {
  if (!state.cap) return state.magnet.releaseZ;
  const i = Math.min(state.cap.z.length - 1, idx);
  return state.cap.z[i];
}

/* ---------- 오실로스코프 (별도 캔버스) ---------- */
function drawScopeView() {
  if (!sctx) return;
  ctx = sctx;
  const { x, y, w, h } = SCOPE;
  ctx.fillStyle = "#eef2f7"; ctx.fillRect(30, 22, CW - 60, CHS - 60);
  ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 4; ctx.strokeRect(30, 22, CW - 60, CHS - 60);
  // 본체
  ctx.fillStyle = "#d7dbe0"; rrect(SCOPE_BODY.x, SCOPE_BODY.y, SCOPE_BODY.w, SCOPE_BODY.h, 12); ctx.fill();
  ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 2; ctx.stroke();
  glowText("오실로스코프 — 프로브를 BNC 단자에 연결하세요", SCOPE_BODY.x + 10, SCOPE_BODY.y + 16, { font: "bold 12px 'Malgun Gothic'", color: "#334155" });
  // BNC 단자 (화면 왼쪽 가장자리)
  [["ch1In", "#dc2626"], ["ch1Com", "#111827"], ["ch2In", "#ea580c"], ["ch2Com", "#334155"]].forEach(([id, col]) => {
    const t = TERM[id];
    const at = activeTask();
    const active = at && at.hits && at.hits.includes(id);
    ctx.fillStyle = "#cbd5e1"; ctx.beginPath(); ctx.arc(t.x, t.y, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = state.asm.sel === id ? "#2563eb" : active ? "#f59e0b" : "#475569";
    ctx.lineWidth = state.asm.sel === id || active ? 3 : 1.5;
    if (active && state.asm.sel !== id) { ctx.beginPath(); ctx.arc(t.x, t.y, 13 + Math.sin(state.time * 5) * 2, 0, Math.PI * 2); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(t.x, t.y, 8, 0, Math.PI * 2); ctx.stroke();
    glowText(t.label, t.x - 30, t.y + 4, { font: "bold 10px 'Malgun Gothic'", color: col === "#cbd5e1" ? "#334155" : col });
  });
  // 화면
  ctx.fillStyle = "#03140c"; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "#1f7a4d"; ctx.lineWidth = 1;
  for (let i = 0; i <= DIVX; i++) { ctx.beginPath(); ctx.moveTo(x + i * CELLW, y); ctx.lineTo(x + i * CELLW, y + h); ctx.stroke(); }
  for (let j = 0; j <= DIVY; j++) { ctx.beginPath(); ctx.moveTo(x, y + j * CELLH); ctx.lineTo(x + w, y + j * CELLH); ctx.stroke(); }
  ctx.strokeStyle = "#3b9c6d"; ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, h);

  const g1 = y + h / 4, g2 = y + h * 3 / 4;
  const drawGnd = (gy, col, label) => {
    ctx.setLineDash([4, 4]); ctx.strokeStyle = col; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + w, gy); ctx.stroke();
    ctx.setLineDash([]);
    glowText(label, x + 6, gy - 4, { font: "10px 'Malgun Gothic'", color: col });
  };
  drawGnd(g1, "#fbbf24", "CH1 GND");
  drawGnd(g2, "#22d3ee", "CH2 GND");

  const cap = state.cap;
  const playing = state.anim.playing;
  const lastIdx = playing ? state.anim.idx : (cap ? cap.e1.length - 1 : 0);
  if (cap && state.scope.run) {
    const c = circuitSummary();
    [["e1", g1, VDIV(), VDIVS[state.scope.v1i], channelCoil(1)], ["e2", g2, VDIV2(), VDIVS[state.scope.v2i], channelCoil(2)]].forEach(([key, gnd, _, vdiv, coil], ci) => {
      const arr = cap[key];
      const chN = ci + 1;
      const connected = c["ch" + chN] > 0;
      // 채널이 코일에 연결되면 해당 코일 파형 사용
      const data = connected ? (c["ch" + chN] === 1 ? cap.e1 : cap.e2) : null;
      const srcKey = connected ? (c["ch" + chN] === 1 ? "e1" : "e2") : key;
      const win = connected
        ? scopeWindow(cap, state.scope.src === "ch1" ? (c.ch1 === 1 ? "e1" : "e2") : (c.ch2 === 1 ? "e1" : "e2"), state.trig.level, TDIV(), true)
        : scopeWindow(cap, srcKey, state.trig.level, TDIV(), false);
      const i0 = win.i0, i1 = Math.min(lastIdx, win.i1);
      const col = ci === 0 ? "#fde047" : "#22d3ee";
      const okDisp = state.scope.auto || win.ok;
      if (data && okDisp && i1 > i0) {
        ctx.strokeStyle = col; ctx.lineWidth = 2;
        ctx.beginPath();
        const nS = i1 - i0;
        for (let i = i0; i <= i1; i++) {
          const px = x + ((i - i0) / nS) * w;
          const py = gnd - (arr[i] / vdiv) * CELLH;
          if (i === i0) ctx.moveTo(px, Math.max(y, Math.min(y + h, py)));
          else ctx.lineTo(px, Math.max(y, Math.min(y + h, py)));
        }
        ctx.stroke();
      }
      glowText(`CH${chN} ${vdiv.toFixed(2)} V/div${connected ? "" : " — 미연결"}`, x + 8, gnd - 16,
        { font: "10.5px 'Malgun Gothic'", color: connected ? col : "#64748b" });
    });
    // 트리거 레벨 표시 (소스 채널 기준선)
    const srcG = state.scope.src === "ch1" ? g1 : g2;
    const sv = VDIVS[state.scope.src === "ch1" ? state.scope.v1i : state.scope.v2i];
    const ty = srcG - (state.trig.level / sv) * CELLH;
    ctx.setLineDash([2, 3]); ctx.strokeStyle = "rgba(239,68,68,.8)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, ty); ctx.lineTo(x + w, ty); ctx.stroke();
    ctx.setLineDash([]);
    glowText(`TRIG ${state.trig.level.toFixed(2)} V`, x + w - 70, ty - 4, { font: "10px 'Malgun Gothic'", color: "#ef4444" });
    // 시간 눈금
    for (let i = 0; i <= DIVX; i += 2) {
      glowText((i * TDIV()).toFixed(0) + "ms", x + i * CELLW - 10, y + h - 4, { font: "9.5px 'Malgun Gothic'", color: "#4ade80" });
    }
  } else {
    glowText(state.scope.run ? "신호 대기 중 — ▶ 낙하 또는 SINGLE" : "STOP — RUN을 누르세요",
      x + w / 2, y + h / 2, { font: "bold 14px 'Malgun Gothic'", color: "#4ade80", align: "center" });
  }
  // knob 버튼 (오른쪽 열)
  drawKnobs();

  // RUN/STOP, SINGLE 버튼
  const rb = BTN.run;
  ctx.fillStyle = state.scope.run ? "#16a34a" : "#475569"; rrect(rb.x, rb.y, rb.w, rb.h, 8); ctx.fill();
  glowText(state.scope.run ? "RUN" : "STOP", rb.x + 22, rb.y + 18, { font: "bold 12px 'Malgun Gothic'", color: "#fff" });
  const sb = BTN.single;
  ctx.fillStyle = "#2563eb"; rrect(sb.x, sb.y, sb.w, sb.h, 8); ctx.fill();
  glowText("SINGLE", sb.x + 18, sb.y + 18, { font: "bold 12px 'Malgun Gothic'", color: "#fff" });
  glowText(`T/div ${TDIV()} ms · TRIG ${state.scope.src.toUpperCase()} · ${state.scope.auto ? "AUTO" : "NORM"}`,
    330, BTN.run.y + 18, { font: "bold 11px 'Malgun Gothic'", color: "#334155" });

  // 프로브 (미연결: 휴지 위치 — 클릭 대상) / 연결: BNC에서 아래로 케이블
  Object.keys(PROBE_INFO).forEach(pid => {
    const info = PROBE_INFO[pid];
    const atPos = state.conn.pos[pid];
    const bnc = TERM[info.ch];
    if (atPos) {
      ctx.strokeStyle = info.color; ctx.lineWidth = 3;
      if (playing) { ctx.setLineDash([10, 8]); ctx.lineDashOffset = -((state.time * 90) % 18); }
      ctx.beginPath(); ctx.moveTo(bnc.x, bnc.y); ctx.lineTo(bnc.x, CHS - 12); ctx.stroke();
      ctx.setLineDash([]); ctx.lineDashOffset = 0;
      glowText(`${info.name} → 코일 연결됨`, bnc.x + 10, bnc.y + 4, { font: "bold 10.5px 'Malgun Gothic'", color: info.color });
    } else {
      const p = PROBE_REST[pid];
      ctx.strokeStyle = info.color; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(p.x, p.y, 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = info.color; ctx.beginPath(); ctx.arc(p.x, p.y, 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5; ctx.stroke();
      glowText(info.name, p.x + 10, p.y + 4, { font: "bold 11px 'Malgun Gothic'", color: info.color === "#111827" ? "#1f2937" : info.color });
    }
  });
  const at = activeTask();
  if (at && at.hits) {
    at.hits.forEach(id => {
      let p = null;
      if (id.startsWith("probe")) p = state.conn.pos[id] ? coilTermPos(state.conn.pos[id]) : PROBE_REST[id];
      else if (TERM[id] && TERM[id].cv === "scope") p = TERM[id];
      if (!p) return;
      if (COIL_TERMS.includes(id)) return;   // 코일 단자 펄스는 벤치에 표시됨
      ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(p.x, p.y, 15 + Math.sin(state.time * 5) * 2, 0, Math.PI * 2); ctx.stroke();
    });
  }

  // 측정 스트립
  const ms = measure(cap);
  let mtxt = "측정 대기 중";
  if (ms) mtxt = `CH1 Vpp ${ms.vpp1.toFixed(2)} V · CH2 Vpp ${ms.vpp2.toFixed(2)} V · Δt(피크) ${ms.dPeak.toFixed(0)} ms` + (ms.speed !== null ? ` → 평균 속력 ${ms.speed.toFixed(2)} m/s` : "");
  glowText(mtxt, 90, CHS - 8, { font: "bold 12.5px 'Malgun Gothic'", color: "#1e3a8a" });
}

function drawKnobs() {
  KNOB_DEFS.forEach(k => {
    ctx.fillStyle = "#f1f5f9"; rrect(k.x, k.y, k.w, k.h, 8); ctx.fill();
    ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1.5; ctx.stroke();
    let val = "";
    if (k.id === "v1") val = VDIVS[state.scope.v1i].toFixed(2) + " V/div";
    if (k.id === "v2") val = VDIVS[state.scope.v2i].toFixed(2) + " V/div";
    if (k.id === "t") val = TDIVS[state.scope.ti] + " ms/div";
    if (k.id === "src") val = state.scope.src.toUpperCase();
    if (k.id === "mode") val = state.scope.auto ? "AUTO" : "NORM";
    glowText(k.label, k.x + 8, k.y + 15, { font: "10.5px 'Malgun Gothic'", color: "#475569" });
    glowText("▶ " + val, k.x + 8, k.y + 32, { font: "bold 12px 'Malgun Gothic'", color: "#1e3a8a" });
  });
}

function drawHUD() {
  glowText(`단계 ${state.step + 1}/10 — ${STEPS[state.step].short}`, 48, 58, { font: "bold 13px 'Malgun Gothic'", color: "#1e3a8a" });
}
function drawAsmMsg() {
  if (!state.asm.msg || Date.now() - state.asm.msgT > 2600) return;
  const a = Math.max(0, 1 - (Date.now() - state.asm.msgT - 1800) / 800);
  ctx.save(); ctx.globalAlpha = a;
  glowText(state.asm.msg, OX_MSG, CHB - 20, { font: "bold 13.5px 'Malgun Gothic'", color: state.asm.ok ? "#166534" : "#991b1b", align: "center" });
  ctx.restore();
}
const OX_MSG = CW / 2;

/* ---------- 애니메이션 루프 ---------- */
let lastT = 0;
function loop(t) {
  const dt = Math.min(0.06, (t - lastT) / 1000 || 0.016);
  lastT = t;
  state.time += dt;
  if (state.anim.playing && state.cap) {
    const elapsed = (performance.now ? performance.now() : Date.now()) - state.anim.t0;
    state.anim.idx = Math.min(state.cap.e1.length - 1, Math.floor(elapsed / state.cap.dt));
    if (state.anim.idx >= state.cap.e1.length - 1) state.anim.playing = false;
  }
  ctx = bctx; draw();          // 실험대
  ctx = sctx; drawScopeView(); // 오실로스코프 화면 (실험대 밖)
  requestAnimationFrame(loop);
}
function normAngle(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }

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
function termLabel(id) { return TERM[id] ? TERM[id].label : (PROBE_INFO[id] ? PROBE_INFO[id].name : id); }

function completeTask(id) {
  state.asm.done[id] = true;
  state.asm.sel = null;
  if (PROBE_MOVE[id]) state.conn.pos[PROBE_MOVE[id][0]] = PROBE_MOVE[id][1];
  setAsmMsg("✔ 연결 완료: " + TASKS[id].label, true);
  if (STEP_TASKS[1].every(t => state.asm.done[t])) markDone(1);
  updateCoilInfo();
  renderStepContent();
  renderChips();
}

/* cv("bench"|"scope")에 있는 단자/프로브만 판정 */
function hitTerminal(px, py, sel, cv) {
  const order = ["probeR", "probeK", "probeR2", "probeK2"];
  const hits = {};
  order.forEach(pid => {
    const p = probeTipPos(pid);
    const onScope = !state.conn.pos[pid];
    hits[pid] = (onScope ? "scope" : "bench") === cv && Math.hypot(p.x - px, p.y - py) < 18;
  });
  let tHit = null;
  Object.entries(TERM).forEach(([id, t]) => {
    if (t.cv !== cv) return;
    const p = COIL_TERMS.includes(id) ? coilTermPos(id) : t;
    if (Math.hypot(p.x - px, p.y - py) < 18) tHit = id;
  });
  if (tHit && sel && order.includes(sel) && hits[sel]) return tHit;
  for (const pid of order) if (hits[pid]) return pid;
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

/* 오실로스코프 knob 클릭 (사이클) */
function cycleKnob(id) {
  if (id === "v1") { state.scope.v1i = (state.scope.v1i + 1) % VDIVS.length; }
  if (id === "v2") { state.scope.v2i = (state.scope.v2i + 1) % VDIVS.length; }
  if (id === "t") { state.scope.ti = (state.scope.ti + 1) % TDIVS.length; }
  if (id === "src") { state.scope.src = state.scope.src === "ch1" ? "ch2" : "ch1"; }
  if (id === "mode") { state.scope.auto = !state.scope.auto; }
  setAsmMsg(`오실로스코프: ${KNOB_DEFS.find(k => k.id === id).label} → ${knobValue(id)}`, true);
  checkAuto();
  renderStepContent();
}

function knobValue(id) {
  if (id === "v1") return VDIVS[state.scope.v1i].toFixed(2) + " V/div";
  if (id === "v2") return VDIVS[state.scope.v2i].toFixed(2) + " V/div";
  if (id === "t") return TDIVS[state.scope.ti] + " ms/div";
  if (id === "src") return state.scope.src.toUpperCase();
  if (id === "mode") return state.scope.auto ? "AUTO" : "NORM";
  return "";
}

/* ============================================================
 * 실험 단계 (10)
 * ============================================================ */
const STEPS = [
  { short: "준비 — 가설·안전", title: "실험 준비: 가설 세우기와 안전 확인" },
  { short: "조립 — 코일↔오실로스코프", title: "조립 — 코일 단자를 오실로스코프에 연결" },
  { short: "오실로스코프 조작", title: "오실로스코프 조작 — V/div·T/div·트리거" },
  { short: "낙하·파형 관찰", title: "자석 낙하 — 유도 기전력 파형 관찰" },
  { short: "감은 수 비교", title: "코일 감은 수와 피크 크기" },
  { short: "코일 위치", title: "코일 위치와 파형 시간" },
  { short: "속도 계산", title: "두 코일 시간차로 속도 계산" },
  { short: "낙하 높이 비교", title: "낙하 높이와 피크 크기" },
  { short: "퀴즈", title: "확인 — 유도 법칙 퀴즈" },
  { short: "보고서", title: "정리 — 결론과 보고서" },
];

function condLabel() {
  const ms = measure(state.cap);
  return `코일1 ${state.coil.n1}턴@${state.coil.z1.toFixed(2)}m · 코일2 ${state.coil.n2}턴@${state.coil.z2.toFixed(2)}m · 자석 ${state.magnet.m.toFixed(1)} A·m² · 낙하 ${state.magnet.releaseZ.toFixed(2)}m` +
    (ms ? ` · CH1 Vpp ${ms.vpp1.toFixed(2)}V` : " · 미측정");
}

function addRecord() {
  const ms = measure(state.cap);
  let obs = ms ? `CH1 Vpp ${ms.vpp1.toFixed(2)} V, CH2 Vpp ${ms.vpp2.toFixed(2)} V, 피크 시간차 ${ms.dPeak.toFixed(0)} ms` : "측정 없음";
  if (ms && ms.speed !== null) obs += `, 평균 속력 ${ms.speed.toFixed(2)} m/s`;
  state.records.push({ n: state.records.length + 1, step: state.step + 1, cond: condLabel(), obs });
  markDone(state.step);
  renderStepContent();
  renderChips();
}

function checkAuto() {
  if (state.scope.v1i !== 2) state.flags.knobV1 = true;
  if (state.scope.ti !== 2) state.flags.knobT = true;
  if (state.trig.level !== 0.1) state.flags.trigMoved = true;
  if (state.cap && state.lastDrop) {
    const c = state.cap.opts, l = state.lastDrop;
    if (c.N1 !== l.n1) state.flags.sawRatio = approxR(state.cap.peak1, l.peak1, c.N1, l.n1);
    if (c.z1 !== l.z1 || c.z2 !== l.z2) state.flags.sawPos = true;
    if (c.releaseZ !== l.releaseZ && Math.abs(state.cap.peak1 / l.peak1 - 1) > 0.01) state.flags.sawHeight = true;
  }
}
function approxR(p1, p2, n1, n2) { return Math.abs(p1 / p2 - n1 / n2) < 0.25; }

const $ = s => document.querySelector(s);

/* ---------- 단계 화면 ---------- */
function stepReady(body) {
  body.innerHTML = `
    <h2>${STEPS[0].title}</h2>
    <p class="step-goal">실험 목표: 네오디뮴 자석을 코일 통로로 낙하시켜 발생하는 유도 기전력을 오실로스코프로 관찰하고, 감은 수·위치·속도가 파형에 주는 영향을 알아봅니다.</p>
    <div class="hypo" id="hypo">
      <label data-v="yes" class="${state.hypo === "yes" ? "on" : ""}"><input type="radio" name="hypo" value="yes" ${state.hypo === "yes" ? "checked" : ""}> 자석이 통과할 때 +와 − 두 개의 피크가 나타날 것이다</label>
      <label data-v="no" class="${state.hypo === "no" ? "on" : ""}"><input type="radio" name="hypo" value="no"> 한 방향의 피크만 나타날 것이다</label>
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
    <p class="hint">실험대에서 <b>단자를 클릭</b>해 연결합니다: 먼저 한쪽(프로브 끝 또는 단자)을 클릭하면 깜빡이는 상대 단자를 다시 클릭하세요.${cur ? ` 지금 과제: <b>${cur.label}</b>` : " ✔ 조립 완료!"}</p>`;
}

function observeStep(body, idx, html, flagsHtml) {
  body.innerHTML = `
    <h2>${STEPS[idx].title}</h2>
    <p class="step-goal">${html}</p>
    ${flagsHtml || ""}
    <div class="obs"><b>관찰 포인트</b><ul class="mini"><li>파형의 +피크(접근)와 −피크(이탈) — 렌츠 법칙</li><li>피크 크기와 시간 간격</li><li>파라미터를 바꾸면 <b>▶ 낙하</b>를 다시 눌러야 새 파형이 나옵니다</li></ul></div>
    <button class="btn" id="record-btn">📋 기록하기 (현재 조건)</button>`;
  body.querySelector("#record-btn").addEventListener("click", addRecord);
}

function stepContent(body) {
  if (state.step === 0) return stepReady(body);
  if (state.step === 1) {
    body.innerHTML = `
      <h2>${STEPS[1].title}</h2>
      <p class="step-goal">각 코일의 A·B 단자를 오실로스코프 CH1·CH2에 연결합니다. <b>빨강 리드는 신호(+)</b>, <b>검정 리드는 기준(−)</b>입니다.</p>
      ${taskChecklist(body, 1)}
      <div class="safety-note">📖 오실로스코프 측정은 병렬(전압 측정)입니다 — 코일 회로를 끊고 나란히 연결합니다.</div>`;
    return;
  }
  if (state.step === 2) {
    body.innerHTML = `
      <h2>${STEPS[2].title}</h2>
      <p class="step-goal">오실로스코프 오른쪽의 knob 버튼을 클릭해 눈금을 바꿉니다. <b>CH1 V/div</b>와 <b>T/div</b>를 바꿔 보고, <b>트리거 레벨</b> 슬라이더도 움직여 보세요.</p>
      <div id="tasks">
        <label class="check ${state.flags.knobV1 ? "ok" : ""}"><span>${state.flags.knobV1 ? "✔" : "☐"}</span><span>CH1 V/div 눈금 변경 (클릭 사이클)</span></label>
        <label class="check ${state.flags.knobT ? "ok" : ""}"><span>${state.flags.knobT ? "✔" : "☐"}</span><span>T/div 눈금 변경</span></label>
        <label class="check ${state.flags.trigMoved ? "ok" : ""}"><span>${state.flags.trigMoved ? "✔" : "☐"}</span><span>트리거 레벨 조정 (오른쪽 패널 슬라이더)</span></label>
      </div>
      <p class="hint">트리거: 파형이 이 전압을 넘는 순간부터 화면에 나타냅니다. <b>AUTO</b>는 트리거 없이도 항상 표시, <b>NORM</b>은 트리거된 경우만 표시합니다.</p>
      <p class="hint">눈금을 원래대로 돌리려면 계속 클릭해 한 바퀴 돌리면 됩니다.</p>`;
    if (state.flags.knobV1 && state.flags.knobT && state.flags.trigMoved) markDone(2);
    return;
  }
  if (state.step === 3) {
    observeStep(body, 3,
      `낙하 위치와 자석 세기를 정하고 <b>▶ 낙하</b>를 누르세요. 자석이 코일을 통과하며 <b>+피크와 −피크</b>가 연달아 나타납니다. CH1(위 코일)이 먼저, CH2(아래 코일)가 나중에 뜁니다.`,
      `<p class="hint">진행: 측정 완료 ${state.cap && !state.capStale ? "✔" : "☐"} · Bipolar 파형 확인 ${state.cap && state.cap.peak1 > 0.05 ? "✔" : "☐"}</p>`);
    return;
  }
  if (state.step === 4) {
    observeStep(body, 4,
      `코일1 감은 수(N1)를 바꾸고(슬라이더) <b>▶ 낙하</b>로 다시 측정하세요. <b>Vpp가 N에 비례</b>해서 커졌다 작아졌다 하는지 비교합니다.`,
      `<p class="hint">진행: N1 변경 후 재측정 · 피크 비율 ≈ N 비율 ${state.flags.sawRatio ? "✔" : "☐"}</p>`);
    return;
  }
  if (state.step === 5) {
    observeStep(body, 5,
      `코일 위치를 슬라이더 또는 실험대 <b>드래그</b>로 옮기고 다시 낙하하세요. 코일을 아래로 옮기면 <b>파형이 시간축 뒤쪽으로 이동</b>합니다(자석이 늦게 통과).`,
      `<p class="hint">진행: 위치 변경 후 재측정 ${state.flags.sawPos ? "✔" : "☐"}</p>`);
    return;
  }
  if (state.step === 6) {
    observeStep(body, 6,
      `두 코일 파형의 <b>피크 시간차 Δt</b>와 코일 사이 거리로 <b>평균 속력 v = 거리 ÷ Δt</b>를 계산합니다. 화면 하단 측정 스트립과 오른쪽 패널에 자동 계산됩니다.`,
      `<p class="hint">진행: 양채널 연결 + 측정 ${state.cap && circuitSummary().ch1 && circuitSummary().ch2 ? "✔" : "☐"}</p>`);
    return;
  }
  if (state.step === 7) {
    observeStep(body, 7,
      `낙하 위치를 높이거나 낮추고 다시 낙하하세요. <b>높이가 높을수록 통과 속도가 커져 피크가 커집니다</b> (emf ∝ v).`,
      `<p class="hint">진행: 낙하 높이 변경 후 재측정 · 피크 변화 ${state.flags.sawHeight ? "✔" : "☐"}</p>`);
    return;
  }
  if (state.step === 8) return stepQuiz(body);
  return stepReport(body);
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
    $("#quiz-result").innerHTML = okAll ? `<span class="ok-text">🎉 통과!</span>` : `<span class="bad-text">미통과 — 해설을 확인하고 다시 응시하세요.</span>`;
    if (okAll) { markDone(8); renderStepContent(); renderChips(); }
  });
}

/* 보고서 */
function stepReport(body) {
  body.innerHTML = `
    <h2>${STEPS[9].title}</h2>
    <p class="step-goal">기록한 관찰을 정리하고 결론을 작성하세요. 결론(10자 이상)을 쓰면 실험이 완료됩니다.</p>
    <label class="field"><span>결론</span>
      <textarea id="conclusion" rows="3" placeholder="예: 자석 통과 시 자속 변화로 +·− 피크가 나타났고, 피크는 감은 수와 속도에 비례했다. 두 코일 시간차로 속도를 구할 수 있었다.">${state.conclusion}</textarea></label>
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
  const ms = measure(state.cap);
  el.innerHTML = `<b>보고서 요약 — 자석 낙하와 유도 기전력</b> [12물실03-07]<br>
    가설: ${state.hypo === "yes" ? "Bipolar 파형이 나타난다" : state.hypo === "no" ? "한 방향 피크만" : "(미작성)"}<br>
    기록 ${state.records.length}건 · 퀴즈 ${state.quiz.passed ? "통과" : "미통과"}<br>
    조건: 코일1 ${state.coil.n1}턴@${state.coil.z1.toFixed(2)}m · 코일2 ${state.coil.n2}턴@${state.coil.z2.toFixed(2)}m · 자석 ${state.magnet.m.toFixed(1)} A·m²<br>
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

function renderCoilUI() {
  $("#n1").value = state.coil.n1; $("#n1-out").textContent = state.coil.n1 + " 턴";
  $("#n2").value = state.coil.n2; $("#n2-out").textContent = state.coil.n2 + " 턴";
  $("#z1").value = state.coil.z1; $("#z1-out").textContent = state.coil.z1.toFixed(2) + " m";
  $("#z2").value = state.coil.z2; $("#z2-out").textContent = state.coil.z2.toFixed(2) + " m";
  $("#m-str").value = state.magnet.m; $("#m-out").textContent = state.magnet.m.toFixed(1) + " A·m²";
  $("#rel-z").value = state.magnet.releaseZ; $("#rel-out").textContent = state.magnet.releaseZ.toFixed(2) + " m";
}

/* ---------- 상호작용 ---------- */
function pointerPos(ev, cvEl, h) {
  const r = cvEl.getBoundingClientRect();
  const kx = r.width ? CW / r.width : 1, ky = r.height ? h / r.height : 1;
  return [(ev.clientX - r.left) * kx, (ev.clientY - r.top) * ky];
}
function initInteractions() {
  // 실험대 캔버스: 코일 단자(및 연결된 플러그) 클릭, 코일 드래그
  canvas.addEventListener("mousedown", ev => {
    const [px, py] = pointerPos(ev, canvas, CHB);
    const t = hitTerminal(px, py, state.asm.sel, "bench");
    if (t) { assemblyClick(t); return; }
    [["c1", state.coil.z1], ["c2", state.coil.z2]].forEach(([id, z]) => {
      if (Math.abs(px - TUBE.cx) < 80 && Math.abs(py - zToY(z)) < 22) state.dragCoil = id;
    });
  });
  canvas.addEventListener("mousemove", ev => {
    const [px, py] = pointerPos(ev, canvas, CHB);
    const tip = $("#tip");
    if (state.dragCoil) {
      let z = Math.max(0.1, Math.min(0.9, yToZ(py)));
      if (state.dragCoil === "c1") {
        state.coil.z1 = z;
        if (Math.abs(state.coil.z1 - state.coil.z2) < 0.06) state.coil.z1 = state.coil.z2 + (state.coil.z1 > state.coil.z2 ? 0.06 : -0.06);
      } else {
        state.coil.z2 = z;
        if (Math.abs(state.coil.z1 - state.coil.z2) < 0.06) state.coil.z2 = state.coil.z1 + (state.coil.z2 > state.coil.z1 ? 0.06 : -0.06);
      }
      state.coil.z1 = Math.max(0.1, Math.min(0.9, state.coil.z1));
      state.coil.z2 = Math.max(0.1, Math.min(0.9, state.coil.z2));
      invalidate(); renderCoilUI();
      tip.classList.add("hidden");
    } else tip.classList.add("hidden");
  });
  // 오실로스코프 캔버스: knob·RUN/SINGLE·BNC·휴지 프로브 클릭
  scopeCanvas.addEventListener("mousedown", ev => {
    const [px, py] = pointerPos(ev, scopeCanvas, CHS);
    const kb = KNOB_DEFS.find(k => px > k.x && px < k.x + k.w && py > k.y && py < k.y + k.h);
    if (kb) { cycleKnob(kb.id); return; }
    if (px > BTN.run.x && px < BTN.run.x + BTN.run.w && py > BTN.run.y && py < BTN.run.y + BTN.run.h) {
      state.scope.run = !state.scope.run; setAsmMsg(state.scope.run ? "RUN — 파형 표시" : "STOP — 표시 정지", true); return;
    }
    if (px > BTN.single.x && px < BTN.single.x + BTN.single.w && py > BTN.single.y && py < BTN.single.y + BTN.single.h) { runDrop(); return; }
    const t = hitTerminal(px, py, state.asm.sel, "scope");
    if (t) { assemblyClick(t); return; }
  });
  scopeCanvas.addEventListener("mousemove", ev => {
    const [px, py] = pointerPos(ev, scopeCanvas, CHS);
    const tip = $("#tip");
    const kb = KNOB_DEFS.find(k => px > k.x && px < k.x + k.w && py > k.y && py < k.y + k.h);
    const pid = ["probeR", "probeK", "probeR2", "probeK2"].find(p2 => {
      const p = probeTipPos(p2);
      return !state.conn.pos[p2] && Math.hypot(p.x - px, p.y - py) < 18;
    });
    if (kb) {
      tip.innerHTML = `${kb.label}<br>클릭하면 눈금이 바뀝니다`;
      tip.style.left = (px + 14) + "px"; tip.style.top = (py + 14) + "px";
      tip.classList.remove("hidden");
    } else if (pid) {
      tip.innerHTML = `${PROBE_INFO[pid].name}<br>클릭 후 코일 단자(위 화면)를 클릭해 연결`;
      tip.style.left = (px + 14) + "px"; tip.style.top = (py + 14) + "px";
      tip.classList.remove("hidden");
    } else tip.classList.add("hidden");
  });
  window.addEventListener("mouseup", () => { state.drag = null; state.dragCoil = null; });

  $("#drop-btn").addEventListener("click", () => { runDrop(); renderMeasure(); });
  $("#reset-btn").addEventListener("click", () => { state.cap = null; state.anim.playing = false; state.anim.idx = 0; updateMeasure(); });
  $("#trig").addEventListener("input", ev => { state.trig.level = parseFloat(ev.target.value); $("#trig-out").textContent = state.trig.level.toFixed(2) + " V"; checkAuto(); if (state.step === 2) renderStepContent(); });
  [["m-str", v => { state.magnet.m = parseFloat(v); }], ["rel-z", v => { state.magnet.releaseZ = parseFloat(v); }],
   ["n1", v => { state.coil.n1 = parseInt(v, 10); }], ["n2", v => { state.coil.n2 = parseInt(v, 10); }],
   ["z1", v => { state.coil.z1 = parseFloat(v); }], ["z2", v => { state.coil.z2 = parseFloat(v); }]].forEach(([id, fn]) => {
    $("#" + id).addEventListener("input", ev => { fn(ev.target.value); invalidate(); renderCoilUI(); if (state.step >= 4) renderStepContent(); });
  });
}

function renderMeasure() { updateMeasure(); }
function hitCompassLike(px, py) {
  const found = ["probeR", "probeK", "probeR2", "probeK2"].find(pid => {
    const p = probeTipPos(pid);
    return Math.hypot(p.x - px, p.y - py) < 18;
  });
  if (found) { const p = probeTipPos(found); return { probe: found, x: p.x, y: p.y, tip: `${PROBE_INFO[found].name}<br>클릭으로 단자에 연결하세요` }; }
  return null;
}
function hitHover(px, py) { return hitCompassLike(px, py); }
function s2w(px, py) { return [px, py]; }

/* ---------- 초기화 ---------- */
let inited = false;
function init() {
  if (inited || !canvas) return;
  inited = true;
  renderCoilUI();
  renderChips();
  renderStepContent();
  initInteractions();
  updateCoilInfo();
  requestAnimationFrame(loop);
}
if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { state, runDrop, TERM, PROBE_REST, KNOB_DEFS, BTN, TASKS, STEP_TASKS, STEPS, cycleKnob, assemblyClick, activeTask, markDone, checkAuto, measure, circuitSummary, knobValue, zToY, coilTermPos, probeTipPos, hitTerminal, draw, drawScopeView };
}
