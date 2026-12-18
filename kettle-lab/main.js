/* ============================================================
 * 주전자 실험실 — 메인 앱 (열역학 제1법칙 시뮬레이션)
 * 뷰: 주전자(액체 분자·증기 분자·뚜껑 들썩·김) + 온도 그래프 + 에너지 막대
 * 물리: thermo.js — ΔU = Q − W (가열: Q→운동에너지, 끓는 구간: Q→잠열+일)
 * ============================================================ */

"use strict";

const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);

const N_LIQ = 70;                     // 액체 대표 분자 수 (시각화)
const state = {
  m: 1, P: 800, timeScale: 60,
  heating: false,
  kettle: null,                       // thermo 계
  liq: [],                            // 액체 분자 {x,y,vx,vy} (정규화: 물 영역 내)
  vap: [],                            // 증기 분자 (주전자 윗공간)
  steam: [],                          // 김 입자 (주둥이·뚜껑 틈 위로)
  lidKick: 0,                         // 뚜껑 들썩 오프셋 (px)
  lidPopT: 0,
  Thist: [],                          // 온도 시계열 {t, T}
  simT: 0,                            // 시뮬레이션 시간 [s]
  time: 0,
};

const rng = Math.random;

function buildScene() {
  state.kettle = makeKettle(state.m);
  state.heating = false;
  state.liq = Array.from({ length: N_LIQ }, () => ({
    x: 0.1 + rng() * 0.8, y: 0.3 + rng() * 0.65,
    vx: (rng() - 0.5), vy: (rng() - 0.5),
    vaph: false,
  }));
  state.vap = [];
  state.steam = [];
  state.lidKick = 0;
  state.Thist = [];
  state.simT = 0;
  $("#heat-btn").textContent = "🔥 가열 시작";
}

/* ---------- 물리 스텝 ---------- */
function simStep() {
  const dt = 0.016 * state.timeScale;
  const k = state.kettle;
  const prevMv = k.mv;
  if (state.heating) {
    const dm = stepKettle(k, state.P, dt);
    state.simT += dt;
    // 액체 분자 속도 = 온도에 비례 (√T)
    const f = Math.sqrt(Math.max(0.05, (k.T - T0) / (T_BOIL - T0)) + 0.05);
    state.liq.forEach(p => {
      const sp = 0.02 + f * 0.10;
      p.vx += (rng() - 0.5) * sp; p.vy += (rng() - 0.5) * sp;
      p.vx = Math.max(-sp, Math.min(sp, p.vx)); p.vy = Math.max(-sp, Math.min(sp, p.vy));
    });
    // 기화: 새 증기 분자 시각화 — 증기 질량 비율만큼 유지
    const vapTarget = Math.round(N_LIQ * k.mv / k.m);
    while (state.vap.length < vapTarget) state.vap.push({ x: 0.15 + rng() * 0.7, y: 0.85, vx: (rng() - 0.5) * 0.9, vy: -(0.4 + rng() * 0.6) });
    // 뚜껑 들썩 — 끓는 중이면 주기적으로 pop (김 방출)
    if (k.mv > prevMv && k.phase === "끓는 중") {
      state.lidPopT += dt;
      if (state.lidPopT > 0.55) {
        state.lidPopT = 0;
        state.lidKick = 10;
        // 김 입자 방출
        for (let i = 0; i < 6; i++) state.steam.push({ x: 0.12 + rng() * 0.76, y: 0.0, vy: -(0.25 + rng() * 0.35), life: 1 });
        // 증기 분자 일부 방출 (계 밖으로 — 질량 모델과 별개의 시각 효과)
        for (let i = 0; i < 3 && state.vap.length > 2; i++) state.vap.splice(Math.floor(rng() * state.vap.length), 1);
      }
    }
  }
  state.lidKick = Math.max(0, state.lidKick - 1.2);
  // 분자 이동
  const Wt = 0.62, Wv = 0.82;      // 물 영역·증기 영역 반폭 (정규화)
  state.liq.forEach(p => {
    p.x += p.vx * dt * 30; p.y += p.vy * dt * 30;
    if (p.x < 0.1) { p.x = 0.1; p.vx = Math.abs(p.vx); }
    if (p.x > 0.9) { p.x = 0.9; p.vx = -Math.abs(p.vx); }
    if (p.y < 0.3) { p.y = 0.3; p.vy = Math.abs(p.vy); }
    if (p.y > 0.95) { p.y = 0.95; p.vy = -Math.abs(p.vy); }
  });
  state.vap.forEach(p => {
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.x < 0.1) { p.x = 0.1; p.vx = Math.abs(p.vx); }
    if (p.x > 0.9) { p.x = 0.9; p.vx = -Math.abs(p.vx); }
    if (p.y < 0.06) { p.y = 0.06; p.vy = Math.abs(p.vy); }
    if (p.y > 0.86) { p.y = 0.86; p.vy = -Math.abs(p.vy); }
  });
  state.steam.forEach(p => { p.y += p.vy * dt; p.life -= dt * 0.5; });
  state.steam = state.steam.filter(p => p.life > 0);
  // 온도 기록
  if (state.heating && (state.Thist.length === 0 || state.simT - state.Thist[state.Thist.length - 1].t > 2)) {
    state.Thist.push({ t: state.simT, T: k.T });
    if (state.Thist.length > 600) state.Thist = state.Thist.filter((_, i) => i % 2 === 0 || i === state.Thist.length - 1);
  }
}

/* ---------- 계기판 (HTML) ---------- */
function updateLaw() {
  const k = state.kettle;
  const dU = deltaU(k);
  const res = firstLawResidual(k);
  const el = $("#law-out");
  el.innerHTML = `상태: <b>${k.phase}</b> · 온도 <b>${k.T.toFixed(1)}°C</b> · 액체 ${(k.m - k.mv).toFixed(2)} kg · 증기 ${k.mv.toFixed(3)} kg<br>
    공급된 열 Q = <b>${(k.Q / 1000).toFixed(1)} kJ</b><br>
    계가 한 일 W = <b>${(k.W / 1000).toFixed(1)} kJ</b> <span class="hint">(증기가 뚜껑을 들썩이며 대기를 밀어낸 일)</span><br>
    내부에너지 변화 ΔU = <b>${(dU / 1000).toFixed(1)} kJ</b> <span class="hint">(분자 운동 ↑ + 액→기 잠재에너지)</span><br>
    검산: ΔU − (Q − W) = <b>${(res / 1000).toFixed(2)} kJ</b> ${Math.abs(res) < 1 ? '<span class="ok-text">— 제1법칙 성립 ✔</span>' : ""}<br>
    <span class="hint">시간 가속 ×${state.timeScale} — 실제 ${state.simT.toFixed(0)}초 경과 (${(state.simT / 60).toFixed(1)}분)</span>`;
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

/* 주전자 좌표 */
const KT = { x: 90, y: 130, w: 300, h: 260 };      // 몸체
const HEAD = 78;                                    // 윗공간(증기) 높이
const pxL = n => KT.x + 30 + n * (KT.w - 60);
const pyL = n => KT.y + HEAD + 10 + n * (KT.h - HEAD - 10);

function draw() {
  if (!ctx) return;
  ctx.fillStyle = "#f5f2ea"; ctx.fillRect(0, 0, CW, CH);
  ctx.strokeStyle = "#b0a684"; ctx.lineWidth = 4; ctx.strokeRect(4, 4, CW - 8, CH - 8);
  const k = state.kettle;
  glowText(`주전자 속 물 — ${k.phase} · 온도 ${k.T.toFixed(1)}°C · ΔU = Q − W`, 24, 34,
    { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  drawKettle();
  drawTempGraph();
  drawEnergyBars();
}

function drawKettle() {
  const k = state.kettle;
  const lidY = KT.y - 14 - state.lidKick;
  // 전열판
  const heatOn = state.heating && state.P > 0;
  ctx.fillStyle = heatOn ? (state.P > 900 ? "#dc2626" : "#ea580c") : "#52525b";
  rrect(KT.x - 30, KT.y + KT.h + 6, KT.w + 60, 16, 5); ctx.fill();
  glowText(heatOn ? `히터 ${state.P} W 가열 중` : "히터 꺼짐", KT.x + KT.w / 2, KT.y + KT.h + 40,
    { font: "bold 11.5px 'Malgun Gothic'", color: heatOn ? "#b91c1c" : "#64748b", align: "center" });
  // 주전자 몸체
  ctx.fillStyle = "#e5e7eb";
  ctx.beginPath();
  ctx.moveTo(KT.x, KT.y);
  ctx.lineTo(KT.x + KT.w, KT.y);
  ctx.lineTo(KT.x + KT.w + 26, KT.y + KT.h);
  ctx.lineTo(KT.x - 26, KT.y + KT.h);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#6b7280"; ctx.lineWidth = 3; ctx.stroke();
  // 손잡이
  ctx.strokeStyle = "#374151"; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.arc(KT.x + KT.w + 40, KT.y + KT.h / 2, 34, Math.PI * 0.75, Math.PI * 1.35); ctx.stroke();
  // 주둥이
  ctx.fillStyle = "#e5e7eb";
  ctx.beginPath();
  ctx.moveTo(KT.x - 8, KT.y + 40);
  ctx.lineTo(KT.x - 56, KT.y + 6);
  ctx.lineTo(KT.x - 30, KT.y + 44);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#6b7280"; ctx.lineWidth = 2.5; ctx.stroke();
  // 물 (액체) — 색은 온도
  const liqTop = pyL(0);
  const col = tempColor(k.T);
  ctx.fillStyle = col.replace("rgb", "rgba").replace(")", ",.35)");
  ctx.fillRect(KT.x - 10, liqTop, KT.w + 20, KT.y + KT.h - liqTop);
  // 액체 분자
  state.liq.forEach(p => {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(pxL(p.x), pyL(p.y), 3.2, 0, Math.PI * 2); ctx.fill();
  });
  // 증기 분자 (윗공간 — 빠르고 연한 색)
  state.vap.forEach(p => {
    const x = KT.x + 20 + p.x * (KT.w - 40), y = KT.y + 10 + p.y * (HEAD - 16);
    ctx.fillStyle = "rgba(148,163,184,.85)";
    ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
  });
  // 김 (주둥이·뚜껑 위로)
  state.steam.forEach(p => {
    const x = KT.x - 48 + p.x * 30, y = KT.y + 6 + p.y * 90;
    ctx.fillStyle = `rgba(203,213,225,${Math.max(0, p.life) * 0.7})`;
    ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill();
  });
  // 뚜껑 (들썩)
  ctx.fillStyle = "#9ca3af";
  rrect(KT.x - 8, lidY, KT.w + 16, 16, 7); ctx.fill();
  ctx.strokeStyle = "#4b5563"; ctx.lineWidth = 2.5;
  rrect(KT.x - 8, lidY, KT.w + 16, 16, 7); ctx.stroke();
  ctx.fillStyle = "#6b7280";
  rrect(KT.x + KT.w / 2 - 30, lidY - 12, 60, 12, 5); ctx.fill();
  if (state.lidKick > 2) glowText("¡뚜껑 들썩!", KT.x + KT.w / 2 + 90, lidY - 6, { font: "bold 12px 'Malgun Gothic'", color: "#dc2626" });
  // 라벨
  glowText("증기 (액체 → 기체)", KT.x + KT.w + 56, KT.y + 24, { font: "11px 'Malgun Gothic'", color: "#64748b" });
  glowText("액체 — 분자 운동이 빨라짐 (온도 ↑ = 내부에너지 ↑)", KT.x, KT.y + KT.h + 58, { font: "11px 'Malgun Gothic'", color: "#475569" });
}

/* 온도 그래프 (가열 구간/끓는 구간 표시) */
function drawTempGraph() {
  const x0 = 470, y0 = 80, w2 = 440, h2 = 210;
  glowText("온도 그래프 — 가열(상승) → 끓는 구간(100°C 고정: 열은 상변화에 사용)", x0, y0 - 14, { font: "bold 12.5px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1;
  ctx.strokeRect(x0, y0, w2, h2);
  // y: 0~120°C
  [0, 40, 80, 100, 120].forEach(T => {
    const yy = y0 + h2 - T / 120 * h2;
    ctx.strokeStyle = T === 100 ? "rgba(220,38,38,.5)" : "rgba(100,116,139,.2)";
    ctx.setLineDash(T === 100 ? [5, 4] : []);
    ctx.beginPath(); ctx.moveTo(x0, yy); ctx.lineTo(x0 + w2, yy); ctx.stroke();
    ctx.setLineDash([]);
    glowText(T + "°", x0 - 6, yy + 4, { font: "10px 'Malgun Gothic'", color: T === 100 ? "#dc2626" : "#64748b", align: "right" });
  });
  if (state.Thist.length < 2) {
    glowText("가열 시작 → 온도 상승(분자 가속) → 100°C에서 고정(기화)", x0 + w2 / 2, y0 + h2 / 2, { font: "12px 'Malgun Gothic'", color: "#64748b", align: "center" });
    return;
  }
  const tMax = Math.max(60, state.simT);
  const tToPx = t => x0 + Math.min(1, t / tMax) * w2;
  const TToPx = T => y0 + h2 - T / 120 * h2;
  ctx.strokeStyle = "#b91c1c"; ctx.lineWidth = 2;
  ctx.beginPath();
  let started = false;
  state.Thist.forEach(h2 => {
    started ? ctx.lineTo(tToPx(h2.t), TToPx(h2.T)) : ctx.moveTo(tToPx(h2.t), TToPx(h2.T));
    started = true;
  });
  ctx.stroke();
  // 구간 라벨
  const boilT = state.Thist.find(h2 => h2.T >= 99.95);
  if (boilT) {
    const bx = tToPx(boilT.t);
    ctx.strokeStyle = "rgba(220,38,38,.6)"; ctx.lineWidth = 1.2;
    ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(bx, y0); ctx.lineTo(bx, y0 + h2); ctx.stroke();
    ctx.setLineDash([]);
    glowText("기화 시작", bx + 6, y0 + 14, { font: "bold 10.5px 'Malgun Gothic'", color: "#dc2626" });
  }
  glowText("경과 시간 → (시간 가속 적용)", x0 + w2 / 2, y0 + h2 + 32, { font: "10.5px 'Malgun Gothic'", color: "#475569", align: "center" });
}

/* 에너지 막대: Q · ΔU · W 누적 */
function drawEnergyBars() {
  const x0 = 470, y0 = 350, w2 = 440, h2 = 170;
  glowText("에너지 누적 (kJ) — 제1법칙 ΔU = Q − W", x0, y0 - 14, { font: "bold 13px 'Malgun Gothic'", color: "#1e293b" });
  const k = state.kettle;
  const Q = k.Q / 1000, U = deltaU(k) / 1000, W = k.W / 1000;
  const maxV = Math.max(1, Q);
  const rows = [
    { label: "Q (공급된 열)", v: Q, color: "#f59e0b", note: "히터가 넣어준 열" },
    { label: "ΔU (내부에너지)", v: U, color: "#2563eb", note: "분자 운동 + 잠재에너지" },
    { label: "W (계가 한 일)", v: W, color: "#16a34a", note: "증기가 뚜껑·대기를 민 일" },
  ];
  rows.forEach((r, i) => {
    const yy = y0 + 14 + i * 44;
    glowText(r.label, x0, yy + 12, { font: "bold 11.5px 'Malgun Gothic'", color: "#1e293b" });
    ctx.fillStyle = "#e7e5e4";
    rrect(x0 + 150, yy, w2 - 150, 20, 4); ctx.fill();
    const bw = r.v / maxV * (w2 - 150);
    if (bw > 2) { ctx.fillStyle = r.color; rrect(x0 + 150, yy, bw, 20, 4); ctx.fill(); }
    glowText(r.v.toFixed(1) + " kJ", x0 + 158 + Math.max(bw, 40), yy + 14, { font: "bold 11px 'Malgun Gothic'", color: "#1e293b" });
    glowText(r.note, x0 + w2, yy + 36, { font: "10px 'Malgun Gothic'", color: "#64748b", align: "right" });
  });
  glowText(`Q − W = ${(Q - W).toFixed(1)} kJ = ΔU ✔  (잠열 분배: L = u_fg 2.09 + pΔv 0.17 MJ/kg)`,
    x0, y0 + h2 - 2, { font: "bold 11.5px 'Malgun Gothic'", color: "#b45309" });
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
function loop() {
  simStep();
  simStep();
  draw();
  updateLaw();
  requestAnimationFrame(loop);
}

/* ---------- 초기화 ---------- */
function init() {
  $("#heat-btn").addEventListener("click", () => {
    state.heating = !state.heating;
    $("#heat-btn").textContent = state.heating ? "⏸ 가열 정지" : "🔥 가열 시작";
    $("#heat-btn").classList.toggle("on-state", state.heating);
    state.kettle.phase = state.heating ? "가열 중" : state.kettle.phase;
  });
  $("#reset-btn").addEventListener("click", () => { buildScene(); updateLaw(); });
  $("#p-slider").addEventListener("input", ev => {
    state.P = parseInt(ev.target.value, 10);
    $("#p-out").textContent = state.P + " W";
  });
  $("#m-slider").addEventListener("input", ev => {
    state.m = parseFloat(ev.target.value);
    $("#m-out").textContent = state.m.toFixed(1) + " kg";
    buildScene();
    updateLaw();
  });
  $("#ts-slider").addEventListener("input", ev => {
    state.timeScale = parseInt(ev.target.value, 10);
    $("#ts-out").textContent = "×" + state.timeScale;
  });
  buildScene();
  updateLaw();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { state, buildScene, simStep, updateLaw, draw };
}
