/* ============================================================
 * 브리지·내부저항 엔진 (물리학 실험 03-04·05)
 * ① 휘트스톤 브리지: R1·R2·R3·R4 — 평형 조건 R1/R2 = R3/R4 (I_galvo = 0)
 *    미지 저항 측정: Rx = Rs·(L2/L1) — 슬라이드 와이어 비율
 * ② 건전지 내부 저항: V = E − I·r (단자 전압 하강) — V–I 직선의 기울기
 *    r = |slope| · EMF = y절편 · 수차: Isc = E/r
 * ============================================================ */

"use strict";

/* 휘트스톤 브리지 전류 [정규화]: 각 팔 저항 R1·R2·Rx·Rs, 전원 V */
function bridgeGalvo(R1, R2, Rx, Rs, V) {
  const I1 = V / (R1 + Rx);        // 좌측 가지
  const I2 = V / (R2 + Rs);        // 우측 가지
  const vA = V * Rx / (R1 + Rx);   // 노드 A (R1–Rx 사이)
  const vB = V * Rs / (R2 + Rs);   // 노드 B (R2–Rs 사이)
  return { I1, I2, vA, vB, galvo: vA - vB };
}

/* 브리지 평형 판정 */
function bridgeBalanced(R1, R2, Rx, Rs) {
  return Math.abs(R1 / R2 - Rx / Rs) < 1e-9;
}

/* 슬라이드 와이어 미지 저항: Rx = Rs·L2/L1 (평형점에서) */
function slideWireRx(Rs, L1, L2) { return Rs * L2 / L1; }

/* 건전지 단자 전압: V = E − I·r */
function terminalV(EMF, r, I) { return EMF - I * r; }

/* V–I 직선: 기울기 −r, 절편 E — I [A] 목록에서 (V,I) 측정 */
function fitVI(Ilist, EMF, r) {
  return Ilist.map(I => ({ I, V: terminalV(EMF, r, I) }));
}

/* EMF·r 역산: 두 점 (I1,V1)·(I2,V2) → r = −ΔV/ΔI, E = V1 + r·I1 */
function solveInternalR(I1, V1, I2, V2) {
  const r = -(V2 - V1) / (I2 - I1);
  return { r, EMF: V1 + r * I1 };
}

/* 단락 전류 */
function shortCircuit(EMF, r) { return EMF / r; }

if (typeof module !== "undefined" && module.exports) {
  module.exports = { bridgeGalvo, bridgeBalanced, slideWireRx, terminalV, fitVI, solveInternalR, shortCircuit };
}
