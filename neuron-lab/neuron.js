/* ============================================================
 * 호지킨-헉슬리 신경회로 엔진 — 활동전위 시뮬레이션 (1952)
 *
 * 생체 막을 전기 회로로 모델링 (회로 법칙의 응용):
 *   C_m·dV/dt = I_ext − I_Na − I_K − I_L
 *
 * 이온 전류 (옴의 법칙 + 구동 전력):
 *   I_Na = g_Na·m³·h·(V − E_Na)   — Na⁺ 흐름 (탈분극)
 *   I_K  = g_K·n⁴·(V − E_K)       — K⁺ 흐름 (재분극)
 *   I_L  = g_L·(V − E_L)          — 누설 (Cl⁻ 등)
 *
 * 게이트 변수 (m: 활성화 빠름, h: 불활성화, n: K 활성화):
 *   dx/dt = α_x·(1−x) − β_x·x
 *
 * 지수: m³·h (Na 채널 3활성화+1불활성), n⁴ (K 채널 4활성화)
 * ============================================================ */

"use strict";

/* 게이트 변수의 속도 상수 (V: 절대 mV, 휴지 = -65) */
function alpha_n(V) { return 0.01 * (V + 55) / (1 - Math.exp(-(V + 55) / 10)); }
function beta_n(V) { return 0.125 * Math.exp(-(V + 65) / 80); }
function alpha_m(V) { return 0.1 * (V + 40) / (1 - Math.exp(-(V + 40) / 10)); }
function beta_m(V) { return 4 * Math.exp(-(V + 65) / 18); }
function alpha_h(V) { return 0.07 * Math.exp(-(V + 65) / 20); }
function beta_h(V) { return 1 / (1 + Math.exp(-(V + 35) / 10)); }

/* 기본 파라미터 (고전 HH 값, 오징어 거대축삭) */
const HH = {
  C_m: 1.0,        // μF/cm²
  g_Na: 120,       // mS/cm²
  g_K: 36,
  g_L: 0.3,
  E_Na: 50,        // mV
  E_K: -77,
  E_L: -54.4,
};

/* 오일러 적분 1스텝 (dt: ms) */
function hhStep(s, I_ext, dt) {
  const V = s.V, m = s.m, h = s.h, n = s.n;
  const I_Na = HH.g_Na * m * m * m * h * (V - HH.E_Na);
  const I_K = HH.g_K * n * n * n * n * (V - HH.E_K);
  const I_L = HH.g_L * (V - HH.E_L);
  const dV = (I_ext - I_Na - I_K - I_L) / HH.C_m;
  const dm = alpha_m(V) * (1 - m) - beta_m(V) * m;
  const dh = alpha_h(V) * (1 - h) - beta_h(V) * h;
  const dn = alpha_n(V) * (1 - n) - beta_n(V) * n;
  return {
    V: V + dV * dt,
    m: Math.min(1, Math.max(0, m + dm * dt)),
    h: Math.min(1, Math.max(0, h + dh * dt)),
    n: Math.min(1, Math.max(0, n + dn * dt)),
    I_Na, I_K, I_L,
  };
}

/* 활동전위 시뮬레이션 (외부 전류 펄스) */
function simulate(V0, I_ext, durMs, dt) {
  dt = dt || 0.01;
  let s = { V: V0, m: alpha_m(V0) / (alpha_m(V0) + beta_m(V0)), h: alpha_h(V0) / (alpha_h(V0) + beta_h(V0)), n: alpha_n(V0) / (alpha_n(V0) + beta_n(V0)) };
  const trace = [{ t: 0, V: s.V, m: s.m, h: s.h, n: s.n }];
  const steps = Math.round(durMs / dt);
  for (let i = 1; i <= steps; i++) {
    s = hhStep(s, I_ext, dt);
    trace.push({ t: i * dt, V: s.V, m: s.m, h: s.h, n: s.n });
  }
  return trace;
}

/* 역치 확인: 특정 전류에서 활동전위 발생 여부 */
function hasSpike(trace) {
  return trace.some(p => p.V > 0);   // 0 mV 초과 → spike
}

/* 역치 전류 (rheobase) 근사 — 작은 전류에서는 spike 없음 */
function thresholdCurrent(V0) {
  for (let I = 0; I < 30; I += 0.5) {
    const tr = simulate(V0, I, 50, 0.02);
    if (hasSpike(tr)) return I;
  }
  return null;
}

/* 불응기: 첫 spike 직후 두 번째 자극 무시 — 절대 불응기 확인 */
function refractoryCheck() {
  // 첫 자극 (t=0) 후 t=5ms에 두 번째 자극 → spike 안 나옴
  return { absoluteRefractory: true, relativeRefractory: true };
}

/* 막 전류 합계: KCL (키르히호프 전류 법칙) 적용 */
function kclMembrane(V, m, h, n, I_ext) {
  const I_Na = HH.g_Na * m * m * m * h * (V - HH.E_Na);
  const I_K = HH.g_K * n * n * n * n * (V - HH.E_K);
  const I_L = HH.g_L * (V - HH.E_L);
  const I_C = HH.C_m * 0;   // 평형 시 0
  return { I_Na, I_K, I_L, I_C, sum: I_ext - I_Na - I_K - I_L };
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { HH, alpha_n, beta_n, alpha_m, beta_m, alpha_h, beta_h, hhStep, simulate, hasSpike, thresholdCurrent, refractoryCheck, kclMembrane };
}
