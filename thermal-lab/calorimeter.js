/* ============================================================
 * 열량계 엔진 — 융해열 측정 + 열의 일당량 (물리학 실험 02-09·10)
 * ① 융해열: 0°C 얼음 m_ice를 T₁ 온도 물 m_w에 투입 → 평형온도 T_f
 *   열평형: m_w·c·(T₁ − T_f) = m_ice·(L_f + c·T_f)   (열량계 열용량 무시 모델)
 *   측정 역산: L_f = [m_w·c·(T₁ − T_f) − m_ice·c·T_f] / m_ice
 * ② 열의 일당량: 추가 질량 m, 높이 h, 반복 n → W = m·g·h·n
 *   물 M kg의 온도 상승 ΔT = W/(M·c) · 일당량 J = W/Q(cal) = 4.186 J/cal
 *   Q(cal) = ΔT[°C] × M[kg] × 1000 g/kg × 1 cal/(g·°C)
 * ============================================================ */

"use strict";

const C_WATER = 4186;          // 물 비열 [J/(kg·K)]
const L_FUSION = 334000;       // 얼음 융해열 [J/kg]
const J_PER_CAL = 4.186;       // 열의 일당량 [J/cal]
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

/* ① 평형 온도 (이론): 물이 내놓은 열 = 얼음 융해 + 데우기
 * 반환 null이면 얼음이 다 녹지 않음 (물 열 부족) */
function equilibriumT(mw, T1_C, mIce) {
  const need = mIce * L_FUSION;                       // 0°C 얼음 녹는 데 필요한 열
  const avail = mw * C_WATER * (T1_C - 0);            // 물이 0°C까지 내놓을 수 있는 열
  if (avail < need) return null;
  // m_w·c·(T1−Tf) = m_ice·(L_f + c·Tf)
  const T_f = (mw * C_WATER * T1_C - mIce * L_FUSION) / ((mw + mIce) * C_WATER);
  return T_f;
}

/* 측정 역산: 관측된 평형 온도로 L_f [J/kg] 구하기 */
function measuredLf(mw, T1_C, mIce, Tf_C) {
  return (mw * C_WATER * (T1_C - Tf_C) - mIce * C_WATER * Tf_C) / mIce;
}

/* ② 열의 일당량: 일 W = m·g·h·n → 물 M kg 온도 상승 ΔT
 * ΔT = W/(M·c) · Q(cal) = M×1000·ΔT · J = W/Q(cal) */
function jouleRise(m, h, n, M) {
  const W = m * G_ACC * h * n;
  const dT = W / (M * C_WATER);
  const Qcal = M * 1000 * dT;
  return { W, dT, Qcal, J: W / Qcal };
}

/* 온도 → 물 색 (차가움 파랑 → 미지근 빨강) */
function tempColor(T) {
  const f = Math.max(0, Math.min(1, (T - 5) / 45));
  const r = Math.round(60 + f * 190), g = Math.round(140 - f * 90), b = Math.round(220 - f * 180);
  return `rgb(${r},${g},${b})`;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { C_WATER, L_FUSION, J_PER_CAL, G_ACC, makeRng, equilibriumT, measuredLf, jouleRise, tempColor };
}
