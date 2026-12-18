/* ============================================================
 * 광전효과 엔진 — 빛의 입자성 (물리학 실험 05-01)
 * 광자 에너지: E = h·ν = h·c/λ
 *   h = 6.626×10⁻³⁴ J·s (플랑크 상수) · c = 2.998×10⁸ m/s
 *   eV 환산: E[eV] = 1240 / λ[nm] (hc = 1239.84 eV·nm)
 * 광전 효과 (아인슈타인):
 *   K_max = h·ν − φ   (φ = 일함수: 금속마다 고정 — 나트륨 2.28 eV 등)
 *   임계 진동수 ν₀ = φ/h · 임계 파장 λ₀ = hc/φ
 *   ν < ν₀ (λ > λ₀): 아무리 세도 전자 1개도 방출되지 않음 (문턱 효과)
 *   정지 전압: e·V₀ = K_max → V₀ = K_max / e
 * 광전류: ∝ 빛의 세기(광자 수) — ν > ν₀일 때만
 * 고전 파동 모델과의 모순: 세기(진폭)와 무관하게 진동수만이 방출 결정
 * ============================================================ */

"use strict";

const H_PLANK = 6.62607015e-34;       // 플랑크 상수 [J·s]
const C_LIGHT = 2.99792458e8;         // 빛의 속력 [m/s]
const HC_EVNM = 1239.84;              // hc [eV·nm] — 파장[nm]→eV 환산 상수
const E_CHARGE = 1.602176634e-19;     // 기본 전하 [C]

/* 금속 일함수 φ [eV] */
const METALS = [
  { name: "세슘", phi: 2.14, color: "#d4a373" },
  { name: "나트륨", phi: 2.28, color: "#c0c0c0" },
  { name: "아연", phi: 4.30, color: "#9ca3af" },
  { name: "구리", phi: 4.70, color: "#c87533" },
];

/* 광자 에너지 [eV] — 파장 λ [nm] */
function photonEnergyEv(nm) { return HC_EVNM / nm; }

/* 광자 에너지 [J] */
function photonEnergyJ(nm) { return photonEnergyEv(nm) * E_CHARGE; }

/* 진동수 [Hz] — 파장 [nm] */
function frequency(nm) { return C_LIGHT / (nm * 1e-9); }

/* 임계 파장 λ₀ [nm] — 일함수 φ [eV] */
function thresholdWavelength(phi) { return HC_EVNM / phi; }

/* 최대 운동에너지 K_max [eV] — λ[nm], φ[eV]
 * 문턱 미달(λ > λ₀) → 0 (방출 없음) */
function maxKE(nm, phi) {
  const E = photonEnergyEv(nm);
  return E > phi ? E - phi : 0;
}

/* 정지 전압 V₀ [V] — e·V₀ = K_max */
function stoppingVoltage(nm, phi) { return maxKE(nm, phi); }

/* 광전류 [정규화 0~1]: ν > ν₀일 때 세기(I)에 비례, 문턱 미달 0
 * (세기를 아무리 높여도 문턱 미달이면 0 — 광전효과의 핵심 모순) */
function photocurrent(nm, phi, intensity) {
  const ke = maxKE(nm, phi);
  if (ke <= 0) return 0;
  return Math.min(1, intensity);
}

/* 방출 전자 속력 [정규화 시각용]: ∝ √K_max (KE = ½mv²) */
function electronSpeedNorm(nm, phi) {
  const ke = maxKE(nm, phi);
  return ke > 0 ? Math.sqrt(ke / 3) : 0;      // K_max 최대 ~3 eV 기준 정규화
}

/* K_max–ν 그래프 데이터: 이론 직선 (기울기 h, 절편 −φ) — 두 점으로 그림
 * x축: 진동수 [10¹⁴ Hz], y축: K_max [eV] */
function keLine(phi) {
  const nu0 = phi / (HC_EVNM / 1239.84) * 1e14;   // ν₀ [10¹⁴ Hz] (φ[eV]/h[eV·s])
  // h in eV·s = 4.1357e-15 eV·s → ν₀ = φ / 4.1357e-15
  const h_eVs = 4.135667696e-15;
  const nu0_14 = phi / h_eVs / 1e14;
  const nuMax = 15;                                // 15×10¹⁴ Hz = 200 nm 근처
  return { nu0: nu0_14, nuMax, kAtMax: (nuMax * 1e14) * h_eVs - phi };
}

/* 파장 → 가시광선 색 (optics-lab wave.js와 동일 로직) */
function wavelengthColor(nm) {
  let r = 0, g = 0, b = 0;
  nm = Math.max(380, Math.min(780, nm));
  if (nm < 440) { r = -(nm - 440) / 60; b = 1; }
  else if (nm < 490) { g = (nm - 440) / 50; b = 1; }
  else if (nm < 510) { g = 1; b = -(nm - 510) / 20; }
  else if (nm < 580) { r = (nm - 510) / 70; g = 1; }
  else if (nm < 645) { r = 1; g = -(nm - 645) / 65; }
  else { r = 1; }
  let f = 1;
  if (nm < 420) f = 0.3 + 0.7 * (nm - 380) / 40;
  else if (nm > 700) f = 0.3 + 0.7 * (780 - nm) / 80;
  const gamma = c => Math.round(255 * Math.pow(Math.max(0, c) * f, 0.8));
  return `rgb(${gamma(r)},${gamma(g)},${gamma(b)})`;
}

/* 자외선·적외선 표시 색 */
function lightColor(nm) {
  if (nm < 380) return "rgba(139,92,246,.9)";      // 자외선 — 보라 표시
  if (nm > 780) return "rgba(120,60,60,.9)";       // 적외선 — 진한 빨강 표시
  return wavelengthColor(nm);
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { H_PLANK, C_LIGHT, HC_EVNM, E_CHARGE, METALS, photonEnergyEv, photonEnergyJ, frequency, thresholdWavelength, maxKE, stoppingVoltage, photocurrent, electronSpeedNorm, keLine, wavelengthColor, lightColor };
}
