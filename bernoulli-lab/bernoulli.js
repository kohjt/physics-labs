/* 베르누이·토리첼리 엔진 */
"use strict";

/* 토리첼리 정리: v = √(2gh) */
function torricelli(h, g) { g = g || 9.8; return Math.sqrt(2 * g * h); }

/* 분출: 수면 높이 H, 구멍 높이 h → 속도 v, 낙하시간 t, 수평거리 x */
function jetRange(H, h, g) {
  g = g || 9.8;
  const v = torricelli(h, g);
  const t = Math.sqrt(2 * (H - h) / g);
  return { v, t, x: v * t };
}

/* 최대 분출 거리는 h = H/2 일 때 x = H */
function maxRangeHeight(H) { return H / 2; }

/* 연속 방정식: A₁v₁ = A₂v₂ → v₂ */
function continuity(A1, v1, A2) { return A1 * v1 / A2; }

/* 베르누이 방정식으로 두 지점의 압력차 계산 */
function bernoulliPressure(P1, rho, v1, v2, y1, y2, g) {
  g = g || 9.8;
  return P1 + 0.5 * rho * (v1 * v1 - v2 * v2) + rho * g * (y1 - y2);
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { torricelli, jetRange, maxRangeHeight, continuity, bernoulliPressure };
}
