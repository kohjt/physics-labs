/* ============================================================
 * 낙하 운동 엔진 — 자유 낙하와 역학적 에너지 보존
 * 등가속도 운동 (중력 가속도 g = 9.8 m/s², 아래 방향 +):
 *   v = g·t (속도) · h = ½·g·t² (떨어진 거리) · v² = 2·g·h
 * 낙하 시간: t = √(2·h/g) · 착지 속도: v = √(2·g·h)
 * 역학적 에너지 보존 (공기 저항 없음):
 *   위치에너지 PE = m·g·h · 운동에너지 KE = ½·m·v²
 *   PE + KE = 일정 (낙하 중 PE가 KE로 완전히 전환)
 * 중력 가속도 측정: g = 2·h/t² (높이 h, 낙하 시간 t 측정)
 * ============================================================ */

"use strict";

const G_ACC = 9.8;              // 중력 가속도 [m/s²]

/* 결정론적 난수 (mulberry32) */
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

/* 낙하 상태 초기화: 높이 h [m], 질량 m [kg] */
function makeDrop(h, m) {
  return { h0: h, h, m, t: 0, v: 0, landed: false };
}

/* 한 스텝: dt [s] — 등가속도 운동의 닫힌 형식 해 사용
 *   h(t) = h0 − ½·g·t² · v(t) = g·t
 * (해석해라서 어떤 dt에서도 PE + KE가 수치 오차 없이 정확히 보존됨) */
function stepDrop(d, dt) {
  if (d.landed) return d;
  const tLand = Math.sqrt(2 * d.h0 / G_ACC);
  const t = Math.min(d.t + dt, tLand);
  d.t = t;
  d.v = G_ACC * t;
  d.h = d.h0 - 0.5 * G_ACC * t * t;
  if (t >= tLand) {
    d.h = 0;
    d.v = Math.sqrt(2 * G_ACC * d.h0);
    d.landed = true;
  }
  return d;
}

/* 이론값들 */
function fallTime(h) { return Math.sqrt(2 * h / G_ACC); }
function landingSpeed(h) { return Math.sqrt(2 * G_ACC * h); }
function speedAt(t) { return G_ACC * t; }
function distanceAt(t) { return 0.5 * G_ACC * t * t; }

/* 역학적 에너지 [J]: PE = mgh, KE = ½mv² */
function potentialE(d) { return d.m * G_ACC * d.h; }
function kineticE(d) { return 0.5 * d.m * d.v * d.v; }
function totalE(d) { return potentialE(d) + kineticE(d); }

/* 중력 가속도 추정: g = 2h/t² (+ 측정 오차 포함 가능) */
function estimateG(h, t) { return 2 * h / (t * t); }

/* 측정 실험 시뮬레이션: 반응·측정 오차 σt 포함, n회 측정 통계
 * 반환 { gEst, gErr, times[] } — 오차의 영향(유효 숫자·평균) 교육용 */
function measureG(h, sigmaT, n, rng) {
  const rand = rng || Math.random;
  const tTrue = fallTime(h);
  const times = [];
  let sum = 0, sumSq = 0;
  for (let i = 0; i < n; i++) {
    // Box-Muller 근사: 3회 평균으로 정규 근사
    const noise = sigmaT * ((rand() + rand() + rand()) / 1.5 - 1);
    const t = tTrue + noise;
    times.push(t);
    const g = estimateG(h, t);
    sum += g; sumSq += g * g;
  }
  const gEst = sum / n;
  const gErr = Math.sqrt(Math.max(0, sumSq / n - gEst * gEst));
  return { gEst, gErr, times, tTrue };
}

/* 속력을 √(2gh)에서 얻기: v² = 2gh 확인 */
function speedSquaredCheck(h) {
  const v = landingSpeed(h);
  return Math.abs(v * v - 2 * G_ACC * h) < 1e-9;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { G_ACC, makeRng, makeDrop, stepDrop, fallTime, landingSpeed, speedAt, distanceAt, potentialE, kineticE, totalE, estimateG, measureG, speedSquaredCheck };
}
