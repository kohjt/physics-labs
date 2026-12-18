/* ============================================================
 * 열역학 제2법칙 엔진 — 엔트로피 분석으로 가능/불가능 판정
 *
 * 열역학 제2법칙: 고립계의 엔트로피는 감소하지 않는다
 *   ΔS_total = ΔS_H + ΔS_C ≥ 0 (열의 흐름에 따른 총 엔트로피 변화)
 *
 * 4가지 시나리오:
 * ① 자연 열흐름 (고온→저온):   ΔS = Q(1/T_C − 1/T_H) > 0 ✓ 항상 가능
 * ② 역방향 열흐름 (저온→고온): ΔS = Q(1/T_H − 1/T_C) < 0 ✗ 자발적 불가능
 *    → 외부에서 일 W를 해야만 가능 (냉장고·에어컨의 원리)
 * ③ 100% 일 변환:             ΔS = −Q/T_H < 0 ✗ 불가능
 *    → 열기관이 차가운 열원에 열을 버리지 않으면 엔트로피 감소
 * ④ 열기관 (정상):            ΔS = −Q_H/T_H + Q_C/T_C ≥ 0 ✓
 *    → η ≤ η_Carnot일 때만 성립
 * ============================================================ */

"use strict";

/* 자연 열흐름 (고온→저온): Q가 T_H에서 T_C로 이동 */
function naturalFlow(Q, T_H, T_C) {
  const dS_H = -Q / T_H;               // 고온 열원이 잃은 엔트로피
  const dS_C = Q / T_C;                // 저온 열원가 얻은 엔트로피
  const dS = dS_H + dS_C;              // 총 엔트로피 변화
  return { dS_H, dS_C, dS, possible: dS >= 0, work: 0 };
}

/* 역방향 열흐름 (저온→고온) — 외부 일 W 없이 */
function reverseFlow(Q, T_H, T_C) {
  const dS_C = -Q / T_C;               // 저온 열원이 잃은 엔트로피
  const dS_H = Q / T_H;                // 고온 열원가 얻은 엔트로피
  const dS = dS_H + dS_C;              // 총 엔트로피 변화 (음수!)
  return { dS_H, dS_C, dS, possible: dS >= 0, work: 0 };
}

/* 역방향 열흐름 + 외부 일 W (냉장고) */
function reverseFlowWithWork(Q, T_H, T_C, W) {
  const dS_C = -Q / T_C;
  const dS_H = Q / T_H;
  const dS_env = W / T_C;              // 외부(환경)에 일이 열로 전환될 때
  const dS = dS_H + dS_C + dS_env;
  return { dS_H, dS_C, dS_env, dS, possible: dS >= 0, work: W };
}

/* 100% 일 변환: 열이 T_H에서 나오지만 전부 W로 (Q_C = 0) */
function allToWork(Q, T_H) {
  const dS_H = -Q / T_H;
  const dS = dS_H;                     // Q_C = 0이므로 ΔS = −Q/T_H < 0
  return { dS_H, dS_C: 0, dS, possible: dS >= 0, work: Q };
}

/* 열기관: Q_H 공급, η 효율로 W 추출, Q_C 버림 */
function heatEngine(Q_H, T_H, T_C, eta) {
  const W = Q_H * eta;
  const Q_C = Q_H - W;
  const dS_H = -Q_H / T_H;
  const dS_C = Q_C / T_C;
  const dS = dS_H + dS_C;
  return { dS_H, dS_C, dS, possible: dS >= 0, work: W, Q_C, eta };
}

/* 카르노 효율 */
function carnotEff(T_H, T_C) {
  if (T_H <= T_C) return 0;
  return 1 - T_C / T_H;
}

/* 엔트로피 개념: ΔS = Q/T (가역 열 전달) */
function entropyChange(Q, T) { return Q / T; }

/* 열흐름이 자발적인 조건: T_H > T_C이면 ΔS > 0 */
function spontaneousHeatFlow(T_H, T_C) { return T_H > T_C; }

/* 역방향 열흐름에 필요한 최소 일 (냉장고): W_min = Q·(T_H − T_C)/T_C */
function minWorkForReverse(Q, T_H, T_C) {
  return Q * (T_H - T_C) / T_C;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { naturalFlow, reverseFlow, reverseFlowWithWork, allToWork, heatEngine, carnotEff, entropyChange, spontaneousHeatFlow, minWorkForReverse };
}
