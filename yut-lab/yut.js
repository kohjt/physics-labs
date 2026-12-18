/* ============================================================
 * 윷놀이 확률 엔진 — 윷가락 4개 던지기 (이상적 모델)
 * 각 윷가락: 뒷면(원면) 확률 p = 2/3, 앞면(평면) 확률 q = 1/3
 * 결과: **뒷면이 위로 오는 개수** k = 0,1,2,3,4
 *   k=1 → 도(1칸) · k=2 → 개(2칸) · k=3 → 걸(3칸) · k=4 → 윷(4칸)
 *   k=0 (모두 앞면) → 모(5칸)
 * 이론 확률 (이항분포 B(4, 2/3)):
 *   P(k) = C(4,k)·(2/3)^k·(1/3)^(4−k)
 *   모 1/81 ≈ 1.23% · 도 8/81 ≈ 9.88% · 개 24/81 ≈ 29.63%
 *   걸 32/81 ≈ 39.51% · 윷 16/81 ≈ 19.75%
 * ============================================================ */

"use strict";

const YUT_BACK = 2 / 3;                      // 윷가락 뒷면(원면) 확률 — 앞면(평면)은 1/3
const YUT_NAMES = ["모", "도", "개", "걸", "윷"];   // k = 뒷면 개수 순
const YUT_MOVES = [5, 1, 2, 3, 4];           // 이동 칸수 (모 5칸)

/* 결정론적 난수 (mulberry32) — 테스트·재현용 */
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

/* 윷가락 4개 한 번 던지기 → 뒷면 개수 k (0~4)
 * rng: 난수 함수, p: 뒷면 확률 (기본 2/3) */
function tossYut(rng, p) {
  const pr = p != null ? p : YUT_BACK;
  let k = 0;
  for (let i = 0; i < 4; i++) if (rng() < pr) k++;
  return k;
}

/* 이론 확률 배열 [P(모), P(도), P(개), P(걸), P(윷)] — 이항분포 B(4, 2/3)
 * k = 뒷면 개수: 모=k0 · 도=k1 · 개=k2 · 걸=k3 · 윷=k4 */
function theoryYut(p) {
  const pr = p != null ? p : YUT_BACK;
  const q = 1 - pr;
  return [0, 1, 2, 3, 4].map(k => comb(4, k) * Math.pow(pr, k) * Math.pow(q, 4 - k));
}

/* N번 시행 기대 횟수 */
function expectedCounts(N, p) { return theoryYut(p).map(pr => pr * N); }

/* 분수 표기 (기약분수, 뒷면 2/3 기준): 모 1/81 · 도 8/81 · 개 24/81 · 걸 32/81 · 윷 16/81 */
function theoryFractions() { return [1, 8, 24, 32, 16].map(v => `${v}/81`); }

/* 기대 이동 칸수 = Σ P(k)·칸수 */
function expectedMove(p) {
  const t = theoryYut(p);
  return t.reduce((s2, pr, k) => s2 + pr * YUT_MOVES[k], 0);
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { YUT_BACK, YUT_NAMES, YUT_MOVES, makeRng, comb, tossYut, theoryYut, expectedCounts, theoryFractions, expectedMove };
}
