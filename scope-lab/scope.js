/* ============================================================
 * 오실로스코프 실험실 엔진 — 함수 발생기 파형 + 화면 매핑 (01-03)
 * 파형: v(t) = offset + A·wave(2πf·t) — sine/square/triangle/saw
 * 화면: 10×8 격자 — 세로 V/div, 가로 T/div
 * 측정: Vpp = 2A, 주기 = 1/f, 화면상 칸 수 = T/(T/div)
 * ============================================================ */

"use strict";

const DIV_X = 10, DIV_Y = 8;         // 화면 격자 (10칸 × 8칸)

/* 파형 함수: ph = 2πf·t (주기 1로 정규화된 위상 0~1) → −1~1 */
function waveUnit(type, ph01) {
  const p = ((ph01 % 1) + 1) % 1;
  if (type === "square") return p < 0.5 ? 1 : -1;
  if (type === "triangle") return p < 0.25 ? p * 4 : p < 0.75 ? 2 - p * 4 : (p - 1) * 4;
  if (type === "saw") return p < 0.5 ? p * 4 - 1 : 3 - p * 4;
  return Math.sin(2 * Math.PI * p);               // sine (기본)
}

/* 발생기 출력 [V]: t [ms], A [V], f [Hz], offset [V] */
function genVoltage(type, t_ms, A, f, offset) {
  return offset + A * waveUnit(type, f * t_ms / 1000);
}

/* 마디대 전압 [V] */
function vpp(A) { return 2 * A; }

/* 화면상 한 주기의 칸 수 = T / (T/div) — 0.1 ms/div부터 로그 단계 */
const TDIV_STEPS = [0.1, 0.2, 0.5, 1, 2, 5];      // ms/div
const VDIV_STEPS = [0.5, 1, 2, 5];                // V/div

function periodsOnScreen(f, tdiv) { return (1000 / f) / tdiv; }

/* 화면 y좌표 [div 단위, 중앙 0] — V/div로 나눈 값 (양수 위) */
function screenYdiv(v, vdiv) { return -v / vdiv; }

/* V/div·T/div 단계 인덱스 ↔ 값 */
const tdivVal = i => TDIV_STEPS[Math.max(0, Math.min(TDIV_STEPS.length - 1, i))];
const vdivVal = i => VDIV_STEPS[Math.max(0, Math.min(VDIV_STEPS.length - 1, i))];

/* 측정 안내 텍스트: 파형이 화면에 몇 칸 주기인지, Vpp 칸 수 */
function readingText(type, A, f, vdiv, tdiv) {
  const Tms = 1000 / f;
  const divPerT = Tms / tdiv;
  const vppDivs = vpp(A) / vdiv;
  const vOffDivs = Math.abs(A) / vdiv;
  const lines = [];
  lines.push(`Vpp = 2·진폭 = ${vpp(A).toFixed(1)} V → 화면 ${(vppDivs).toFixed(1)}칸 (V/div ${vdiv} V × ${(vpp(A) / vdiv).toFixed(1)}칸)`);
  lines.push(`주기 T = ${Tms.toFixed(2)} ms → 화면 ${divPerT.toFixed(1)}칸 (T/div ${tdiv} ms × ${divPerT.toFixed(1)}칸)`);
  lines.push(`진동수 f = 1/T = ${f} Hz — 파형의 한 주기 폭을 T/div로 나눠 읽으세요`);
  if (divPerT < 0.8) lines.push("⚠ 주기가 너무 촘촘합니다 — T/div를 크게(느리게) 하세요");
  if (divPerT > DIV_X * 1.2) lines.push("⚠ 주기가 화면보다 깁니다 — T/div를 작게(빠르게) 하세요");
  if (vpp(A) / vdiv > DIV_Y) lines.push("⚠ 파형이 화면을 벗어납니다 — V/div를 크게 하세요");
  return lines.join("\n");
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { DIV_X, DIV_Y, waveUnit, genVoltage, vpp, TDIV_STEPS, VDIV_STEPS, periodsOnScreen, screenYdiv, tdivVal, vdivVal, readingText };
}
