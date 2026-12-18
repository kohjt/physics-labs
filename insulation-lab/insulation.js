/* 열전도·단열 엔진 — 푸리에 법칙·R값 */
"use strict";

/* 푸리에 열전도 법칙: Q/t = k·A·ΔT/L */
function heatFlow(k, A, dT, L) { return k * A * dT / L; }

/* 열전도율 (W/m·K) */
const MATERIALS = [
  { id: "vacuum", name: "진공 (단열)", k: 0.004, color: "#e2e8f0" },
  { id: "air", name: "공기 (정체)", k: 0.026, color: "#dbeafe" },
  { id: "wool", name: "양털/울", k: 0.04, color: "#d6d3d1" },
  { id: "foam", name: "스티로폼", k: 0.033, color: "#fce7f3" },
  { id: "glass", name: "유리", k: 1.0, color: "#bae6fd" },
  { id: "steel", name: "철", k: 50, color: "#94a3b8" },
  { id: "copper", name: "구리", k: 400, color: "#fbbf24" },
];

/* R값 (열저항): R = L/k — 클수록 보온 좋음 */
function rValue(L, k) { return L / k; }

/* 다층 벽 총 열저항: R_total = Σ Lᵢ/kᵢ */
function totalR(layers) {
  return layers.reduce((sum, ly) => sum + rValue(ly.L, ly.k), 0);
}

/* 다층 벽 열 흐름: Q/t = A·ΔT/R_total */
function heatFlowMulti(layers, A, dT) {
  return A * dT / totalR(layers);
}

/* 냉각 곡선 — 뉴턴 냉각: T(t) = T_env + (T₀−T_env)·e^(−t/τ), τ = mc/(hA) */
function coolingCurve(T0, Tenv, tau, times) {
  return times.map(t => ({ t, T: Tenv + (T0 - Tenv) * Math.exp(-t / tau) }));
}

/* 특정 시간 온도 */
function tempAt(T0, Tenv, tau, t) { return Tenv + (T0 - Tenv) * Math.exp(-t / tau); }

/* 냉각 시간 상수: τ = m·c/(h·A) — 열용량 클수록, 열손실 작을수록 오래 유지 */
function tauCool(m, c, h, A) { return m * c / (h * A); }

if (typeof module !== "undefined" && module.exports) {
  module.exports = { heatFlow, MATERIALS, rValue, totalR, heatFlowMulti, coolingCurve, tempAt, tauCool };
}
