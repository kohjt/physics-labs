/* ============================================================
 * 엔트로피 엔진 — 두 방(뜨거운·차가운 기체)의 섞임 시뮬레이션
 * 모델: 뜨거운 분자 N개(왼쪽 방) + 차가운 분자 N개(오른쪽 방),
 *       간막이를 열면 각 분자는 이상기체처럼 자유롭게 움직임(상호작용 없음).
 * 동전 비유: 간막이를 연 뒤 어느 순간이든 "왼쪽에 있는 뜨거운 분자 수 a"는
 *       분자 N개가 각자 동전을 던져 좌/우를 고른 것과 같음 → 이항분포 B(N, ½).
 * 볼츠만 엔트로피: S = k_B · ln W
 *   상태 (a, c): W = C(N,a)·C(N,c)   (a = 왼쪽 뜨거운 수, c = 왼쪽 차가운 수)
 *   S/k_B = ln C(N,a) + ln C(N,c) → 최대 S_max/k_B = 2·ln C(N, ⌊N/2⌋)
 * 이상기체 섞임 엔트로피: ΔS = 2N·k_B·ln 2 (분자당 부피 2배 → k_B·ln 2)
 * 열역학 제2법칙: 고립계의 엔트로피는 감소하지 않는다 — 미시상태 수가 가장
 *   많은(가장 흔한) 상태인 "섞임"으로 시간이 흐르며 이동.
 * ============================================================ */

"use strict";

const KB = 1.380649e-23;                     // 볼츠만 상수 [J/K]
const HOT_SPEED = 1.0;                       // 뜨거운 분자 속력 (정규화 단위/s)
const COLD_SPEED = 0.55;                     // 차가운 분자 속력 — v ∝ √T 시각화

/* 결정론적 난수 (mulberry32) — 테스트용 */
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

/* nCr */
function comb(n, r) {
  if (r < 0 || r > n) return 0;
  let v = 1;
  for (let i = 0; i < r; i++) v = v * (n - i) / (i + 1);
  return Math.round(v);
}

/* log Γ(x) — Lanczos 근사 (큰 N의 조합 로그용) */
function logGamma(x) {
  const g = 7, c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028,
    771.32342877765313, -176.61502916214059, 12.507343278686905,
    -0.13857109526272012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - logGamma(1 - x);
  x -= 1;
  let a = c[0];
  const t = x + g + 0.5;
  for (let i = 1; i < g + 2; i++) a += c[i] / (x + i);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
}

/* ln C(n, k) — 큰 n에서도 정확 */
function lnComb(n, k) {
  if (k < 0 || k > n) return -Infinity;
  return logGamma(n + 1) - logGamma(k + 1) - logGamma(n - k + 1);
}

/* 가스 초기화: 뜨거운 N개는 왼쪽 절반 [0, 0.5), 차가운 N개는 오른쪽 (0.5, 1]
 * 좌표: x, y ∈ [0, 1] · 속력 = 온도 비례 (√T)
 * hotT/ColdT: 온도 [K] — 속력 = base·√(T/T_ref) */
const T_REF = 300;               // 기준 온도 [K]
const BASE_SPEED = 1.0;          // 300 K에서의 기준 속력

function makeGas(N, rng, hotT, coldT) {
  const r = Math.random;
  const rand = rng || r;
  const th = hotT != null ? hotT : 600;
  const tc = coldT != null ? coldT : 200;
  const mk = (x0, x1, T_K) => {
    const speed = BASE_SPEED * Math.sqrt(T_K / T_REF);
    return {
      x: x0 + rand() * (x1 - x0),
      y: 0.05 + rand() * 0.9,
      vx: (rand() < 0.5 ? -1 : 1) * speed * (0.4 + 0.6 * rand()),
      vy: (rand() < 0.5 ? -1 : 1) * speed * (0.4 + 0.6 * rand()),
      T: T_K,
    };
  };
  const hot = [], cold = [];
  for (let i = 0; i < N; i++) { hot.push(mk(0.04, 0.46, th)); cold.push(mk(0.54, 0.96, tc)); }
  return { hot, cold, N };
}

/* 온도별 분자 속력 [정규화]: v ∝ √T */
function speedAtTemp(T_K) { return BASE_SPEED * Math.sqrt(T_K / T_REF); }

/* 방 평균 온도: 특정 방(왼쪽/오른쪽)에 "현재 있는" 분자들의 속력² 평균으로 계산
 * T ∝ ⟨v²⟩ — 입자 수와 무관하게 실제 속력에서 산출 */
function meanTemp(particles, T_ref) {
  if (!particles.length) return 0;
  let sumV2 = 0;
  particles.forEach(p => { sumV2 += p.vx * p.vx + p.vy * p.vy; });
  const meanV2 = sumV2 / particles.length;
  return meanV2 * T_ref / (BASE_SPEED * BASE_SPEED);
}

/* 특정 방(x < 0.5 왼쪽, x ≥ 0.5 오른쪽)에 있는 분자들의 온도 계산 */
function roomTemp(allParticles, side, T_ref) {
  const inRoom = allParticles.filter(p => side === "left" ? p.x < 0.5 : p.x >= 0.5);
  return meanTemp(inRoom, T_ref);
}

/* 맥스웰 도깨비: 확실한 분자 분리 — 뜨거운 → 왼쪽, 차가운 → 오른쪽 강제 이동
 * 매 호출마다 전체 분자를 스캔하여 잘못된 방에 있는 분자를 반대편으로 이동 */
function demonSort(gas) {
  let moved = 0;
  gas.hot.forEach(p => {
    if (p.x >= 0.5) {
      p.x = 0.04 + Math.random() * 0.4;   // 왼쪽 방으로 강제 이동
      p.y = 0.05 + Math.random() * 0.9;
      moved++;
    }
  });
  gas.cold.forEach(p => {
    if (p.x < 0.5) {
      p.x = 0.54 + Math.random() * 0.4;   // 오른쪽 방으로 강제 이동
      p.y = 0.05 + Math.random() * 0.9;
      moved++;
    }
  });
  return moved;
}

/* 한 스텝 진행: 이동 + 벽 반사 (+ 간막이가 닫혀 있으면 중앙 반사)
 * dt: 초, open: 간막이 열림 여부 */
function stepGas(g, dt, open) {
  const all = [[g.hot, true], [g.cold, false]];
  all.forEach(([arr, isHot]) => {
    arr.forEach(p => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      // 위·아래 벽
      if (p.y < 0.02) { p.y = 0.02; p.vy = Math.abs(p.vy); }
      if (p.y > 0.98) { p.y = 0.98; p.vy = -Math.abs(p.vy); }
      // 좌우: 열렸으면 전체 상자, 닫혔으면 각자의 방
      const xMin = 0.02, xMax = 0.98;
      const mid = 0.5;
      if (p.x < xMin) { p.x = xMin; p.vx = Math.abs(p.vx); }
      if (p.x > xMax) { p.x = xMax; p.vx = -Math.abs(p.vx); }
      if (!open) {
        if (isHot && p.x > mid - 0.02) { p.x = mid - 0.02; p.vx = -Math.abs(p.vx); }
        if (!isHot && p.x < mid + 0.02) { p.x = mid + 0.02; p.vx = Math.abs(p.vx); }
      }
    });
  });
  return g;
}

/* 방별 개수 세기: a = 왼쪽 뜨거운 수, c = 왼쪽 차가운 수
 * (오른쪽 뜨거운 = N−a, 오른쪽 차가운 = N−c) */
function countSides(g) {
  let a = 0, c = 0;
  g.hot.forEach(p => { if (p.x < 0.5) a++; });
  g.cold.forEach(p => { if (p.x < 0.5) c++; });
  return { a, c };
}

/* 볼츠만 엔트로피 (k_B 단위): S/k_B = ln C(N,a) + ln C(N,c) */
function entropyKB(N, a, c) { return lnComb(N, a) + lnComb(N, c); }

/* 최대 엔트로피 (평형 a = c ≈ N/2) */
function entropyMaxKB(N) { const m = Math.floor(N / 2); return 2 * lnComb(N, m); }

/* 정규화 엔트로피 0~1 */
function entropyNorm(N, a, c) { return entropyKB(N, a, c) / entropyMaxKB(N); }

/* 이상기체 섞임 엔트로피: ΔS/k_B = 2N·ln 2 */
function mixingEntropyKB(N) { return 2 * N * Math.LN2; }

/* 스냅샷 히스토그램 이론 — 이항분포 B(N, ½): P(a) = C(N,a)/2^N */
function binomialProbs(n) {
  return Array.from({ length: n + 1 }, (_, k) => {
    const l = lnComb(n, k) - n * Math.LN2;
    return Math.exp(l);
  });
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { KB, T_REF, BASE_SPEED, makeRng, comb, logGamma, lnComb, makeGas, stepGas, countSides, entropyKB, entropyMaxKB, entropyNorm, mixingEntropyKB, binomialProbs, speedAtTemp, meanTemp, roomTemp, demonSort };
}
