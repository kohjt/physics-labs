/* ============================================================
 * 음극선·전자의 비전하 엔진 (물리학 실험 05-02·03)
 * ① 음극선관: 음극(−고전압)에서 전자 방출 → 양극으로 가속 → 형광판 점
 *   가속 전압 V → 전자 속도 v = √(2eV/m)
 * ② 전자의 비전하 e/m (토머슨·J.J. 1897):
 *   균일 자기장 B에 수직 입사 → 원운동 반지름 r = mv/(eB)
 *   → e/m = 2V/(B²r²) · 참값 e/m = 1.759×10¹¹ C/kg
 *   전기장 E로 속도 선택기: E/v = B (직진 조건) → e/m = 2V·E/(B²·...)
 * ============================================================ */

"use strict";

const E_CHARGE = 1.602176634e-19;
const M_E = 9.1093837015e-31;
const EM_RATIO = E_CHARGE / M_E;          // 참값 1.759e11 C/kg

/* 가속 전압 → 전자 속도 [m/s]: v = √(2eV/m) */
function accelSpeed(V) { return Math.sqrt(2 * E_CHARGE * V / M_E); }

/* 자기장 원운동 반지름 [m]: r = mv/(eB) */
function radius(B, v) { return M_E * v / (E_CHARGE * B); }

/* 비전하 역산: e/m = 2V/(B²r²) */
function emRatio(V, B, r) { return 2 * V / (B * B * r * r); }

/* 원운동 주기 [s] (속도와 무관 — 등시성) */
function orbitPeriod(B) { return 2 * Math.PI * M_E / (E_CHARGE * B); }

/* 원운동 위치 (정규화: r=1 원) — 시각화용 각도 ωt */
function orbitPos(t, B) {
  const w = 1 / orbitPeriod(B);
  return { x: Math.cos(w * t), y: Math.sin(w * t) };
}

/* 전기장 속도 선택기: 직진 조건 v = E/B — E [V/m], B [T] */
function selectorSpeed(E, B) { return E / B; }
/* 선택기 통과 여부: |v − E/B| 작으면 직진 */
function passesSelector(v, E, B, tol) { return Math.abs(v - E / B) < (tol || 0.02) * (E / B); }

/* 형광판 위치 오프셋: 자기장으로 휜 정도 ∝ r — 시각화용 */
function deflection(r) { return r; }

if (typeof module !== "undefined" && module.exports) {
  module.exports = { E_CHARGE, M_E, EM_RATIO, accelSpeed, radius, emRatio, orbitPeriod, orbitPos, selectorSpeed, passesSelector };
}
