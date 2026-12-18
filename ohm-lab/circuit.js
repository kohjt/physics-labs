/* ============================================================
 * 전기 회로 엔진 — 옴의 법칙과 저항 연결
 * 옴의 법칙: V = I·R → I = V/R [A]
 * 직렬 연결: R합 = R₁ + R₂ — 전류 동일(I₁ = I₂ = V/R합), 전압 분배
 *   V₁ = I·R₁, V₂ = I·R₂ (V = V₁ + V₂)
 * 병렬 연결: 1/R합 = 1/R₁ + 1/R₂ — 전압 동일(V₁ = V₂ = V), 전류 분배
 *   I₁ = V/R₁, I₂ = V/R₂ (I = I₁ + I₂)
 * 전력: P = V·I = I²R = V²/R [W]
 * ============================================================ */

"use strict";

/* 옴의 법칙: 전류 I [A] = V [V] / R [Ω] */
function ohmCurrent(V, R) { return R > 0 ? V / R : Infinity; }

/* 직렬 합성저항 [Ω] */
function seriesR(R1, R2) { return R1 + R2; }

/* 병렬 합성저항 [Ω] */
function parallelR(R1, R2) { return R1 * R2 / (R1 + R2); }

/* 회로 해석: mode = "single" | "series" | "parallel"
 * 반환 { Rtot, I, I1, I2, V1, V2, P } — 각 저항의 전류·전압 분배 */
function solveCircuit(mode, V, R1, R2) {
  R1 = Math.max(1, R1); R2 = Math.max(1, R2);
  if (mode === "series") {
    const Rt = seriesR(R1, R2);
    const I = V / Rt;
    return { Rtot: Rt, I, I1: I, I2: I, V1: I * R1, V2: I * R2, P: V * I };
  }
  if (mode === "parallel") {
    const Rt = parallelR(R1, R2);
    const I = V / Rt;
    return { Rtot: Rt, I, I1: V / R1, I2: V / R2, V1: V, V2: V, P: V * I };
  }
  const I = V / R1;
  return { Rtot: R1, I, I1: I, I2: 0, V1: V, V2: 0, P: V * I };
}

/* 검증: 전압 분배 합 = 전원 전압 (직렬) */
function seriesVoltageCheck(V, R1, R2) {
  const s = solveCircuit("series", V, R1, R2);
  return Math.abs(s.V1 + s.V2 - V) < 1e-9;
}

/* 검증: 전류 분배 합 = 총 전류 (병렬) */
function parallelCurrentCheck(V, R1, R2) {
  const s = solveCircuit("parallel", V, R1, R2);
  return Math.abs(s.I1 + s.I2 - s.I) < 1e-9;
}

/* 전력 [W] */
function power(V, R) { return V * V / R; }

/* 전자 이동 시각화용: 전류에 비례한 이동 속도 (정규화) */
function electronSpeed(I) { return Math.min(3, I * 0.6); }

/* 전류계 바늘 각도 (최대 3 A 스케일) */
function ammeterAngle(I, Imax) {
  const mx = Imax || 3;
  return Math.max(-1, Math.min(1, I / mx)) * (Math.PI * 0.4);
}

/* 전압계 바늘 각도 (최대 12 V 스케일) */
function voltmeterAngle(V, Vmax) {
  const mx = Vmax || 12;
  return Math.max(-1, Math.min(1, V / mx)) * (Math.PI * 0.4);
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { ohmCurrent, seriesR, parallelR, solveCircuit, seriesVoltageCheck, parallelCurrentCheck, power, electronSpeed, ammeterAngle, voltmeterAngle };
}
