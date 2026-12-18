/* ============================================================
 * 진자 실험실 엔진 — 실 진자(단진자) 주기 + 용수철 진자 에너지
 * 단진자 (작은 각도): θ(t) = θ₀·cos(ω·t), ω = √(g/L) · T = 2π√(L/g)
 *   질량·진폭 무관 (작은 각도 근사) — 10회 왕복 측정으로 오차 감소
 * 용수철 진자: x(t) = A·cos(ω·t), ω = √(k/m) · T = 2π√(m/k)
 *   에너지: PE = ½·k·x² · KE = ½·m·v² · 합 = ½·k·A² 일정
 * ============================================================ */

"use strict";

const G_ACC = 9.8;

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

/* 단진자 */
function omegaP(L) { return Math.sqrt(G_ACC / L); }
function periodP(L) { return 2 * Math.PI / omegaP(L); }
function thetaAt(L, theta0, t) { return theta0 * Math.cos(omegaP(L) * t); }
/* 주기 측정: 10회 왕복 시간 (이론) + 측정 반응 오차 */
function measurePeriodP(L, sigma, rng) {
  const T = periodP(L);
  const noise = sigma * ((rng() + rng() + rng()) / 1.5 - 1);
  return { T10: 10 * T + noise, T: T, Tmeas: (10 * T + noise) / 10 };
}

/* 용수철 진자 */
function omegaS(m, k) { return Math.sqrt(k / m); }
function periodS(m, k) { return 2 * Math.PI / omegaS(m, k); }
function xAt(m, k, A, t) { return A * Math.cos(omegaS(m, k) * t); }
function vAt(m, k, A, t) { return -A * omegaS(m, k) * Math.sin(omegaS(m, k) * t); }
/* 에너지: PE = ½kx² · KE = ½mv² (x는 중심에서의 변위) */
function springPE(k, x) { return 0.5 * k * x * x; }
function springKE(m, v) { return 0.5 * m * v * v; }
function springTotal(m, k, A) { return 0.5 * k * A * A; }

/* 주기 비율: L 4배 → 주기 2배 (단진자), m 4배 → 주기 2배 (용수철) */
function periodRatioP(L1, L2) { return periodP(L2) / periodP(L1); }
function periodRatioS(m1, m2, k) { return periodS(m2, k) / periodS(m1, k); }

if (typeof module !== "undefined" && module.exports) {
  module.exports = { G_ACC, makeRng, omegaP, periodP, thetaAt, measurePeriodP, omegaS, periodS, xAt, vAt, springPE, springKE, springTotal, periodRatioP, periodRatioS };
}
