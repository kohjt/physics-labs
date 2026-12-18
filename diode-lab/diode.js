/* ============================================================
 * 다이오드 엔진 — p-n 접합 특성·정류 (물리학 실험 03-10)
 * 순방향 특성 (쇼클리 근사): I = I_s·(e^(V/(n·V_T)) − 1), V_T ≈ 25.85 mV, n ≈ 1.8
 * 실용 근사: V > 0.7 V 문턱 이후 급증, 역방향 차단
 * 정류:
 *   반파: v_out = v > 0.7 ? v − 0.7 : 0 (다이오드 1개)
 *   전파(브리지): v_out = |v| > 0.7 ? |v| − 0.7 : 0 (다이오드 4개)
 * 평균값: 반파 ≈ (Vp − 0.7)/π · 전파 ≈ 2(Vp − 0.7)/π
 * ============================================================ */

"use strict";

const V_TH = 0.7;              // 실리콘 다이오드 문턱 전압 [V]
const I_S = 1e-9;              // 포화 전류 [A]
const N_IDEAL = 1.8;
const V_T = 0.02585;           // 열전압 [V]

/* 쇼클리 다이오드 방정식: I [A] — V [V] */
function diodeCurrent(V) {
  const x = V / (N_IDEAL * V_T);
  if (x > 50) return I_S * Math.exp(50);
  return I_S * (Math.exp(Math.max(-50, x)) - 1);
}

/* 실용 출력 근사 (정류 회로): 문턱 전압 강하 반영 */
function halfWave(v) { return v > V_TH ? v - V_TH : 0; }
function fullWave(v) { const a = Math.abs(v); return a > V_TH ? a - V_TH : 0; }

/* 평균 출력 전압 [V] — 정확식 (문턱 V_d 강하 반영): 반파 = Vp/π − V_d/2 · 전파 = 2Vp/π − V_d */
function avgHalf(Vp) { return Vp > V_TH ? Vp / Math.PI - V_TH / 2 : 0; }
function avgFull(Vp) { return Vp > V_TH ? 2 * Vp / Math.PI - V_TH : 0; }

/* 수치 적분으로 평균 계산 (근사식 검증용) */
function avgNumeric(fn, Vp) {
  const N = 2000;
  let sum = 0;
  for (let i = 0; i < N; i++) {
    const v = Vp * Math.sin(2 * Math.PI * i / N);
    sum += fn(v);
  }
  return sum / N;
}

/* 특성 곡선 샘플: V −20 mV ~ 1.2 V */
function curveSamples() {
  const pts = [];
  for (let V = -0.02; V <= 1.2; V += 0.01) pts.push({ V, I: diodeCurrent(V) });
  return pts;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { V_TH, I_S, diodeCurrent, halfWave, fullWave, avgHalf, avgFull, avgNumeric, curveSamples };
}
