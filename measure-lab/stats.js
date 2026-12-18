/* ============================================================
 * 측정 실험실 엔진 — 오차·유효숫자·최소제곱법 (물리학 실험 01-01·02·04)
 * 데이터: F [N] → 용수철 늘어남 x [cm], x = (F/k)·100 · 노이즈 N(0, σ)
 * 통계: 평균·표본 표준편차·평균의 표준오차 σ/√n
 * 최소제곱법: y = a·x + b, R², 기울기 표준오차·95% 신뢰구간
 * ============================================================ */

"use strict";

const K_SPRING = 25;              // 용수철 상수 [N/m] — F = k·x(m)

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

/* 정규 노이즈 (Box-Muller) */
function gauss(rng, sigma) {
  const u1 = Math.max(1e-9, rng()), u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2) * sigma;
}

/* 이론 늘어남 [cm]: F [N] */
function theoryX(F) { return F / K_SPRING * 100; }

/* 측정 1회: 이론값 + 우발 노이즈 (반올림은 표시 단계에서) */
function measureOnce(F, sigma, rng) { return theoryX(F) + gauss(rng, sigma); }

/* 평균·표본 표준편차(σ)·평균의 표준오차(σ/√n) */
function sampleMeanSD(vals) {
  const n = vals.length;
  if (!n) return { mean: 0, sd: 0, sem: 0, n: 0 };
  const mean = vals.reduce((a, b) => a + b, 0) / n;
  const sd = Math.sqrt(vals.reduce((s2, v) => s2 + (v - mean) * (v - mean), 0) / Math.max(1, n - 1));
  return { mean, sd, sem: sd / Math.sqrt(n), n };
}

/* 최소제곱법: y = a·x + b + 기울기 표준오차 + R²
 * se_a = sqrt( σ² / Σ(x−x̄)² ), σ² = Σr²/(n−2) */
function leastSquares(pts) {
  const n = pts.length;
  if (n < 2) return null;
  const sx = pts.reduce((s2, p) => s2 + p.x, 0), sy = pts.reduce((s2, p) => s2 + p.y, 0);
  const sxx = pts.reduce((s2, p) => s2 + p.x * p.x, 0), sxy = pts.reduce((s2, p) => s2 + p.x * p.y, 0);
  const den = n * sxx - sx * sx;
  const a = (n * sxy - sx * sy) / den;
  const b = (sy - a * sx) / n;
  // 잔차
  let ssRes = 0, ssTot = 0;
  const ybar = sy / n;
  pts.forEach(p => {
    const r = p.y - (a * p.x + b);
    ssRes += r * r;
    ssTot += (p.y - ybar) * (p.y - ybar);
  });
  const r2 = ssTot > 0 ? 1 - ssRes / ssTot : 1;
  const sigma2 = ssRes / Math.max(1, n - 2);
  const sxxC = sxx - sx * sx / n;
  const seA = sxxC > 0 ? Math.sqrt(sigma2 / sxxC) : 0;
  const seB = sxxC > 0 ? Math.sqrt(sigma2 * (1 / n + (sx / n) * (sx / n) / sxxC)) : 0;
  return { a, b, r2, seA, seB, n };
}

/* 유효 숫자 처리: 값을 오차 자리에서 반올림 (예: 24.63 ± 0.3 → 24.6 ± 0.3, 1024 ± 12 → 1020 ± 10) */
function roundWithError(val, err) {
  if (err <= 0) return { v: val, e: err };
  const dec = -Math.floor(Math.log10(err));
  const f = Math.pow(10, dec);
  return { v: Math.round(val * f) / f, e: Math.round(err * f) / f };
}

/* 계통 오차 데모: 눈금자 영점 −0.2 cm — 평균은 안 없어지고 보정해야 함 */
const SYSTEMATIC_OFFSET = -0.2;

/* 용수철 상수 역산: k = 1/기울기[m/cm]×100 — a [cm/N] → k [N/m] */
function springConst(a_cm_per_N) { return 100 / a_cm_per_N; }

if (typeof module !== "undefined" && module.exports) {
  module.exports = { K_SPRING, makeRng, gauss, theoryX, measureOnce, sampleMeanSD, leastSquares, roundWithError, SYSTEMATIC_OFFSET, springConst };
}
