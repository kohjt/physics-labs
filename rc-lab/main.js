/* ============================================================
 * RC 회로 실험실 — 메인 앱
 * 단계(10): 준비 → 조립 → DC 충전(τ 측정) → DC 방전 → τ=RC 관계 →
 *   AC 전환 → 주파수·필터 → 전류·충전량 → 퀴즈 → 보고서
 * ============================================================ */

"use strict";

/* ---------- 배치 ---------- */
const CW = 960, CHB = 400, CHS = 340;
const SCOPE = { x: 90, y: 50, w: 560, h: 220 };           // 오실로스코프 화면 (별도 캔버스)
const SCOPE_BODY = { x: 40, y: 36, w: 660, h: 254 };
const PS_BOX = { x: 60, y: 70, w: 150, h: 90 };
const SW_RECT = { x: 236, y: 76, w: 62, h: 56 };
const TERM = {
  psPlus: { x: 216, y: 92, label: "전원 +", cv: "bench" }, psMinus: { x: 216, y: 138, label: "전원 −", cv: "bench" },
  swT: { x: 267, y: 62, label: "스위치 S", cv: "bench" },
  rL: { x: 300, y: 92, label: "저항 ←", cv: "bench" }, rR: { x: 430, y: 92, label: "저항 →", cv: "bench" },
  l1: { x: 462, y: 92, label: "L ←", cv: "bench" }, l2: { x: 582, y: 92, label: "L →", cv: "bench" },
  cPlus: { x: 640, y: 96, label: "C +", cv: "bench" }, cMinus: { x: 640, y: 148, label: "C −", cv: "bench" },
  ch1In: { x: 55, y: 100, label: "CH1+", cv: "scope" }, ch1Com: { x: 55, y: 140, label: "CH1−", cv: "scope" },
  ch2In: { x: 55, y: 210, label: "CH2+", cv: "scope" }, ch2Com: { x: 55, y: 250, label: "CH2−", cv: "scope" },
};
const PROBE_REST = { probeR: { x: 340, y: 306 }, probeK: { x: 420, y: 306 }, probeR2: { x: 500, y: 306 }, probeK2: { x: 580, y: 306 } };
const PROBE_INFO = {
  probeR: { name: "빨강(CH1+)", ch: "ch1In", color: "#dc2626" },
  probeK: { name: "검정(CH1−)", ch: "ch1Com", color: "#111827" },
  probeR2: { name: "빨강(CH2+)", ch: "ch2In", color: "#ea580c" },
  probeK2: { name: "검정(CH2−)", ch: "ch2Com", color: "#334155" },
};
const TASKS = {
  w1: { label: "전선: 전원 + 단자 → 스위치 S 단자", hits: ["psPlus", "swT"], wire: true },
  w2: { label: "전선: 스위치 S 단자 → 저항 왼쪽 단자", hits: ["swT", "rL"], wire: true },
  w3: { label: "전선: 저항 오른쪽 단자 → 인덕터 단자", hits: ["rR", "l1"], wire: true },
  w4: { label: "전선: 인덕터 단자 → 콘덴서 + 단자", hits: ["l2", "cPlus"], wire: true },
  w5: { label: "전선: 콘덴서 − 단자 → 전원 − 단자", hits: ["cMinus", "psMinus"], wire: true },
  t1: { label: "CH1+ 프로브 → 전원 + 단자", hits: ["probeR", "psPlus"] },
  t2: { label: "CH1− 프로브 → 전원 − 단자", hits: ["probeK", "psMinus"] },
  t3: { label: "CH2+ 프로브 → 콘덴서 + 단자", hits: ["probeR2", "cPlus"] },
  t4: { label: "CH2− 프로브 → 콘덴서 − 단자", hits: ["probeK2", "cMinus"] },
};
const STEP_TASKS = { 1: ["w1", "w2", "w3", "w4", "w5", "t1", "t2", "t3", "t4"] };
const PROBE_MOVE = { t1: ["probeR", "psPlus"], t2: ["probeK", "psMinus"], t3: ["probeR2", "cPlus"], t4: ["probeK2", "cMinus"] };
/* 배선 전선의 두 끝 단자 (그리기/통전 판정용) */
const WIRE_DEFS = { w1: ["psPlus", "swT"], w2: ["swT", "rL"], w3: ["rR", "l1"], w4: ["l2", "cPlus"], w5: ["cMinus", "psMinus"] };

const R_VALUES = Array.from({ length: 101 }, (_, v) => Math.round(Math.pow(10, 2 + (v / 100) * 3)));
const C_VALUES = [10e-6, 47e-6, 100e-6, 220e-6, 470e-6, 1000e-6, 2200e-6, 4700e-6];
/* 오실로스코프 눈금 (시간: 로그 단계, 전압: 1-2-5 단계) */
const TDIVS = [1e-5, 2e-5, 5e-5, 1e-4, 2e-4, 5e-4, 1e-3, 2e-3, 5e-3, 1e-2, 2e-2, 5e-2, 0.1, 0.2, 0.5, 1, 2, 5];
const VDIVS = [0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10];
const SCOPE_DIVS = 8, SCOPE_DIVY = 6;   // 가로 8칸 · 세로 6칸 (중심 기준 ±3칸)
const C_LABELS = ["10 µF", "47 µF", "100 µF", "220 µF", "470 µF", "1000 µF", "2200 µF", "4700 µF"];

const QUIZ = [
  { q: "RC 충전에서 시상수 τ가 지났을 때 콘덴서 전압은 전원 전압의 약?", opts: ["63.2%", "36.8%", "50%", "100%"], a: 0, ex: "충전: Vc = V0(1−e^(−t/τ)) → τ 후 63.2%, 방전은 36.8% 남음." },
  { q: "τ = RC에서 R을 2배, C을 절반으로 하면 τ는?", opts: ["그대로", "2배", "절반", "4배"], a: 0, ex: "τ = R·C — R×2, C×0.5 → τ 불변." },
  { q: "RL 회로에서 스위치를 열어 전류를 끊을 때 인덕터에서는?", opts: ["전류 급감을 막으려는 역기전력이 크게 발생한다", "아무 일도 일어나지 않는다", "전류가 순간 2배가 된다", "콘덴서가 충전된다"], a: 0, ex: "V_L = −L·dI/dt — 전류 변화를 방지하려는 방향의 큰 역기전력(스파이크)이 발생합니다." },
  { q: "RLC 직렬 회로에서 전류 진폭이 최대가 되는 주파수는?", opts: ["공진 주파수 f0 = 1/(2π√LC)", "0 Hz", "f0의 절반", "가능한 가장 높은 주파수"], a: 0, ex: "공진에서 X_L = X_C → Z = R 최소, I = Vm/R 최대." },
  { q: "실험 후 전해 콘덴서를 다룰 때 주의할 점은?", opts: ["잔류 전하가 남아 있어 방전시킨 뒤 다룬다", "물에 담가 식힌다", "그대로 보관하면 된다", "극성은 상관없다"], a: 0, ex: "충전된 콘덴서는 잔류 전하로 감전 위험 — 반드시 방전 후 취급, 전해 콘덴서는 극성 준수." },
];

const SAFETY_ITEMS = [
  "전해 콘덴서는 극성(+·−)을 지켜 연결한다 — 역극성은 파열 위험",
  "실험 전·후 콘덴서를 저항으로 방전시켜 잔류 전하를 제거한다",
  "교류 실험은 저전압 신호 레벨로만 진행한다 (가정용 전원 절대 금지)",
  "배선은 전원 OFF 상태에서 하고 스위치로 충전·방전을 제어한다",
];

/* ---------- 상태 ---------- */
const R_INT = 5;   // LC 모드 내부 저항 (전원·도선) Ω
const L_VALUES = [0.01, 0.047, 0.1, 0.22, 0.47, 1, 2];
const L_LABELS = ["10 mH", "47 mH", "100 mH", "220 mH", "470 mH", "1 H", "2 H"];

const state = {
  srcType: "dc", V0: 5, Vm: 5, fac: 10, fmin: 1, fmax: 100000000,
  mode2: "RC", rIdx: 67, cIdx: 2, lIdx: 2,
  switchPos: "charge",           // charge | open | discharge
  conn: { pos: { probeR: null, probeK: null, probeR2: null, probeK2: null } },
  asm: { done: {}, sel: null, msg: "", msgT: 0, ok: false, wires: [] },
  cap: null, vcLast: 0, iLast: 0,
  anim: { playing: false, idx: 0, t0: 0 },
  cursor: { a: null, b: null, clicks: 0 },
  tauRuns: 0, freqAmps: {},
  scope: { tdivIdx: 13, vdivIdx: 5, pan: 0 },   // 시간축·전압축 눈금과 창 위치
  step: 0, unlocked: 0, done: new Array(10).fill(false),
  hypo: null, checks: {},
  flags: { chargeSeen: false, disSeen: false, tauRatio: false, acSeen: false, fcSeen: false },
  quiz: { answers: {}, passed: false },
  records: [], conclusion: "",
  hover: null, time: 0,
};

function R() { return R_VALUES[state.rIdx]; }
function C() { return C_VALUES[state.cIdx]; }
function L() { return L_VALUES[state.lIdx]; }
function Vmax() { return state.srcType === "dc" ? state.V0 : state.Vm; }
/* 소자 구성 */
function hasL() { return ["RL", "LC", "RLC"].includes(state.mode2); }
function hasC() { return ["RC", "LC", "RLC"].includes(state.mode2); }
function rTotal() { return state.mode2 === "LC" ? R_INT : R(); }
/* CH2 측정 단자: C가 있으면 콘덴서 양단, 없으면(RL) 인덕터 양단 */
function termPos(id) {
  if ((id === "cPlus" || id === "cMinus") && !hasC()) {
    return id === "cPlus" ? { x: 522, y: 68 } : { x: 522, y: 116 };
  }
  return TERM[id];
}

/* ---------- 캡처 ---------- */
function invalidate() { if (state.srcType === "ac") refreshAC(); updateRCInfo(); }

/* 회로 배선 완료 여부 (전원→스위치→저항→콘덴서→전원 루프) */
function circuitWired() {
  return ["w1", "w2", "w3", "w4", "w5"].every(id => state.asm.done[id]);
}

function refreshAC() {
  if (state.srcType !== "ac" || state.switchPos === "open" || !circuitWired()) { state.cap = state.srcType === "ac" ? null : state.cap; return; }
  if (state.mode2 === "RC") state.cap = simulateAC({ Vm: state.Vm, f: state.fac, R: rTotal(), C: C(), cycles: 8 });
  else state.cap = simulateACstep({ Vm: state.Vm, f: state.fac, R: rTotal(), L: L(), C: C(), hasL: hasL(), hasC: hasC(), cycles: 8 });
  if (state.cap) {
    state.cap.ch2 = state.cap.ch2 || state.cap.vc;
    state.cap.hasL = hasL(); state.cap.hasC = hasC();
    autoFitScope(state.cap);
  }
  state.anim = { playing: false, idx: 0, t0: 0 };
}

function toggleSwitch(pos) {
  state.switchPos = pos;
  if (pos !== "open" && !circuitWired()) {
    state.cap = state.srcType === "ac" ? null : state.cap;
    setAsmMsg("⚠ 회로 배선이 완료되지 않았습니다 — 전원 → 스위치 → 저항 → 인덕터 → 콘덴서를 먼저 연결하세요", false);
    updateRCInfo();
    return;
  }
  if (state.srcType === "dc") {
    if (state.mode2 === "RC") {
      if (pos === "charge") state.cap = simulateDC({ V0: state.V0, R: R(), C: C(), v0: state.vcLast, charge: true });
      else if (pos === "discharge") state.cap = simulateDC({ V0: state.V0, R: R(), C: C(), v0: state.vcLast, charge: false });
      else state.cap = state.cap;
    } else {
      if (pos !== "open") {
        state.cap = simulateStep({ V0: state.V0, R: rTotal(), L: L(), C: C(), hasL: hasL(), hasC: hasC(), v0: state.vcLast, i0: state.iLast || 0, charge: pos === "charge" });
      } else state.cap = state.cap;
    }
  } else {
    if (pos === "charge") refreshAC(); else state.cap = null;
  }
  if (state.cap) {
    state.cap.ch2 = state.cap.ch2 || state.cap.vc;
    state.cap.hasL = hasL(); state.cap.hasC = hasC();
    autoFitScope(state.cap);          // 눈금 자동 맞춤 (이후 knob으로 수동 조절)
  }
  state.cursor = { a: null, b: null, clicks: 0 };
  if (state.cap) {
    state.anim = { playing: true, idx: 0, t0: performance.now ? performance.now() : Date.now() };
    state.vcLast = hasC() ? state.cap.vc[state.cap.vc.length - 1] : 0;
    state.iLast = state.cap.i[state.cap.i.length - 1];
  }
  checkAuto();
  updateRCInfo();
  renderStepContent();
}

function checkAuto() {
  if (state.cap && state.cap.tau != null) {
    if (state.srcType === "dc") {
      const m = measureTau(state.cap, state.cap.V0, state.switchPos === "charge");
      if (m != null && Math.abs(m / state.cap.tau - 1) < 0.05) state.tauRuns++;
    }
    if (state.srcType === "ac") {
      const key = (state.mode2 === "RLC" || state.mode2 === "LC") ? "i" : "ch2";
      state.freqAmps[state.fac] = { ch2: acAmp(state.cap, "ch2"), i: acAmp(state.cap, "i") };
      if (Object.keys(state.freqAmps).length >= 2) {
        const key2 = (state.mode2 === "RLC" || state.mode2 === "LC") ? "i" : "ch2";
        const vals = Object.values(state.freqAmps).map(o => o[key2]);
        const lo = Math.min(...vals), hi = Math.max(...vals);
        if (lo > 0 && hi > lo * 1.3) state.flags.fcSeen = true;   // 주파수에 따른 응답 변화 확인
      }
    }
  }
  state.flags.chargeSeen = state.flags.chargeSeen || (state.cap && state.srcType === "dc" && state.switchPos === "charge");
  state.flags.disSeen = state.flags.disSeen || (state.cap && state.srcType === "dc" && state.switchPos === "discharge");
  state.flags.acSeen = state.flags.acSeen || (state.cap && state.srcType === "ac");
  if (state.tauRuns >= 3) state.flags.tauRatio = true;
}

function infoText() {
  const lines = [];
  const T = tau(R(), C());
  const th = rlcTheory({ Vm: state.srcType === "ac" ? state.Vm : state.V0, f: state.srcType === "ac" ? state.fac : f0LC(), R: rTotal(), L: L(), C: C(), hasL: hasL(), hasC: hasC() });
  if (state.mode2 === "RC") {
    lines.push(`τ = RC = ${fmtTime(T)} · 5τ = ${fmtTime(5 * T)}`);
    lines.push(`반치주파수(−3 dB) fc = ${(th.f1 ? th.f1.toFixed(2) : "—")} Hz — 이 이상에서 |Vc| < 70.7%`);
  }
  if (state.mode2 === "RL") {
    lines.push(`τ = L/R = ${fmtTime(L() / rTotal())} · 5τ = ${fmtTime(5 * L() / rTotal())} · 역기전력 V_L(0) = V0`);
    lines.push(`반치주파수(−3 dB) fc = ${th.f1 ? th.f1.toFixed(2) : "—"} Hz — 이 이상에서 |V_L| > 70.7% (고역통과)`);
  }
  if (state.mode2 === "LC" || state.mode2 === "RLC") {
    const T0 = 2 * Math.PI * Math.sqrt(L() * C());
    const Rt = state.mode2 === "LC" ? R_INT : R();
    lines.push(`공진 f0 = 1/(2π√LC) = ${f0LC().toFixed(2)} Hz · 주기 T0 = ${fmtTime(T0)}`);
    lines.push(`Q팩터 = ω0L/R = ${(2 * Math.PI * f0LC() * L() / Rt).toFixed(2)}${state.mode2 === "LC" ? " (내부 저항 5 Ω 포함)" : ""}`);
    if (th.bw) lines.push(`반치폭 Δf = f0/Q = ${th.bw.toFixed(2)} Hz (반치주파수 f1 = ${th.f1.toFixed(2)}, f2 = ${th.f2.toFixed(2)} Hz)`);
  }
  if (state.srcType === "ac") {
    const thA = rlcTheory({ Vm: state.Vm, f: state.fac, R: rTotal(), L: L(), C: C(), hasL: hasL(), hasC: hasC() });
    lines.push(`AC |I| 진폭 = ${thA.Iamp.toFixed(3)} A · Z = ${thA.Z.toFixed(1)} Ω · 위상 ${(thA.phase * 180 / Math.PI).toFixed(0)}°${thA.f0 ? ` · f0 = ${fmtFac(thA.f0)}` : ""}`);
    if (hasC() && !hasL()) lines.push(`커트오프(반치주파수) fc = ${(1 / (2 * Math.PI * rTotal() * C())).toFixed(2)} Hz (저역통과)`);
    if (hasL() && !hasC()) lines.push(`코너(반치주파수) fc = ${(rTotal() / (2 * Math.PI * L())).toFixed(2)} Hz (고역통과)`);
  }
  if (state.cap && state.srcType === "dc" && state.mode2 === "RC") {
    const m = measureTau(state.cap, state.cap.V0, state.switchPos === "charge");
    lines.push(`측정 τ(자동) = ${m != null ? fmtTime(m) : "-"} · 이론 대비 ${(m / T * 100).toFixed(1)}%`);
  }
  if (state.cap && state.srcType === "dc" && state.mode2 === "RL") {
    const m = measureTauI(state.cap, state.V0 / rTotal());
    lines.push(`측정 τ(자동) = ${m != null ? fmtTime(m) : "-"} · 이론 대비 ${(m / (L() / rTotal()) * 100).toFixed(1)}%`);
  }
  if (state.cap && state.srcType === "dc" && (state.mode2 === "LC" || state.mode2 === "RLC")) {
    const p = measurePeriod(state.cap, "i");
    if (p) lines.push(`측정 주기(자동) = ${fmtTime(p)} · 이론 대비 ${(p / (2 * Math.PI * Math.sqrt(L() * C())) * 100).toFixed(1)}%`);
  }
  if (state.srcType === "dc" && state.cap && hasC()) lines.push(`충전량 Q = C·V0 = ${(C() * state.V0 * 1e6).toFixed(0)} µC`);
  return lines.join("\n");
}
function f0LC() { return 1 / (2 * Math.PI * Math.sqrt(L() * C())); }
function fmtI(ma) { return ma >= 1 ? ma.toFixed(2) + " mA" : (ma * 1e3).toFixed(1) + " µA"; }

function updateRCInfo() {
  const el = typeof document !== "undefined" && document.querySelector("#rc-out");
  if (el) el.innerHTML = infoText().replace(/\n/g, "<br>");
  const st = typeof document !== "undefined" && document.querySelector("#stat-out");
  if (st) {
    const vcNow = state.cap ? (hasC() ? state.cap.vc[state.cap.vc.length - 1] : 0) : state.vcLast;
    const im = state.cap ? Math.abs(state.cap.i[Math.min(state.anim.idx, state.cap.i.length - 1)]) * 1e3 : 0;
    const wired = circuitWired();
    const ch2txt = hasC() ? `Vc = ${vcNow.toFixed(2)} V (충전도 ${(vcNow / Vmax() * 100).toFixed(0)}%)` : `V_L = ${(state.cap ? state.cap.vl[Math.min(state.anim.idx, state.cap.vl.length - 1)] : 0).toFixed(2)} V (역기전력)`;
    st.innerHTML = `회로 배선: ${wired ? "<b style='color:#166534'>완료</b>" : "<b style='color:#b91c1c'>미완성</b>"} · 스위치: ${switchLabel()} · ${ch2txt} · 전류 ${fmtI(im)}`;
  }
}
function switchLabel() {
  if (state.srcType === "ac") return state.switchPos === "charge" ? "ON" : "OFF";
  return state.switchPos === "charge" ? "충전" : state.switchPos === "discharge" ? "방전" : "개방";
}

/* 진동수: 로그 균등 슬라이더 (fmin ~ fmax, 최대 100 MHz) */
const F_CAP = 100000000;
function facFromSlider(v) {
  const lo = Math.max(0.1, state.fmin), hi = Math.min(F_CAP, Math.max(lo * 10, state.fmax));
  return lo * Math.pow(hi / lo, v / 1000);
}
function sliderFromFac(f) {
  const lo = Math.max(0.1, state.fmin), hi = Math.min(F_CAP, Math.max(lo * 10, state.fmax));
  return 1000 * Math.log(Math.max(f, lo) / lo) / Math.log(hi / lo);
}
function fmtFac(f) {
  if (f >= 1e6) return (f / 1e6).toFixed(2) + " MHz";
  if (f >= 1000) return (f / 1000).toFixed(2) + " kHz";
  if (f >= 10) return f.toFixed(0) + " Hz";
  return f.toFixed(2) + " Hz";
}
function setFac(f) {
  state.fac = Math.max(state.fmin, Math.min(state.fmax, f));
  $("#f-slider").value = sliderFromFac(state.fac);
  $("#f-out").textContent = fmtFac(state.fac);
  invalidate();
}

/* ---------- 캔버스 (실험대 + 오실로스코프 + 주파수 응답 분리) ---------- */
function getCtx(c) { try { return c.getContext("2d"); } catch (e) { return null; } }
let ctx = null;
const canvas = typeof document !== "undefined" ? document.getElementById("bench") : null;
const scopeCanvas = typeof document !== "undefined" ? document.getElementById("scope") : null;
const bodeCanvas = typeof document !== "undefined" ? document.getElementById("bode") : null;
let bctx = null, sctx = null, boctx = null;
if (canvas) bctx = getCtx(canvas);
if (scopeCanvas) sctx = getCtx(scopeCanvas);
if (bodeCanvas) boctx = getCtx(bodeCanvas);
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

function draw() {
  if (!bctx) return;
  ctx = bctx;
  drawBoard();
  drawCircuit();
  drawBenchStubs();
  drawHUD();
  drawAsmMsg();
}

function drawBoard() {
  ctx.fillStyle = "#eef2f7"; ctx.fillRect(30, 22, CW - 60, CHB - 60);
  ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 4; ctx.strokeRect(30, 22, CW - 60, CHB - 60);
}

function drawCircuit() {
  // 전원 박스
  ctx.fillStyle = "#1e293b"; rrect(PS_BOX.x, PS_BOX.y, PS_BOX.w, PS_BOX.h, 10); ctx.fill();
  glowText("전원", PS_BOX.x + 12, PS_BOX.y + 20, { font: "bold 12px 'Malgun Gothic'", color: "#e2e8f0" });
  ctx.fillStyle = "#052e16"; rrect(PS_BOX.x + 10, PS_BOX.y + 28, 130, 46, 6); ctx.fill();
  ctx.fillStyle = "#4ade80"; ctx.font = "bold 13px 'Malgun Gothic'";
  ctx.fillText(state.srcType === "dc" ? `DC ${state.V0.toFixed(1)} V` : `AC ${state.Vm.toFixed(1)} V · ${state.fac} Hz`, PS_BOX.x + 16, PS_BOX.y + 56);
  // 저항 (지그재그) — 소자 기호
  ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(300, 92);
  for (let i = 0; i < 6; i++) ctx.lineTo(305 + i * 22, i % 2 ? 84 : 100);
  ctx.lineTo(430, 92); ctx.stroke();
  glowText(`R = ${fmtR(state.mode2 === "LC" ? R_INT : R())}`, 320, 74, { font: "bold 12px 'Malgun Gothic'", color: "#1e293b" });
  // 인덕터 (코일) — 소자 기호
  ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 3;
  for (let k = 0; k < 4; k++) {
    ctx.beginPath(); ctx.arc(477 + k * 30, 92, 15, Math.PI, 0, false); ctx.stroke();
  }
  glowText(`L = ${L_LABELS[state.lIdx]}`, 480, 66, { font: "bold 12px 'Malgun Gothic'", color: "#1e293b" });
  // 콘덴서 판
  ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(640, 78); ctx.lineTo(640, 108); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(652, 78); ctx.lineTo(652, 108); ctx.stroke();
  // 충전도 채움 (판 사이)
  const vMax = state.cap ? Math.max(Vmax(), 0.001) : Vmax();
  const vcNow = state.cap && hasC() ? state.cap.vc[Math.min(state.anim.idx, state.cap.vc.length - 1)] : (hasC() ? state.vcLast : 0);
  const frac = Math.min(1, Math.abs(vcNow) / vMax);
  ctx.fillStyle = "rgba(37,99,235,.45)";
  ctx.fillRect(641, 108 - frac * 29, 10, frac * 29);
  glowText(`C = ${C_LABELS[state.cIdx]}`, 624, 128, { font: "bold 12px 'Malgun Gothic'", color: "#1e293b" });
  glowText(`Vc = ${vcNow.toFixed(2)} V`, 624, 144, { font: "bold 11.5px 'Malgun Gothic'", color: "#1e40af" });
  // 점퍼 (선택하지 않은 소자 단락)
  drawJumpers();
  // 사용자가 연결한 전선 (조립 과제에서 완성)
  drawWires();
  // 단자 패드 + 라벨
  drawTermPads();
  // 스위치
  drawSwitch();
}

/* 선택하지 않은 소자는 점퍼로 단락 (전기적으로 무시됨) */
function drawJumpers() {
  const byp = [];
  if (state.mode2 === "RC") byp.push("L");
  if (state.mode2 === "RL") byp.push("C");
  if (state.mode2 === "LC") byp.push("R");
  ctx.strokeStyle = "#16a34a"; ctx.lineWidth = 3;
  byp.forEach(x => {
    if (x === "L") {
      ctx.beginPath(); ctx.moveTo(462, 76); ctx.quadraticCurveTo(522, 52, 592, 76); ctx.stroke();
      glowText("점퍼(단락)", 492, 52, { font: "bold 10px 'Malgun Gothic'", color: "#16a34a" });
    }
    if (x === "C") {
      ctx.beginPath(); ctx.moveTo(626, 76); ctx.quadraticCurveTo(598, 112, 626, 146); ctx.stroke();
      glowText("점퍼", 566, 116, { font: "bold 10px 'Malgun Gothic'", color: "#16a34a" });
    }
    if (x === "R") {
      ctx.beginPath(); ctx.moveTo(292, 76); ctx.quadraticCurveTo(365, 50, 438, 76); ctx.stroke();
      glowText("점퍼(단락)", 336, 52, { font: "bold 10px 'Malgun Gothic'", color: "#16a34a" });
    }
  });
}

/* 단자 패드 + 라벨 (CH2 측정 단자는 활성 소자 위로 이동) */
function drawTermPads() {
  const at = activeTask();
  const pads = [
    ["psPlus", TERM.psPlus.x, TERM.psPlus.y], ["psMinus", TERM.psMinus.x, TERM.psMinus.y],
    ["swT", TERM.swT.x, TERM.swT.y], ["rL", TERM.rL.x, TERM.rL.y], ["rR", TERM.rR.x, TERM.rR.y],
    ["cPlus", termPos("cPlus").x, termPos("cPlus").y], ["cMinus", termPos("cMinus").x, termPos("cMinus").y],
  ];
  pads.forEach(([id, px, py]) => {
    const active = at && at.hits && at.hits.includes(id);
    ctx.fillStyle = "#cbd5e1"; ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = state.asm.sel === id ? "#2563eb" : active ? "#f59e0b" : "#475569";
    ctx.lineWidth = state.asm.sel === id || active ? 3 : 1.5;
    if (active && state.asm.sel !== id) { ctx.beginPath(); ctx.arc(px, py, 12 + Math.sin(state.time * 5) * 2, 0, Math.PI * 2); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.stroke();
    glowText(TERM[id].label, px - 8, py - 11, { font: "bold 10px 'Malgun Gothic'", color: "#334155", align: "center" });
  });
}

/* 사용자 배선 전선 (처지는 곡선) + 통전 시 전류 흐름 점 */
function drawWires() {
  const flow = state.anim.playing && state.cap && circuitWired() && Math.abs(state.cap.i[Math.min(state.anim.idx, state.cap.i.length - 1)]) > 1e-7;
  state.asm.wires.forEach(w => {
    const a = termPos(w[0]), b = termPos(w[1]);
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 + 16;
    ctx.strokeStyle = "#475569"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(mx, my, b.x, b.y); ctx.stroke();
  });
  if (flow) {
    ctx.fillStyle = "#f59e0b";
    state.asm.wires.forEach((w, wi) => {
      const a = termPos(w[0]), b = termPos(w[1]);
      const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2 + 16;
      // 충전: w1~w4 순방향, w5 역방향 — 방전은 반대
      const forward = (wi < 4) === (state.switchPos === "charge");
      for (let k = 0; k < 4; k++) {
        let tt = (state.time * 0.55 + k / 4) % 1;
        if (!forward) tt = 1 - tt;
        const px = (1 - tt) * (1 - tt) * a.x + 2 * (1 - tt) * tt * cx + tt * tt * b.x;
        const py = (1 - tt) * (1 - tt) * a.y + 2 * (1 - tt) * tt * cy + tt * tt * b.y;
        ctx.beginPath(); ctx.arc(px, py, 3.5, 0, Math.PI * 2); ctx.fill();
      }
    });
  }
  if (!circuitWired()) {
    glowText("⚠ 회로 배선 미완성 — 전원 + → 스위치 → 저항 → 인덕터 → 콘덴서 − → 전원 − 순서로 연결하세요", 90, 210,
      { font: "bold 12px 'Malgun Gothic'", color: "#b91c1c" });
  }
}

function fmtR(v) { return v >= 1e6 ? (v / 1e6).toFixed(1) + " MΩ" : v >= 1e3 ? (v / 1e3).toFixed(1) + " kΩ" : v + " Ω"; }

function drawSwitch() {
  const b = SW_RECT;
  ctx.fillStyle = "#f1f5f9"; rrect(b.x, b.y, b.w, b.h, 8); ctx.fill();
  ctx.strokeStyle = "#475569"; ctx.lineWidth = 2; ctx.stroke();
  glowText("스위치", b.x + 14, b.y + 16, { font: "bold 11px 'Malgun Gothic'", color: "#334155" });
  const pos = state.switchPos;
  const yCharge = b.y + 26, yOpen = b.y + 38, yDis = b.y + 50;
  // 접점
  ctx.fillStyle = "#94a3b8";
  [yCharge, yOpen, yDis].forEach(yy => { ctx.beginPath(); ctx.arc(b.x + 14, yy, 3, 0, Math.PI * 2); ctx.fill(); });
  // 레버
  const ly = pos === "charge" ? yCharge : pos === "open" ? yOpen : yDis;
  ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(b.x + 14, ly); ctx.lineTo(b.x + 44, ly); ctx.stroke();
  glowText(`▶ ${switchLabel()}`, b.x + 16, ly + 4, { font: "bold 10px 'Malgun Gothic'", color: "#dc2626" });
}

/* 벤치: 연결된 프로브 플러그(전원·콘덴서 단자에 꽂힘)와 펄스 */
function drawBenchStubs() {
  const at2 = activeTask();
  Object.keys(PROBE_INFO).forEach(pid => {
    const info = PROBE_INFO[pid];
    const at = state.conn.pos[pid];
    if (!at) return;
    const p = TERM[at];
    ctx.strokeStyle = info.color; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y + 26); ctx.stroke();
    ctx.fillStyle = info.color; ctx.beginPath(); ctx.arc(p.x, p.y, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5; ctx.stroke();
    if (at2 && at2.hits && at2.hits.includes(pid)) {
      ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(p.x, p.y, 15 + Math.sin(state.time * 5) * 2, 0, Math.PI * 2); ctx.stroke();
    }
  });
  if (at2 && at2.hits) {
    at2.hits.forEach(id => {
      if (!TERM[id] || TERM[id].cv !== "bench") return;
      ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(TERM[id].x, TERM[id].y, 13 + Math.sin(state.time * 5) * 2, 0, Math.PI * 2); ctx.stroke();
    });
  }
}

/* ---------- 오실로스코프 (별도 캔버스) ---------- */
function drawScopeView() {
  if (!sctx) return;
  ctx = sctx;
  const { x, y, w, h } = SCOPE;
  ctx.fillStyle = "#eef2f7"; ctx.fillRect(30, 22, CW - 60, CHS - 60);
  ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 4; ctx.strokeRect(30, 22, CW - 60, CHS - 60);
  ctx.fillStyle = "#d7dbe0"; rrect(SCOPE_BODY.x, SCOPE_BODY.y, SCOPE_BODY.w, SCOPE_BODY.h, 12); ctx.fill();
  ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 2; ctx.stroke();
  glowText(`오실로스코프 — CH1 전원(vs, 노랑) · CH2 ${hasC() ? "콘덴서 전압(vc, 파랑)" : "인덕터 전압(vL, 파랑)"} · 전류(자막)`, SCOPE_BODY.x + 10, SCOPE_BODY.y + 16,
    { font: "bold 12px 'Malgun Gothic'", color: "#334155" });
  // BNC 단자 (화면 위쪽 가장자리)
  [["ch1In", "#dc2626"], ["ch1Com", "#111827"], ["ch2In", "#ea580c"], ["ch2Com", "#334155"]].forEach(([id, col]) => {
    const t = TERM[id];
    const at = activeTask();
    const active = at && at.hits && at.hits.includes(id);
    ctx.fillStyle = "#cbd5e1"; ctx.beginPath(); ctx.arc(t.x, t.y, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = state.asm.sel === id ? "#2563eb" : active ? "#f59e0b" : "#475569";
    ctx.lineWidth = state.asm.sel === id || active ? 3 : 1.5;
    if (active && state.asm.sel !== id) { ctx.beginPath(); ctx.arc(t.x, t.y, 13 + Math.sin(state.time * 5) * 2, 0, Math.PI * 2); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(t.x, t.y, 8, 0, Math.PI * 2); ctx.stroke();
    glowText(t.label, t.x + 12, t.y + 4, { font: "bold 10px 'Malgun Gothic'", color: col });
  });
  // 미연결 프로브 (휴지 위치 — 클릭 대상) / 연결 프로브 케이블 (BNC에서 아래로)
  Object.keys(PROBE_INFO).forEach(pid => {
    const info = PROBE_INFO[pid];
    const at = state.conn.pos[pid];
    const bnc = TERM[info.ch];
    if (at) {
      ctx.strokeStyle = info.color; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(bnc.x, bnc.y); ctx.lineTo(bnc.x, CHS - 12); ctx.stroke();
      glowText(`${info.name} → 연결됨`, bnc.x + 12, bnc.y + 22, { font: "bold 10.5px 'Malgun Gothic'", color: info.color });
    } else {
      const p = PROBE_REST[pid];
      ctx.fillStyle = info.color; ctx.beginPath(); ctx.arc(p.x, p.y, 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5; ctx.stroke();
      glowText(info.name, p.x + 10, p.y + 4, { font: "bold 11px 'Malgun Gothic'", color: info.color });
    }
  });
  const atP = activeTask();
  if (atP && atP.hits) {
    atP.hits.forEach(id => {
      if (TERM[id] && TERM[id].cv === "scope" && !state.conn.pos[Object.keys(PROBE_INFO).find(k => PROBE_INFO[k].ch === id)]) {
        ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(TERM[id].x, TERM[id].y, 13 + Math.sin(state.time * 5) * 2, 0, Math.PI * 2); ctx.stroke();
      }
      const pid = Object.keys(PROBE_INFO).find(k => PROBE_INFO[k].ch === id);
      if (pid && !state.conn.pos[pid]) {
        const p = PROBE_REST[pid];
        ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(p.x, p.y, 15 + Math.sin(state.time * 5) * 2, 0, Math.PI * 2); ctx.stroke();
      }
    });
  }
  // 화면 (창: pan ~ pan + 8×T/div, 세로 ±3×V/div)
  const tdiv = TDIVS[state.scope.tdivIdx], vdiv = VDIVS[state.scope.vdivIdx];
  const win = SCOPE_DIVS * tdiv;
  const pan = clampPan();
  ctx.fillStyle = "#03140c"; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "#1f7a4d"; ctx.lineWidth = 1;
  for (let i = 0; i <= SCOPE_DIVS; i++) { ctx.beginPath(); ctx.moveTo(x + i * w / SCOPE_DIVS, y); ctx.lineTo(x + i * w / SCOPE_DIVS, y + h); ctx.stroke(); }
  for (let j = 0; j <= SCOPE_DIVY; j++) { ctx.beginPath(); ctx.moveTo(x, y + j * h / SCOPE_DIVY); ctx.lineTo(x + w, y + j * h / SCOPE_DIVY); ctx.stroke(); }
  ctx.strokeStyle = "#3b9c6d"; ctx.lineWidth = 1.5; ctx.strokeRect(x, y, w, h);
  // 시간·전압 눈금 값
  for (let i = 0; i <= SCOPE_DIVS; i += 2) {
    glowText(fmtTime(pan + i * tdiv), x + i * w / SCOPE_DIVS - 12, y + h - 4, { font: "9px 'Malgun Gothic'", color: "#4ade80" });
  }
  glowText(`${vdiv} V/div`, x + 4, y + 12, { font: "9.5px 'Malgun Gothic'", color: "#4ade80" });
  glowText(`${fmtTime(tdiv)}/div`, x + w - 56, y + 12, { font: "9.5px 'Malgun Gothic'", color: "#4ade80" });

  const cap = state.cap;
  const playing = state.anim.playing;
  if (cap && state.switchPos !== "open") {
    const tEnd = cap.t[cap.t.length - 1];
    const lastIdx = playing ? state.anim.idx : cap.t.length - 1;
    const mapT = tt => x + ((tt - pan) / win) * w;
    const mapV = v => y + h / 2 - (v / vdiv) * (h / 2 - 6);
    const iMax = Math.max(...cap.i.map(Math.abs), 1e-12);
    const upTo = playing ? cap.t[lastIdx] : tEnd;
    const plot = (arr, color, lw) => {
      ctx.strokeStyle = color; ctx.lineWidth = lw;
      ctx.beginPath();
      let started = false;
      for (let k = 0; k <= lastIdx; k++) {
        if (cap.t[k] > upTo) break;
        if (cap.t[k] < pan - 1e-12 || cap.t[k] > pan + win + 1e-12) { if (started) { ctx.stroke(); ctx.beginPath(); started = false; } continue; }
        const px = mapT(cap.t[k]), py = Math.max(y, Math.min(y + h, mapV(arr[k])));
        started ? ctx.lineTo(px, py) : (ctx.moveTo(px, py), started = true);
      }
      if (started) ctx.stroke();
    };
    plot(cap.vs, "#fde047", 2);                       // CH1 전원
    plot(cap.ch2, "#22d3ee", 2.5);                    // CH2 콘덴서/인덕터
    // 전류 (자막, 자체 스케일)
    ctx.strokeStyle = "rgba(232,121,249,.85)"; ctx.lineWidth = 1.5;
    ctx.beginPath();
    let started2 = false;
    for (let k = 0; k <= lastIdx; k++) {
      if (cap.t[k] > upTo || cap.t[k] < pan || cap.t[k] > pan + win) { if (started2) { ctx.stroke(); ctx.beginPath(); started2 = false; } continue; }
      const px = mapT(cap.t[k]), py = y + h - 6 - (Math.abs(cap.i[k]) / iMax) * (h / 3);
      started2 ? ctx.lineTo(px, py) : (ctx.moveTo(px, py), started2 = true);
    }
    if (started2) ctx.stroke();
    // τ / T0 마커 (창 안에 있을 때만)
    if (state.srcType === "dc" && cap.tau && cap.tau >= pan && cap.tau <= pan + win) {
      const tx = mapT(cap.tau);
      ctx.setLineDash([4, 3]); ctx.strokeStyle = "rgba(239,68,68,.75)"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(tx, y); ctx.lineTo(tx, y + h); ctx.stroke();
      ctx.setLineDash([]);
      glowText(cap.tauKind === "T0" ? `T0 ≈ 2π√LC = ${fmtTime(cap.tau)}` : `τ = ${fmtTime(cap.tau)}`, tx + 5, y + 14, { font: "bold 11px 'Malgun Gothic'", color: "#ef4444" });
    }
    // 커서
    [["a", "#f472b6"], ["b", "#38bdf8"]].forEach(([c, col]) => {
      const tt = state.cursor[c];
      if (tt == null || tt < pan || tt > pan + win) return;
      const cx2 = mapT(tt);
      ctx.setLineDash([3, 3]); ctx.strokeStyle = col; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(cx2, y); ctx.lineTo(cx2, y + h); ctx.stroke();
      ctx.setLineDash([]);
      glowText(c.toUpperCase(), cx2 + 4, y + 12, { font: "bold 11px 'Malgun Gothic'", color: col });
    });
    if (state.cursor.a != null && state.cursor.b != null) {
      const dtC = Math.abs(state.cursor.b - state.cursor.a);
      const vcA = vcAt(cap, state.cursor.a), vcB = vcAt(cap, state.cursor.b);
      glowText(`커서 Δt = ${fmtTime(dtC)} · CH2(A) = ${vcA.toFixed(2)} V · CH2(B) = ${vcB.toFixed(2)} V${state.srcType === "dc" && cap.tau ? ` · Δt/τ = ${(dtC / cap.tau).toFixed(2)}` : ""}`,
        x, y + h + 18, { font: "bold 12px 'Malgun Gothic'", color: "#1e3a8a" });
    }
  } else if (!circuitWired()) {
    glowText("회로 배선이 필요합니다 — 위 실험대에서 전원 → 스위치 → 저항 → 콘덴서를 연결하세요",
      x + w / 2, y + h / 2, { font: "bold 14px 'Malgun Gothic'", color: "#fca5a5", align: "center" });
  } else {
    glowText("스위치를 충전/방전 위치로 놓으세요 (AC는 ON)", x + w / 2, y + h / 2,
      { font: "bold 14px 'Malgun Gothic'", color: "#4ade80", align: "center" });
  }
  glowText(`창: ${fmtTime(pan)} ~ ${fmtTime(pan + win)} (T/div ${fmtTime(tdiv)} · V/div ${vdiv} V)`, x, y + h + 22, { font: "11px 'Malgun Gothic'", color: "#475569" });
  // knob 버튼 (오른쪽 열)
  drawScopeKnobs();
}

/* 창 위치 고정 (캡처 범위 안) */
function clampPan() {
  const tdiv = TDIVS[state.scope.tdivIdx];
  const win = SCOPE_DIVS * tdiv;
  const tEnd = state.cap ? state.cap.t[state.cap.t.length - 1] : win;
  state.scope.pan = Math.max(0, Math.min(state.scope.pan, Math.max(0, tEnd - win)));
  return state.scope.pan;
}

/* 캡처에 맞춰 눈금 자동 설정 */
function autoFitScope(cap) {
  if (!cap) return;
  const tEnd = cap.t[cap.t.length - 1];
  const target = tEnd / SCOPE_DIVS;
  let ti = TDIVS.findIndex(v => v >= target);
  if (ti < 0) ti = TDIVS.length - 1;
  state.scope.tdivIdx = ti;
  let maxAbs = 0;
  cap.ch2.forEach(v => maxAbs = Math.max(maxAbs, Math.abs(v)));
  cap.vs.forEach(v => maxAbs = Math.max(maxAbs, Math.abs(v)));
  let vi = VDIVS.findIndex(v => 3 * v >= maxAbs * 1.05);
  if (vi < 0) vi = VDIVS.length - 1;
  state.scope.vdivIdx = vi;
  state.scope.pan = 0;
}

/* knob 버튼 */
const SCOPE_KNOBS = [
  { id: "tdiv", x: 710, y: 50, label: "T/div" },
  { id: "vdiv", x: 710, y: 92, label: "V/div" },
  { id: "pan", x: 710, y: 134, label: "창 이동" },
];
function drawScopeKnobs() {
  const tdiv = TDIVS[state.scope.tdivIdx], vdiv = VDIVS[state.scope.vdivIdx];
  SCOPE_KNOBS.forEach(k => {
    // ◀ 값 ▶
    ctx.fillStyle = "#f1f5f9"; rrect(k.x, k.y, 30, 34, 6); ctx.fill();
    ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1.5; ctx.stroke();
    glowText("◀", k.x + 9, k.y + 21, { font: "bold 12px 'Malgun Gothic'", color: "#334155" });
    ctx.fillStyle = "#e2e8f0"; rrect(k.x + 36, k.y, 138, 34, 6); ctx.fill();
    ctx.strokeStyle = "#64748b"; ctx.stroke();
    const val = k.id === "tdiv" ? fmtTime(tdiv) + "/div" : k.id === "vdiv" ? vdiv + " V/div" : "창 이동";
    glowText(`${k.label}: ${val}`, k.x + 44, k.y + 21, { font: "bold 11px 'Malgun Gothic'", color: "#1e3a8a" });
    ctx.fillStyle = "#f1f5f9"; rrect(k.x + 180, k.y, 30, 34, 6); ctx.fill();
    ctx.strokeStyle = "#64748b"; ctx.stroke();
    glowText("▶", k.x + 189, k.y + 21, { font: "bold 12px 'Malgun Gothic'", color: "#334155" });
  });
  // 창 처음으로 + 자동 맞춤
  ctx.fillStyle = "#e2e8f0"; rrect(710, 176, 210, 32, 6); ctx.fill();
  ctx.strokeStyle = "#64748b"; ctx.stroke();
  glowText("창 처음으로 (pan=0)", 730, 197, { font: "bold 11px 'Malgun Gothic'", color: "#1e3a8a" });
  ctx.fillStyle = "#e2e8f0"; rrect(710, 216, 210, 32, 6); ctx.fill();
  ctx.strokeStyle = "#64748b"; ctx.stroke();
  glowText("눈금 자동 맞춤", 736, 237, { font: "bold 11px 'Malgun Gothic'", color: "#1e3a8a" });
}

function scopeKnob(id, dir) {
  if (id === "tdiv") {
    state.scope.tdivIdx = Math.max(0, Math.min(TDIVS.length - 1, state.scope.tdivIdx + dir));
  } else if (id === "vdiv") {
    state.scope.vdivIdx = Math.max(0, Math.min(VDIVS.length - 1, state.scope.vdivIdx + dir));
  } else if (id === "pan") {
    const win = SCOPE_DIVS * TDIVS[state.scope.tdivIdx];
    state.scope.pan += dir * win / 4;
  } else if (id === "pan0") {
    state.scope.pan = 0;
  } else if (id === "autofit") {
    autoFitScope(state.cap);
  }
  clampPan();
}

function vcAt(cap, tt) {
  const arr = cap.ch2 || cap.vc;
  const f = (tt / cap.t[cap.t.length - 1]) * (arr.length - 1);
  const i = Math.min(arr.length - 1, Math.max(0, Math.round(f)));
  return arr[i];
}

/* ---------- 주파수 응답 그래프 (보데) — 진동수에 따른 진폭 ---------- */
const BODE = { x: 70, y: 60, w: 800, h: 190 };
function drawBode() {
  if (!boctx) return;
  ctx = boctx;
  ctx.fillStyle = "#eef2f7"; ctx.fillRect(30, 22, CW - 60, 300 - 44);
  ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 4; ctx.strokeRect(30, 22, CW - 60, 300 - 44);
  glowText("주파수 응답 — 진동수에 따른 진폭 (교류 전원일 때 갱신)", 44, 46, { font: "bold 13px 'Malgun Gothic'", color: "#1e3a8a" });

  if (state.srcType !== "ac") {
    glowText("교류(AC) 전원을 선택하면 진동수에 따른 |V_C|·|V_L|·|I| 응답 곡선이 표시됩니다", BODE.x + 140, BODE.y + BODE.h / 2,
      { font: "13px 'Malgun Gothic'", color: "#64748b" });
    return;
  }
  const hasLc = hasL(), hasCc = hasC();
  const fmin = Math.max(0.1, state.fmin);
  const T = tau(rTotal(), C()), T0lc = (hasLc && hasCc) ? 2 * Math.PI * Math.sqrt(L() * C()) : 0;
  const f0 = (hasLc && hasCc) ? 1 / (2 * Math.PI * Math.sqrt(L() * C()))
    : hasCc ? 1 / (2 * Math.PI * rTotal() * C())
    : hasLc ? rTotal() / (2 * Math.PI * L()) : 0;
  const fmax = Math.min(F_CAP, Math.max(state.fmax, f0 * 2));
  const lmin = Math.log10(fmin), lmax = Math.log10(fmax);
  const fx = f => BODE.x + (Math.log10(Math.max(f, fmin)) - lmin) / (lmax - lmin) * BODE.w;
  // y 스케일: 이론 곡선 최댓값 기준
  let yMax = Vmax() * 1.15;
  const N = 220;
  const curves = [];
  const sample = f => {
    const th = rlcTheory({ Vm: Vmax(), f, R: rTotal(), L: L(), C: C(), hasL: hasLc, hasC: hasCc });
    return { vc: hasCc ? th.VcAmp : 0, vl: hasLc ? th.VlAmp : 0, vr: th.VrAmp };
  };
  for (let k = 0; k <= N; k++) {
    const f = Math.pow(10, lmin + (k / N) * (lmax - lmin));
    const s = sample(f);
    curves.push([f, s]);
    yMax = Math.max(yMax, s.vc, s.vl, s.vr);
  }
  yMax *= 1.12;
  const fy = v => BODE.y + BODE.h - (v / yMax) * BODE.h;
  // 격자 (10진 데케이드 — 100 MHz까지)
  ctx.strokeStyle = "#dbe4ef"; ctx.lineWidth = 1;
  for (let d = 0; d <= 8; d++) {
    const f = Math.pow(10, d);
    if (f < fmin || f > fmax) continue;
    const px = fx(f);
    ctx.beginPath(); ctx.moveTo(px, BODE.y); ctx.lineTo(px, BODE.y + BODE.h); ctx.stroke();
    glowText(f >= 1e6 ? (f / 1e6) + "M" : f >= 1000 ? (f / 1000) + "k" : f + "", px - 12, BODE.y + BODE.h + 14, { font: "10px 'Malgun Gothic'", color: "#475569" });
  }
  for (let j = 0; j <= 4; j++) {
    const v = yMax * j / 4;
    ctx.beginPath(); ctx.moveTo(BODE.x, fy(v)); ctx.lineTo(BODE.x + BODE.w, fy(v)); ctx.stroke();
    glowText(v.toFixed(1) + " V", BODE.x - 44, fy(v) + 4, { font: "10px 'Malgun Gothic'", color: "#475569" });
  }
  ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 1.5; ctx.strokeRect(BODE.x, BODE.y, BODE.w, BODE.h);
  // 이론 곡선
  const plotCurve = (get, color, lw) => {
    ctx.strokeStyle = color; ctx.lineWidth = lw;
    ctx.beginPath();
    curves.forEach(([f, s], k) => {
      const px = fx(f), py = fy(get(s));
      k === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    });
    ctx.stroke();
  };
  if (hasCc) plotCurve(s => s.vc, "#22d3ee", 2.2);
  if (hasLc) plotCurve(s => s.vl, "#fbbf24", 2.2);
  plotCurve(s => s.vr, "#e879f9", 2.2);
  // 공진 마커 + Q팩터·반치폭 표시
  if (f0 && f0 >= fmin && f0 <= fmax) {
    ctx.setLineDash([5, 4]); ctx.strokeStyle = "rgba(239,68,68,.8)"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(fx(f0), BODE.y); ctx.lineTo(fx(f0), BODE.y + BODE.h); ctx.stroke();
    ctx.setLineDash([]);
    const thR = rlcTheory({ Vm: Vmax(), f: f0, R: rTotal(), L: L(), C: C(), hasL: hasLc, hasC: hasCc });
    glowText(`공진 f0 = ${fmtFac(f0)} · Q = ${thR.Q.toFixed(2)} · 반치폭 Δf = ${thR.bw ? fmtFac(thR.bw) : "—"}`,
      Math.min(fx(f0) + 6, BODE.x + BODE.w - 260), BODE.y + 14, { font: "bold 11px 'Malgun Gothic'", color: "#ef4444" });
    // 반치폭 시각화: −3 dB 레벨(1/√2) 수평선 + 반치주파수 f1·f2 수직선
    const half = Vmax() / Math.SQRT2;
    if (half < yMax) {
      ctx.setLineDash([4, 4]); ctx.strokeStyle = "rgba(251,191,36,.8)"; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(BODE.x, fy(half)); ctx.lineTo(BODE.x + BODE.w, fy(half)); ctx.stroke();
      ctx.setLineDash([]);
      glowText("−3 dB (1/√2)", BODE.x + BODE.w - 100, fy(half) - 4, { font: "10px 'Malgun Gothic'", color: "#b45309" });
      const thH = rlcTheory({ Vm: Vmax(), f: f0, R: rTotal(), L: L(), C: C(), hasL: hasLc, hasC: hasCc });
      if (thH.f1 && thH.f2 && thH.f1 >= fmin && thH.f2 <= fmax) {
        [["f1", thH.f1, "#fbbf24"], ["f2", thH.f2, "#fbbf24"]].forEach(([nm, fv]) => {
          ctx.setLineDash([3, 3]); ctx.strokeStyle = "rgba(251,191,36,.75)"; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(fx(fv), BODE.y); ctx.lineTo(fx(fv), BODE.y + BODE.h); ctx.stroke();
          ctx.setLineDash([]);
          glowText(nm, fx(fv) - 6, BODE.y + 14, { font: "bold 10.5px 'Malgun Gothic'", color: "#b45309", align: "center" });
        });
        // 반치폭 구간 강조 (f1~f2 사이 밑단)
        ctx.fillStyle = "rgba(251,191,36,.10)";
        ctx.fillRect(fx(thH.f1), BODE.y + BODE.h - 8, fx(thH.f2) - fx(thH.f1), 8);
        glowText(`반치폭 Δf = ${fmtFac(thH.f2 - thH.f1)}`, (fx(thH.f1) + fx(thH.f2)) / 2 - 46, BODE.y + BODE.h - 14,
          { font: "bold 10px 'Malgun Gothic'", color: "#92400e" });
      }
    }
  }
  // 현재 진동수 마커
  if (state.fac >= fmin && state.fac <= fmax) {
    ctx.setLineDash([2, 3]); ctx.strokeStyle = "rgba(37,99,235,.8)"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(fx(state.fac), BODE.y); ctx.lineTo(fx(state.fac), BODE.y + BODE.h); ctx.stroke();
    ctx.setLineDash([]);
    glowText(`현재 ${state.fac} Hz`, fx(state.fac) - 30, BODE.y - 6, { font: "bold 10.5px 'Malgun Gothic'", color: "#1d4ed8" });
  }
  // 측정 점 (주파수별 측정 진폭)
  Object.entries(state.freqAmps).forEach(([f, o]) => {
    const fv = +f;
    if (fv < fmin || fv > fmax) return;
    if (hasCc && o.ch2 != null) { ctx.fillStyle = "#22d3ee"; ctx.beginPath(); ctx.arc(fx(fv), fy(o.ch2), 6, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5; ctx.stroke(); }
    if (o.i != null) { ctx.fillStyle = "#e879f9"; ctx.beginPath(); ctx.arc(fx(fv), fy(o.i * rTotal()), 6, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = "#fff"; ctx.stroke(); }
  });
  // 범례
  let lx = BODE.x + 10;
  const legend = [];
  if (hasCc) legend.push(["|V_C|", "#22d3ee"]);
  if (hasLc) legend.push(["|V_L|", "#fbbf24"]);
  legend.push(["|I|·R (=V_R)", "#e879f9"]);
  legend.forEach(([t2, col]) => {
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(lx + 6, BODE.y + 14, 5, 0, Math.PI * 2); ctx.fill();
    glowText(t2, lx + 16, BODE.y + 18, { font: "bold 10.5px 'Malgun Gothic'", color: "#334155" });
    lx += 110;
  });
  glowText("● 측정점 (주파수별 기록)", BODE.x + BODE.w - 170, BODE.y + 18, { font: "bold 10.5px 'Malgun Gothic'", color: "#7c3aed" });
}

function drawHUD() {
  glowText(`단계 ${state.step + 1}/10 — ${STEPS[state.step].short} · 전원: ${state.srcType === "dc" ? "DC" : "AC"}`, 44, 56,
    { font: "bold 13px 'Malgun Gothic'", color: "#1e3a8a" });
}
function drawAsmMsg() {
  if (!state.asm.msg || Date.now() - state.asm.msgT > 2600) return;
  const a = Math.max(0, 1 - (Date.now() - state.asm.msgT - 1800) / 800);
  ctx.save(); ctx.globalAlpha = a;
  glowText(state.asm.msg, CW / 2, 604, { font: "bold 13.5px 'Malgun Gothic'", color: state.asm.ok ? "#166534" : "#991b1b", align: "center" });
  ctx.restore();
}

/* ---------- 루프 ---------- */
let lastT = 0;
function loop(t) {
  const dt = Math.min(0.06, (t - lastT) / 1000 || 0.016);
  lastT = t;
  state.time += dt;
  if (state.anim.playing && state.cap) {
    const elapsed = (performance.now ? performance.now() : Date.now()) - state.anim.t0;
    const tEnd = state.cap.t[state.cap.t.length - 1];
    // 재생 시간 압축: 전체를 2.5초에 재생
    state.anim.idx = Math.min(state.cap.t.length - 1, Math.floor((elapsed / 2500) * (state.cap.t.length - 1)));
    if (state.anim.idx >= state.cap.t.length - 1) { state.anim.playing = false; updateRCInfo(); }
  }
  ctx = bctx; draw();           // 실험대 (회로)
  ctx = sctx; drawScopeView();  // 오실로스코프 화면 (실험대 밖)
  ctx = boctx; drawBode();      // 주파수 응답 그래프 (교류)
  requestAnimationFrame(loop);
}

/* ---------- 조립 엔진 ---------- */
function markDone(i) {
  if (!state.done[i]) { state.done[i] = true; state.unlocked = Math.max(state.unlocked, Math.min(9, i + 1)); }
}

function activeTask() {
  const own = STEP_TASKS[state.step];
  if (own) { const id = own.find(t2 => !state.asm.done[t2]); if (id) return { id, ...TASKS[id] }; }
  for (const st of [1]) {
    const id = STEP_TASKS[st].find(t2 => !state.asm.done[t2]);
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
  if (TASKS[id] && TASKS[id].wire && WIRE_DEFS[id]) state.asm.wires.push(WIRE_DEFS[id].slice());
  setAsmMsg("✔ 연결 완료: " + TASKS[id].label, true);
  if (STEP_TASKS[1].every(t2 => state.asm.done[t2])) markDone(1);
  updateRCInfo();
  renderStepContent();
  renderChips();
}

function hitTerminal(px, py, sel, cv) {
  const order = ["probeR", "probeK", "probeR2", "probeK2"];
  const hits = {};
  order.forEach(pid => {
    const p = probeTipPos(pid);
    const onScope = !state.conn.pos[pid];
    hits[pid] = (onScope ? "scope" : "bench") === cv && Math.hypot(p.x - px, p.y - py) < 18;
  });
  let tHit = null;
  Object.keys(TERM).forEach(id => {
    if (TERM[id].cv !== cv) return;
    if (Math.hypot(TERM[id].x - px, TERM[id].y - py) < 18) tHit = id;
  });
  if (tHit && sel && order.includes(sel) && hits[sel]) return tHit;
  for (const pid of order) if (hits[pid]) return pid;
  return tHit;
}
function probeTipPos(probe) {
  const at = state.conn.pos[probe];
  return at ? TERM[at] : PROBE_REST[probe];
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
    if (pair.every(t2 => task.hits.includes(t2))) completeTask(task.id);
    else setAsmMsg(`지금 과제는 [ ${task.label} ] 입니다`, false);
  }
}

function cycleSwitch() {
  const order = state.srcType === "dc" ? ["charge", "open", "discharge"] : ["charge", "open"];
  const i = order.indexOf(state.switchPos);
  toggleSwitch(order[(i + 1) % order.length]);
  renderControls();
}

/* ============================================================
 * 실험 단계 (10)
 * ============================================================ */
const STEPS = [
  { short: "준비 — 가설·안전", title: "실험 준비: 가설 세우기와 안전 확인" },
  { short: "조립 — 배선·프로브", title: "조립 — 회로 배선(전원→스위치→R→L→C)과 프로브 연결" },
  { short: "DC RC 충전·τ", title: "DC RC 충전 파형과 시상수 τ = RC" },
  { short: "DC RC 방전", title: "DC RC 방전 파형 관찰" },
  { short: "τ = R·C 관계", title: "시상수는 R·C에 비례" },
  { short: "DC RL 전류·역기전력", title: "DC RL — 전류 상승, τ = L/R과 역기전력" },
  { short: "DC LC 감쇠 진동", title: "DC LC — 감쇠 진동과 주기 2π√(LC)" },
  { short: "AC RLC 공진", title: "교류 RLC — 주파수 응답과 공진 (RL·RC 비교)" },
  { short: "퀴즈", title: "확인 — RC·RL·RLC 퀴즈" },
  { short: "보고서", title: "정리 — 결론과 보고서" },
];

function condLabel() {
  const src = state.srcType === "dc" ? `DC ${state.V0.toFixed(1)}V` : `AC ${state.Vm.toFixed(1)}V·${state.fac}Hz`;
  const parts = { RC: `R=${fmtR(R())}·C=${C_LABELS[state.cIdx]}`, RL: `R=${fmtR(rTotal())}·L=${L_LABELS[state.lIdx]}`, LC: `L=${L_LABELS[state.lIdx]}·C=${C_LABELS[state.cIdx]}(내부 5Ω)`, RLC: `R=${fmtR(R())}·L=${L_LABELS[state.lIdx]}·C=${C_LABELS[state.cIdx]}` }[state.mode2];
  return `${state.mode2} · ${src} · ${parts} · 스위치 ${switchLabel()}`;
}

function addRecord() {
  let obs = "";
  if (state.mode2 === "RC") {
    const T = tau(R(), C());
    obs = `이론 τ ${fmtTime(T)}`;
    if (state.cap && state.srcType === "dc") {
      const m = measureTau(state.cap, state.cap.V0, state.switchPos === "charge");
      if (m != null) obs += `, 자동 측정 τ ${fmtTime(m)} (${(m / T * 100).toFixed(0)}%)`;
      obs += `, Q = ${(C() * state.V0 * 1e6).toFixed(0)} µC`;
    }
  } else if (state.mode2 === "RL") {
    const T = L() / rTotal();
    obs = `이론 τ ${fmtTime(T)}`;
    if (state.cap && state.srcType === "dc") {
      const m = measureTauI(state.cap, state.V0 / rTotal());
      if (m != null) obs += `, 자동 측정 τ ${fmtTime(m)} (${(m / T * 100).toFixed(0)}%)`;
      obs += `, 역기전력 스파이크 ${Math.abs(state.cap.vl[0]).toFixed(1)} V`;
    }
  } else {
    const th = rlcTheory({ Vm: state.Vm, f: state.fac, R: rTotal(), L: L(), C: C(), hasL: hasL(), hasC: hasC() });
    obs = `I 진폭 ${state.cap ? acAmp(state.cap, "i").toFixed(3) : "-"} A (이론 ${th.Iamp.toFixed(3)} A)`;
    if (th.f0) obs += `, f0 ${th.f0.toFixed(1)} Hz · Q ${th.Q.toFixed(1)}`;
    const p = state.cap ? measurePeriod(state.cap, "i") : null;
    if (p && state.srcType === "dc") obs += `, 측정 주기 ${fmtTime(p)}`;
  }
  state.records.push({ n: state.records.length + 1, step: state.step + 1, cond: condLabel(), obs });
  markDone(state.step);
  renderStepContent();
  renderChips();
}

const $ = s2 => document.querySelector(s2);

function stepReady(body) {
  body.innerHTML = `
    <h2>${STEPS[0].title}</h2>
    <p class="step-goal">실험 목표: RC 회로의 충전·방전 파형을 관찰하고 시상수 τ = RC를 측정하며, 교류에서는 주파수에 따른 응답(저역통과 필터)을 확인합니다.</p>
    <div class="hypo" id="hypo">
      <label data-v="exp" class="${state.hypo === "exp" ? "on" : ""}"><input type="radio" name="hypo" value="exp" ${state.hypo === "exp" ? "checked" : ""}> 충전 전압은 처음에 빠르게 오르고 점점 완만해지는 곡선일 것이다</label>
      <label data-v="lin" class="${state.hypo === "lin" ? "on" : ""}"><input type="radio" name="hypo" value="lin" ${state.hypo === "lin" ? "checked" : ""}> 전압은 일정한 속도로 직선적으로 오를 것이다</label>
    </div>
    <p class="hint"><b>안전 체크리스트</b> — 모두 확인해야 다음 단계로 갈 수 있습니다.</p>
    <div id="safety-list">${SAFETY_ITEMS.map((s2, i) =>
      `<label class="check ${state.checks[i] ? "ok" : ""}"><input type="checkbox" data-i="${i}" ${state.checks[i] ? "checked" : ""}><span>${s2}</span></label>`).join("")}</div>
    <div class="safety-note">📖 근거: 교육부·한국과학창의재단 「과학실험 안전 매뉴얼」 — 전기·화학약품 취급 절차 중 전기 항목</div>`;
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
    const t2 = TASKS[id], ok = state.asm.done[id], act = cur && cur.id === id;
    return `<label class="check ${ok ? "ok" : ""}"><span>${ok ? "✔" : act ? "❍" : "☐"}</span><span>${t2.label}</span></label>`;
  }).join("");
  return `<div id="tasks">${rows}</div>
    <p class="hint">실험대에서 <b>단자를 클릭</b>해 연결합니다: 한쪽(프로브 끝)을 클릭하면 깜빡이는 상대 단자를 다시 클릭하세요.${cur ? ` 지금 과제: <b>${cur.label}</b>` : " ✔ 조립 완료!"}</p>`;
}

function observeStep(body, idx, html, flagsHtml) {
  body.innerHTML = `
    <h2>${STEPS[idx].title}</h2>
    <p class="step-goal">${html}</p>
    ${flagsHtml || ""}
    <div class="obs"><b>관찰 포인트</b><ul class="mini"><li>충전: 처음 급상승 → τ 후 63.2% → 5τ 후 거의 완료</li><li>화면 클릭으로 <b>커서 A·B</b>를 놓아 Δt를 읽고 τ를 검증</li><li>전류(자막)는 처음 최대 → 0으로 감소</li></ul></div>
    <button class="btn" id="record-btn">📋 기록하기 (현재 조건)</button>`;
  body.querySelector("#record-btn").addEventListener("click", addRecord);
}

function stepContent(body) {
  if (state.step === 0) return stepReady(body);
  if (state.step === 1) {
    body.innerHTML = `
      <h2>${STEPS[1].title}</h2>
      <p class="step-goal"><b>먼저 회로 배선</b>: 전원 + → 스위치 S → 저항 → 콘덴서 + , 콘덴서 − → 전원 − 순서로 전선 4개를 연결하세요. 배선이 완료되어야 스위치를 눌렀을 때 전류가 흐릅니다.</p>
      ${taskChecklist(body, 1)}
      <p class="step-goal" style="margin-top:10px">다음은 <b>오실로스코프 프로브</b>: CH1은 <b>전원 전압</b>, CH2는 <b>콘덴서 전압</b>을 측정합니다. 빨강은 신호(+), 검정은 기준(−)입니다.</p>`;
    return;
  }
  if (state.step === 2) {
    observeStep(body, 2,
      `전원을 <b>직류(DC)</b>로 두고 스위치를 <b>충전</b> 위치에 놓으세요(패널 버튼 또는 실험대 스위치 클릭). 파형 위 빨간 점선이 <b>τ = RC</b>이고, 그 지점 전압이 <b>63.2%</b>입니다. 화면을 클릭해 커서 A·B로 직접 측정도 해보세요. 오실로스코프 오른쪽의 <b>T/div·V/div knob</b>으로 시간·전압 눈금을 확대/축소할 수 있습니다.`,
      `<p class="hint">진행: 충전 파형 ${state.flags.chargeSeen ? "✔" : "☐"} · 측정 가능 ${state.cap ? "✔" : "☐"}</p>`);
    return;
  }
  if (state.step === 3) {
    observeStep(body, 3,
      `스위치를 <b>방전</b>으로 바꾸세요. 콘덴서 전압이 <b>V0·e^(−t/τ)</b>로 감소하고 τ 후 <b>36.8%</b>가 남습니다. 전류(자막)는 반대 방향으로 흐릅니다.`,
      `<p class="hint">진행: 방전 파형 ${state.flags.disSeen ? "✔" : "☐"}</p>`);
    return;
  }
  if (state.step === 4) {
    observeStep(body, 4,
      `R 또는 C 값을 바꾸어 <b>3회 이상</b> 충전·측정하세요. 자동 측정 τ가 항상 <b>R·C와 일치</b>하면 τ ∝ RC를 확인한 것입니다. (오른쪽 패널의 τ 표시를 보세요)`,
      `<p class="hint">진행: τ 검증 실행 ${state.tauRuns}/3 이상 ${state.flags.tauRatio ? "· ✔ τ = RC 확인" : ""}</p>`);
    return;
  }
  if (state.step === 5) {
    observeStep(body, 5,
      `소자 구성이 <b>RL</b>로 바뀌었습니다. 스위치를 <b>충전</b>에 두면 전류가 <b>I = (V0/R)(1−e^(−t/τ))</b>로 서서히 증가하고 <b>τ = L/R</b> 후 63.2%에 도달합니다. 파랑 파형은 <b>인덕터 역기전력 V_L</b> — 처음 V0에서 0으로 감쇠합니다. <b>방전</b>으로 바꾸면 역기전력 스파이크(−V0)가 나타납니다.`,
      `<p class="hint">진행: RL 충전 파형 ${state.cap && state.mode2 === "RL" ? "✔" : "☐"} · 방전(역기전력) ${state.flags.disSeen ? "✔" : "☐"} · 자동 τ 측정은 오른쪽 패널</p>`);
    return;
  }
  if (state.step === 6) {
    observeStep(body, 6,
      `소자 구성이 <b>LC</b>(내부 저항 5 Ω 포함)입니다. 스위치를 <b>충전/방전</b>으로 바꿀 때마다 콘덴서와 인덕터 사이에서 <b>에너지가 오가는 감쇠 진동</b>이 나타납니다. 커서로 <b>주기 T0 ≈ 2π√(LC)</b>를 측정해 보세요.`,
      `<p class="hint">진행: 진동 파형 ${state.cap && state.mode2 === "LC" ? "✔" : "☐"} · 커서로 주기 측정 (오른쪽 패널에 자동 측정 주기 표시)</p>`);
    return;
  }
  if (state.step === 7) {
    observeStep(body, 7,
      `소자 구성 <b>RLC</b> + <b>교류(AC)</b>입니다. 주파수를 바꾸어 2회 이상 측정하세요. <b>공진 주파수 f0 = 1/(2π√LC)</b>에서 전류 진폭이 <b>최대(Vm/R)</b>가 되고, 공진 아래는 용성·위는 유도성으로 위상이 바뀝니다. RC(저역통과)·RL(고역통과)로 구성을 바꿔 비교해 보세요. 맨 아래 <b>주파수 응답 화면</b>에 곡선과 측정점(●)이 쌓입니다.`,
      `<p class="hint">진행: 주파수 2종 이상 측정 · 응답 변화 ${state.flags.fcSeen ? "✔" : "☐"} · AC 파형 ${state.flags.acSeen ? "✔" : "☐"}</p>`);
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
      <textarea id="conclusion" rows="3" placeholder="예: 충·방전 파형이 지수函数이었고 측정 τ가 RC와 일치했다. 교류에서는 주파수가 높을수록 콘덴서 전압이 감쇠했다.">${state.conclusion}</textarea></label>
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
  el.innerHTML = `<b>보고서 요약 — RC·RL 충전/방전과 RLC 공진</b> [12물실03-08]<br>
    가설: ${state.hypo === "exp" ? "지수 함수 곡선" : state.hypo === "lin" ? "직선" : "(미작성)"}<br>
    기록 ${state.records.length}건 · 퀴즈 ${state.quiz.passed ? "통과" : "미통과"} · τ 검증 실행 ${state.tauRuns}회<br>
    소자 구성: ${state.mode2} · 배선 ${circuitWired() ? "완료" : "미완성"}<br>
    마지막 관찰: ${state.records.length ? state.records[state.records.length - 1].obs : "(기록 없음)"}<br>
    결론: ${state.conclusion ? state.conclusion : "(미작성)"}`;
}

/* ---------- UI 렌더 ---------- */
function renderChips() {
  const nav = $("#step-chips");
  nav.innerHTML = STEPS.map((s2, i) =>
    `<button class="step-chip ${state.done[i] ? "done" : ""} ${i === state.step ? "on" : ""}" data-i="${i}" ${i > state.unlocked ? "disabled" : ""}>${state.done[i] ? "✔ " : ""}${i + 1}. ${s2.short}</button>`).join("");
  nav.querySelectorAll(".step-chip").forEach(b => b.addEventListener("click", () => {
    const i = parseInt(b.dataset.i, 10);
    if (i <= state.unlocked) { state.step = i; renderStepContent(); renderChips(); }
  }));
}

function renderStepContent() {
  const body = $("#step-content");
  if (state.step === 8) quizQs = quizQs.length ? quizQs : QUIZ.map(shuffleQuiz);
  stepPrep();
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
}

function renderControls() {
  $("#src-type").value = state.srcType;
  $("#vdc-row").classList.toggle("hidden", state.srcType !== "dc");
  $("#vac-row").classList.toggle("hidden", state.srcType !== "ac");
  $("#fac-row").classList.toggle("hidden", state.srcType !== "ac");
  $("#frange-row").classList.toggle("hidden", state.srcType !== "ac");
  $("#fac-hint").classList.toggle("hidden", state.srcType !== "ac");
  $("#v0").value = state.V0; $("#v0-out").textContent = state.V0.toFixed(1) + " V";
  $("#vm").value = state.Vm; $("#vm-out").textContent = state.Vm.toFixed(1) + " V";
  $("#f-slider").value = sliderFromFac(state.fac);
  $("#f-out").textContent = fmtFac(state.fac);
  $("#f-min").value = state.fmin; $("#f-max").value = state.fmax;
  $("#rlc-mode").value = state.mode2;
  $("#r-slider").disabled = state.mode2 === "LC";
  $("#r-slider").value = state.rIdx;
  $("#r-out").textContent = fmtR(state.mode2 === "LC" ? R_INT : R());
  $("#l-select").value = String(L_VALUES[state.lIdx] * 1000);
  $("#c-select").value = String(C_VALUES[state.cIdx] * 1e6);
  $("#sw-btn").textContent = "스위치: " + switchLabel();
  $("#sw-btn").classList.toggle("on-state", state.switchPos === "charge");
}

/* 소자 구성 변경 — 점퍼 재배치, 캡처 초기화 */
function setMode2(m) {
  if (state.mode2 === m) return;
  state.mode2 = m;
  state.cap = null; state.vcLast = 0; state.iLast = 0;
  setAsmMsg(`소자 구성: ${m} ${m === "LC" ? "(내부 저항 5 Ω 포함)" : ""} — 스위치를 다시 누르세요`, true);
  invalidate();
  renderControls();
  renderStepContent();
}

/* ---------- 상호작용 ---------- */
function pointerPos(ev, cvEl, h) {
  const r = cvEl.getBoundingClientRect();
  const kx = r.width ? CW / r.width : 1, ky = r.height ? h / r.height : 1;
  return [(ev.clientX - r.left) * kx, (ev.clientY - r.top) * ky];
}
function initInteractions() {
  // 실험대: 스위치 + 전원·콘덴서 단자
  canvas.addEventListener("mousedown", ev => {
    const [px, py] = pointerPos(ev, canvas, CHB);
    if (px > SW_RECT.x && px < SW_RECT.x + SW_RECT.w && py > SW_RECT.y && py < SW_RECT.y + SW_RECT.h) { cycleSwitch(); return; }
    const t = hitTerminal(px, py, state.asm.sel, "bench");
    if (t) { assemblyClick(t); return; }
  });
  // 오실로스코프 화면: knob · BNC·휴지 프로브 + 커서
  scopeCanvas.addEventListener("mousedown", ev => {
    const [px, py] = pointerPos(ev, scopeCanvas, CHS);
    const kb = hitScopeKnob(px, py);
    if (kb) { scopeKnob(kb.id, kb.dir); setAsmMsg(`오실로스코프: T/div ${fmtTime(TDIVS[state.scope.tdivIdx])} · V/div ${VDIVS[state.scope.vdivIdx]} V`, true); return; }
    const t = hitTerminal(px, py, state.asm.sel, "scope");
    if (t) { assemblyClick(t); return; }
    if (px > SCOPE.x && px < SCOPE.x + SCOPE.w && py > SCOPE.y && py < SCOPE.y + SCOPE.h && state.cap) {
      const tdiv = TDIVS[state.scope.tdivIdx];
      const tt = state.scope.pan + ((px - SCOPE.x) / SCOPE.w) * SCOPE_DIVS * tdiv;
      const c = state.cursor;
      if (c.clicks === 0) { c.a = tt; c.clicks = 1; }
      else if (c.clicks === 1) { c.b = tt; c.clicks = 2; }
      else { c.a = tt; c.b = null; c.clicks = 1; }
      setAsmMsg(c.a != null && c.b != null ? `커서 Δt = ${fmtTime(Math.abs(c.b - c.a))}` : "커서 A 설정 — 두 번째 클릭으로 B를 놓으세요", true);
    }
  });
  scopeCanvas.addEventListener("mousemove", ev => {
    const [px, py] = pointerPos(ev, scopeCanvas, CHS);
    const tip = $("#tip");
    state.hover = null;
    const tdiv = TDIVS[state.scope.tdivIdx];
    if (state.cap && px > SCOPE.x && px < SCOPE.x + SCOPE.w && py > SCOPE.y && py < SCOPE.y + SCOPE.h) {
      const tt = state.scope.pan + ((px - SCOPE.x) / SCOPE.w) * SCOPE_DIVS * tdiv;
      state.hover = "scope";
      tip.innerHTML = `t = ${fmtTime(tt)} · CH2 = ${vcAt(state.cap, tt).toFixed(2)} V${state.srcType === "dc" && state.cap.tau ? ` · t/τ = ${(tt / state.cap.tau).toFixed(2)}` : ""}<br>클릭하면 커서가 놓입니다`;
      tip.style.left = (px + 14) + "px"; tip.style.top = (py + 14) + "px";
      tip.classList.remove("hidden");
    } else tip.classList.add("hidden");
  });
  canvas.addEventListener("mousemove", ev => {
    const [px, py] = pointerPos(ev, canvas, CHB);
    const tip = $("#tip");
    state.hover = null;
    if (px > SW_RECT.x && px < SW_RECT.x + SW_RECT.w && py > SW_RECT.y && py < SW_RECT.y + SW_RECT.h) {
      tip.innerHTML = "스위치 클릭: 충전 → 개방 → 방전 전환";
      tip.style.left = (px + 14) + "px"; tip.style.top = (py + 14) + "px";
      tip.classList.remove("hidden");
    } else tip.classList.add("hidden");
  });

  $("#sw-btn").addEventListener("click", cycleSwitch);
  $("#clear-cur").addEventListener("click", () => { state.cursor = { a: null, b: null, clicks: 0 }; });
  $("#src-type").addEventListener("change", ev => {
    state.srcType = ev.target.value;
    state.cap = null; state.freqAmps = {};
    if (state.srcType === "ac" && state.switchPos === "discharge") state.switchPos = "charge";
    invalidate(); renderControls(); renderStepContent();
  });
  $("#v0").addEventListener("input", ev => { state.V0 = parseFloat(ev.target.value); invalidate(); });
  $("#vm").addEventListener("input", ev => { state.Vm = parseFloat(ev.target.value); invalidate(); });
  $("#f-slider").addEventListener("input", ev => { state.fac = facFromSlider(parseFloat(ev.target.value)); $("#f-out").textContent = fmtFac(state.fac); invalidate(); });
  $("#f-min").addEventListener("change", ev => {
    let v = parseFloat(ev.target.value);
    if (isNaN(v) || v < 0.1) v = 0.1;
    state.fmin = Math.min(v, state.fmax / 10);
    state.fac = Math.max(state.fmin, Math.min(state.fmax, state.fac));
    state.freqAmps = {};   // 범위 변경 → 응답 곡선·측정점 재설정
    invalidate(); renderControls();
  });
  $("#f-max").addEventListener("change", ev => {
    let v = parseFloat(ev.target.value);
    if (isNaN(v)) v = F_CAP;
    state.fmax = Math.min(F_CAP, Math.max(v, state.fmin * 10));   // 최대 100 kHz
    state.fac = Math.max(state.fmin, Math.min(state.fmax, state.fac));
    state.freqAmps = {};
    invalidate(); renderControls();
  });
  $("#r-slider").addEventListener("input", ev => { state.rIdx = parseInt(ev.target.value, 10); state.freqAmps = {}; invalidate(); if (state.step === 4) renderStepContent(); });
  $("#c-select").addEventListener("change", ev => { state.cIdx = C_VALUES.findIndex(c => Math.round(c * 1e6) === parseInt(ev.target.value, 10)); state.freqAmps = {}; invalidate(); if (state.step === 4) renderStepContent(); });
  $("#l-select").addEventListener("change", ev => { state.lIdx = L_VALUES.findIndex(l => Math.round(l * 1000) === parseInt(ev.target.value, 10)); state.freqAmps = {}; invalidate(); });
  $("#rlc-mode").addEventListener("change", ev => { setMode2(ev.target.value); });
}

/* knob/커서 클릭 좌표 판정 (오실로스코프 캔버스) */
function hitScopeKnob(px, py) {
  for (const k of SCOPE_KNOBS) {
    if (py > k.y && py < k.y + 34) {
      if (px > k.x && px < k.x + 30) return { id: k.id, dir: -1 };
      if (px > k.x + 180 && px < k.x + 210) return { id: k.id, dir: 1 };
      if (k.id === "pan" && px > k.x + 36 && px < k.x + 174) return { id: "pan0", dir: 0 };
    }
  }
  if (py > 176 && py < 208 && px > 710 && px < 920) return { id: "pan0", dir: 0 };
  if (py > 216 && py < 248 && px > 710 && px < 920) return { id: "autofit", dir: 0 };
  return null;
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
  updateRCInfo();
  requestAnimationFrame(loop);
}

/* 단계 진입 시 소자 구성·전원 자동 설정 */
function stepPrep() {
  const want = { 2: "RC", 3: "RC", 4: "RC", 5: "RL", 6: "LC", 7: "RLC" }[state.step];
  if (want && state.mode2 !== want) {
    state.mode2 = want;
    state.cap = null; state.vcLast = 0; state.iLast = 0;
    setAsmMsg(`소자 구성: ${want}${want === "LC" ? " (내부 저항 5 Ω 포함)" : ""} — 스위치를 다시 누르세요`, true);
    invalidate();
  }
  const wantAC = state.step === 7;
  if (wantAC && state.srcType !== "ac") {
    state.srcType = "ac";
    state.cap = null;
    if (state.switchPos === "discharge") state.switchPos = "charge";
    invalidate();
  }
  if ((want && state.mode2 === want) || wantAC) renderControls();
}
if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { state, toggleSwitch, setFac, TERM, PROBE_REST, TASKS, STEP_TASKS, STEPS, activeTask, markDone, checkAuto, R, C, Vmax, cycleSwitch, assemblyClick, hitTerminal, vcAt, infoText, switchLabel, draw, drawScopeView, drawBode, scopeKnob };
}