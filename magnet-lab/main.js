/* ============================================================
 * 자기장 실험실 v0.2 — 회로 조립 + 멀티미터 + 전원장치 + 나침반 관찰
 * 단계(10): 준비 → 조립① 리드선 → 조립② 직렬회로 → 전류OFF → ON·반전
 *   → 전압·전류 조절 → 수직도선·철분 → 코일·솔레노이드 → 퀴즈 → 보고서
 * ============================================================ */

"use strict";

/* ---------- 좌표 (월드 m ↔ 화면 px, 사선 투영) ---------- */
const CW = 960, CH = 600, SCALE = 800, OX = 480, OY = 330;
function w2s(x, y, z) { z = z || 0; return [OX + (x + z * 0.30) * SCALE, OY - (y + z * 0.16) * SCALE]; }
function s2w(px, py) { return [(px - OX) / SCALE, (OY - py) / SCALE]; }

const MODES = {
  horizontal: { label: "수평 직선 도선", sub: "나침반 위를 지나는 전선", R: 0.6 },
  vertical:   { label: "수직 도선",       sub: "실험대를 관통하는 전선", R: 0.6 },
  coil:       { label: "세운 원형 코일",   sub: "축이 남–북 방향",       R: 1.2 },
  solenoid:   { label: "솔레노이드",      sub: "축이 동–서 방향",       R: 2.0 },
};

/* ---------- 기구 위치 (화면 px) ---------- */
const PS_BOX = { x: 36, y: 424, w: 218, h: 162 };
const PS_OUT = { x: 150, y: 548, w: 92, h: 30 };
const MM_BOX = { x: 296, y: 446, w: 172, h: 140 };
const DIAL = { x: 382, y: 546, r: 24 };
const LCD = { x: 306, y: 458, w: 152, h: 34 };
const TERM = {
  psPlus:  { x: 74,  y: 424, label: "+" },
  psMinus: { x: 214, y: 424, label: "−" },
  mmCom:   { x: 322, y: 446, label: "COM" },
  mmV:     { x: 452, y: 446, label: "VΩmA" },
  wireL:   { x: w2s(-0.315, 0)[0], y: w2s(-0.315, 0)[1], label: "좌단자" },
  wireR:   { x: w2s(0.315, 0)[0],  y: w2s(0.315, 0)[1],  label: "우단자" },
};
const PROBE_REST = { probeR: { x: 520, y: 570 }, probeK: { x: 268, y: 566 } };
/* 캔버스 전원장치 노브 (클릭/우클릭으로 조절) */
const KNOBS = {
  v: { x: PS_BOX.x + 46, y: PS_BOX.y + 108, key: "vC", step: 1, min: 0, max: 12, unit: "V", label: "V" },
  a: { x: PS_BOX.x + 116, y: PS_BOX.y + 108, key: "aC", step: 0.1, min: 0, max: 3, unit: "A", label: "A" },
};

/* ---------- 조립 과제 ---------- */
const TASKS = {
  leadR: { label: "빨강 리드 끝 → 멀티미터 VΩmA 단자", hits: ["probeR", "mmV"] },
  leadK: { label: "검정 리드 끝 → 멀티미터 COM 단자", hits: ["probeK", "mmCom"] },
  dialA1: { type: "dial", value: "A", label: "다이얼을 A(전류)로 돌리기" },
  ser1: { label: "빨강 프로브 → 전원장치 + 단자 (직렬)", hits: ["probeR", "psPlus"] },
  ser2: { label: "검정 프로브 → 도선 좌단자 (직렬)", hits: ["probeK", "wireL"] },
  ser3: { label: "도선 우단자 → 전원장치 − 단자 (전선 연결)", hits: ["wireR", "psMinus"], color: "gray" },
  dialV: { type: "dial", value: "V", label: "다이얼을 V(전압)로 돌리기" },
  par1: { label: "빨강 프로브 → 전원장치 + 단자 (병렬)", hits: ["probeR", "psPlus"] },
  par2: { label: "검정 프로브 → 전원장치 − 단자 (병렬)", hits: ["probeK", "psMinus"] },
  backA: { type: "dial", value: "A", label: "다이얼을 A로 복귀" },
  backK: { label: "검정 프로브 → 도선 좌단자 (직렬 복귀)", hits: ["probeK", "wireL"] },
};
const STEP_TASKS = { 1: ["leadR", "leadK"], 2: ["dialA1", "ser1", "ser2", "ser3"], 5: ["dialV", "par1", "par2", "backA", "backK"] };

const QUIZ = [
  { q: "멀티미터로 전류를 측정할 때 올바른 연결은?", opts: ["회로에 직렬로 끼워 넣는다", "전원 양단에 병렬로 건다", "아무렇게나 대면 된다", "스위치와 나란히 놓기만 한다"], a: 0, ex: "A 모드는 직렬 연결 전용입니다. 전원 양단에 병렬로 연결하면 단락(합선) 위험!" },
  { q: "멀티미터로 전압을 측정할 때 올바른 연결은?", opts: ["측정할 소자의 양단에 병렬로 건다", "회로에 직렬로 끼워 넣는다", "다이얼을 A로 두고 측정한다", "리드를 연결하지 않는다"], a: 0, ex: "V 모드는 병렬 연결 전용입니다." },
  { q: "직선 도선의 오른손 법칙에서 오른손 엄지가 가리키는 것은?", opts: ["전류의 방향", "자기장의 방향", "나침반의 N극 방향", "지구 자기장의 세기"], a: 0, ex: "엄지 = 전류 방향, 감긴 네 손가락 = 자기장 방향입니다." },
  { q: "수직 도선으로 전류가 위쪽(+z)으로 흐를 때, 위에서 본 자기장의 방향은?", opts: ["반시계 방향", "시계 방향", "위쪽으로 일정", "아래쪽으로 일정"], a: 0, ex: "엄지(전류)가 위 → 감긴 손가락이 반시계 방향입니다." },
  { q: "전원장치의 전류 제한(CC)을 1 A로 두고 전압을 계속 올리면 전류는?", opts: ["1 A를 넘지 않는다", "계속 2배씩 늘어난다", "0 A가 된다", "전압과 무관하다"], a: 0, ex: "CC(정전류) 모드에서 전원장치가 출력 전압을 자동으로 낮춰 전류를 제한합니다." },
];

const SAFETY_ITEMS = [
  "멀티미터 A(전류) 모드는 회로에 직렬로만 연결 — 전원 양단 병렬 연결 금지(단락!)",
  "스위치/OUTPUT을 OFF로 두고 배선을 연결하고 점검한다",
  "전류는 짧은 시간만 흘린다 — 코일·도선이 뜨거워질 수 있다",
  "전류 2.2 A 이상에서는 발열 경고를 확인하고 즉시 세기를 줄인다",
];

/* ---------- 상태 ---------- */
const state = {
  mode: "horizontal",
  supply: { vC: 4, vF: 0, aC: 1, aF: 0, out: false },
  dial: "OFF",
  dir: 1,
  compasses: [],
  views: { filings: false, lines: false, vectors: true, poles: true, hand: true },
  heatT: 0, heatFlag: false,
  step: 0, unlocked: 0, done: new Array(10).fill(false),
  hypo: null, checks: {},
  flags: { reversed: false, sawHighV: false, sawCC: false, filingsSeen: false, polesSeen: false, linesSeen: false, shortSeen: false },
  asm: { done: {}, sel: null, msg: "", msgT: 0, pos: { probeR: null, probeK: null } },
  quiz: { answers: {}, passed: false },
  records: [], conclusion: "",
  drag: null, hover: null, time: 0,
  wire: null, grid: [], lines: null, linesKey: "", poles: null,
  circuit: { I: 0, vOut: 0, cv: false, cc: false, live: false },
  earth: null, earthName: "서울",
  dirty: true,
};

/* ---------- 전원장치·회로 계산 ---------- */
function supplyVals() {
  const s = state.supply;
  const vSet = Math.max(0, Math.min(12, s.vC + s.vF));
  const iSet = Math.max(0.05, Math.min(3.2, s.aC + s.aF));
  return { vSet, iSet, out: s.out };
}

/* 프로브 이동 매핑: 과제 완료 시 프로브 끝이 꽂히는 단자 */
const PROBE_MOVE = {
  leadR: ["probeR", "mmV"], ser1: ["probeR", "psPlus"], par1: ["probeR", "psPlus"],
  leadK: ["probeK", "mmCom"], ser2: ["probeK", "wireL"], par2: ["probeK", "psMinus"], backK: ["probeK", "wireL"],
};

function probeAt(id) { // 프로브 끝이 꽂힌 단자 id 또는 null(실험대 위)
  return state.asm.pos[id] || null;
}

function shortDanger() {
  return state.dial === "A" && probeAt("probeR") === "psPlus" && probeAt("probeK") === "psMinus";
}

function circuitState() {
  const { vSet, iSet, out } = supplyVals();
  const R = MODES[state.mode].R;
  const series = state.asm.done.ser1 && state.asm.done.ser2 && state.asm.done.ser3;
  const sDanger = shortDanger();
  let live = false, I = 0, cv = false, cc = false, vOut = 0;
  if (sDanger) {                    // 단락: 전류 제한이 작동(교육용 경고 상태)
    live = true; I = iSet; cc = true; vOut = 0; vOut = I * 0.05; // 거의 0 V
  } else if (out && series && state.dial === "A"
    && probeAt("probeR") === "psPlus" && probeAt("probeK") === "wireL") {
    live = true;
    I = Math.min(vSet / R, iSet);
    cc = vSet / R > iSet;
    cv = !cc;
    vOut = I * R;
  }
  return { I, vOut, cv, cc, live, vSet, iSet, sDanger };
}

function currentI() {
  const c = circuitState();
  return state.dir > 0 ? c.I : -c.I;
}

/* ---------- 지구 자기장 (위치) ---------- */
function applyLocation(name, lat, lon) {
  let e;
  if (name && CITIES[name]) { state.earthName = name; e = earthField(lat, lon, name); }
  else {
    state.earthName = lat != null ? `${lat.toFixed(2)}°, ${lon.toFixed(2)}°` : state.earthName;
    e = earthField(lat, lon);
  }
  state.earth = e;
  invalidate();
}

function earthInfoText() {
  const e = state.earth;
  if (!e) return "지구 자기장 정보를 불러오는 중입니다.";
  const d = e.decl;
  const side = Math.abs(d) < 0.5 ? "거의 진북" : d < 0 ? `${Math.abs(d).toFixed(1)}° 서쪽` : `${d.toFixed(1)}° 동쪽`;
  return `${state.earthName}\n총 자기장 ${e.F.toFixed(1)} μT · 수평 ${e.H.toFixed(1)} μT\n편각 ${d.toFixed(1)}° → 자북은 진북 기준 ${side}\n복각 ${e.incl.toFixed(1)}° · 모델: ${e.model}`;
}

/* ---------- 필드 파이프라인 ---------- */
function invalidate() { state.dirty = true; ensureComputed(); }

function ensureComputed() {
  if (!state.dirty) return;
  const I = currentI();
  state.circuit = circuitState();
  state.wire = buildWire(state.mode);
  state.poles = coilPoles(state.wire, I);
  const E = state.earth ? state.earth.vec : { x: 0, y: EARTH_B };
  if (state.views.filings) {
    const grid = [];
    for (let gx = -0.54; gx <= 0.541; gx += 0.024) {
      for (let gy = -0.32; gy <= 0.281; gy += 0.024) {
        const B = fieldAt(state.wire, I, { x: gx, y: gy, z: 0 }, E);
        grid.push({ x: gx, y: gy, bx: B.x, by: B.y, m: Math.sqrt(B.x * B.x + B.y * B.y) });
      }
    }
    state.grid = grid;
  } else state.grid = [];
  state.compasses.forEach(c => {
    const B = fieldAt(state.wire, I, { x: c.x, y: c.y, z: 0 }, E);
    const W = fieldAt(state.wire, I, { x: c.x, y: c.y, z: 0 }, { x: 0, y: 0 });
    c.target = Math.atan2(-B.y, B.x);
    c.bmag = Math.sqrt(B.x * B.x + B.y * B.y);
    c.bw = Math.sqrt(W.x * W.x + W.y * W.y);
    c.wx = W.x; c.wy = W.y;
  });
  state.dirty = false;
}

/* 전선까지의 최근점(실험대 투영)과 8방위 */
function nearestWirePoint(mode, c) {
  const clampX = (a, b) => Math.max(a, Math.min(b, c.x));
  let p;
  if (mode === "horizontal") p = { x: clampX(-0.30, 0.30), y: 0 };
  else if (mode === "vertical") p = { x: 0, y: 0 };
  else if (mode === "coil") p = { x: clampX(-0.10, 0.10), y: 0 };
  else p = { x: clampX(-0.20, 0.20), y: 0 };
  return p;
}
function bearingName(dx, dy) {
  if (Math.hypot(dx, dy) < 1e-9) return "바로 아래";
  let a = Math.atan2(dx, dy) / D2R; if (a < 0) a += 360;
  return ["북쪽", "북동쪽", "동쪽", "남동쪽", "남쪽", "남서쪽", "서쪽", "북서쪽"][Math.round(a / 45) % 8];
}

/* ---------- 캔버스 ---------- */
function getCtx(c) { try { return c.getContext("2d"); } catch (e) { return null; } }
let ctx = null;
const canvas = typeof document !== "undefined" ? document.getElementById("bench") : null;
if (canvas) ctx = getCtx(canvas);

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
  ensureComputed();
  drawBoard();
  if (state.views.filings) drawFilings();
  if (state.views.lines) drawLines();
  drawComponents();
  drawWireScene();
  if (state.views.poles) drawPoles();
  drawCompasses();
  drawHoverInfo();
  if (state.views.vectors) drawVectors();
  if (state.views.hand) drawHand();
  drawHUD();
  drawAsmMsg();
}

function drawBoard() {
  ctx.fillStyle = "#c8a165"; ctx.fillRect(30, 22, CW - 60, CH - 60);
  ctx.strokeStyle = "#8a6a3b"; ctx.lineWidth = 6; ctx.strokeRect(30, 22, CW - 60, CH - 60);
  ctx.fillStyle = "rgba(90,60,20,.10)";
  for (let y = 22; y < CH - 38; y += 26) ctx.fillRect(34, y, CW - 68, 2);
  // 방위 표시: 큰 흐린 글자 + 나침반 장미
  glowText("북", OX - 8, 52, { font: "bold 17px 'Malgun Gothic'", color: "rgba(60,40,15,.75)", align: "center" });
  glowText("동", CW - 52, OY + 6, { font: "bold 17px 'Malgun Gothic'", color: "rgba(60,40,15,.75)", align: "center" });
  glowText("남", OX - 8, CH - 46, { font: "bold 17px 'Malgun Gothic'", color: "rgba(60,40,15,.75)", align: "center" });
  glowText("서", 44, OY + 6, { font: "bold 17px 'Malgun Gothic'", color: "rgba(60,40,15,.75)", align: "center" });
  // 나침반 장미 (진북 기준) + 자북 표시
  const rx = CW - 78, ry = 96, rr = 34;
  ctx.strokeStyle = "rgba(60,40,15,.55)"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(rx, ry, rr, 0, Math.PI * 2); ctx.stroke();
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4;
    ctx.beginPath();
    ctx.moveTo(rx + (rr - 7) * Math.cos(a), ry + (rr - 7) * Math.sin(a));
    ctx.lineTo(rx + rr * Math.cos(a), ry + rr * Math.sin(a));
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(60,40,15,.85)"; ctx.font = "bold 11px 'Malgun Gothic'"; ctx.textAlign = "center";
  ctx.fillText("N", rx, ry - rr + 12); ctx.fillText("E", rx + rr - 4, ry + 4);
  ctx.fillText("S", rx, ry + rr - 2); ctx.fillText("W", rx - rr + 4, ry + 4);
  ctx.textAlign = "left";
  const dv = state.earth ? state.earth.decl : 0;
  const na = -Math.PI / 2 + dv * D2R;
  ctx.strokeStyle = "#be185d"; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx + (rr - 6) * Math.cos(na), ry + (rr - 6) * Math.sin(na)); ctx.stroke();
  arrowHead([rx, ry], [rx + (rr - 6) * Math.cos(na), ry + (rr - 6) * Math.sin(na)], "#be185d", 6);
  glowText("자북(분홍)", rx - 42, ry + rr + 14, { font: "11px 'Malgun Gothic'", color: "#831843", align: "center" });
}

function drawFilings() {
  state.grid.forEach(f => {
    const [sx, sy] = w2s(f.x, f.y);
    const s = Math.min(1, f.m / (state.earth.H * 1e-6 * 1.6));
    const ang = Math.atan2(-f.by, f.bx);
    const I = currentI();
    const len = I === 0 ? 7 : 4 + 9 * s;
    ctx.strokeStyle = `rgba(40,40,48,${0.30 + 0.55 * s})`;
    ctx.lineWidth = 1 + 1.6 * s;
    ctx.beginPath();
    ctx.moveTo(sx - Math.cos(ang) * len, sy - Math.sin(ang) * len);
    ctx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
    ctx.stroke();
  });
}

let linesLast = 0;
function drawLines() {
  const I = currentI();
  if (I === 0) { state.lines = []; return; }
  const now = Date.now();
  const key = state.mode + "|" + I.toFixed(3) + "|" + state.earth.H.toFixed(2) + "|" + state.earth.decl.toFixed(1);
  if (!state.lines || state.linesKey !== key || now - linesLast > 150) {
    state.lines = computeLines(I);
    state.linesKey = key; linesLast = now;
  }
  ctx.strokeStyle = "rgba(37,99,235,.55)"; ctx.lineWidth = 1.6;
  state.lines.forEach(L => {
    ctx.beginPath();
    L.pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
    if (L.closed) ctx.closePath();
    ctx.stroke();
    const k = Math.floor(L.pts.length / 2);
    if (L.pts.length > k + 1) arrowHead(L.pts[k], L.pts[k + 1], "rgba(37,99,235,.8)");
  });
}

/* ---------- 기구: 전원장치 · 멀티미터 · 단자 · 리드선 ---------- */
function wireColor() {
  const t = Math.min(1, state.heatT / 6);
  return `rgb(${230 - 60 * t | 0}, ${160 - 80 * t | 0}, ${80 - 50 * t | 0})`;
}

function drawComponents() {
  const c = state.circuit;
  // ---- 전원장치 ----
  ctx.fillStyle = "#1e293b"; rrect(PS_BOX.x, PS_BOX.y, PS_BOX.w, PS_BOX.h, 10); ctx.fill();
  ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 2; ctx.stroke();
  glowText("전원장치 (DC)", PS_BOX.x + 12, PS_BOX.y + 18, { font: "bold 12px 'Malgun Gothic'", color: "#e2e8f0" });
  // 표시창
  ctx.fillStyle = "#052e16"; rrect(PS_BOX.x + 10, PS_BOX.y + 26, 198, 42, 6); ctx.fill();
  ctx.fillStyle = "#4ade80"; ctx.font = "bold 13px 'Malgun Gothic'";
  ctx.fillText(`SET ${c.vSet.toFixed(1)}V / ${c.iSet.toFixed(2)}A`, PS_BOX.x + 16, PS_BOX.y + 44);
  ctx.fillStyle = c.live ? "#86efac" : "#64748b";
  ctx.fillText(`OUT ${c.vOut.toFixed(1)}V / ${Math.abs(c.I).toFixed(2)}A`, PS_BOX.x + 16, PS_BOX.y + 62);
  // CV/CC 램프
  ctx.fillStyle = c.cv ? "#22c55e" : "#334155";
  ctx.beginPath(); ctx.arc(PS_BOX.x + 186, PS_BOX.y + 38, 6, 0, Math.PI * 2); ctx.fill();
  glowText("CV", PS_BOX.x + 194, PS_BOX.y + 42, { font: "10px 'Malgun Gothic'", color: c.cv ? "#bbf7d0" : "#64748b" });
  ctx.fillStyle = c.cc ? "#f59e0b" : "#334155";
  ctx.beginPath(); ctx.arc(PS_BOX.x + 186, PS_BOX.y + 56, 6, 0, Math.PI * 2); ctx.fill();
  glowText("CC", PS_BOX.x + 194, PS_BOX.y + 60, { font: "10px 'Malgun Gothic'", color: c.cc ? "#fde68a" : "#64748b" });
  // 노브 — 클릭/우클릭으로 직접 조절 (오른쪽 패널 슬라이더와 연동)
  drawKnob(KNOBS.v, state.circuit.vSet / 12);
  drawKnob(KNOBS.a, state.circuit.iSet / 3.2);
  // OUTPUT 버튼
  ctx.fillStyle = state.supply.out ? "#16a34a" : "#475569";
  rrect(PS_OUT.x, PS_OUT.y, PS_OUT.w, PS_OUT.h, 8); ctx.fill();
  glowText(state.supply.out ? "OUTPUT ON" : "OUTPUT OFF", PS_OUT.x + 10, PS_OUT.y + 20, { font: "bold 12px 'Malgun Gothic'", color: "#fff" });

  // ---- 멀티미터 ----
  ctx.fillStyle = "#f1f5f9"; rrect(MM_BOX.x, MM_BOX.y, MM_BOX.w, MM_BOX.h, 10); ctx.fill();
  ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 2; ctx.stroke();
  glowText("멀티미터", MM_BOX.x + 10, MM_BOX.y + 14, { font: "bold 11px 'Malgun Gothic'", color: "#334155" });
  // LCD
  ctx.fillStyle = "#0b1f0b"; rrect(LCD.x, LCD.y, LCD.w, LCD.h, 5); ctx.fill();
  const rd = mmReading();
  ctx.fillStyle = "#4ade80"; ctx.font = "bold 16px 'Malgun Gothic'"; ctx.textAlign = "right";
  ctx.fillText(rd === null ? "      " : rd, LCD.x + LCD.w - 8, LCD.y + 24);
  ctx.textAlign = "left";
  // 다이얼
  ctx.fillStyle = "#e2e8f0"; ctx.beginPath(); ctx.arc(DIAL.x, DIAL.y, DIAL.r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 2; ctx.stroke();
  const dialAng = state.dial === "OFF" ? -Math.PI / 2 : state.dial === "V" ? Math.PI * 0.75 : Math.PI * 0.25;
  ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(DIAL.x, DIAL.y);
  ctx.lineTo(DIAL.x + (DIAL.r - 7) * Math.cos(dialAng), DIAL.y + (DIAL.r - 7) * Math.sin(dialAng)); ctx.stroke();
  glowText("OFF", DIAL.x - 4, DIAL.y - DIAL.r - 6, { font: "9.5px 'Malgun Gothic'", color: "#334155", align: "center" });
  glowText("V", DIAL.x - DIAL.r - 14, DIAL.y + 4, { font: "bold 10px 'Malgun Gothic'", color: "#334155", align: "center" });
  glowText("A", DIAL.x + DIAL.r + 14, DIAL.y + 4, { font: "bold 10px 'Malgun Gothic'", color: "#334155", align: "center" });

  // ---- 단자 ----
  Object.entries(TERM).forEach(([id, t]) => {
    const at = activeTask();
    const active = at && at.hits && at.hits.includes(id);
    const sel = state.asm.sel === id;
    ctx.fillStyle = "#cbd5e1";
    ctx.beginPath(); ctx.arc(t.x, t.y, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = sel ? "#2563eb" : active ? "#f59e0b" : "#475569";
    ctx.lineWidth = sel || active ? 3 : 1.5;
    if (active && !sel) { ctx.beginPath(); ctx.arc(t.x, t.y, 12 + Math.sin(state.time * 5) * 1.5, 0, Math.PI * 2); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(t.x, t.y, 8, 0, Math.PI * 2); ctx.stroke();
    glowText(t.label, t.x - 10, t.y - 11, { font: "bold 10px 'Malgun Gothic'", color: "#334155" });
  });

  // ---- 리드선·연결선 (회로가 살아 있으면 전류 흐름 애니메이션) ----
  const flow = state.circuit.live && Math.abs(state.circuit.I) > 0.001;
  drawLead("probeR", "mmV", "#dc2626", flow, -1);   // 전류: 전원+ → 멀티미터 (끝→시작 방향)
  drawLead("probeK", "mmCom", "#111827", flow, 1);  // 전류: 멀티미터 → 도선 좌단자
  if (state.asm.done.ser3) {   // 도선 우단자 → 전원 − 단자 (자유 전선)
    bezierWire(TERM.wireR.x, TERM.wireR.y, TERM.psMinus.x, TERM.psMinus.y, "#475569", 3, flow, 1);
  }

  // ---- 전류 흐름 상태 배지 ----
  const cI = Math.abs(state.circuit.I);
  if (state.circuit.sDanger) {
    glowText("⚡ 단락(합선) 위험 — 즉시 분리!", OX, 78, { font: "bold 14px 'Malgun Gothic'", color: "#dc2626", align: "center" });
  } else if (flow) {
    glowText(`⚡ 전류 흐르는 중 — ${cI.toFixed(2)} A${state.circuit.cc ? " (CC 전류 제한)" : " (CV 정전압)"}`,
      OX, 78, { font: "bold 13.5px 'Malgun Gothic'", color: "#166534", align: "center" });
  } else if (state.supply.out && state.asm.done.ser3 && state.dial === "V") {
    glowText("멀티미터 V 모드 — 직렬 회로가 끊겨 전류 0 (V는 병렬 측정용)", OX, 78,
      { font: "bold 12.5px 'Malgun Gothic'", color: "#92400e", align: "center" });
  }

  // ---- 현재 과제 하이라이트: 다이얼·프로브(휴지 상태) 펄스 ----
  const at = activeTask();
  if (at) {
    const pulse = 15 + Math.sin(state.time * 5) * 2;
    if (at.type === "dial") {
      ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(DIAL.x, DIAL.y, DIAL.r + pulse - 14, 0, Math.PI * 2); ctx.stroke();
    }
    ["probeR", "probeK"].forEach(pid => {
      if (at.hits && at.hits.includes(pid)) {
        const p = probeTipPos(pid);
        ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(p.x, p.y, pulse, 0, Math.PI * 2); ctx.stroke();
      }
    });
  }
}

function drawKnob(k, frac) {
  const x = k.x, y = k.y;
  ctx.fillStyle = "#94a3b8"; ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = 2; ctx.stroke();
  const a = -Math.PI / 2 + frac * Math.PI * 1.5;
  ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 10 * Math.cos(a), y + 10 * Math.sin(a)); ctx.stroke();
  glowText(k.label, x - 4, y + 27, { font: "bold 11px 'Malgun Gothic'", color: "#cbd5e1" });
  glowText("클릭 +/우클릭 −", x - 26, y + 40, { font: "9.5px 'Malgun Gothic'", color: "#94a3b8" });
}

function bezierWire(x1, y1, x2, y2, color, width, flow, dir) {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 + 26;
  ctx.strokeStyle = color; ctx.lineWidth = width;
  if (flow) {
    ctx.setLineDash([10, 8]);
    ctx.lineDashOffset = -((state.time * 90) % 18) * (dir || 1);
  }
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(mx, my, x2, y2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.lineDashOffset = 0;
}

function drawLead(probe, mmTerm, color, flow, dir) {
  const tip = probeTipPos(probe);
  const t = TERM[mmTerm];
  bezierWire(t.x, t.y, tip.x, tip.y, color, 3.5, flow, dir);
  // 프로브 끝 (접촉점)
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(tip.x, tip.y, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5; ctx.stroke();
  // 실험대에 놓인(미연결) 프로브에 이름 표시
  if (!probeAt(probe)) {
    glowText(probe === "probeR" ? "빨강 리드 끝" : "검정 리드 끝", tip.x + 10, tip.y + 4,
      { font: "bold 11px 'Malgun Gothic'", color: probe === "probeR" ? "#991b1b" : "#1f2937" });
  }
}

function probeTipPos(probe) {
  const at = probeAt(probe);
  if (at) return TERM[at];
  return PROBE_REST[probe];
}

/* 멀티미터 표시값 */
function mmReading() {
  if (state.dial === "OFF") return null;
  const c = state.circuit;
  if (state.dial === "V") return state.supply.out ? c.vSet.toFixed(2) + " V" : "0.00 V";
  return Math.abs(c.I) > 0 ? Math.abs(c.I).toFixed(2) + " A" : "0.00 A";
}

/* ---------- 실험 도선 ---------- */
function drawWireScene() {
  const I = currentI();
  const col = wireColor();
  const w = state.wire;
  if (state.mode === "horizontal") {
    const [x1, y1] = w2s(-0.30, 0, 0.02), [x2, y2] = w2s(0.30, 0, 0.02);
    ctx.strokeStyle = "rgba(0,0,0,.25)"; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(x1 + 3, y1 + 4); ctx.lineTo(x2 + 3, y2 + 4); ctx.stroke();
    ctx.strokeStyle = col; ctx.lineWidth = 7; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.lineCap = "butt";
    if (I !== 0) {
      const spacing = 0.11;
      const offset = ((state.time * Math.abs(I) * 60) / SCALE) % spacing;
      for (let d = -0.30; d < 0.30; d += spacing) {
        const [ax, ay] = w2s(d + (I > 0 ? offset : -offset), 0, 0.02);
        if (ax > x1 + 8 && ax < x2 - 8) arrowHead([ax - Math.sign(I) * 9, ay], [ax + Math.sign(I) * 2, ay], "#fff");
      }
    }
    glowText("전류 " + (I > 0 ? "동쪽 →" : I < 0 ? "← 서쪽" : "없음"), w2s(0, -0.05, 0.02)[0] - 30, w2s(0, -0.05, 0.02)[1] - 4,
      { font: "bold 12px 'Malgun Gothic'", color: "#7c2d12" });
  } else if (state.mode === "vertical") {
    const [bx, by] = w2s(0, 0, 0), [tx, ty] = w2s(0, 0, 0.38), [ux, uy] = w2s(0, 0, -0.06);
    ctx.strokeStyle = col; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(ux, uy); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(bx, by, 13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke();
    if (I > 0) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(bx, by, 4, 0, Math.PI * 2); ctx.fill(); }
    else if (I < 0) { ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(bx - 7, by - 7); ctx.lineTo(bx + 7, by + 7); ctx.moveTo(bx + 7, by - 7); ctx.lineTo(bx - 7, by + 7); ctx.stroke(); }
    glowText("전류 " + (I > 0 ? "위로 ↑ (⊙)" : I < 0 ? "아래로 ↓ (⊗)" : "없음"), bx - 58, ty - 6,
      { font: "bold 12px 'Malgun Gothic'", color: "#7c2d12" });
  } else {
    w.segs.forEach((s, i) => {
      const [x1, y1] = w2s(s.P1.x, s.P1.y, s.P1.z), [x2, y2] = w2s(s.P2.x, s.P2.y, s.P2.z);
      ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      if (I !== 0 && i % 4 === 0) {
        const mx = (s.P1.x + s.P2.x) / 2, my = (s.P1.y + s.P2.y) / 2, mz = (s.P1.z + s.P2.z) / 2;
        const d = vsub(s.P2, s.P1);
        const [m1x, m1y] = w2s(mx - d.x * 0.4, my - d.y * 0.4, mz - d.z * 0.4);
        const [m2x, m2y] = w2s(mx + d.x * 0.4, my + d.y * 0.4, mz + d.z * 0.4);
        arrowHead([m1x, m1y], [m2x, m2y], "#fff");
      }
    });
    ctx.lineCap = "butt";
    glowText((state.mode === "coil" ? "세운 원형 코일" : "솔레노이드") + " · 전류 " + (I > 0 ? "◎ 정방향" : I < 0 ? "◎ 역방향" : "없음"),
      56, CH - 66, { font: "bold 12px 'Malgun Gothic'", color: "#7c2d12" });
  }
  if (state.heatT > 1.2 && state.mode === "horizontal") {
    ctx.strokeStyle = `rgba(220,38,38,${Math.min(0.6, state.heatT / 6)})`; ctx.lineWidth = 10;
    const [hx1, hy1] = w2s(-0.30, 0, 0.02), [hx2, hy2] = w2s(0.30, 0, 0.02);
    ctx.beginPath(); ctx.moveTo(hx1, hy1); ctx.lineTo(hx2, hy2); ctx.stroke();
  }
}

function drawPoles() {
  const I = currentI();
  if (I === 0 || !state.poles) return;
  const p = state.poles;
  let nPos, sPos;
  if (state.mode === "coil") {
    nPos = p.nEnd === "N" ? w2s(0, 0.19, 0.10) : w2s(0, -0.19, 0.10);
    sPos = p.nEnd === "N" ? w2s(0, -0.19, 0.10) : w2s(0, 0.19, 0.10);
  } else {
    nPos = p.nEnd === "E" ? w2s(0.27, 0, 0.09) : w2s(-0.27, 0, 0.09);
    sPos = p.nEnd === "E" ? w2s(-0.27, 0, 0.09) : w2s(0.27, 0, 0.09);
  }
  drawPoleBadge(nPos, "N", "#dc2626");
  drawPoleBadge(sPos, "S", "#2563eb");
}
function drawPoleBadge([x, y], ch, color) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.font = "bold 13px 'Malgun Gothic'"; ctx.textAlign = "center";
  ctx.fillText(ch, x, y + 5); ctx.textAlign = "left";
}

/* ---------- 나침반 ---------- */
function drawCompasses() {
  state.compasses.forEach(c => {
    const [sx, sy] = w2s(c.x, c.y);
    const R = 26;
    ctx.fillStyle = "rgba(245,240,225,.92)";
    ctx.beginPath(); ctx.arc(sx, sy, R, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = state.hover === c || state.drag === c ? "#2563eb" : "#9ca3af";
    ctx.lineWidth = state.hover === c || state.drag === c ? 3 : 1.5;
    ctx.stroke();
    ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 1;
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4;
      ctx.beginPath();
      ctx.moveTo(sx + (R - 5) * Math.cos(a), sy + (R - 5) * Math.sin(a));
      ctx.lineTo(sx + (R - 1) * Math.cos(a), sy + (R - 1) * Math.sin(a));
      ctx.stroke();
    }
    glowText("N", sx, sy - R + 12, { font: "bold 10px 'Malgun Gothic'", color: "#334155", align: "center" });
    const a = c.angle, L = R - 6;
    ctx.strokeStyle = "#1f2937"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(sx - L * Math.cos(a), sy - L * Math.sin(a));
    ctx.lineTo(sx + L * Math.cos(a), sy + L * Math.sin(a)); ctx.stroke();
    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.moveTo(sx + L * Math.cos(a), sy + L * Math.sin(a));
    ctx.lineTo(sx + (L - 11) * Math.cos(a) - 4 * Math.sin(a), sy + (L - 11) * Math.sin(a) + 4 * Math.cos(a));
    ctx.lineTo(sx + (L - 11) * Math.cos(a) + 4 * Math.sin(a), sy + (L - 11) * Math.sin(a) - 4 * Math.cos(a));
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#2563eb";
    ctx.beginPath();
    ctx.moveTo(sx - L * Math.cos(a), sy - L * Math.sin(a));
    ctx.lineTo(sx - (L - 11) * Math.cos(a) - 4 * Math.sin(a), sy - (L - 11) * Math.sin(a) + 4 * Math.cos(a));
    ctx.lineTo(sx - (L - 11) * Math.cos(a) + 4 * Math.sin(a), sy - (L - 11) * Math.sin(a) - 4 * Math.cos(a));
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#111827";
    ctx.beginPath(); ctx.arc(sx, sy, 2.5, 0, Math.PI * 2); ctx.fill();
  });
}

/* 가리킨 나침반: 전선까지 거리·방향 + 점선 표시 */
function drawHoverInfo() {
  const c = state.hover;
  if (!c) return;
  const p = nearestWirePoint(state.mode, c);
  const [cx, cy] = w2s(c.x, c.y), [wx, wy] = w2s(p.x, p.y);
  const dist = Math.hypot(p.x - c.x, p.y - c.y) * 100; // cm
  const dir = bearingName(p.x - c.x, p.y - c.y);
  ctx.setLineDash([5, 4]);
  ctx.strokeStyle = "rgba(190,24,93,.8)"; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(wx, wy); ctx.stroke();
  ctx.setLineDash([]);
  arrowHead([cx, cy], [wx, wy], "rgba(190,24,93,.8)", 6);
  const mx = (cx + wx) / 2, my = (cy + wy) / 2;
  glowText(`전선까지 ${dist.toFixed(1)} cm · ${dir}`, mx, my - 8,
    { font: "bold 12px 'Malgun Gothic'", color: "#831843", align: "center" });
}

function drawVectors() {
  if (currentI() === 0) return;
  state.compasses.forEach(c => {
    const [sx, sy] = w2s(c.x, c.y);
    const a = c.target;
    const len = Math.min(64, 14 + c.bw * 1e6 * 0.8);
    const ex = sx + Math.cos(a) * len, ey = sy + Math.sin(a) * len;
    ctx.strokeStyle = "rgba(124,58,237,.9)"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
    arrowHead([sx, sy], [ex, ey], "rgba(124,58,237,.9)");
  });
}

/* 오른손 법칙 그림 — 배경 투명 (글자는 유지) */
function drawHand() {
  const I = currentI();
  const bx = CW - 262, by = CH - 208, bw = 236, bh = 182;
  ctx.fillStyle = "rgba(255,255,255,.08)";
  ctx.strokeStyle = "rgba(255,255,255,.4)"; ctx.lineWidth = 1.5;
  rrect(bx, by, bw, bh, 10); ctx.fill(); ctx.stroke();
  glowText("오른손 법칙", bx + 14, by + 22, { font: "bold 13px 'Malgun Gothic'", color: "#1e293b" });
  const cx = bx + bw / 2, cy = by + 92;
  ctx.textAlign = "center";
  if (state.mode === "horizontal") {
    const s = I >= 0 ? 1 : -1;
    ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx - 44, cy); ctx.lineTo(cx + 44, cy); ctx.stroke();
    arrowHead([cx + 20 * s, cy], [cx + 52 * s, cy], "#dc2626");
    glowText("전류 (엄지)", cx - 32, cy - 10, { font: "11.5px 'Malgun Gothic'", color: "#991b1b", align: "center" });
    ctx.strokeStyle = "#2563eb"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(cx, cy + 34, 40, 14, 0, 0, Math.PI * 2); ctx.stroke();
    arrowHead([cx - 40, cy + 34], [cx - 24, cy + 30], "#2563eb");
    glowText("자기장 (감긴 손가락)", cx - 62, cy + 66, { font: "11.5px 'Malgun Gothic'", color: "#1e40af", align: "center" });
  } else if (state.mode === "vertical") {
    const s = I >= 0 ? 1 : -1;
    ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx, cy + 30); ctx.lineTo(cx, cy - 30); ctx.stroke();
    arrowHead([cx, cy - 12 * s], [cx, cy - 52 * s], "#dc2626");
    glowText("전류 " + (s > 0 ? "위쪽 (엄지)" : "아래쪽 (엄지)"), cx, cy + 48, { font: "11.5px 'Malgun Gothic'", color: "#991b1b", align: "center" });
    ctx.strokeStyle = "#2563eb"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(cx, cy, 34, s > 0 ? -2.6 : 0.6, s > 0 ? 1.6 : 4.8); ctx.stroke();
    glowText("자기장 " + (s > 0 ? "반시계" : "시계"), cx, cy - 44, { font: "11.5px 'Malgun Gothic'", color: "#1e40af", align: "center" });
  } else {
    const s = I >= 0 ? 1 : -1;
    ctx.strokeStyle = "#2563eb"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(cx, cy, 34, 26, 0, 0, Math.PI * 2); ctx.stroke();
    arrowHead([cx + 34 * s, cy + 8], [cx + 20 * s, cy - 10], "#2563eb");
    glowText("전류 (감긴 손가락)", cx, cy + 44, { font: "11.5px 'Malgun Gothic'", color: "#1e40af", align: "center" });
    ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 4;
    const nx = cx + 52 * s;
    ctx.beginPath(); ctx.moveTo(cx + 34 * s, cy); ctx.lineTo(nx, cy); ctx.stroke();
    arrowHead([cx + 40 * s, cy], [nx + 6 * s, cy], "#dc2626");
    glowText("N극 (엄지)", cx + 14 * s, cy - 40, { font: "11.5px 'Malgun Gothic'", color: "#991b1b", align: "center" });
  }
  ctx.textAlign = "left";
  glowText(state.mode === "coil" || state.mode === "solenoid"
    ? "엄지 = N극 방향, 손가락 = 코일 전류 방향"
    : "엄지 = 전류 방향, 감긴 손가락 = 자기장 방향", bx + 14, by + bh - 12, { font: "11.5px 'Malgun Gothic'", color: "#1e293b" });
}

function drawHUD() {
  glowText(`단계 ${state.step + 1}/10 — ${STEPS[state.step].short}`, 48, 50,
    { font: "bold 13px 'Malgun Gothic'", color: "#1e3a8a" });
}

function drawAsmMsg() {
  if (!state.asm.msg || Date.now() - state.asm.msgT > 2600) return;
  const a = Math.max(0, 1 - (Date.now() - state.asm.msgT - 1800) / 800);
  ctx.save();
  ctx.globalAlpha = a;
  glowText(state.asm.msg, OX, CH - 24, { font: "bold 14px 'Malgun Gothic'", color: state.asm.ok ? "#166534" : "#991b1b", align: "center" });
  ctx.restore();
}

/* ---------- 애니메이션 루프 ---------- */
let lastT = 0;
function loop(t) {
  const dt = Math.min(0.05, (t - lastT) / 1000 || 0.016);
  lastT = t;
  state.time += dt;
  state.compasses.forEach(c => {
    const diff = normAngle(c.target - c.angle);
    c.omega += (diff * 42 - c.omega * 6.5) * dt;
    c.angle += c.omega * dt;
  });
  const I = Math.abs(currentI());
  if (I >= 2.2 && state.circuit.live) {
    state.heatT += dt;
    if (state.heatT > 1.5) state.heatFlag = true;
  } else {
    state.heatT = Math.max(0, state.heatT - dt * 0.8);
  }
  const hb = document.getElementById("heat-banner");
  if (hb) hb.classList.toggle("hidden", state.heatT < 1.5);
  const sb = document.getElementById("short-banner");
  if (sb) sb.classList.toggle("hidden", !state.circuit.sDanger);
  if (state.circuit.sDanger) state.flags.shortSeen = true;
  draw();
  requestAnimationFrame(loop);
}
function normAngle(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }

/* ============================================================
 * 조립(배선) 엔진 — 단자 클릭 연결
 * ============================================================ */
/* 조립 과제가 속한 단계 */
function taskStep(id) {
  for (const [k, list] of Object.entries(STEP_TASKS)) if (list.includes(id)) return parseInt(k, 10);
  return null;
}

/* 현재 과제: 현재 단계 목록 → 없으면 미완료 조립 과제(1→2→5)를 어느 단계에서든 진행 */
function activeTask() {
  const own = STEP_TASKS[state.step];
  if (own) {
    const id = own.find(t => !state.asm.done[t]);
    if (id) return { id, ...TASKS[id] };
  }
  for (const st of [1, 2, 5]) {
    const id = STEP_TASKS[st].find(t => !state.asm.done[t]);
    if (id) return { id, ...TASKS[id] };
  }
  return null;
}

function setAsmMsg(msg, ok) { state.asm.msg = msg; state.asm.ok = ok; state.asm.msgT = Date.now(); }

/* 단자/프로브 라벨 (프로브는 TERM에 없으므로 별도 명칭) */
function termLabel(id) {
  if (TERM[id]) return TERM[id].label;
  if (id === "probeR") return "빨강 리드 끝(프로브)";
  if (id === "probeK") return "검정 리드 끝(프로브)";
  return id;
}

function completeTask(id) {
  state.asm.done[id] = true;
  state.asm.sel = null;
  if (PROBE_MOVE[id]) {
    const [probe, term] = PROBE_MOVE[id];
    state.asm.pos[probe] = term;
  }
  setAsmMsg("✔ 연결 완료: " + TASKS[id].label, true);
  invalidate();
  checkAuto();
  // 조립 단계 자동 완료 판정 (과제가 속한 단계 기준)
  const stp = taskStep(id);
  if (stp != null && STEP_TASKS[stp].every(t => state.asm.done[t])) {
    if (stp === 5) state.flags.voltDone = true;
    markDone(stp);
  }
  renderStepContent();
  renderChips();
}

/* 캔버스 노브 조절 (좌클릭 +, 우클릭 −) */
function adjustKnob(key, sign) {
  const k = KNOBS[key];
  let v = state.supply[k.key] + sign * k.step;
  v = Math.max(k.min, Math.min(k.max, v));
  v = Math.round(v * 100) / 100;
  state.supply[k.key] = v;
  invalidate();
  renderSupply();
  checkAuto();
  if (state.step === 5) renderStepContent();
}

function assemblyClick(termId) {
  const task = activeTask();
  if (!task) { setAsmMsg("✔ 모든 조립 과제 완료! 이제 단계 안내에 따라 관찰하세요", true); return; }
  if (task.type === "dial") { setAsmMsg("먼저 멀티미터 다이얼을 클릭해 돌리세요: " + task.label, false); return; }
  if (!task.hits) return;
  if (state.asm.sel == null) {
    if (task.hits.includes(termId)) {
      state.asm.sel = termId;
      setAsmMsg(`선택: ${termLabel(termId)} — 상대 단자를 클릭하세요 (${task.label})`, true);
    } else {
      setAsmMsg(`이 과제는 [ ${task.hits.map(h => termLabel(h)).join(" ↔ ")} ] 연결입니다`, false);
    }
  } else {
    if (termId === state.asm.sel) { state.asm.sel = null; return; }
    const pair = [state.asm.sel, termId];
    if (pair.every(t => task.hits.includes(t))) completeTask(task.id);
    else setAsmMsg(`지금 과제는 [ ${task.label} ] 입니다`, false);
  }
}

function cycleDial() {
  state.dial = state.dial === "OFF" ? "V" : state.dial === "V" ? "A" : "OFF";
  const task = activeTask();
  if (task && task.type === "dial" && state.dial === task.value) {
    state.asm.done[task.id] = true;
    setAsmMsg("✔ 완료: " + task.label, true);
    const stp = taskStep(task.id);
    if (stp != null && STEP_TASKS[stp].every(t => state.asm.done[t])) {
      if (stp === 5) state.flags.voltDone = true;
      markDone(stp);
    }
  } else {
    setAsmMsg("다이얼: " + state.dial + " 모드" + (state.dial === "V" ? " — V는 병렬 측정 전용 (직렬에 넣으면 회로가 끊김)" : state.dial === "A" ? " — A는 직렬 측정 전용" : ""), true);
  }
  invalidate();
  renderSupply();
  renderStepContent();
  renderChips();
  checkAuto();
}

/* ============================================================
 * 실험 단계 (10단계)
 * ============================================================ */
const STEPS = [
  { short: "준비 — 가설·안전", title: "실험 준비: 가설 세우기와 안전 확인" },
  { short: "조립① 리드선 연결", title: "조립 ① — 멀티미터 리드선을 단자에 연결" },
  { short: "조립② 직렬 회로 연결", title: "조립 ② — 전류 측정 회로를 전선으로 연결" },
  { short: "관찰A 전류 OFF", title: "관찰 A — 전류가 흐르지 않을 때" },
  { short: "관찰B 전류 ON·반전", title: "관찰 B — 전류가 흐르면 나침반은?" },
  { short: "관찰C 전압·전류 조절", title: "관찰 C — 전원장치로 전압·전류 조절과 전압 측정" },
  { short: "관찰D 수직 도선·철분", title: "관찰 D — 수직 도선 주위의 자기장 모양" },
  { short: "관찰E 코일·솔레노이드", title: "관찰 E — 코일과 솔레노이드의 N/S 극" },
  { short: "퀴즈", title: "확인 — 회로·오른손 법칙 퀴즈" },
  { short: "보고서", title: "정리 — 결론과 보고서" },
];

function condLabel() {
  const I = Math.abs(currentI());
  const s = state.supply;
  const m = MODES[state.mode].label;
  const dirTxt = currentI() === 0 ? "" : state.dir > 0
    ? (state.mode === "vertical" ? " 위↑" : state.mode === "coil" || state.mode === "solenoid" ? " 정방향" : " 동→")
    : (state.mode === "vertical" ? " 아래↓" : state.mode === "coil" || state.mode === "solenoid" ? " 역방향" : " 서←");
  return `${m} · OUTPUT ${s.out ? "ON" : "OFF"} · 다이얼 ${state.dial} · 전류 ${I.toFixed(2)} A${dirTxt} · 설정 ${supplyVals().vSet.toFixed(1)} V`;
}

function addRecord() {
  const I = currentI();
  let obs = deflectSummary(state.wire, I, state.compasses, state.earth.vec);
  if (state.poles && I !== 0) obs += ` · N극: ${state.poles.detail}`;
  const c = state.circuit;
  if (c.cc && c.live) obs += ` · CC(전류 제한) 작동`;
  state.records.push({ n: state.records.length + 1, step: state.step + 1, cond: condLabel(), obs });
  markDone(state.step);
  renderStepContent();
  renderChips();
}

function markDone(i) {
  if (!state.done[i]) {
    state.done[i] = true;
    state.unlocked = Math.max(state.unlocked, Math.min(9, i + 1));
  }
}

function checkAuto() {
  const I = currentI();
  if (state.circuit.cc && state.circuit.live && Math.abs(I) > 0.05) state.flags.sawCC = true;
  if (state.circuit.live && supplyVals().vSet >= 6) state.flags.sawHighV = true;
  if (state.circuit.sDanger) state.flags.shortSeen = true;
  if (I !== 0 && state.mode === "vertical" && state.views.filings) state.flags.filingsSeen = true;
  if (I !== 0 && (state.mode === "coil" || state.mode === "solenoid")) {
    if (state.views.poles) state.flags.polesSeen = true;
    if (state.views.lines) state.flags.linesSeen = true;
  }
}

const $ = s => document.querySelector(s);

/* ---------- 단계 화면 ---------- */
function stepReady(body) {
  body.innerHTML = `
    <h2>${STEPS[0].title}</h2>
    <p class="step-goal">실험 목표: 전원장치와 멀티미터로 회로를 직접 연결하고, 전류가 흐를 때 나침반이 어떻게 되는지 알아봅니다.</p>
    <div class="hypo" id="hypo">
      <label data-v="yes" class="${state.hypo === "yes" ? "on" : ""}"><input type="radio" name="hypo" value="yes" ${state.hypo === "yes" ? "checked" : ""}> 전류가 흐르면 나침반 바늘이 움직이거나 기울어질 것이다</label>
      <label data-v="no" class="${state.hypo === "no" ? "on" : ""}"><input type="radio" name="hypo" value="no" ${state.hypo === "no" ? "checked" : ""}> 전류가 흘러도 나침반 바늘은 그대로일 것이다</label>
    </div>
    <p class="hint"><b>안전 체크리스트</b> — 모두 확인해야 다음 단계로 갈 수 있습니다.</p>
    <div id="safety-list">${SAFETY_ITEMS.map((s, i) =>
      `<label class="check ${state.checks[i] ? "ok" : ""}"><input type="checkbox" data-i="${i}" ${state.checks[i] ? "checked" : ""}><span>${s}</span></label>`).join("")}</div>
    <div class="safety-note">📖 근거: 교육부·한국과학창의재단 「과학실험 안전 매뉴얼」 — 실험 전 5분 안전지도 절차</div>
    <p class="hint"><b>나침반 기본 방향(지구 자기장)</b></p>
    <pre class="earth-pre">${earthInfoText()}</pre>`;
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
  if (state.hypo && SAFETY_ITEMS.every((_, i) => state.checks[i])) {
    markDone(0);
    renderStepContent();
    renderChips();
  }
}

function taskChecklist(body, stepIdx) {
  const list = STEP_TASKS[stepIdx];
  const rows = list.map(id => {
    const t = TASKS[id];
    const ok = state.asm.done[id];
    const act = activeTask() && activeTask().id === id;
    return `<label class="check ${ok ? "ok" : ""}"><span>${ok ? "✔" : act ? "❍" : "☐"}</span><span>${t.label}</span></label>`;
  }).join("");
  const cur = activeTask();
  return `<div id="tasks">${rows}</div>
    <p class="hint">실험대에서 <b>단자를 클릭</b>해 연결합니다: 먼저 한쪽 단자를 클릭(선택)하면 깜빡이는 상대 단자를 다시 클릭하세요.${cur ? ` 지금 과제: <b>${cur.label}</b>` : " ✔ 이 단계 조립 완료!"}</p>`;
}

function stepContent(body) {
  const I = currentI();
  if (state.step === 0) return stepReady(body);
  if (state.step === 1) {
    body.innerHTML = `
      <h2>${STEPS[1].title}</h2>
      <p class="step-goal">멀티미터 리드선을 본체 단자에 연결합니다. <b>검정 리드는 COM</b>, <b>빨강 리드는 VΩmA</b> 단자에 꽂는 것이 원칙입니다.</p>
      ${taskChecklist(body, 1)}
      <div class="safety-note">📖 색 규칙: 빨강 = + 쪽, 검정 = −(기준) 쪽. 습관들이면 극성 실수를 막을 수 있습니다.</div>`;
    return;
  }
  if (state.step === 2) {
    body.innerHTML = `
      <h2>${STEPS[2].title}</h2>
      <p class="step-goal">전류를 측정하려면 멀티미터를 회로에 <b>직렬</b>로 연결해야 합니다. 전원 + → (빨강 프로브) 멀티미터 → (검정 프로브) 도선 좌단자 → 도선 → 우단자 → 전원 − 순서로 한 바퀴를 만듭니다.</p>
      ${taskChecklist(body, 2)}
      <div class="obs"><b>왜 직렬인가?</b> 전류는 회로를 따라 흐르는 양이므로, 측정하려면 흐름 길에 멀티미터를 끼워 넣어야 합니다.</div>`;
    return;
  }
  if (state.step === 3) {
    observeStep(body, 3,
      `<b>OUTPUT OFF</b> 상태에서 나침반을 관찰합니다. 지구 자기장만 있을 때 바늘 N극(빨강)은 <b>자북</b> 방향을 가리킵니다 — 오른쪽 패널에서 우리 위치의 자기장 세기·편각·복각을 확인하세요. 나침반을 드래그해 어디에서나 같은지 보세요.`);
    return;
  }
  if (state.step === 4) {
    observeStep(body, 4,
      `<b>OUTPUT ON</b>으로 전류를 흘리고 (다이얼 A · 직렬 연결 완료 상태) 나침반을 관찰하세요. 그리고 <b>방향 반전</b> 버튼으로 전류 방향을 바꾸면 바늘의 기울기도 반대가 됩니다.`,
      `<p class="hint">진행: 전류 ON ${state.circuit.live && Math.abs(I) > 0 ? "✔" : "☐"} · 방향 반전 경험 ${state.flags.reversed ? "✔" : "☐"} · 다이얼 A 유지 ${state.dial === "A" ? "✔" : "☐"}</p>`);
    return;
  }
  if (state.step === 5) {
    observeStep(body, 5,
      `<b>전원장치 조절</b>: 전압(굵게) 노브를 올리며 전류가 커지는지 보고, <b>전류(굵게)</b> 노브를 낮추면 <b>CC 램프</b>가 켜지며 전류가 제한되는지 확인하세요. <br><b>전압 측정 과정</b>: 다이얼을 V로 돌리고 빨강 프로브 → 전원 <b>+</b>, 검정 프로브 → 전원 <b>−</b> (병렬!) 로 옮겨 전압을 읽습니다. 그리고 다이얼 A 복귀 + 검정 프로브를 도선 좌단자로 돌려 직렬로 되돌립니다.`,
      `<p class="hint">진행: CC 경험 ${state.flags.sawCC ? "✔" : "☐"} · 전압 측정 과제 완료 ${state.flags.voltDone ? "✔" : "☐"} ${state.flags.shortSeen ? "· ⚠ 단락 경험(기록됨)" : ""}</p>
       <div class="safety-note">⚠ A 모드에서 전원 +·− 단자에 병렬 연결하면 <b>단락(합선)</b>입니다! 화면에 경고가 뜨면 즉시 프로브를 옮기세요.</div>`);
    return;
  }
  if (state.step === 6) {
    observeStep(body, 6,
      `도선 형태를 <b>수직 도선</b>으로 바꾸고 <b>철분 모드</b>를 켜세요. 전류가 위로 흐르면 자기장이 <b>반시계 방향 동심원</b>입니다. 전류를 아래로 반전하면 시계 방향으로 바뀝니다.`,
      `<p class="hint">진행: 수직 도선 + 철분 ${state.flags.filingsSeen ? "✔" : "☐"} · 다이얼 A · OUTPUT ON 유지 ${state.dial === "A" && state.supply.out ? "✔" : "☐"}</p>`);
    return;
  }
  if (state.step === 7) {
    observeStep(body, 7,
      `도선 형태를 <b>세운 원형 코일</b> 또는 <b>솔레노이드</b>로 바꾸고 <b>자기장 선</b>을 켜세요. 오른손 법칙으로 <b>N극이 어느 쪽 끝인지</b> 예측하고 화면 표시와 비교하세요.`,
      `<p class="hint">진행: 코일/솔레노이드 + N·S 확인 ${state.flags.polesSeen ? "✔" : "☐"} · 자기장 선 ${state.flags.linesSeen ? "✔" : "☐"}</p>`);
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
    <div class="obs"><b>관찰 포인트</b><ul class="mini"><li>나침반 바늘 N극(빨강)이 가리키는 방향</li><li>나침반에 마우스를 올리면 <b>전선까지 거리·방향</b>과 자기장 값이 나옵니다</li><li>전류(또는 방향)를 바꾸며 실시간 비교</li></ul></div>
    <button class="btn" id="record-btn">📋 기록하기 (현재 조건)</button>`;
  body.querySelector("#record-btn").addEventListener("click", addRecord);
}

/* 퀴즈 */
function shuffleQuiz(q) {
  const idx = q.opts.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return { ...q, opts: idx.map(i => q.opts[i]), a: idx.indexOf(q.a) };
}
let quizQs = [];
function stepQuiz(body) {
  if (!quizQs.length) quizQs = QUIZ.map(shuffleQuiz);
  state.quizQs = quizQs;
  body.innerHTML = `
    <h2>${STEPS[8].title}</h2>
    <p class="step-goal">회로와 오른손 법칙을 확인합니다. <b>모두 정답</b>이면 다음 단계가 열립니다.</p>
    <div id="quiz-box">${quizQs.map((q, i) => {
      const ch = state.quiz.answers[i];
      const wrong = ch !== undefined && ch !== q.a;
      return `<div class="quiz">
        <div class="quiz-q">${i + 1}. ${q.q}</div>
        ${q.opts.map((o, oi) => `<label class="opt ${ch === oi && oi !== q.a ? "bad" : ""}">
          <input type="radio" name="mq${i}" value="${oi}" ${ch === oi ? "checked" : ""}> ${o}</label>`).join("")}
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
    $("#quiz-result").innerHTML = okAll
      ? `<span class="ok-text">🎉 통과!</span>`
      : `<span class="bad-text">미통과 — 해설을 읽고 다시 응시하세요.</span>`;
    if (okAll) { markDone(8); renderStepContent(); renderChips(); }
  });
}

/* 보고서 */
function stepReport(body) {
  body.innerHTML = `
    <h2>${STEPS[9].title}</h2>
    <p class="step-goal">기록한 관찰을 정리하고 결론을 작성하세요. 결론(10자 이상)을 쓰면 실험이 완료됩니다.</p>
    <label class="field"><span>결론</span>
      <textarea id="conclusion" rows="3" placeholder="예: 전류가 흐르면 주위에 자기장이 생기고 방향은 오른손 법칙으로 정해진다. 전류를 반전하면 자기장도 반대가 된다.">${state.conclusion}</textarea></label>
    <div class="report" id="report"></div>
    <div class="step-nav"><button class="btn" id="finish-btn">실험 완료 ✔</button><span id="finish-note" class="hint"></span></div>`;
  const ta = body.querySelector("#conclusion");
  ta.addEventListener("input", () => { state.conclusion = ta.value; renderReport(); });
  body.querySelector("#finish-btn").addEventListener("click", () => {
    if (state.conclusion.trim().length >= 10) {
      markDone(9);
      $("#finish-note").innerHTML = `<span class="ok-text">실험 완료! 수고했어요 🎉</span>`;
      renderChips();
    } else {
      $("#finish-note").innerHTML = `<span class="bad-text">결론을 10자 이상 작성하세요.</span>`;
    }
  });
  renderReport();
}
function renderReport() {
  const el = $("#report");
  if (!el) return;
  el.innerHTML = `<b>보고서 요약 — 전류가 흐를 때의 자기장</b> [9과14-04]<br>
    가설: ${state.hypo === "yes" ? "전류가 흐르면 나침반이 움직인다" : state.hypo === "no" ? "움직이지 않는다" : "(미작성)"}<br>
    위치(${state.earthName}): 총 ${state.earth.F.toFixed(1)} μT · 수평 ${state.earth.H.toFixed(1)} μT · 편각 ${state.earth.decl.toFixed(1)}° · 복각 ${state.earth.incl.toFixed(1)}°<br>
    기록 ${state.records.length}건 · 퀴즈 ${state.quiz.passed ? "통과" : "미통과"} · 안전: 발열 ${state.heatFlag ? "경험" : "없음"} / 단락 경고 ${state.flags.shortSeen ? "경험(⚠)" : "없음"}<br>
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

function renderModeButtons() {
  const wrap = $("#mode-btns");
  wrap.innerHTML = Object.entries(MODES).map(([k, m]) =>
    `<button class="mode-btn ${state.mode === k ? "on" : ""}" data-m="${k}">${m.label}<small>${m.sub} · 저항 ${m.R} Ω</small></button>`).join("");
  wrap.querySelectorAll(".mode-btn").forEach(b => b.addEventListener("click", () => setMode(b.dataset.m)));
}

function setMode(m) {
  if (state.mode === m) return;
  state.mode = m;
  state.compasses = defaultCompasses(m).map(c => ({ ...c, angle: 0, omega: 0 }));
  renderModeButtons();
  invalidate();
  renderStepContent();
}

function renderSupply() {
  const s = state.supply, c = state.circuit;
  $("#v-coarse").value = s.vC; $("#v-fine").value = s.vF;
  $("#a-coarse").value = s.aC; $("#a-fine").value = s.aF;
  const vSet = supplyVals().vSet, iSet = supplyVals().iSet;
  $("#vc-out").textContent = s.vC + " V";
  $("#vf-out").textContent = (s.vF >= 0 ? "+" : "") + s.vF.toFixed(2) + " V";
  $("#ac-out").textContent = s.aC.toFixed(1) + " A";
  $("#af-out").textContent = (s.aF >= 0 ? "+" : "") + s.aF.toFixed(2) + " A";
  $("#out-btn").textContent = s.out ? "OUTPUT ON (끄려면 클릭)" : "OUTPUT OFF (켜려면 클릭)";
  $("#out-btn").classList.toggle("on-state", s.out);
  $("#ps-display").innerHTML =
    `설정 <b>${vSet.toFixed(2)} V</b> / <b>${iSet.toFixed(2)} A</b> · 출력 <b>${c.vOut.toFixed(2)} V</b> / <b>${Math.abs(c.I).toFixed(2)} A</b>` +
    (c.cc && c.live ? " · <b style='color:#b45309'>CC(전류 제한) 작동</b>" : c.cv && c.live ? " · CV(정전압)" : "");
}

function renderEarth() {
  $("#earth-info").innerHTML = earthInfoText().replace(/\n/g, "<br>");
}

function renderLocSelect() {
  const sel = $("#loc-sel");
  sel.innerHTML = Object.keys(CITIES).map(c => `<option ${c === state.earthName ? "selected" : ""}>${c}</option>`).join("")
    + `<option value="__custom" ${state.earthName.includes("°") ? "selected" : ""}>직접 입력</option>`;
}

/* 자기장 선 (전류 기여만 — 지구 자기장 제외 적분) */
function computeLines(I) {
  const lines = [];
  const used = new Set();
  const key = (sx, sy) => Math.round(sx / 24) + "," + Math.round(sy / 24);
  const inBoard = (x, y) => x > -0.56 && x < 0.56 && y > -0.34 && y < 0.30;
  const Z = { x: 0, y: 0 }; // 지구 자기장 제외
  for (let sx = -0.52; sx <= 0.53; sx += 0.065) {
    for (let sy = -0.31; sy <= 0.29; sy += 0.065) {
      let p = { x: sx, y: sy };
      const B0 = fieldAt(state.wire, I, { x: p.x, y: p.y, z: 0 }, Z);
      const m0 = Math.sqrt(B0.x * B0.x + B0.y * B0.y);
      if (m0 < 1e-9) continue;
      const [spx0, spy0] = w2s(p.x, p.y);
      if (used.has(key(spx0, spy0))) continue;
      const pts = [];
      for (let i = 0; i < 420; i++) {
        const [spx, spy] = w2s(p.x, p.y);
        pts.push([spx, spy]);
        const k1 = fieldAt(state.wire, I, { x: p.x, y: p.y, z: 0 }, Z);
        const m1 = Math.sqrt(k1.x * k1.x + k1.y * k1.y);
        if (m1 < 1e-13) break;
        const mid = { x: p.x + (k1.x / m1) * 0.003, y: p.y + (k1.y / m1) * 0.003 };
        const k2 = fieldAt(state.wire, I, { x: mid.x, y: mid.y, z: 0 }, Z);
        const m2 = Math.sqrt(k2.x * k2.x + k2.y * k2.y);
        if (m2 < 1e-13) break;
        p = { x: p.x + (k2.x / m2) * 0.006, y: p.y + (k2.y / m2) * 0.006 };
        if (!inBoard(p.x, p.y)) break;
        if (i > 24 && Math.hypot(p.x - sx, p.y - sy) < 0.007) break;
        used.add(key(spx, spy));
      }
      if (pts.length > 30) lines.push({ pts });
    }
  }
  return lines.slice(0, 90);
}

/* ---------- 상호작용 ---------- */
function pointerPos(ev) {
  const r = canvas.getBoundingClientRect();
  const kx = r.width ? CW / r.width : 1, ky = r.height ? CH / r.height : 1;
  return [(ev.clientX - r.left) * kx, (ev.clientY - r.top) * ky];
}
function hitTerminal(px, py, sel) {
  // 프로브 끝이 단자와 겹치는 지점: 첫 클릭은 프로브, 선택된 상태의 두 번째 클릭은 그 단자로 해석
  const pr = probeTipPos("probeR"), pk = probeTipPos("probeK");
  const prHit = Math.hypot(pr.x - px, pr.y - py) < 18;
  const pkHit = Math.hypot(pk.x - px, pk.y - py) < 18;
  const tHit = Object.keys(TERM).find(id => Math.hypot(TERM[id].x - px, TERM[id].y - py) < 18) || null;
  if (tHit && sel && ((sel === "probeR" && prHit) || (sel === "probeK" && pkHit))) return tHit;
  if (prHit) return "probeR";
  if (pkHit) return "probeK";
  return tHit;
}
function hitCompass(px, py) {
  return state.compasses.find(c => { const [sx, sy] = w2s(c.x, c.y); return Math.hypot(sx - px, sy - py) < 30; }) || null;
}
function inRect(px, py, r) { return px > r.x && px < r.x + r.w && py > r.y && py < r.y + r.h; }

function initInteractions() {
  canvas.addEventListener("mousedown", ev => {
    const [px, py] = pointerPos(ev);
    if (inRect(px, py, PS_OUT)) { state.supply.out = !state.supply.out; invalidate(); renderSupply(); renderStepContent(); checkAuto(); return; }
    const kn = Object.keys(KNOBS).find(k => Math.hypot(KNOBS[k].x - px, KNOBS[k].y - py) < 18);
    if (kn) { adjustKnob(kn, 1); return; }
    if (Math.hypot(DIAL.x - px, DIAL.y - py) < DIAL.r + 8) { cycleDial(); return; }
    const t = hitTerminal(px, py, state.asm.sel);
    if (t) { assemblyClick(t); return; }
    const c = hitCompass(px, py);
    if (c) state.drag = c;
  });
  canvas.addEventListener("contextmenu", ev => {
    ev.preventDefault();
    const [px, py] = pointerPos(ev);
    const kn = Object.keys(KNOBS).find(k => Math.hypot(KNOBS[k].x - px, KNOBS[k].y - py) < 18);
    if (kn) adjustKnob(kn, -1);
  });
  canvas.addEventListener("mousemove", ev => {
    const [px, py] = pointerPos(ev);
    const tip = $("#tip");
    if (state.drag) {
      const [wx, wy] = s2w(px, py);
      let x = Math.max(-0.55, Math.min(0.55, wx));
      let y = Math.max(-0.32, Math.min(0.30, wy));
      if (state.mode === "vertical") {
        const r = Math.hypot(x, y);
        if (r < 0.045) { const k = 0.045 / (r || 1e-6); x *= k; y *= k; }
      }
      state.drag.x = x; state.drag.y = y;
      invalidate();
      tip.classList.add("hidden");
    } else {
      state.hover = hitCompass(px, py);
      if (state.hover) {
        ensureComputed();
        const c = state.hover;
        const p = nearestWirePoint(state.mode, c);
        const dist = Math.hypot(p.x - c.x, p.y - c.y) * 100;
        const dir = bearingName(p.x - c.x, p.y - c.y);
        const needle = ((Math.atan2(Math.cos(c.angle), -Math.sin(c.angle)) / D2R) + 360) % 360;
        tip.innerHTML = `나침반 (${c.x.toFixed(2)}, ${c.y.toFixed(2)}) m<br>` +
          `전선까지 <b>${dist.toFixed(1)} cm · ${dir}</b><br>` +
          `자기장 B ≈ ${(c.bmag * 1e6).toFixed(1)} μT (전류 기여 ${(c.bw * 1e6).toFixed(1)} μT · 지구 ${(state.earth.H).toFixed(1)} μT)<br>` +
          `바늘 N극: 북쪽 기준 ${needle.toFixed(0)}°`;
        tip.style.left = (px + 14) + "px"; tip.style.top = (py + 14) + "px";
        tip.classList.remove("hidden");
      } else tip.classList.add("hidden");
    }
  });
  window.addEventListener("mouseup", () => { state.drag = null; });

  $("#out-btn").addEventListener("click", () => { state.supply.out = !state.supply.out; invalidate(); renderSupply(); renderStepContent(); checkAuto(); });
  $("#rev-btn").addEventListener("click", () => {
    state.dir *= -1;
    if (state.circuit.live) state.flags.reversed = true;
    invalidate(); renderStepContent(); checkAuto();
  });
  [["v-coarse", "vC", v => Math.round(v)], ["v-fine", "vF", v => v],
   ["a-coarse", "aC", v => Math.round(v * 10) / 10], ["a-fine", "aF", v => v]].forEach(([id, key, fn]) => {
    $("#" + id).addEventListener("input", ev => {
      state.supply[key] = fn(parseFloat(ev.target.value));
      invalidate(); renderSupply(); checkAuto();
      if (state.step === 5) renderStepContent();
    });
  });
  $("#arrange-btn").addEventListener("click", () => {
    state.compasses = defaultCompasses(state.mode).map(c => ({ ...c, angle: 0, omega: 0 }));
    invalidate();
  });
  [["v-filings", "filings"], ["v-lines", "lines"], ["v-vectors", "vectors"], ["v-poles", "poles"], ["v-hand", "hand"]].forEach(([id, key]) => {
    $("#" + id).addEventListener("change", ev => {
      state.views[key] = ev.target.checked;
      invalidate();
      if (state.step >= 4) renderStepContent();
    });
  });
  $("#loc-sel").addEventListener("change", ev => {
    const v = ev.target.value;
    if (v === "__custom") { $("#loc-custom").classList.remove("hidden"); return; }
    $("#loc-custom").classList.add("hidden");
    const c = CITIES[v];
    applyLocation(v, c.lat, c.lon);
    renderEarth();
  });
  $("#loc-apply").addEventListener("click", () => {
    const lat = parseFloat($("#lat-in").value), lon = parseFloat($("#lon-in").value);
    if (isNaN(lat) || isNaN(lon) || lat < -89 || lat > 89) return;
    applyLocation(null, lat, lon);
    renderEarth();
  });
  $("#geo-btn").addEventListener("click", () => {
    if (!navigator.geolocation) { $("#earth-info").innerHTML += "<br>⚠ 이 브라우저에서 위치를 사용할 수 없습니다."; return; }
    navigator.geolocation.getCurrentPosition(
      pos => {
        applyLocation(null, pos.coords.latitude, pos.coords.longitude);
        renderLocSelect(); renderEarth();
      },
      () => { $("#earth-info").innerHTML += "<br>⚠ 위치 권한이 없거나 파일로 열어서 사용할 수 없습니다. 도시를 선택하세요."; },
      { timeout: 8000 });
  });
}

/* ---------- 초기화 ---------- */
let inited = false;
function init() {
  if (inited || !canvas) return;
  inited = true;
  state.compasses = defaultCompasses(state.mode).map(c => ({ ...c, angle: 0, omega: 0 }));
  applyLocation("서울");
  renderModeButtons();
  renderSupply();
  renderLocSelect();
  renderEarth();
  renderChips();
  renderStepContent();
  initInteractions();
  requestAnimationFrame(loop);
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}

/* 테스트 내보내기 */
if (typeof module !== "undefined" && module.exports) {
  module.exports = { state, currentI, MODES, STEPS, TASKS, TERM, supplyVals, circuitState, applyLocation,
    setMode, addRecord, markDone, checkAuto, assemblyClick, cycleDial, mmReading, earthInfoText,
    nearestWirePoint, bearingName, w2s };
}
