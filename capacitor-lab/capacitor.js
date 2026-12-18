/* ============================================================
 * 축전기 실험실 엔진 (물리학 실험 03-02)
 * C = εr·ε0·A/d · Q = C·V · U = ½·C·V²
 * 연결 모드: V 일정 — d 변경 시 Q = C(t)·V
 * 분리 모드: Q 일정 — d 변경 시 V = Q/C(t)
 * 단위: A [cm²]→[m²] = /1e4 · d [mm]→[m] = /1000 · C [F] → pF ×1e12
 * ============================================================ */

"use strict";

const EPS0 = 8.854e-12;      // 진공 유전율 [F/m]

/* 전기용량 [F]: A [cm²], d [mm], εr */
function capacitance(A_cm2, d_mm, er) {
  return er * EPS0 * (A_cm2 / 1e4) / (d_mm / 1000);
}

/* 충전 전하 [C] */
function chargeQ(C, V) { return C * V; }

/* 저장 에너지 [J] */
function storedU(C, V) { return 0.5 * C * V * V; }

/* 분리 후 전압 [V]: Q 일정 — d 변화 */
function voltageAfterDisconnect(Q, C_new) { return Q / C_new; }

/* 판 사이 끌어당기는 힘 [N] (일정 V): F = ½·ε0·εr·A·(V/d)² */
function plateForce(A_cm2, d_mm, er, V) {
  const A = A_cm2 / 1e4, d = d_mm / 1000;
  return 0.5 * er * EPS0 * A * Math.pow(V / d, 2);
}

/* 표시용: F → pF */
const toPF = C => C * 1e12;
/* 표시용: C → nC (V 곱한 충전) */
const toNC = Q => Q * 1e9;

if (typeof module !== "undefined" && module.exports) {
  module.exports = { EPS0, capacitance, chargeQ, storedU, voltageAfterDisconnect, plateForce, toPF, toNC };
}
