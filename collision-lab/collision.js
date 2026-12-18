/* ============================================================
 * 충돌 엔진 — 일차원 충돌·운동량 보존 (물리학 실험 02-07)
 * 충돌 후 속도 (탄성계수 e: 0 완전비탄성 ~ 1 완전탄성):
 *   v1' = ((m1 − e·m2)·v1 + (1+e)·m2·v2) / (m1+m2)
 *   v2' = ((m2 − e·m1)·v2 + (1+e)·m1·v1) / (m1+m2)
 * 운동량 보존: m1v1 + m2v2 = m1v1' + m2v2' (e와 무관 항상)
 * 운동에너지 손실: ΔKE = (1−e²)·(m1m2/(m1+m2))·(v1−v2)²/2
 * 충격량: J₁ = m1·(v1' − v1) = −J₂ (작용·반작용)
 * ============================================================ */

"use strict";

/* 충돌 후 속도 */
function collide1D(m1, v1, m2, v2, e) {
  const M = m1 + m2;
  const v1p = ((m1 - e * m2) * v1 + (1 + e) * m2 * v2) / M;
  const v2p = ((m2 - e * m1) * v2 + (1 + e) * m1 * v1) / M;
  return { v1p, v2p };
}

/* 운동량 */
function momentum(m, v) { return m * v; }

/* 총 운동량 (충돌 전후 동일) */
function totalP(m1, v1, m2, v2) { return m1 * v1 + m2 * v2; }

/* 운동에너지 */
function kineticE(m, v) { return 0.5 * m * v * v; }
function totalKE(m1, v1, m2, v2) { return kineticE(m1, v1) + kineticE(m2, v2); }

/* 운동에너지 손실 [J] */
function keLoss(m1, v1, m2, v2, e) {
  return (1 - e * e) * (m1 * m2 / (m1 + m2)) * (v1 - v2) * (v1 - v2) / 2;
}

/* 충격량 [kg·m/s]: 물체 1이 받은 것 (음수 = 충돌로 감속) */
function impulse1(m1, v1, m2, v2, e) {
  const { v1p } = collide1D(m1, v1, m2, v2, e);
  return m1 * (v1p - v1);
}

/* 탄성계수 역산: e = (v2' − v1')/(v1 − v2) — 멀어짐/가까워짐 */
function restitution(v1, v2, v1p, v2p) {
  const rel = v1 - v2;
  return rel !== 0 ? (v2p - v1p) / rel : 0;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { collide1D, momentum, totalP, kineticE, totalKE, keLoss, impulse1, restitution };
}
