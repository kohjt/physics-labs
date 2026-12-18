/* ============================================================
 * 마찰력 엔진 (확장) — 수평면 + 경사면 (물리학 실험 02-03)
 * 수평면: N = mg · 정지 마찰 최대 μs·N · 운동 마찰 μk·N
 * 경사면 (각도 θ):
 *   수직 항력 N = mg·cosθ
 *   중력의 경사면 방향 성분 F_g = mg·sinθ (아래쪽으로)
 *   정지 상태: mg·sinθ ≤ μs·mg·cosθ → tanθ ≤ μs → 미끄러지지 않음
 *   임계각: tanθ = μs → θ_crit = arctan(μs) — 이 각도를 넘으면 미끄러짐
 *   미끄러질 때: a = g·(sinθ − μk·cosθ) (아래 방향 양수)
 * ============================================================ */

"use strict";

const G_ACC = 9.8;

const SURFACES = [
  { name: "고무-콘크리트", us: 0.9, uk: 0.7, color: "#57534e" },
  { name: "나무-나무", us: 0.5, uk: 0.3, color: "#b45309" },
  { name: "금속-금속(윤활)", us: 0.15, uk: 0.1, color: "#94a3b8" },
  { name: "얼음", us: 0.1, uk: 0.05, color: "#7dd3fc" },
];

function makeRng(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* 수직면 */
function normalForce(m) { return m * G_ACC; }
function maxStaticF(m, us) { return us * normalForce(m); }
function kineticF(m, uk) { return uk * normalForce(m); }

/* 수평면 마찰 상태 */
function frictionState(F, m, us, uk, v) {
  const N = normalForce(m);
  if (v <= 0 && F <= us * N) {
    return { moving: false, friction: Math.min(F, us * N), a: 0, N };
  }
  const fk = kineticF(m, uk);
  const a = (F - fk) / m;
  return { moving: true, friction: fk, a, N };
}

function stepBlock(bk, F, m, us, uk, dt) {
  const st = frictionState(F, m, us, uk, bk.v);
  if (st.moving) {
    bk.v += st.a * dt;
    if (bk.v <= 0 && F <= us * bk.m * G_ACC) { bk.v = 0; }
    bk.x += bk.v * dt;
    bk.friction = bk.v > 0 ? st.friction : Math.min(F, us * bk.m * G_ACC);
    bk.moving = bk.v > 0;
  } else {
    bk.v = 0;
    bk.moving = false;
    bk.friction = Math.min(F, us * bk.m * G_ACC);
  }
  return bk;
}

/* ---------- 경사면 ---------- */
/* 경사면 수직 항력: N = mg·cosθ */
function slopeNormal(m, thetaDeg) { return m * G_ACC * Math.cos(thetaDeg * Math.PI / 180); }

/* 중력의 경사면 방향 성분: F_g = mg·sinθ (아래쪽으로 양수) */
function slopeGravity(m, thetaDeg) { return m * G_ACC * Math.sin(thetaDeg * Math.PI / 180); }

/* 경사면 최대 정지 마찰: μs·mg·cosθ */
function slopeMaxStatic(m, us, thetaDeg) { return us * slopeNormal(m, thetaDeg); }

/* 경사면 임계각: θ_crit = arctan(μs) */
function criticalAngle(us) { return Math.atan(us) * 180 / Math.PI; }

/* 경사면 마찰 상태: v [m/s] 아래쪽 양수
 * 정지: mg·sinθ ≤ μs·N → tanθ ≤ μs → 정지 (마찰 = mg·sinθ와 균형)
 * 미끄러짐: a = g(sinθ − μk·cosθ) — 아래쪽 양수
 * 위로 밀 때: 외력 F_up이 있으면 a = (F_up − mg·sinθ − μk·N)/m */
function slopeState(m, thetaDeg, us, uk, v, Fup) {
  const N = slopeNormal(m, thetaDeg);
  const Fg = slopeGravity(m, thetaDeg);
  const fMax = us * N;
  const fk = uk * N;
  const th = thetaDeg * Math.PI / 180;

  if (Math.abs(v) < 0.01) {
    // 정지 상태: mg·sinθ vs μs·N
    if (Fg <= fMax) {
      // 미끄러지지 않음 — 정지 마찰이 버팀
      return { moving: false, N, Fg, friction: Fg, a: 0, sliding: false, fMax, fk };
    }
    // Fg > fMax → 미끄러지기 시작
    const a = G_ACC * (Math.sin(th) - uk * Math.cos(th));
    return { moving: true, N, Fg, friction: fk, a, sliding: true, fMax, fk };
  }
  // 이미 움직이는 중
  const a = G_ACC * (Math.sin(th) - uk * Math.cos(th)) + (Fup || 0) / m;
  return { moving: true, N, Fg, friction: fk, a, sliding: true, fMax, fk };
}

/* 경사면 스텝: down [m] — 경사면 따라 내려간 거리 */
function stepSlope(blk, m, thetaDeg, us, uk, dt) {
  const st = slopeState(m, thetaDeg, us, uk, blk.v, 0);
  if (st.moving) {
    blk.v += st.a * dt;
    blk.down += blk.v * dt;
    blk.friction = st.friction;
    blk.moving = true;
  } else {
    blk.v = 0;
    blk.moving = false;
    blk.friction = st.friction;
  }
  return blk;
}

/* 수평 마찰 계수 프리셋 */
const INCLINE_PRESETS = [
  { name: "미끄러짐 (θ > θcrit)", angle: 35 },
  { name: "경계 (θ ≈ θcrit)", angle: 27 },
  { name: "버팀 (θ < θcrit)", angle: 15 },
  { name: "수평 (θ = 0°)", angle: 0 },
];

if (typeof module !== "undefined" && module.exports) {
  module.exports = { G_ACC, SURFACES, INCLINE_PRESETS, makeRng, normalForce, maxStaticF, kineticF, frictionState, stepBlock, slopeNormal, slopeGravity, slopeMaxStatic, criticalAngle, slopeState, stepSlope };
}
