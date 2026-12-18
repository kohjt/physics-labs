/* ============================================================
 * 편광 엔진 (물리학 실험 04-07)
 * 빛은 횡파 — 진동 방향이 전파 방향에 수직 (자기장 방향 방향성)
 * 편광판: 투과 축과 편광 방향 사이 각도 θ에 따라 I = I₀·cos²θ (말루스 법칙)
 * θ = 90° → 완전 차단 (교차 편광판) · θ = 0° → 완전 통과
 * 자연광 → 편광판 1개: I₀/2 (반은 통과) · 편광판 2개: 말루스 적용
 * 반사광 편광: 브루스터 각 tan θB = n (수면·유리 반사는 편광됨)
 * 3D 영화 안경·액정 디스플레이(LCD)가 이 원리
 * ============================================================ */

"use strict";

/* 말루스 법칙: 투과 세기 비율 (0~1) — θ [°] */
function malus(thetaDeg) {
  return Math.pow(Math.cos(thetaDeg * Math.PI / 180), 2);
}

/* 편광판 통과 후 세기: 자연광 I₀ → 첫 판 I₀/2, 두 번째 판 말루스 */
function throughTwoPolarizers(I0, thetaDeg) {
  return I0 * 0.5 * malus(thetaDeg);
}

/* 편광된 빛(수직 진동) 기준 세기 */
function throughPolarized(I_in, thetaDeg) { return I_in * malus(thetaDeg); }

/* 브루스터 각 [°]: tanθB = n */
function brewsterAngle(n) { return Math.atan(n) * 180 / Math.PI; }

/* 통과/차단 판정 텍스트 */
function passLevel(thetaDeg) {
  const I = malus(thetaDeg);
  if (thetaDeg >= 90 || I < 0.01) return "차단 (어둠)";
  if (I > 0.9) return "거의 완전 통과";
  return `부분 통과 (${(I * 100).toFixed(0)}%)`;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { malus, throughTwoPolarizers, throughPolarized, brewsterAngle, passLevel };
}
