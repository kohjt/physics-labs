/* ============================================================
 * 델타-와이 변환 엔진 — Δ ↔ Y 등가 변환 (3단자 저항망)
 * 델타(Δ): 삼각형 연결 — R12, R23, R31
 * 와이(Y): 별 모양 연결 — R1, R2, R3 (공통 노드에서 출발)
 *
 * Δ → Y 변환:
 *   R1 = R12·R31 / (R12 + R23 + R31)
 *   R2 = R12·R23 / (R12 + R23 + R31)
 *   R3 = R23·R31 / (R12 + R23 + R31)
 *
 * Y → Δ 변환:
 *   R12 = R1·R2 + R2·R3 + R3·R1 / R3 = ΣP / R3
 *   R23 = ΣP / R1
 *   R31 = ΣP / R2
 *   (ΣP = R1·R2 + R2·R3 + R3·R1)
 *
 * 목적: 복잡한 저항망을 직렬·병렬로 단순화 — 두 단자 등가 저항이 동일해야 함
 * ============================================================ */

"use strict";

/* Δ → Y 변환 */
function deltaToWye(R12, R23, R31) {
  const S = R12 + R23 + R31;
  return {
    R1: R12 * R31 / S,
    R2: R12 * R23 / S,
    R3: R23 * R31 / S,
  };
}

/* Y → Δ 변환 */
function wyeToDelta(R1, R2, R3) {
  const S = R1 * R2 + R2 * R3 + R3 * R1;
  return {
    R12: S / R3,
    R23: S / R1,
    R31: S / R2,
  };
}

/* Δ ↔ Y 왕복 등가성 확인 */
function roundTrip(D12, D23, D31) {
  const w = deltaToWye(D12, D23, D31);
  const d = wyeToDelta(w.R1, w.R2, w.R3);
  const eps = 1e-9;
  return {
    ok: Math.abs(d.R12 - D12) < eps && Math.abs(d.R23 - D23) < eps && Math.abs(d.R31 - D31) < eps,
    original: { R12: D12, R23: D23, R31: D31 },
    wye: w,
    back: d,
  };
}

/* 두 단자 등가 저항 — 터미널 A-B 사이 (C 개방)
 * Δ: R12 ∥ (R23 + R31)
 * Y: R1 + R2
 */
function resistanceAB_delta(R12, R23, R31) {
  const p = (R12 * (R23 + R31)) / (R12 + R23 + R31);
  return p;
}
function resistanceAB_wye(R1, R2, R3) {
  return R1 + R2;
}

/* 두 단자 등가 저항 — 터미널 A-B 사이 (C 단락)
 * Δ: R12 ∥ R23 ∥ R31... 아니, C 단락이면 R23과 R31이 병렬된 후 R12와 직렬
 * 정확히: A-B에 전압 인가, C가 B에 연결 → R12가 A-B 직접 경로, R31+R23이 우회 경로
 * R_AB = R12 ∥ (R31 + R23)
 */
function resistanceAB_delta_shortC(R12, R23, R31) {
  return (R12 * (R23 + R31)) / (R12 + R23 + R31);
}
function resistanceAB_wye_shortC(R1, R2, R3) {
  return R1 + R2;
}

/* 대칭 델타 (모든 저항 동일 R): Y 등가 = R/3 */
function symmetricDelta(R) {
  return { R1: R / 3, R2: R / 3, R3: R / 3 };
}
/* 대칭 와이 (모든 저항 동일 R): Δ 등가 = 3R */
function symmetricWye(R) {
  return { R12: 3 * R, R23: 3 * R, R31: 3 * R };
}

/* 직렬 등가 저항 */
function seriesR(rs) { return rs.reduce((a, b) => a + b, 0); }
/* 병렬 등가 저항 */
function parallelR(rs) { return 1 / rs.reduce((a, b) => a + 1 / b, 0); }

if (typeof module !== "undefined" && module.exports) {
  module.exports = { deltaToWye, wyeToDelta, roundTrip, resistanceAB_delta, resistanceAB_wye, symmetricDelta, symmetricWye, seriesR, parallelR };
}
