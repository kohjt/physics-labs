/* ============================================================
 * 프랑크-헤르츠 엔진 — 네온 원자 버전 (실험실 시각화)
 * 네온 원자: 첫 들뜬 에너지 ≈ 16.6 eV · 방출 주황빛 ≈ 585 nm · 전리 에너지 21.6 eV
 * 전자가 네온 원자와 충돌:
 *   E_electron < 16.6 eV  → 탄성 충돌 (에너지 양도 없음 — 전자 계속 진행)
 *   E_electron ≥ 16.6 eV  → 비탄성 충돌 (외각 전자 들뜸 — 에너지 양도)
 *   E_electron ≥ 21.6 eV  → 전리 (외각 전자가 완전히 떨어져 나감)
 * 방출 광자: 들뜬→기저 복귀 시 주황빛 585 nm
 * 골: 전류 곡선에서 들뜬 에너지 배수 위치에 나타남
 * ============================================================ */

"use strict";

const NEON_EXCITATION = 16.6;    // 네온 첫 들뜬 에너지 [eV]
const NEON_IONIZATION = 21.56;   // 네온 전리 에너지 [eV]
const NEON_NM = 585;             // 방출 주황빛 [nm]
const NEON_COLOR = "#ff6c00";    // 주황색 표시용

/* 전류 모형: 전자 에너지(eV)가 들뜬 에너지 배수를 넘을 때마다 골 */
function currentModel(V, dV) {
  const dv = dV || NEON_EXCITATION;
  if (V < 0.7) return 0;
  const sat = 1 + 0.25 * (V - 0.7);
  const osc = Math.abs(Math.sin(Math.PI * (V - 0.7) / dv));
  return (V - 0.7) * sat * (1 - 0.85 * Math.pow(1 - osc, 6));
}

/* 골 위치: V = 0.7 + n·ΔV */
function valleyPositions(dV) {
  const dv = dV || NEON_EXCITATION;
  const arr = [];
  for (let n = 1; 0.7 + n * dv <= 90; n++) arr.push(+(0.7 + n * dv).toFixed(2));
  return arr;
}

/* 골 간격 = 들뜬 에너지 */
function measuredExcitation(peaks) {
  if (peaks.length < 2) return null;
  const gaps = [];
  for (let i = 1; i < peaks.length; i++) gaps.push(peaks[i] - peaks[i - 1]);
  return gaps.reduce((a, b) => a + b, 0) / gaps.length;
}

/* 방출 광자 파장 [nm] */
function photonNm(dV) { return 1239.84 / dV; }

/* 충돌 유형 판정: 전자 에너지 E [eV] vs 네온 준위
 * elastic | excitation | ionization */
function collisionType(E_eV) {
  if (E_eV >= NEON_IONIZATION) return "ionization";
  if (E_eV >= NEON_EXCITATION) return "excitation";
  return "elastic";
}

/* 곡선 샘플 */
function curveSamples(dV, Vmax) {
  const pts = [];
  for (let V = 0; V <= (Vmax || 90); V += 0.3) pts.push({ V: +V.toFixed(1), I: currentModel(V, dV) });
  return pts;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { NEON_EXCITATION, NEON_IONIZATION, NEON_NM, NEON_COLOR, currentModel, valleyPositions, measuredExcitation, photonNm, collisionType, curveSamples };
}

