/* ============================================================
 * 광학 실험실 — 메인 앱
 * [기하 광학 모드] 소자 배치 → 광선 추적 → 측정
 *   소자: 레이저·스크린·평면거울·오목/볼록거울(거울 방정식)·볼록/오목렌즈·
 *         조리개(광선 차단)·유리 블록(굴절률 조절) — f·n·ap 슬라이더
 *   단계(10): 준비 → 조립 → 반사 → 굴절 → 볼록렌즈 상 → 렌즈 방정식 →
 *             오목렌즈 허상 → 배율 → 퀴즈 → 보고서
 * [파동 모드] 이중슬릿 간섭 d·sinθ=mλ · 단일슬릿 회절 a·sinθ=mλ ·
 *   슬랩 광경로차 Δ=(n−1)t · 세기 최대/0 위치 표시
 * ============================================================ */

"use strict";

/* ---------- 좌표: 실험대 cm ↔ 화면 px ---------- */
const CW = 960, CH = 560;
const AXIS_Y = 270;                                   // 광축 (y=0)
const RAIL_Y = 470;                                   // 벤치 레일
const PX0 = 80, PXCM = 8;                             // 0 cm → x 80, 8 px/cm (0~100 cm)
const cmToPx = cm => PX0 + cm * PXCM;
const pxToCm = px => (px - PX0) / PXCM;
const axToPx = ycm => AXIS_Y - ycm * 8;               // y(cm) ↑ = 화면 위

const TRAY = [
  { type: "laser",    label: "🔴 레이저 광원", tip: "빛을 발산하는 광원 (처음 설치됨)" },
  { type: "screen",   label: "⬜ 스크린",      tip: "빛이 닿는 밝은 점을 보여주는 판" },
  { type: "mirror",   label: "🪞 평면거울",    tip: "입사각 = 반사각 — 각도 조절 가능" },
  { type: "cmirror",  label: "🌙 오목거울",    tip: "빛을 모으는 곡면거울 — 거울 방정식, f 조절" },
  { type: "vmirror",  label: "🛸 볼록거울",    tip: "빛을 퍼지게 하는 곡면거울 — 항상 허상" },
  { type: "lensC",    label: "🔵 볼록렌즈",    tip: "빛을 모음 — 초점거리 조절 가능" },
  { type: "lensD",    label: "⚪ 오목렌즈",    tip: "빛을 퍼지게 함 — 항상 허상" },
  { type: "iris",     label: "🕳️ 조리개",     tip: "가운데 구멍만 빛이 통과 — 크기 조절 가능" },
  { type: "block",    label: "🧊 유리 블록",   tip: "굴절 — 스넬 법칙, 굴절률 조절 가능" },
];
const EL_INFO = {
  laser:   { name: "레이저 광원",  move: true },
  screen:  { name: "스크린",       move: true },
  mirror:  { name: "평면거울",     move: true, angle: true },
  cmirror: { name: "오목거울",     move: true, f: true },
  vmirror: { name: "볼록거울",     move: true, f: true },
  lensC:   { name: "볼록렌즈",     move: true, f: true },
  lensD:   { name: "오목렌즈",     move: true, f: true },
  iris:    { name: "조리개",       move: true, ap: true },
  block:   { name: "유리 블록",    move: true, w: true, n: true },
};

const TASKS = {
  p1: { label: "스크린 배치", place: "screen" },
  p2: { label: "평면거울 배치", place: "mirror" },
  p3: { label: "볼록렌즈 배치", place: "lensC" },
};
const STEP_TASKS = { 1: ["p1", "p2", "p3"] };

const QUIZ = [
  { q: "평면거울에 빛이 30°로 입사하면 반사각은?", opts: ["30° — 입사각과 반사각은 같다", "60°", "15°", "90°"], a: 0, ex: "반사 법칙: 입사각 = 반사각 (법선 기준)." },
  { q: "빛이 공기에서 유리(n=1.5)로 들어갈 때 굴절각은 입사각보다?", opts: ["작다 — 법선 쪽으로 굽는다", "크다", "같다", "0이 된다"], a: 0, ex: "스넬 법칙: n이 클수록 굴절각이 작아져 법선 쪽으로 꺾입니다." },
  { q: "볼록렌즈에서 선명한 실상이 맺히는 조건은?", opts: ["물체가 초점거리보다 멀리 있을 때 (do > f)", "물체가 초점거리 안에 있을 때", "항상 허상만 맺힌다", "스크린이 없을 때"], a: 0, ex: "do > f면 실상, do < f면 허상 — 렌즈 방정식 1/f = 1/do + 1/di." },
  { q: "오목렌즈가 만드는 상은?", opts: ["항상 허상 — 곧게 펴진 작은 상", "항상 실상", "물체 위치에 따라 실상/허상", "상이 만들어지지 않는다"], a: 0, ex: "오목렌즈는 발산 — 연장선이 만나는 허상만 형성합니다." },
  { q: "오목거울 앞 do > f 위치의 물체가 만드는 상은?", opts: ["실상 — 거울 앞에 맺히고 m = −di/do", "항상 허상", "상이 없다", "항상 물체와 같은 크기"], a: 0, ex: "거울 방정식 1/f = 1/do + 1/di — 오목거울에서 do > f면 실상, do < f면 허상입니다." },
  { q: "조리개 구멍을 좁히면 상은 어떻게 될까?", opts: ["상의 위치·크기는 그대로, 도달 광선이 줄어 어두워진다", "상이 사라진다", "상이 커진다", "초점거리가 짧아진다"], a: 0, ex: "조리개는 광선 양만 조절 — 렌즈 방정식으로 결정되는 상의 위치·크기는 그대로입니다." },
  { q: "레이저 실험 시 가장 중요한 안전 수칙은?", opts: ["빛을 절대 눈을 향해 비추지 않는다", "손으로 빛을 잡는다", "거울에 빛을 반사해 논다", "어두운 곳에서 사용하지 않는다"], a: 0, ex: "레이저는 망막 손상 위험 — 눈·카메라를 향해 비추지 않습니다." },
];

const SAFETY_ITEMS = [
  "레이저 빛을 절대 눈을 향해 비추지 않는다 — 망막 손상 위험",
  "거울·렌즈로 반사한 빛도 눈이 아닌 스크린으로 향하게 한다",
  "광학 소자(렌즈·거울) 표면은 손으로 만지지 않고 잡는다(가장자리)",
  "유리 소자는 깨짐 위험 — 떨어뜨리지 않고 교체·보고",
];

/* ---------- 상태 ---------- */
const state = {
  els: [
    { id: "L1", type: "laser", x: 6, yOff: 2, mode: "point", angleDeg: 0 },
  ],
  nextId: 2,
  pending: null,          // 트레이에서 선택한 배치 대기 소자
  sel: null,              // 선택된 소자 id
  drag: null,
  asm: { done: {}, sel: null, msg: "", msgT: 0, ok: false },
  step: 0, unlocked: 0, done: new Array(10).fill(false),
  hypo: null, checks: {},
  flags: { reflSeen: false, snellSeen: false, realSeen: false, lensEqSeen: false, virtSeen: false, magSeen: false },
  quiz: { answers: {}, passed: false },
  records: [], conclusion: "",
  hover: null, time: 0,
  trace: null,
  wave: { mode: "geo", kind: "double", lambda: 550e-9, d: 100e-6, a: 20e-6, L: 1.5, slab: false, n: 1.5, t: 1.5e-6 },
};

/* ---------- 소자 조작 ---------- */
function place(type, cm) {
  const el = { id: "E" + state.nextId++, type, x: Math.max(3, Math.min(97, cm)) };
  if (type === "mirror") el.angleDeg = 45;
  if (type === "cmirror") el.f = 20;
  if (type === "vmirror") el.f = -20;
  if (type === "lensC") el.f = 15;
  if (type === "lensD") el.f = -15;
  if (type === "iris") el.ap = 6;
  if (type === "block") { el.w = 6; el.n = 1.5; }
  if (type === "laser") { el.yOff = 2; el.mode = "point"; el.angleDeg = 0; }
  state.els.push(el);
  state.sel = el.id;
  updateSel();
  checkAuto();
}

function removeEl(id) {
  state.els = state.els.filter(e => e.id !== id);
  if (state.sel === id) state.sel = null;
  updateSel();
}

function getEl(id) { return state.els.find(e => e.id === id); }
function elsByType(t) { return state.els.filter(e => e.type === t); }
function laserEl() { return state.els.find(e => e.type === "laser"); }

/* ---------- 측정 텍스트 ---------- */
const OPT_TYPES = ["lensC", "lensD", "cmirror", "vmirror"];
function measureText() {
  const sel = state.sel ? getEl(state.sel) : null;
  const lines = [];
  const las = laserEl();
  if (state.trace) {
    if (state.trace.mirrorHits.length) {
      const h = state.trace.mirrorHits[0];
      lines.push(`🪞 반사: 입사각 ${h.thetaI.toFixed(1)}° = 반사각 ${h.thetaR.toFixed(1)}° (법선 기준)`);
    }
    if (state.trace.refrHits.length) {
      const h = state.trace.refrHits[0];
      const nM = Math.sin(h.thetaI * Math.PI / 180) / Math.sin(h.thetaT * Math.PI / 180);
      lines.push(`🧊 굴절: 입사각 ${h.thetaI.toFixed(1)}° → 굴절각 ${h.thetaT.toFixed(1)}° · 역산 n = ${nM.toFixed(2)}${sel && sel.type === "block" ? ` (설정 n = ${sel.n})` : ""}`);
    }
    if (state.trace.iris && state.trace.iris.pass + state.trace.iris.block > 0) {
      lines.push(`🕳️ 조리개: 통과 ${state.trace.iris.pass}개 · 차단 ${state.trace.iris.block}개 — 차단된 광선은 상에 기여하지 않음`);
    }
    if (state.trace.image) {
      const im = state.trace.image;
      const lx = im.lensX, lasX = las ? las.x : 0;
      const do_ = lx - lasX;
      const isM = im.kind === "mirror";
      const dName = isM ? "거울" : "렌즈";
      lines.push(im.virtual
        ? `${isM ? "🛸" : "⚪"} 허상: ${dName} 뒤 ${Math.abs(im.x - lx).toFixed(1)} cm (점선 연장선 교차) — 스크린에 안 잡힘`
        : `${isM ? "🌙" : "🔵"} 실상: ${dName}에서 ${Math.abs(im.x - lx).toFixed(1)} cm 앞 — 이 위치에 스크린을 놓으면 선명한 점`);
      if (do_ > 0) {
        const opt = sel && OPT_TYPES.includes(sel.type) ? sel
          : elsByType("lensC")[0] || elsByType("lensD")[0] || elsByType("cmirror")[0] || elsByType("vmirror")[0];
        const optIsM = opt && (opt.type === "cmirror" || opt.type === "vmirror");
        if (opt && optIsM === isM) {
          const f = opt.f;
          lines.push(`물체 위치 do = ${do_.toFixed(1)} cm (${lasX.toFixed(0)} cm → ${lx.toFixed(0)} cm)`);
          if (optIsM) {
            const th = mirrorImage(do_, f);
            lines.push(`거울 방정식: 1/f = 1/do + 1/di — do = ${do_.toFixed(1)} cm, f = ${f} cm → di = ${isFinite(th.di) ? th.di.toFixed(1) : "∞"} cm ${th.virtual ? "(허상 — 거울 뒤)" : "(실상 — 거울 앞)"} · m = −di/do = ${isFinite(th.m) ? th.m.toFixed(2) : "∞"}`);
          } else {
            const th = lensImage(do_, f);
            lines.push(`렌즈 방정식: 1/f = 1/do + 1/di — do = ${do_.toFixed(1)} cm, f = ${f} cm → di = ${isFinite(th.di) ? th.di.toFixed(1) : "∞"} cm · 배율 m = −di/do = ${isFinite(th.m) ? th.m.toFixed(2) : "∞"}`);
          }
          if (!im.virtual) {
            const diM = Math.abs(im.x - lx);
            const thDi = (optIsM ? mirrorImage(do_, f) : lensImage(do_, f)).di;
            if (isFinite(thDi)) lines.push(`실측 di = ${diM.toFixed(1)} cm · 이론 대비 ${(diM / thDi * 100).toFixed(0)}%`);
          }
        }
      }
    }
    if (state.trace.spots.length) {
      const ys = state.trace.spots.map(s2 => s2[1]);
      const spread = Math.max(...ys) - Math.min(...ys);
      lines.push(`⬜ 스크린 점 ${state.trace.spots.length}개 · 밝기 분산 ${spread.toFixed(2)} cm ${spread < 0.3 ? "— 선명한 상! ✔" : ""}`);
    }
  } else lines.push("소자를 배치하면 빛의 경로가 표시됩니다.");
  if (sel) {
    const e = sel;
    lines.push(`선택: ${EL_INFO[e.type].name} @ ${e.x.toFixed(1)} cm`);
  }
  return lines.join("\n");
}

function updateMeas() {
  const el = document.querySelector("#meas-out");
  if (el) el.innerHTML = (state.wave.mode === "wave" ? waveMeasureText() : measureText()).replace(/\n/g, "<br>");
  const wi = document.querySelector("#wave-info");
  if (wi) {
    if (state.wave.mode === "wave") { wi.innerHTML = waveInfoHtml(); wi.classList.remove("hidden"); }
    else wi.classList.add("hidden");
  }
}

function updateSel() {
  const out = document.querySelector("#sel-out");
  const props = document.querySelector("#sel-props");
  const delRow = document.querySelector("#del-row");
  const sel = state.sel ? getEl(state.sel) : null;
  if (!sel) { out.textContent = "소자를 선택하세요."; props.innerHTML = ""; delRow.classList.add("hidden"); return; }
  const info = EL_INFO[sel.type];
  out.textContent = `${info.name} @ ${sel.x.toFixed(1)} cm`;
  let html = "";
  if (info.angle) html += `<div class="sup-row"><span>거울 각도</span><input type="range" id="p-angle" min="10" max="80" step="1" value="${sel.angleDeg}"><b id="p-angle-out">${sel.angleDeg}°</b></div>`;
  if (info.f) {
    const fMin = sel.f > 0 || sel.type === "lensC" || sel.type === "cmirror" ? 5 : -40;
    const fMax = fMin === 5 ? 40 : -5;
    html += `<div class="sup-row"><span>초점거리 f</span><input type="range" id="p-f" min="${fMin}" max="${fMax}" step="1" value="${sel.f}"><b id="p-f-out">${sel.f} cm</b></div>`;
  }
  if (info.ap) html += `<div class="sup-row"><span>구멍 반지름</span><input type="range" id="p-ap" min="1" max="12" step="0.5" value="${sel.ap}"><b id="p-ap-out">${sel.ap} cm</b></div>`;
  if (info.w) html += `<div class="sup-row"><span>두께</span><input type="range" id="p-w" min="2" max="12" step="1" value="${sel.w}"><b id="p-w-out">${sel.w} cm</b></div>`;
  if (info.n) html += `<div class="sup-row"><span>굴절률 n</span><input type="range" id="p-n" min="1.1" max="2.5" step="0.05" value="${sel.n}"><b id="p-n-out">${sel.n}</b></div>`;
  if (sel.type === "laser") html += `<div class="sup-row"><span>점 높이</span><input type="range" id="p-yoff" min="0" max="6" step="0.5" value="${sel.yOff}"><b id="p-yoff-out">${sel.yOff} cm</b></div>
  <div class="sup-row"><span>빔 모드</span><select id="p-mode"><option value="point" ${sel.mode === "point" ? "selected" : ""}>점광원 (부채꼴)</option><option value="parallel" ${sel.mode === "parallel" ? "selected" : ""}>평행빔 3줄</option></select></div>`;
  props.innerHTML = html;
  delRow.classList.toggle("hidden", sel.type === "laser");
  if (info.angle) { $("#p-angle").addEventListener("input", ev => { sel.angleDeg = parseFloat(ev.target.value); $("#p-angle-out").textContent = sel.angleDeg + "°"; }); }
  if (info.f) { $("#p-f").addEventListener("input", ev => { sel.f = parseFloat(ev.target.value); $("#p-f-out").textContent = sel.f + " cm"; }); }
  if (info.ap) { $("#p-ap").addEventListener("input", ev => { sel.ap = parseFloat(ev.target.value); $("#p-ap-out").textContent = sel.ap + " cm"; }); }
  if (info.w) { $("#p-w").addEventListener("input", ev => { sel.w = parseFloat(ev.target.value); $("#p-w-out").textContent = sel.w + " cm"; }); }
  if (info.n) { $("#p-n").addEventListener("input", ev => { sel.n = parseFloat(ev.target.value); $("#p-n-out").textContent = sel.n; }); }
  if (sel.type === "laser") {
    $("#p-yoff").addEventListener("input", ev => { sel.yOff = parseFloat(ev.target.value); $("#p-yoff-out").textContent = sel.yOff + " cm"; });
    $("#p-mode").addEventListener("change", ev => { sel.mode = ev.target.value; });
  }
  $("#del-btn").onclick = () => removeEl(sel.id);
}
const $ = s2 => document.querySelector(s2);

/* ---------- 렌더 ---------- */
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

function draw() {
  if (!ctx) return;
  if (state.wave.mode === "wave") { drawWaveScene(); return; }
  drawBoard();
  drawRail();
  drawRays();
  drawElements();
  drawHitLabels();
  drawHUD();
  drawAsmMsg();
}

function drawBoard() {
  ctx.fillStyle = "#f5f2ea"; ctx.fillRect(30, 22, CW - 60, CH - 60);
  ctx.strokeStyle = "#b0a684"; ctx.lineWidth = 4; ctx.strokeRect(30, 22, CW - 60, CH - 60);
  // 광축
  ctx.setLineDash([8, 6]); ctx.strokeStyle = "rgba(100,116,139,.5)"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(40, AXIS_Y); ctx.lineTo(CW - 40, AXIS_Y); ctx.stroke();
  ctx.setLineDash([]);
  glowText("광축 (빛 기준선)", CW - 190, AXIS_Y - 8, { font: "11px 'Malgun Gothic'", color: "#64748b" });
}

function drawRail() {
  // 벤치 레일 + cm 눈금
  ctx.fillStyle = "#3f3f46"; rrect(PX0 - 14, RAIL_Y, 8 * 100 + 28, 16, 4); ctx.fill();
  ctx.strokeStyle = "#71717a"; ctx.lineWidth = 1;
  for (let cm = 0; cm <= 100; cm += 5) {
    const px = cmToPx(cm);
    ctx.beginPath(); ctx.moveTo(px, RAIL_Y); ctx.lineTo(px, RAIL_Y + (cm % 10 === 0 ? 10 : 5)); ctx.stroke();
    if (cm % 20 === 0) glowText(cm + "", px - 6, RAIL_Y + 24, { font: "10px 'Malgun Gothic'", color: "#a1a1aa" });
  }
  glowText("단위: cm", PX0 + 700, RAIL_Y + 40, { font: "11px 'Malgun Gothic'", color: "#a1a1aa" });
}

function drawRays() {
  state.trace = traceOptics(state.els, {});
  state.trace.rays.forEach(r => {
    ctx.strokeStyle = r.dim ? "rgba(253,224,71,.25)" : "rgba(253,224,71,.95)";
    ctx.lineWidth = r.dim ? 1 : 2;
    if (r.dashed) { ctx.setLineDash([6, 5]); ctx.strokeStyle = "rgba(253,224,71,.5)"; }
    ctx.beginPath();
    r.pts.forEach((p, i) => {
      const px = cmToPx(p[0]), py = axToPx(p[1]);
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.setLineDash([]);
  });
  // 스크린 점 (밝은 빛)
  state.trace.spots.forEach(sp => {
    const px = cmToPx(sp[0]), py = axToPx(sp[1]);
    const g = ctx.createRadialGradient(px, py, 2, px, py, 14);
    g.addColorStop(0, "rgba(255,255,220,.95)");
    g.addColorStop(1, "rgba(255,255,180,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(px, py, 14, 0, Math.PI * 2); ctx.fill();
  });
  // 실상/허상 점 표시
  const im = state.trace.image;
  if (im) {
    const px = cmToPx(im.x), py = axToPx(im.y);
    ctx.fillStyle = im.virtual ? "rgba(148,163,184,.9)" : "rgba(253,224,71,.95)";
    ctx.beginPath(); ctx.arc(px, py, im.virtual ? 5 : 8, 0, Math.PI * 2); ctx.fill();
    glowText(im.virtual ? `허상 (${Math.abs(im.x - im.lensX).toFixed(1)} cm 뒤)` : `실상 (${Math.abs(im.x - im.lensX).toFixed(1)} cm 앞)`,
      px + 12, py - 10, { font: "bold 11.5px 'Malgun Gothic'", color: im.virtual ? "#475569" : "#a16207" });
  }
  // 물체·상 화살표 + do·di 눈금 (물체거리·상거리 표현)
  const im2 = state.trace.image, las = laserEl();
  if (im2 && las) {
    const optX = im2.lensX, yo = las.yOff || 0;
    const ox = cmToPx(las.x);
    if (yo > 0.01) {
      ctx.strokeStyle = "#16a34a"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(ox, axToPx(0)); ctx.lineTo(ox, axToPx(yo)); ctx.stroke();
      arrowHead([ox, axToPx(0)], [ox, axToPx(yo)], "#16a34a", 6);
      glowText(`물체 h=${yo.toFixed(1)}`, ox - 8, axToPx(yo) - 6, { font: "bold 10px 'Malgun Gothic'", color: "#15803d", align: "right" });
    }
    const ix = cmToPx(im2.x);
    if (im2.virtual) {
      ctx.setLineDash([4, 3]); ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(ix, axToPx(0)); ctx.lineTo(ix, axToPx(im2.y)); ctx.stroke();
      ctx.setLineDash([]);
      glowText(`허상 h=${Math.abs(im2.y).toFixed(1)}`, ix + 6, axToPx(im2.y) + (im2.y > 0 ? -6 : 14), { font: "bold 10px 'Malgun Gothic'", color: "#64748b" });
    } else {
      ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(ix, axToPx(0)); ctx.lineTo(ix, axToPx(im2.y)); ctx.stroke();
      arrowHead([ix, axToPx(0)], [ix, axToPx(im2.y)], "#f59e0b", 6);
      glowText(`상 h=${Math.abs(im2.y).toFixed(1)}`, ix + 6, axToPx(im2.y) + (im2.y > 0 ? -6 : 14), { font: "bold 10px 'Malgun Gothic'", color: "#b45309" });
    }
    axisBracket(las.x, optX, -13, `do = ${(optX - las.x).toFixed(1)} cm`, "#16a34a");
    axisBracket(optX, im2.x, -19, `di = ${Math.abs(im2.x - optX).toFixed(1)} cm${im2.virtual ? " (허상)" : ""}`, "#d97706", im2.virtual);
  }
  // 조리개 차단 지점
  state.trace.stops.forEach(s2 => {
    const px = cmToPx(s2[0]), py = axToPx(s2[1]);
    ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px - 4, py - 4); ctx.lineTo(px + 4, py + 4);
    ctx.moveTo(px + 4, py - 4); ctx.lineTo(px - 4, py + 4);
    ctx.stroke();
  });
}
function axisBracket(x1, x2, ycm, label, color, dashed) {
  const p1 = cmToPx(x1), p2 = cmToPx(x2), py = axToPx(ycm);
  if (Math.abs(p2 - p1) < 30) return;
  ctx.strokeStyle = color; ctx.lineWidth = 1.2;
  if (dashed) ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(p1, py); ctx.lineTo(p2, py);
  ctx.moveTo(p1, py - 4); ctx.lineTo(p1, py + 4);
  ctx.moveTo(p2, py - 4); ctx.lineTo(p2, py + 4);
  ctx.stroke();
  ctx.setLineDash([]);
  glowText(label, (p1 + p2) / 2, py - 5, { font: "bold 10.5px 'Malgun Gothic'", color, align: "center" });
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

function drawElements() {
  const at = activeTask();
  state.els.forEach(e => {
    const px = cmToPx(e.x), sel = state.sel === e.id;
    // 지지대
    ctx.strokeStyle = "#52525b"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(px, AXIS_Y + 30); ctx.lineTo(px, RAIL_Y); ctx.stroke();
    ctx.fillStyle = "#3f3f46"; ctx.fillRect(px - 10, RAIL_Y - 2, 20, 8);
    const active = at && at.place === e.type && elsByType(e.type).length === 0;
    if (e.type === "laser") {
      ctx.fillStyle = sel ? "#ef4444" : "#b91c1c"; rrect(px - 18, AXIS_Y - 14, 36, 28, 5); ctx.fill();
      glowText("레이저", px, AXIS_Y - 20, { font: "bold 10.5px 'Malgun Gothic'", color: "#991b1b", align: "center" });
    } else if (e.type === "screen") {
      ctx.fillStyle = sel ? "#fef9c3" : "#e7e5e4"; ctx.fillRect(px - 3, AXIS_Y - 70, 6, 140);
      ctx.strokeStyle = "#a8a29e"; ctx.lineWidth = 1.5; ctx.strokeRect(px - 3, AXIS_Y - 70, 6, 140);
      glowText("스크린", px + 8, AXIS_Y - 62, { font: "bold 10.5px 'Malgun Gothic'", color: "#57534e" });
    } else if (e.type === "mirror") {
      const a = (e.angleDeg || 45) * Math.PI / 180;
      const dx2 = Math.cos(a) * 48, dy2 = Math.sin(a) * 48;
      const nx = Math.cos(a + Math.PI / 2), ny = Math.sin(a + Math.PI / 2);
      // 반사면 (앞면, 두꺼운 밝은 선)
      ctx.strokeStyle = sel ? "#38bdf8" : "#7dd3fc"; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(px - dx2, AXIS_Y - dy2); ctx.lineTo(px + dx2, AXIS_Y + dy2); ctx.stroke();
      // 뒷면 기준선 + 해칭 (교과서 거울 기호 — 불투명 뒷면)
      ctx.strokeStyle = "#475569"; ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(px - dx2 + nx * 5, AXIS_Y - dy2 + ny * 5);
      ctx.lineTo(px + dx2 + nx * 5, AXIS_Y + dy2 + ny * 5);
      ctx.stroke();
      ctx.beginPath();
      for (let t = -48 + 6; t <= 48; t += 12) {
        const bx = px + Math.cos(a) * t, by = AXIS_Y + Math.sin(a) * t;
        ctx.moveTo(bx + nx * 5, by + ny * 5);
        ctx.lineTo(bx + nx * 13, by + ny * 13);
      }
      ctx.stroke();
      glowText(`거울 ${e.angleDeg}°`, px + 14, AXIS_Y - dy2 - 10, { font: "bold 10.5px 'Malgun Gothic'", color: "#0369a1" });
    } else if (e.type === "lensC" || e.type === "lensD") {
      // 렌즈 모양 (볼록=렌즈형, 오목=위아래 두껍고 허리 잘록한 형태) — 광축(px) 대칭
      ctx.fillStyle = sel ? "rgba(96,165,250,.55)" : "rgba(147,197,253,.4)";
      ctx.strokeStyle = "#1d4ed8"; ctx.lineWidth = 2;
      ctx.beginPath();
      const H = 60;
      if (e.type === "lensC") {
        // 볼록: 두 개의 볼록 호가 끝에서 만나는 렌즈형 — 최대 반두께 10px
        ctx.moveTo(px, AXIS_Y - H);
        ctx.quadraticCurveTo(px + 20, AXIS_Y, px, AXIS_Y + H);
        ctx.quadraticCurveTo(px - 20, AXIS_Y, px, AXIS_Y - H);
      } else {
        // 오목: 가장자리(반두께 9px)에서 허리(반두께 3px)로 잘록한 오목렌즈
        const w0 = 9, wc = 3;
        ctx.moveTo(px - w0, AXIS_Y - H);
        ctx.lineTo(px + w0, AXIS_Y - H);
        ctx.quadraticCurveTo(px + 2 * wc - w0, AXIS_Y, px + w0, AXIS_Y + H);
        ctx.lineTo(px - w0, AXIS_Y + H);
        ctx.quadraticCurveTo(px - 2 * wc + w0, AXIS_Y, px - w0, AXIS_Y - H);
      }
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // 광축 표시 (렌즈 중심 기준선)
      ctx.setLineDash([2, 3]); ctx.strokeStyle = "rgba(29,78,216,.35)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(px - 14, AXIS_Y); ctx.lineTo(px + 14, AXIS_Y); ctx.stroke();
      ctx.setLineDash([]);
      // 초점 표시 (f)
      ctx.setLineDash([3, 3]); ctx.strokeStyle = "rgba(29,78,216,.5)"; ctx.lineWidth = 1;
      const fpx = Math.abs(e.f) * PXCM;
      ctx.beginPath(); ctx.moveTo(px + fpx, AXIS_Y - 8); ctx.lineTo(px + fpx, AXIS_Y + 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px - fpx, AXIS_Y - 8); ctx.lineTo(px - fpx, AXIS_Y + 8); ctx.stroke();
      ctx.setLineDash([]);
      glowText(`${e.type === "lensC" ? "볼록" : "오목"} f=${e.f}cm`, px + 12, AXIS_Y - 66, { font: "bold 10.5px 'Malgun Gothic'", color: "#1e40af" });
      glowText("F", px + fpx - 3, AXIS_Y + 22, { font: "bold 10px 'Malgun Gothic'", color: "#1d4ed8", align: "center" });
      glowText("F", px - fpx - 3, AXIS_Y + 22, { font: "bold 10px 'Malgun Gothic'", color: "#1d4ed8", align: "center" });
    } else if (e.type === "iris") {
      const ap = (e.ap != null ? e.ap : 6) * 8;      // 구멍 반지름 px
      ctx.fillStyle = sel ? "rgba(100,116,139,.95)" : "rgba(71,85,105,.9)";
      ctx.strokeStyle = "#334155"; ctx.lineWidth = 1;
      // 위·아래 날개 (조리개)
      [[-1, -ap], [1, ap]].forEach(([sgn, edge]) => {
        ctx.beginPath();
        ctx.moveTo(px - 6, AXIS_Y + sgn * 72);
        ctx.lineTo(px + 6, AXIS_Y + sgn * 72);
        ctx.lineTo(px + 2.5, AXIS_Y + edge);
        ctx.lineTo(px - 2.5, AXIS_Y + edge);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      });
      glowText(`조리개 ±${(e.ap != null ? e.ap : 6).toFixed(1)} cm`, px + 10, AXIS_Y - 78, { font: "bold 10.5px 'Malgun Gothic'", color: "#334155" });
    } else if (e.type === "cmirror" || e.type === "vmirror") {
      const R = Math.abs(2 * e.f) * PXCM;            // 곡률 반지름 px
      const phi = Math.asin(Math.min(1, 48 / Math.max(48, R)));
      const cx = cmToPx(e.x - 2 * e.f);              // 곡률 중심 C (오목: 앞쪽, 볼록: 뒤쪽)
      // 반사면
      ctx.strokeStyle = sel ? "#38bdf8" : "#7dd3fc"; ctx.lineWidth = 6;
      ctx.beginPath();
      if (e.type === "cmirror") ctx.arc(cx, AXIS_Y, R, -phi, phi);
      else ctx.arc(cx, AXIS_Y, R, Math.PI - phi, Math.PI + phi);
      ctx.stroke();
      // 불투명 뒷면
      ctx.strokeStyle = "#475569"; ctx.lineWidth = 2;
      ctx.beginPath();
      if (e.type === "cmirror") ctx.arc(cx, AXIS_Y, R + 7, -phi, phi);
      else ctx.arc(cx, AXIS_Y, Math.max(20, R - 7), Math.PI - phi, Math.PI + phi);
      ctx.stroke();
      // F(초점)·C(곡률 중심) 표시
      const fx = cmToPx(e.x - e.f), cxx = cmToPx(e.x - 2 * e.f);
      ctx.setLineDash([3, 3]); ctx.strokeStyle = "rgba(2,132,199,.5)"; ctx.lineWidth = 1;
      [[fx, "F"], [cxx, "C"]].forEach(([mx, lb]) => {
        if (mx > 60 && mx < CW - 60) {
          ctx.beginPath(); ctx.moveTo(mx, AXIS_Y - 8); ctx.lineTo(mx, AXIS_Y + 8); ctx.stroke();
          glowText(lb, mx - 3, AXIS_Y + 22, { font: "bold 10px 'Malgun Gothic'", color: "#0369a1", align: "center" });
        }
      });
      ctx.setLineDash([]);
      glowText(`${e.type === "cmirror" ? "오목거울" : "볼록거울"} f=${e.f}cm`, px + 14, AXIS_Y - 56, { font: "bold 10.5px 'Malgun Gothic'", color: "#0369a1" });
    } else if (e.type === "block") {
      ctx.fillStyle = sel ? "rgba(125,211,252,.45)" : "rgba(186,230,253,.35)";
      ctx.strokeStyle = "#0369a1"; ctx.lineWidth = 2;
      ctx.fillRect(px, AXIS_Y - 96, e.w * PXCM, 192);
      ctx.strokeRect(px, AXIS_Y - 96, e.w * PXCM, 192);
      glowText(`유리 n=${(e.n != null ? e.n : 1.5).toFixed(2)}`, px + e.w * PXCM / 2 - 26, AXIS_Y - 102, { font: "bold 10.5px 'Malgun Gothic'", color: "#075985" });
    }
    if (active) {
      ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(px, AXIS_Y, 26 + Math.sin(state.time * 5) * 3, 0, Math.PI * 2); ctx.stroke();
    }
  });
}

function drawHitLabels() {
  // 반사·굴절 각도 라벨 + 법선 점선
  state.trace && state.trace.mirrorHits.forEach(h => {
    const px = cmToPx(h.x), py = axToPx(h.y);
    glowText(`입사 ${h.thetaI.toFixed(0)}° = 반사 ${h.thetaR.toFixed(0)}°`, px + 10, py + 26, { font: "bold 11px 'Malgun Gothic'", color: "#0369a1" });
  });
  state.trace && state.trace.refrHits.forEach(h => {
    const px = cmToPx(h.x), py = axToPx(h.y);
    glowText(`입사 ${h.thetaI.toFixed(0)}° → 굴절 ${h.thetaT.toFixed(0)}°`, px + 8, py + 30, { font: "bold 11px 'Malgun Gothic'", color: "#075985" });
  });
}

function drawHUD() {
  glowText(`단계 ${state.step + 1}/10 — ${STEPS[state.step].short} · 배치 소자 ${state.els.length}개`, 48, 50,
    { font: "bold 13px 'Malgun Gothic'", color: "#7c2d12" });
}
function drawAsmMsg() {
  if (!state.asm.msg || Date.now() - state.asm.msgT > 2600) return;
  const a = Math.max(0, 1 - (Date.now() - state.asm.msgT - 1800) / 800);
  ctx.save(); ctx.globalAlpha = a;
  glowText(state.asm.msg, CW / 2, CH - 26, { font: "bold 13.5px 'Malgun Gothic'", color: state.asm.ok ? "#166534" : "#991b1b", align: "center" });
  ctx.restore();
}

/* ============================================================
 * 파동 모드 — 이중슬릿 간섭 · 단일슬릿 회절
 * ============================================================ */
function waveParams() {
  const w = state.wave;
  return { lambda: w.lambda, d: w.d, a: w.a, L: w.L, slabN: w.slab ? w.n : null, slabT: w.t };
}
function waveYMax(p) {
  return state.wave.kind === "double" ? 8 * fringeSpacing(p) : 3.5 * p.lambda * p.L / p.a;
}

function waveMeasureText() {
  const w = state.wave, p = waveParams();
  const nm = Math.round(w.lambda * 1e9), dU = Math.round(w.d * 1e6), aU = Math.round(w.a * 1e6);
  const lines = [];
  const yMax = waveYMax(p);
  const ex = findExtrema(y => waveIntensity(w.kind, y, p), yMax, 12000);
  const fmtM = y => (y * 1000).toFixed(2);
  if (w.kind === "double") {
    const dy = fringeSpacing(p);
    lines.push(`🌊 이중슬릿 간섭 — λ = ${nm} nm · d = ${dU} µm · a = ${aU} µm · L = ${w.L} m`);
    lines.push(`식(최대·밝은 무늬): d·sinθ = mλ (m = 0, ±1, ±2, …) → yₘ ≈ m·λL/d`);
    lines.push(`식(최소·세기 0): d·sinθ = (m + ½)λ → y ≈ (m + ½)·λL/d`);
    lines.push(`무늬 간격 Δy = λL/d = ${fmtM(dy)} mm`);
    const mx = ex.max.filter(M2 => Math.abs(maxOrder(M2.y, p)) <= 3);
    lines.push(`최대 위치: ${mx.map(M2 => { const k = maxOrder(M2.y, p); return `m=${k > 0 ? "+" : ""}${k} ${fmtM(M2.y)}mm`; }).join(" · ")}`);
    if (w.slab) {
      lines.push(`슬랩(n=${w.n} · t=${(w.t * 1e6).toFixed(1)} µm): 광경로차 Δ = (n−1)·t = ${((w.n - 1) * w.t * 1e9).toFixed(0)} nm`);
      lines.push(`→ 무늬 이동 = (n−1)·t/λ = ${((w.n - 1) * w.t / w.lambda).toFixed(2)}무늬 = ${fmtM(slabShift(p))} mm (아래쪽)`);
    }
    const envY = p.lambda * p.L / p.a;
    if (envY < yMax) lines.push(`회절 포락(각 슬릿의 회절): 첫 극소 a·sinθ = λ → ±${fmtM(envY)} mm 밖은 어두움`);
    lines.push(`설명: 두 슬릿을 지난 파동의 경로차가 정수배 λ면 위상이 같아 보강(밝게), 반수배면 상쇄(어둡게) — 간섭입니다. 각 슬릿에서 파동이 퍼지는 회절이 겹쳐 간섭 무늬를 만듭니다.`);
  } else {
    const y1 = p.lambda * p.L / p.a;
    lines.push(`🌊 단일슬릿 회절 — λ = ${nm} nm · a = ${aU} µm · L = ${w.L} m`);
    lines.push(`식(최소·세기 0): a·sinθ = mλ (m = ±1, ±2, …) → yₘ = m·λL/a`);
    const mn = ex.min.filter(N2 => { const k = minOrderSingle(N2.y, p); return Math.abs(k) >= 1 && Math.abs(k) <= 3; });
    lines.push(`극소 위치: ${mn.map(N2 => { const k = minOrderSingle(N2.y, p); return `m=${k > 0 ? "+" : ""}${k} ${fmtM(N2.y)}mm`; }).join(" · ")}`);
    lines.push(`중앙 밝은 띠 폭 = 2λL/a = ${fmtM(2 * y1)} mm (옆 띠 폭의 2배)`);
    lines.push(`세기 분포: I(θ) = I₀·(sin β/β)², β = πa·sinθ/λ`);
    lines.push(`설명: 슬릿면을 무한한 점 파동원의 모임으로 보면 이 파동들이 서로 간섭합니다 — a·sinθ = mλ에서 모든 점원 쌍이 상쇄되어 세기 0. 즉 회절은 연속적인 간섭입니다.`);
  }
  return lines.join("\n");
}

function waveInfoHtml() {
  const w = state.wave, p = waveParams();
  if (w.kind === "double") {
    return `<b>세기 공식</b><br>I(θ) = I₀ · cos²(πΔ/λ) · (sin β/β)²<br>Δ = d·sinθ + (n−1)t · β = πa·sinθ/λ<br><br>` +
      `<b>간섭</b> — 두 슬릿은 위상이 같은 두 파동원: 경로차가 mλ면 보강(밝은 무늬), (m+½)λ면 상쇄(세기 0).<br>` +
      `<b>회절</b> — 각 슬릿 자체가 파동을 퍼뜨리는 현상: (sin β/β)² 포락선이 간섭 무늬의 세기를 제한합니다.<br>` +
      `<b>슬랩</b> — 한쪽 슬릿 경로에 유리 슬랩을 넣으면 그 경로의 광경로가 (n−1)t만큼 길어져 무늬가 이동합니다${w.slab ? ` (현재 Δ = ${((w.n - 1) * w.t * 1e9).toFixed(0)} nm = ${((w.n - 1) * w.t / w.lambda).toFixed(2)}파장 → ${((slabShift(p)) * 1000).toFixed(2)} mm 이동)` : " — 체크하면 이동을 볼 수 있습니다"}.`;
  }
  return `<b>세기 공식</b><br>I(θ) = I₀ · (sin β/β)², β = πa·sinθ/λ<br><br>` +
    `<b>회절</b> — 슬릿면의 무한한 점 파동원들이 서로 간섭하는 현상: 간섭이 연속으로 누적된 것입니다.<br>` +
    `<b>간섭과의 관계</b> — 이중슬릿 무늬는 각 슬릿의 회절 포락선 (sin β/β)² 안에 두 슬릿 간 간섭 cos²가 들어간 형태입니다.`;
}

function drawWaveScene() {
  const w = state.wave, p = waveParams();
  ctx.fillStyle = "#f5f2ea"; ctx.fillRect(30, 22, CW - 60, CH - 60);
  ctx.strokeStyle = "#b0a684"; ctx.lineWidth = 4; ctx.strokeRect(30, 22, CW - 60, CH - 60);
  const col = wavelengthColor(w.lambda * 1e9);
  const SC_TOP = 110, SC_BOT = 470, cy = (SC_TOP + SC_BOT) / 2;
  const plateX = 330, screenX = 840;
  const yMax = waveYMax(p);
  const pxPerM = (SC_BOT - SC_TOP) / (2 * yMax);
  const yToPx = y => cy - y * pxPerM;

  glowText(`🌊 ${w.kind === "double" ? "이중슬릿 간섭" : "단일슬릿 회절"} — λ ${Math.round(w.lambda * 1e9)} nm · d ${(w.d * 1e6).toFixed(0)} µm · a ${(w.a * 1e6).toFixed(0)} µm · L ${w.L} m`,
    48, 52, { font: "bold 13px 'Malgun Gothic'", color: "#7c2d12" });

  // 광축
  ctx.setLineDash([6, 5]); ctx.strokeStyle = "rgba(100,116,139,.45)"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(44, cy); ctx.lineTo(screenX, cy); ctx.stroke();
  ctx.setLineDash([]);
  glowText("y = 0 (광축)", screenX + 14, cy - 6, { font: "10px 'Malgun Gothic'", color: "#64748b" });

  // 광원
  ctx.fillStyle = "#b91c1c"; rrect(48, cy - 16, 44, 32, 5); ctx.fill();
  glowText("레이저", 70, cy - 24, { font: "bold 10.5px 'Malgun Gothic'", color: "#991b1b", align: "center" });
  glowText(`λ = ${Math.round(w.lambda * 1e9)} nm`, 70, cy + 44, { font: "bold 11px 'Malgun Gothic'", color: col, align: "center" });

  // 슬릿 판 (간격·폭은 확대 개념도)
  const plateTop = SC_TOP - 16, plateBot = SC_BOT + 16;
  const gap = 34;                                     // 두 슬릿 반간격 (확대)
  const slitHalf = 5;                                 // 슬릿 반높이 (확대)
  const singleHalf = 9 + Math.round((w.a - 10e-6) / 70e-6 * 12);
  const openings = w.kind === "double" ? [[cy - gap, slitHalf], [cy + gap, slitHalf]] : [[cy, singleHalf]];
  const segs = [];
  let cur = plateTop;
  openings.forEach(([oy, half]) => { segs.push([cur, oy - half]); cur = oy + half; });
  segs.push([cur, plateBot]);
  ctx.fillStyle = "#52525b";
  segs.forEach(([a2, b2]) => { if (b2 > a2) ctx.fillRect(plateX - 4, a2, 8, b2 - a2); });
  glowText(w.kind === "double" ? "이중슬릿 — 간격 d (확대 개념도)" : "단일슬릿 — 폭 a (확대 개념도)",
    plateX - 66, plateTop - 8, { font: "bold 10.5px 'Malgun Gothic'", color: "#3f3f46" });

  // 후이겐 원파 — 슬릿에서 발산하는 호 (벤치 영역으로 클리핑)
  ctx.save();
  ctx.beginPath(); ctx.rect(32, 24, CW - 64, CH - 48); ctx.clip();
  ctx.strokeStyle = col; ctx.globalAlpha = 0.2; ctx.lineWidth = 1.2;
  openings.forEach(([oy]) => {
    for (let r = 24; r < screenX - plateX - 40; r += 30) {
      ctx.beginPath(); ctx.arc(plateX, oy, r, -Math.PI / 3.2, Math.PI / 3.2); ctx.stroke();
    }
  });
  ctx.globalAlpha = 1;
  ctx.restore();

  // 슬랩 (위쪽 슬릿 경로 — 이중슬릿 모드)
  if (w.kind === "double" && w.slab) {
    const sw = 10 + 26 * (w.t / 6e-6);
    ctx.fillStyle = "rgba(253,224,71,.55)";
    ctx.fillRect(plateX + 8, cy - gap - 14, sw, 28);
    ctx.strokeStyle = "#ca8a04"; ctx.lineWidth = 1.5;
    ctx.strokeRect(plateX + 8, cy - gap - 14, sw, 28);
    glowText(`슬랩 n=${w.n} · t=${(w.t * 1e6).toFixed(1)} µm — 위 경로만 Δ=(n−1)t 증가`, plateX + 8, cy - gap - 20, { font: "bold 10px 'Malgun Gothic'", color: "#a16207" });
  }

  // 스크린
  ctx.fillStyle = "#e7e5e4"; ctx.fillRect(screenX, SC_TOP - 10, 10, SC_BOT - SC_TOP + 20);
  ctx.strokeStyle = "#a8a29e"; ctx.lineWidth = 1.5; ctx.strokeRect(screenX, SC_TOP - 10, 10, SC_BOT - SC_TOP + 20);
  glowText("스크린", screenX + 14, SC_TOP - 2, { font: "bold 11px 'Malgun Gothic'", color: "#57534e" });

  // 세기 분포 (스크린에서 왼쪽으로 채움)
  const profLen = 100;
  const pts = [];
  for (let py = SC_TOP; py <= SC_BOT; py += 2) {
    const y = (cy - py) / pxPerM;
    const I = waveIntensity(w.kind, y, p);
    pts.push([screenX - I * profLen, py]);
  }
  ctx.beginPath();
  ctx.moveTo(screenX, SC_TOP);
  pts.forEach(pt => ctx.lineTo(pt[0], pt[1]));
  ctx.lineTo(screenX, SC_BOT);
  ctx.closePath();
  ctx.fillStyle = col.replace("rgb(", "rgba(").replace(")", ",.5)");
  ctx.fill();
  ctx.strokeStyle = col; ctx.lineWidth = 1.5;
  ctx.beginPath();
  pts.forEach((pt, i) => i === 0 ? ctx.moveTo(pt[0], pt[1]) : ctx.lineTo(pt[0], pt[1]));
  ctx.stroke();

  // 극대/극소 마커 (세기 최대·0 위치)
  const ex = findExtrema(y => waveIntensity(w.kind, y, p), yMax, 12000);
  if (w.kind === "double") {
    ex.max.forEach(M2 => {
      const k = maxOrder(M2.y, p);
      if (Math.abs(k) > 4) return;
      const py = yToPx(M2.y);
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(screenX - 4, py, 4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#7c2d12"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(screenX - 4, py, 8, 0, Math.PI * 2); ctx.stroke();
      glowText(`m=${k > 0 ? "+" : ""}${k}`, screenX + 14, py + 4, { font: "bold 10.5px 'Malgun Gothic'", color: "#7c2d12" });
    });
    let minLabeled = false;
    ex.min.forEach(N2 => {
      const k = Math.round((N2.y + slabShift(p)) / fringeSpacing(p) - 0.5);
      if (Math.abs(k) > 4 || N2.I > 0.06) return;
      const py = yToPx(N2.y);
      ctx.fillStyle = "#334155"; ctx.beginPath(); ctx.arc(screenX - 4, py, 3, 0, Math.PI * 2); ctx.fill();
      if (!minLabeled) {
        glowText(`세기 0 — d·sinθ=(m+½)λ`, screenX + 14, py - 6, { font: "bold 10.5px 'Malgun Gothic'", color: "#334155" });
        minLabeled = true;
      }
    });
    // Δy 브래킷 (m=0 ↔ m=+1)
    const m0 = ex.max.find(M2 => maxOrder(M2.y, p) === 0), mp1 = ex.max.find(M2 => maxOrder(M2.y, p) === 1);
    if (m0 && mp1) {
      const py0 = yToPx(m0.y), py1 = yToPx(mp1.y), bx = screenX + 42;
      ctx.strokeStyle = "#16a34a"; ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(bx, py0); ctx.lineTo(bx, py1);
      ctx.moveTo(bx - 4, py0); ctx.lineTo(bx + 4, py0);
      ctx.moveTo(bx - 4, py1); ctx.lineTo(bx + 4, py1);
      ctx.stroke();
      glowText(`Δy = λL/d = ${((mp1.y - m0.y) * 1000).toFixed(2)} mm`, bx + 6, (py0 + py1) / 2 + 4, { font: "bold 10px 'Malgun Gothic'", color: "#16a34a" });
    }
    // 슬랩 무늬 이동 화살표
    if (w.slab && m0) {
      const py0 = yToPx(m0.y);
      arrowHead([screenX - 60, cy], [screenX - 60, py0], "#dc2626", 7);
      glowText(`무늬 이동 ${((slabShift(p)) * 1000).toFixed(2)} mm`, screenX - 150, cy + (py0 > cy ? 18 : -10), { font: "bold 10.5px 'Malgun Gothic'", color: "#dc2626" });
    }
  } else {
    ex.min.forEach(N2 => {
      const k = minOrderSingle(N2.y, p);
      if (Math.abs(k) < 1 || Math.abs(k) > 4) return;
      const py = yToPx(N2.y);
      ctx.fillStyle = "#334155"; ctx.beginPath(); ctx.arc(screenX - 4, py, 3, 0, Math.PI * 2); ctx.fill();
      glowText(`세기 0 — a·sinθ=${k > 0 ? "+" : ""}${k}λ`, screenX + 14, py + 4, { font: "bold 10.5px 'Malgun Gothic'", color: "#334155" });
    });
    ex.max.forEach((M2, i) => {
      const py = yToPx(M2.y);
      const central = Math.abs(M2.y) < yMax * 0.01;
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(screenX - 4, py, central ? 5 : 3, 0, Math.PI * 2); ctx.fill();
      if (central) glowText("중앙 최대 (세기 I₀)", screenX + 14, py - 8, { font: "bold 10.5px 'Malgun Gothic'", color: "#7c2d12" });
      else if (Math.abs(M2.y) < 2 * p.lambda * p.L / p.a) glowText("1차 극대 (~I₀/22)", screenX + 14, py + 4, { font: "10px 'Malgun Gothic'", color: "#57534e" });
    });
    // 중앙 띠 폭 브래킷
    const f1 = ex.min.find(N2 => minOrderSingle(N2.y, p) === 1), fm1 = ex.min.find(N2 => minOrderSingle(N2.y, p) === -1);
    if (f1 && fm1) {
      const py0 = yToPx(fm1.y), py1 = yToPx(f1.y), bx = screenX + 42;
      ctx.strokeStyle = "#16a34a"; ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(bx, py0); ctx.lineTo(bx, py1);
      ctx.moveTo(bx - 4, py0); ctx.lineTo(bx + 4, py0);
      ctx.moveTo(bx - 4, py1); ctx.lineTo(bx + 4, py1);
      ctx.stroke();
      glowText(`중앙 띠 폭 2λL/a = ${((f1.y - fm1.y) * 1000).toFixed(2)} mm`, bx + 6, (py0 + py1) / 2 + 4, { font: "bold 10px 'Malgun Gothic'", color: "#16a34a" });
    }
  }
}

/* 파동 패널 */
function renderWavePanel() {
  const w = state.wave;
  const kind = $("#wave-kind");
  kind.innerHTML = `<button class="btn small ${w.kind === "double" ? "" : "ghost"}" data-k="double">이중슬릿 — 간섭</button>
    <button class="btn small ${w.kind === "single" ? "" : "ghost"}" data-k="single">단일슬릿 — 회절</button>`;
  kind.querySelectorAll("button").forEach(b => b.addEventListener("click", () => { w.kind = b.dataset.k; renderWavePanel(); }));
  const rows = [];
  rows.push(`<div class="sup-row"><span>파장 λ</span><input type="range" id="w-lam" min="380" max="780" step="5" value="${Math.round(w.lambda * 1e9)}"><b id="w-lam-out"><span style="color:${wavelengthColor(w.lambda * 1e9)}">●</span> ${Math.round(w.lambda * 1e9)} nm</b></div>`);
  if (w.kind === "double") rows.push(`<div class="sup-row"><span>슬릿 간격 d</span><input type="range" id="w-d" min="40" max="300" step="5" value="${Math.round(w.d * 1e6)}"><b id="w-d-out">${Math.round(w.d * 1e6)} µm</b></div>`);
  rows.push(`<div class="sup-row"><span>슬릿 폭 a</span><input type="range" id="w-a" min="10" max="80" step="2" value="${Math.round(w.a * 1e6)}"><b id="w-a-out">${Math.round(w.a * 1e6)} µm</b></div>`);
  rows.push(`<div class="sup-row"><span>슬릿-스크린 거리 L</span><input type="range" id="w-L" min="0.5" max="3" step="0.1" value="${w.L}"><b id="w-L-out">${w.L} m</b></div>`);
  if (w.kind === "double") rows.push(`<div class="sup-row"><span>슬랩 (위 슬릿 경로)</span><label class="check ${w.slab ? "ok" : ""}"><input type="checkbox" id="w-slab" ${w.slab ? "checked" : ""}><span>유리 슬랩 넣기</span></label></div>`);
  if (w.kind === "double" && w.slab) {
    rows.push(`<div class="sup-row"><span>슬랩 굴절률 n</span><input type="range" id="w-n" min="1.1" max="2.5" step="0.05" value="${w.n}"><b id="w-n-out">${w.n}</b></div>`);
    rows.push(`<div class="sup-row"><span>슬랩 두께 t</span><input type="range" id="w-t" min="0.2" max="6" step="0.1" value="${(w.t * 1e6).toFixed(1)}"><b id="w-t-out">${(w.t * 1e6).toFixed(1)} µm</b></div>`);
  }
  $("#wave-props").innerHTML = rows.join("");
  const bind = (id, fn) => { const el = $(id); if (el) el.addEventListener("input", fn); };
  bind("#w-lam", ev => { w.lambda = parseFloat(ev.target.value) * 1e-9; $("#w-lam-out").innerHTML = `<span style="color:${wavelengthColor(w.lambda * 1e9)}">●</span> ${Math.round(w.lambda * 1e9)} nm`; });
  bind("#w-d", ev => { w.d = parseFloat(ev.target.value) * 1e-6; $("#w-d-out").textContent = Math.round(w.d * 1e6) + " µm"; });
  bind("#w-a", ev => { w.a = parseFloat(ev.target.value) * 1e-6; $("#w-a-out").textContent = Math.round(w.a * 1e6) + " µm"; });
  bind("#w-L", ev => { w.L = parseFloat(ev.target.value); $("#w-L-out").textContent = w.L + " m"; });
  bind("#w-slab", ev => { w.slab = ev.target.checked; renderWavePanel(); });
  bind("#w-n", ev => { w.n = parseFloat(ev.target.value); $("#w-n-out").textContent = w.n; });
  bind("#w-t", ev => { w.t = parseFloat(ev.target.value) * 1e-6; $("#w-t-out").textContent = (w.t * 1e6).toFixed(1) + " µm"; });
}

function setMode(mode) {
  state.wave.mode = mode;
  const geo = mode === "geo";
  const bg = $("#btn-geo"), bw = $("#btn-wave");
  bg.classList.toggle("on", geo); bg.classList.toggle("ghost", !geo);
  bw.classList.toggle("on", !geo); bw.classList.toggle("ghost", geo);
  $("#sec-geo").classList.toggle("hidden", !geo);
  $("#sec-wave").classList.toggle("hidden", geo);
  $("#wave-info").classList.toggle("hidden", geo);
  if (!geo) renderWavePanel();
}

/* ---------- 루프 ---------- */
let lastT = 0;
function loop(t) {
  const dt = Math.min(0.06, (t - lastT) / 1000 || 0.016);
  lastT = t;
  state.time += dt;
  draw();
  updateMeas();
  requestAnimationFrame(loop);
}

/* ---------- 조립 (배치 과제) ---------- */
function activeTask() {
  const own = STEP_TASKS[state.step];
  if (own) { const id = own.find(t => !state.asm.done[t]); if (id) return { id, ...TASKS[id] }; }
  for (const st of [1]) {
    const id = STEP_TASKS[st].find(t2 => !state.asm.done[t2]);
    if (id) return { id, ...TASKS[id] };
  }
  return null;
}
function setAsmMsg(msg, ok) { state.asm.msg = msg; state.asm.ok = ok; state.asm.msgT = Date.now(); }
function markDone(i) {
  if (!state.done[i]) {
    state.done[i] = true;
    state.unlocked = Math.max(state.unlocked, Math.min(9, i + 1));
    renderStepContent();
    renderChips();
  }
}
function checkAuto() {
  STEP_TASKS[1].forEach(t2 => {
    if (elsByType(TASKS[t2].place).length > 0 && !state.asm.done[t2]) state.asm.done[t2] = true;
  });
  if (STEP_TASKS[1].every(t2 => state.asm.done[t2])) markDone(1);
  if (state.trace) {
    if (state.trace.mirrorHits.length) state.flags.reflSeen = true;
    if (state.trace.refrHits.length) state.flags.snellSeen = true;
    if (state.trace.image && !state.trace.image.virtual) state.flags.realSeen = true;
    if (state.trace.image && state.trace.image.virtual) state.flags.virtSeen = true;
  }
}

/* ============================================================
 * 실험 단계 (10)
 * ============================================================ */
const STEPS = [
  { short: "준비 — 가설·안전", title: "실험 준비: 가설 세우기와 안전 확인" },
  { short: "조립 — 소자 배치", title: "조립 — 광학 소자를 벤치에 배치" },
  { short: "반사 실험", title: "빛의 반사 — 입사각과 반사각" },
  { short: "굴절 실험", title: "빛의 굴절 — 스넬 법칙과 굴절률" },
  { short: "볼록렌즈 상", title: "볼록렌즈 — 실상과 허상" },
  { short: "렌즈 방정식", title: "렌즈 방정식 — 1/f = 1/do + 1/di" },
  { short: "오목렌즈 허상", title: "오목렌즈 — 항상 허상" },
  { short: "배율과 상", title: "배율과 상의 크기 (좌우 반전)" },
  { short: "퀴즈", title: "확인 — 빛·렌즈 퀴즈" },
  { short: "보고서", title: "정리 — 결론과 보고서" },
];

function condLabel() {
  return `소자: ${state.els.map(e => EL_INFO[e.type].name).join(" · ")}`;
}

function addRecord() {
  let obs = "관찰 데이터 없음";
  const las = laserEl();
  if (state.step === 2 && state.trace && state.trace.mirrorHits.length) {
    const h = state.trace.mirrorHits[0];
    obs = `입사각 ${h.thetaI.toFixed(1)}° = 반사각 ${h.thetaR.toFixed(1)}° — 반사 법칙 확인`;
  } else if (state.step === 3 && state.trace && state.trace.refrHits.length) {
    const h = state.trace.refrHits[0];
    const nM = Math.sin(h.thetaI * Math.PI / 180) / Math.sin(h.thetaT * Math.PI / 180);
    obs = `입사각 ${h.thetaI.toFixed(1)}° → 굴절각 ${h.thetaT.toFixed(1)}° · 역산 n = ${nM.toFixed(2)} (유리 1.5)`;
  } else if (state.step === 4 && state.trace && state.trace.image) {
    obs = state.trace.image.virtual ? "do < f — 허상 관찰 (스크린에 안 잡힘)" : `do > f — 실상 관찰 (렌즈에서 ${Math.abs(state.trace.image.x - state.trace.image.lensX).toFixed(1)} cm)`;
  } else if (state.step === 5) {
    const lens = elsByType("lensC")[0];
    if (lens && las) {
      const do_ = lens.x - las.x;
      const th = lensImage(do_, lens.f);
      const diM = state.trace && state.trace.image && !state.trace.image.virtual ? Math.abs(state.trace.image.x - state.trace.image.lensX) : null;
      obs = `do = ${do_.toFixed(1)} cm, f = ${lens.f} cm → 예측 di = ${isFinite(th.di) ? th.di.toFixed(1) : "∞"} cm${diM ? `, 실측 di = ${diM.toFixed(1)} cm (${(diM / th.di * 100).toFixed(0)}%)` : ""}`;
      state.flags.lensEqSeen = true;
    }
  } else if (state.step === 7) {
    const lens = elsByType("lensC")[0];
    if (lens && las && state.trace && state.trace.image && !state.trace.image.virtual) {
      const m = Math.abs(state.trace.image.y) / las.yOff;
      obs = `물체 높이 ${las.yOff} cm → 상 높이 ${Math.abs(state.trace.image.y).toFixed(2)} cm · 배율 |m| = ${m.toFixed(2)} (좌우반전)`;
      state.flags.magSeen = true;
    }
  }
  state.records.push({ n: state.records.length + 1, step: state.step + 1, cond: condLabel(), obs });
  markDone(state.step);
  renderStepContent();
  renderChips();
}


function stepReady(body) {
  body.innerHTML = `
    <h2>${STEPS[0].title}</h2>
    <p class="step-goal">실험 목표: 광학 소자를 직접 배치하며 빛의 반사·굴절을 관찰하고, 렌즈가 만드는 실상·허상과 렌즈 방정식을 확인합니다.</p>
    <div class="hypo" id="hypo">
      <label data-v="refl" class="${state.hypo === "refl" ? "on" : ""}"><input type="radio" name="hypo" value="refl" ${state.hypo === "refl" ? "checked" : ""}> 반사각은 입사각과 항상 같을 것이다</label>
      <label data-v="snell" class="${state.hypo === "snell" ? "on" : ""}"><input type="radio" name="hypo" value="snell" ${state.hypo === "snell" ? "checked" : ""}> 빛이 유리로 들어가면 법선 쪽으로 꺾일 것이다</label>
      <label data-v="lens" class="${state.hypo === "lens" ? "on" : ""}"><input type="radio" name="hypo" value="lens" ${state.hypo === "lens" ? "checked" : ""}> 볼록렌즈에서는 물체 위치에 따라 실상/허상이 달라질 것이다</label>
    </div>
    <p class="hint"><b>안전 체크리스트</b> — 모두 확인해야 다음 단계로 갈 수 있습니다.</p>
    <div id="safety-list">${SAFETY_ITEMS.map((s2, i) =>
      `<label class="check ${state.checks[i] ? "ok" : ""}"><input type="checkbox" data-i="${i}" ${state.checks[i] ? "checked" : ""}><span>${s2}</span></label>`).join("")}</div>
    <div class="safety-note">📖 근거: 교육부·한국과학창의재단 「과학실험 안전 매뉴얼」 — 레이저·유리 소자 취급</div>`;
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
  const rows = list.map(id => {
    const t2 = TASKS[id], ok = state.asm.done[id];
    return `<label class="check ${ok ? "ok" : ""}"><span>${ok ? "✔" : "☐"}</span><span>${t2.label}</span></label>`;
  }).join("");
  return `<div id="tasks">${rows}</div>
    <p class="hint">위 <b>소자 트레이</b>에서 소자를 클릭한 뒤, 실험대 레일 위를 클릭하면 배치됩니다. 드래그로 좌우 이동할 수 있습니다.</p>`;
}

function observeStep(body, idx, html, flagsHtml) {
  body.innerHTML = `
    <h2>${STEPS[idx].title}</h2>
    <p class="step-goal">${html}</p>
    ${flagsHtml || ""}
    <div class="obs"><b>관찰 포인트</b><ul class="mini"><li>빛의 경로와 소자에 닿는 지점의 각도·거리 라벨</li><li>소자를 드래그하며 변화 관찰</li><li>측정 패널의 자동 계산값</li></ul></div>
    <button class="btn" id="record-btn">📋 기록하기 (현재 조건)</button>`;
  body.querySelector("#record-btn").addEventListener("click", addRecord);
}

function stepContent(body) {
  if (state.step === 0) return stepReady(body);
  if (state.step === 1) {
    body.innerHTML = `
      <h2>${STEPS[1].title}</h2>
      <p class="step-goal">광학 소자를 벤치 위에 배치합니다. 트레이에서 소자를 클릭 → 실험대 레일 위를 클릭하면 배치됩니다.</p>
      ${taskChecklist(body, 1)}`;
    return;
  }
  if (state.step === 2) {
    observeStep(body, 2,
      `<b>평면거울</b>을 배치하고 선택해 <b>각도를 조절</b>하세요. 레이저 빛이 거울에서 반사되며 화면에 <b>입사각 = 반사각</b>이 표시됩니다. 각도를 바꿔도 두 각이 항상 같은지 확인하세요.`,
      `<p class="hint">진행: 반사 관찰 ${state.flags.reflSeen ? "✔" : "☐"}</p>`);
    return;
  }
  if (state.step === 3) {
    observeStep(body, 3,
      `<b>유리 블록</b>을 배치하고 레이저 각도를 10~20°로 조절하세요(레이저 선택 → 점 높이 아래 빔 각도 조절). 빛이 블록에 들어갈 때 <b>법선 쪽으로 꺾이는 굴절</b>이 나타나고, 화면에 입사각·굴절각과 <b>역산 굴절률 n</b>이 표시됩니다.`,
      `<p class="hint">진행: 굴절 관찰 ${state.flags.snellSeen ? "✔" : "☐"} · 굴절률 역산 n ≈ 1.5 확인</p>`);
    return;
  }
  if (state.step === 4) {
    observeStep(body, 4,
      `<b>볼록렌즈</b>를 배치하고 렌즈를 드래그해 <b>물체거리 do</b>를 바꾸세요. do가 초점거리 f보다 크면 <b>실상</b>(렌즈 앞, 밝은 점), do < f면 <b>허상</b>(렌즈 뒤, 점선)이 나타납니다. <b>조리개</b>를 배치해 구멍 크기를 조절하면 상에 도달하는 광선 수가 달라지는 것도 관찰하세요.`,
      `<p class="hint">진행: 실상 관찰 ${state.flags.realSeen ? "✔" : "☐"} · 허상 관찰 ${state.flags.virtSeen ? "✔" : "☐"}</p>`);
    return;
  }
  if (state.step === 5) {
    observeStep(body, 5,
      `볼록렌즈를 선택해 <b>f 슬라이더로 초점거리를 바꾸어</b> 보세요. 렌즈 위치를 조절해 do를 바꾸면 화면 아래 <b>do·di 눈금</b>과 측정 패널의 <b>렌즈 방정식 1/f = 1/do + 1/di → di = do·f/(do−f)</b> 예측이 실측 수렴 위치와 일치하는지 확인하고, 스크린을 예측 위치에 배치해 <b>선명한 점</b>을 확인하세요.`,
      `<p class="hint">진행: 렌즈 방정식 검증 — 측정 패널의 이론 대비 % 확인</p>`);
    return;
  }
  if (state.step === 6) {
    observeStep(body, 6,
      `트레이에서 <b>오목렌즈</b>를 배치하세요(볼록렌즈는 치워도 됩니다). 오목렌즈는 빛을 발산시켜 <b>항상 허상</b>만 만듭니다 — 렌즈 뒤쪽 점선 연장선의 교차점(회색 점)을 확인하세요. <b>오목거울·볼록거울</b>도 배치해 <b>거울 방정식 1/f = 1/do + 1/di</b>로 같은 원리를 확인할 수 있습니다 (오목거울 do>f 실상, 볼록거울·do<f 항상 허상).`,
      `<p class="hint">진행: 오목렌즈 허상 ${state.flags.virtSeen ? "✔" : "☐"} · 거울 방정식은 측정 패널에서 확인</p>`);
    return;
  }
  if (state.step === 7) {
    observeStep(body, 7,
      `볼록렌즈 + <b>점광원</b>으로 되돌리고, 레이저 선택 후 <b>점 높이(yOff)를 조절</b>하세요. 상의 높이가 변하며 <b>배율 |m| = |di/do| = 상 높이/물체 높이</b>를 확인할 수 있습니다 (좌우반전 — 상이 반대쪽에 맺힘).`,
      `<p class="hint">진행: 배율 관찰 ${state.flags.magSeen ? "✔" : "☐"}</p>`);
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
      <textarea id="conclusion" rows="3" placeholder="예: 반사각은 입사각과 같았고, 유리에서는 법선 쪽으로 굴절했다. 볼록렌즈는 do>f에서 실상, 오목렌즈는 항상 허상을 만들었다.">${state.conclusion}</textarea></label>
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
  el.innerHTML = `<b>보고서 요약 — 빛의 경로와 반사·굴절·렌즈</b> [9과10-01·02 · 12물리03-03·04]<br>
    가설: ${state.hypo === "refl" ? "반사각 = 입사각" : state.hypo === "snell" ? "법선 쪽 굴절" : state.hypo === "lens" ? "실상/허상 변화" : "(미작성)"}<br>
    기록 ${state.records.length}건 · 퀴즈 ${state.quiz.passed ? "통과" : "미통과"} · 배치 소자 ${state.els.length}개<br>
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

function renderTray() {
  const tray = $("#tray");
  tray.innerHTML = TRAY.map(t2 =>
    `<button class="mode-btn ${state.pending === t2.type ? "on" : ""}" data-t="${t2.type}" title="${t2.tip}">${t2.label}</button>`).join("");
  tray.querySelectorAll(".mode-btn").forEach(b => b.addEventListener("click", () => {
    state.pending = state.pending === b.dataset.t ? null : b.dataset.t;
    renderTray();
  }));
}

/* ---------- 상호작용 ---------- */
function pointerPos(ev) {
  const r = canvas.getBoundingClientRect();
  const kx = r.width ? CW / r.width : 1, ky = r.height ? CH / r.height : 1;
  return [(ev.clientX - r.left) * kx, (ev.clientY - r.top) * ky];
}
function hitElement(px, py) {
  return state.els.find(e => {
    const px2 = cmToPx(e.x);
    if (e.type === "laser") return Math.abs(px2 - px) < 24 && Math.abs(AXIS_Y - py) < 30;
    if (e.type === "screen") return Math.abs(px2 - px) < 20 && py > AXIS_Y - 80 && py < AXIS_Y + 80;
    if (e.type === "mirror") return Math.abs(px2 - px) < 55 && Math.abs(AXIS_Y - py) < 55;
    if (e.type === "lensC" || e.type === "lensD") return Math.abs(px2 - px) < 22 && Math.abs(AXIS_Y - py) < 70;
    if (e.type === "iris") return Math.abs(px2 - px) < 16 && Math.abs(AXIS_Y - py) < 78;
    if (e.type === "cmirror" || e.type === "vmirror") return Math.abs(px2 - px) < 30 && Math.abs(AXIS_Y - py) < 55;
    if (e.type === "block") return px > px2 - 8 && px < px2 + e.w * PXCM + 8 && Math.abs(AXIS_Y - py) < 105;
    return false;
  });
}

function initInteractions() {
  canvas.addEventListener("mousedown", ev => {
    if (state.wave.mode === "wave") return;
    const [px, py] = pointerPos(ev);
    if (state.pending) {
      place(state.pending, pxToCm(px));
      state.pending = null;
      renderTray();
      return;
    }
    const e = hitElement(px, py);
    if (e) { state.sel = e.id; state.drag = e.id; updateSel(); return; }
    state.sel = null; updateSel();
  });
  canvas.addEventListener("mousemove", ev => {
    if (state.wave.mode === "wave") { $("#tip").classList.add("hidden"); return; }
    const [px, py] = pointerPos(ev);
    const tip = $("#tip");
    if (state.drag) {
      const e = getEl(state.drag);
      if (e) { e.x = Math.max(3, Math.min(97, pxToCm(px))); updateSel(); }
      tip.classList.add("hidden");
    } else {
      const e = hitElement(px, py);
      canvas.style.cursor = e ? "grab" : "crosshair";
      if (e && !state.pending) {
        tip.innerHTML = `${EL_INFO[e.type].name} @ ${e.x.toFixed(1)} cm<br>드래그로 이동 · 클릭으로 선택`;
        tip.style.left = (px + 14) + "px"; tip.style.top = (py + 14) + "px";
        tip.classList.remove("hidden");
      } else if (state.pending) {
        tip.innerHTML = `${TRAY.find(t2 => t2.type === state.pending).label} 배치할 위치 클릭`;
        tip.style.left = (px + 14) + "px"; tip.style.top = (py + 14) + "px";
        tip.classList.remove("hidden");
      } else tip.classList.add("hidden");
    }
  });
  window.addEventListener("mouseup", () => { state.drag = null; });

  $("#del-btn").addEventListener("click", () => { if (state.sel) removeEl(state.sel); });
}

/* ---------- 초기화 ---------- */
let inited = false;
function init() {
  if (inited || !canvas) return;
  inited = true;
  renderTray();
  renderChips();
  renderStepContent();
  initInteractions();
  updateSel();
  updateMeas();
  $("#btn-geo").addEventListener("click", () => setMode("geo"));
  $("#btn-wave").addEventListener("click", () => setMode("wave"));
  requestAnimationFrame(loop);
}
if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { state, place, removeEl, markDone, checkAuto, STEPS, TASKS, getEl, lensImage };
}