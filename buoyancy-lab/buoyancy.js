/* 부력 엔진 — 아르키메데스 원리 */
"use strict";

/* 부력: F_b = ρ_유체 · g · V_잠김 */
function buoyantForce(rhoFluid, Vsub) {
  const g = 9.8;
  return rhoFluid * g * Vsub;
}

/* 물체 부피 (질량 kg, 밀도 kg/m³) */
function volumeOf(m, rho) { return m / rho; }

/* 부양 상태 판정: ① 침몰(ρ물체>ρ유체) ② 부양(일부 잠김) ③ 중립(ρ 같음) */
function floatState(rhoObj, rhoFluid) {
  if (rhoObj > rhoFluid * 1.001) return "sink";
  if (rhoObj < rhoFluid * 0.999) return "float";
  return "neutral";
}

/* 부양할 때 잠긴 부피 비율: V_sub/V = ρ_물체/ρ_유체 */
function submergedRatio(rhoObj, rhoFluid) {
  return Math.min(1, rhoObj / rhoFluid);
}

/* 용수철 저울 읽기 (물속에서): F = W − F_b (물체가 유체에서 받는 지지력) */
function springScale(m, rhoObj, rhoFluid, Vsub) {
  const g = 9.8;
  const W = m * g;
  const Fb = buoyantForce(rhoFluid, Vsub);
  return { W, Fb, scale: Math.max(0, W - Fb) };
}

/* 흘러넘친 물 무게 = 부력 (아르키메데스 검증) */
function displacedWaterCheck(m, rhoObj, rhoFluid) {
  const g = 9.8;
  const V = m / rhoObj;
  const st = floatState(rhoObj, rhoFluid);
  if (st === "sink") {
    const Fb = buoyantForce(rhoFluid, V);
    return { Vdisplaced: V, waterWeight: Fb, buoyant: Fb, equal: true };
  }
  // 부양: 잠긴 부피만큼만 흘러넘침, 그 물의 무게 = 물체 무게
  const Vsub = V * submergedRatio(rhoObj, rhoFluid);
  const waterWeight = rhoFluid * g * Vsub;
  return { Vdisplaced: Vsub, waterWeight, buoyant: m * g, equal: Math.abs(waterWeight - m * g) < 1e-6 };
}

/* 유체 밀도 프리셋 */
const FLUIDS = [
  { id: "water", name: "물", rho: 1000, color: "#93c5fd" },
  { id: "seawater", name: "바닷물", rho: 1025, color: "#60a5fa" },
  { id: "oil", name: "기름", rho: 900, color: "#fcd34d" },
  { id: "honey", name: "꿀", rho: 1400, color: "#d97706" },
];

/* 물체 프리셋 */
const OBJECTS = [
  { id: "wood", name: "나무", rho: 600, color: "#b45309" },
  { id: "ice", name: "얼음", rho: 917, color: "#e0f2fe" },
  { id: "plastic", name: "플라스틱", rho: 950, color: "#f472b6" },
  { id: "alum", name: "알루미늄", rho: 2700, color: "#94a3b8" },
  { id: "iron", name: "쇠", rho: 7870, color: "#475569" },
];

if (typeof module !== "undefined" && module.exports) {
  module.exports = { buoyantForce, volumeOf, floatState, submergedRatio, springScale, displacedWaterCheck, FLUIDS, OBJECTS };
}
