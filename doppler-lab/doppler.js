/* 도플러 엔진 — 음파 도플러 효과 */
"use strict";

/* 관측 주파수: 정지 음원·이동 관측자 f' = f(v ± v_o)/v
 * 이동 음원·정지 관측자 f' = f·v/(v ∓ v_s)
 * 접근(+ 가까워짐): 주파수 상승 · 멀어짐: 하강 */
function dopplerObserved(f, v, vo, vs, approaching) {
  // vs: 음원 속도(관측자 쪽 양수), vo: 관측자 속도(음원 쪽 양수)
  if (approaching) return f * (v + vo) / (v - vs);
  return f * (v - vo) / (v + vs);
}

/* 파장 변화: λ' = (v ∓ v_s)/f */
function dopplerWavelength(f, v, vs, approaching) {
  return approaching ? (v - vs) / f : (v + vs) / f;
}

/* 마하 수: 음속 배수 — 초음속이면 충격파(소닉붐) */
function machNumber(vs, v) { return vs / v; }
function isSupersonic(vs, v) { return vs > v; }

/* 마하 원뿔 각도: sin θ = v/vs (초음속일 때만) */
function machConeAngle(vs, v) {
  if (vs <= v) return null;
  return Math.asin(v / vs);
}

/* 파동면 수렴/발산 — 파장 압축·신장 비율 */
function wavelengthRatio(v, vs, approaching) {
  return approaching ? v / (v - vs) : v / (v + vs);
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { dopplerObserved, dopplerWavelength, machNumber, isSupersonic, machConeAngle, wavelengthRatio };
}
