/* ============================================================
 * 동전 확률 엔진 — 동전 N개 던지기 (이상적 모델)
 * 각 동전: 앞면 확률 p = 1/2 (앞·뒤 동일)
 * 한 번 시행 = N개 동전 던져 앞면 개수 k (0~N)를 기록
 * 누적하면 이항분포 B(N, 1/2)에 수렴:
 *   P(k) = C(N,k)·(1/2)^N
 *   표본 평균 → N·p = N/2, 표본 분산 → N·p·(1−p) = N/4
 * ============================================================ */

"use strict";

const COIN_P = 1 / 2;                        // 앞면 확률 (이상적)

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

/* nCr — 이항계수 */
function comb(n, r) {
  if (r < 0 || r > n) return 0;
  let v = 1;
  for (let i = 0; i < r; i++) v = v * (n - i) / (i + 1);
  return Math.round(v);
}

/* 동전 n개 한 번 던지기 → 앞면 개수 k (0~n) */
function tossCoins(rng, n, p) {
  const pr = p != null ? p : COIN_P;
  let k = 0;
  for (let i = 0; i < n; i++) if (rng() < pr) k++;
  return k;
}

/* 이론 확률 배열 [P(0), P(1), …, P(n)] — 이항분포 B(n, p) */
function binomialProbs(n, p) {
  const pr = p != null ? p : COIN_P;
  return Array.from({ length: n + 1 }, (_, k) => comb(n, k) * Math.pow(pr, k) * Math.pow(1 - pr, n - k));
}

/* N번 시행 기대 횟수 */
function expectedCounts(n, N, p) { return binomialProbs(n, p).map(pr => pr * N); }

/* 표본 평균·분산 (counts: 길이 n+1) */
function sampleStats(counts) {
  const N = counts.reduce((a, b) => a + b, 0);
  if (!N) return { mean: 0, varr: 0, trials: 0 };
  let mean = 0;
  counts.forEach((c, k) => { mean += c * k; });
  mean /= N;
  let varr = 0;
  counts.forEach((c, k) => { varr += c * (k - mean) * (k - mean); });
  varr /= N;
  return { mean, varr, trials: N };
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { COIN_P, makeRng, comb, tossCoins, binomialProbs, expectedCounts, sampleStats };
}
