/* 키르히호프 실험실 — 2루프 회로 KCL·KVL 해석 */
"use strict";

/* 2루프 회로: E1—R1—공유 R3—R2—E2
 * 미지: I1(좌루프), I2(우루프), I3(공유 중간 가지)
 * KCL 노드: I1 + I2 = I3
 * KVL 좌: E1 = I1·R1 + I3·R3
 * KVL 우: E2 = I2·R2 + I3·R3
 * 연립: 3 미지수 3방정식
 * I1 = [E1·(R2+R3) + E2·R3] / [(R1+R3)(R2+R3) − R3²]  (전개)
 * 더 단순히: R3 공유 전압 V3 = (E1/R1 + E2/R2) / (1/R1 + 1/R2 + 1/R3) — 밀만 (Millman) 정리
 */
function millman(E1, R1, E2, R2, R3) {
  const V3 = (E1 / R1 + E2 / R2) / (1 / R1 + 1 / R2 + 1 / R3);
  const I1 = (E1 - V3) / R1;
  const I2 = (E2 - V3) / R2;
  const I3 = V3 / R3;
  return { I1, I2, I3, V3 };
}

/* KCL 검증: 노드에서 I1 + I2 = I3 */
function kclCheck(I1, I2, I3) { return Math.abs(I1 + I2 - I3) < 1e-9; }

/* KVL 검증: 좌루프 E1 = I1·R1 + I3·R3 */
function kvlLeft(E1, I1, R1, I3, R3) { return Math.abs(E1 - I1 * R1 - I3 * R3) < 1e-9; }
function kvlRight(E2, I2, R2, I3, R3) { return Math.abs(E2 - I2 * R2 - I3 * R3) < 1e-9; }

/* 전압 하강: V = I·R */
function voltageDrop(I, R) { return I * R; }

/* 전력 소비: P = I²·R */
function powerDissipated(I, R) { return I * I * R; }

/* 각 저항 전력 */
function resistorPowers(I1, R1, I2, R2, I3, R3) {
  return { P1: powerDissipated(I1, R1), P2: powerDissipated(I2, R2), P3: powerDissipated(I3, R3) };
}

/* 총 공급 전력 = 총 소비 전력 (에너지 보존) */
function powerBalance(E1, I1, E2, I2, R1, R2, R3, I3) {
  const supplied = E1 * I1 + E2 * I2;
  const consumed = resistorPowers(I1, R1, I2, R2, I3, R3);
  const totalConsumed = consumed.P1 + consumed.P2 + consumed.P3;
  return { supplied, totalConsumed, balanced: Math.abs(supplied - totalConsumed) < 1e-6, ...consumed };
}

/* 일반화: N개 루프 회로 해석 — 가우스 소거법 (간단 3×3만 구현) */
function solve3x3(A, b) {
  const n = 3;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let i = 0; i < n; i++) {
    let maxRow = i;
    for (let k = i + 1; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[maxRow][i])) maxRow = k;
    [M[i], M[maxRow]] = [M[maxRow], M[i]];
    for (let k = i + 1; k < n; k++) {
      const f = M[k][i] / M[i][i];
      for (let j = i; j <= n; j++) M[k][j] -= f * M[i][j];
    }
  }
  const x = [0, 0, 0];
  for (let i = n - 1; i >= 0; i--) {
    x[i] = M[i][n];
    for (let j = i + 1; j < n; j++) x[i] -= M[i][j] * x[j];
    x[i] /= M[i][i];
  }
  return x;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { millman, kclCheck, kvlLeft, kvlRight, voltageDrop, powerDissipated, resistorPowers, powerBalance, solve3x3 };
}
