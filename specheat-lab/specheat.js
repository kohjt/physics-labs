/* 비열 엔진 — 열용량·비열 (9과03-03) */
"use strict";

/* 흡수 열량: Q = m·c·ΔT */
function heatAbsorbed(m, c, dT) { return m * c * dT; }

/* 비열 측정: c = Q/(m·ΔT) — 같은 열공급(히터)에서 온도 상승 역산 */
function specificHeat(Q, m, dT) { return Q / (m * dT); }

/* 물질별 비열 (J/(kg·K)) — 물이 특히 큼! */
const SUBSTANCES = [
  { id: "water", name: "물", c: 4186, color: "#3b82f6" },
  { id: "oil", name: "기름", c: 2000, color: "#d97706" },
  { id: "sand", name: "모래", c: 830, color: "#eab308" },
  { id: "iron", name: "철", c: 450, color: "#64748b" },
  { id: "copper", name: "구리", c: 385, color: "#f59e0b" },
  { id: "alum", name: "알루미늄", c: 900, color: "#94a3b8" },
];

/* 동일 열공급 시 온도 상승: ΔT = Q/(m·c) — 비열 클수록 덜 오름 */
function tempRise(Q, m, c) { return Q / (m * c); }

/* 열평형: m₁c₁(T₁−T_f) = m₂c₂(T_f−T₂) → T_f = (m₁c₁T₁+m₂c₂T₂)/(m₁c₁+m₂c₂) */
function equilibriumTemp(m1, c1, T1, m2, c2, T2) {
  return (m1 * c1 * T1 + m2 * c2 * T2) / (m1 * c1 + m2 * c2);
}

/* 가열 시간: 같은 히터(P)로 ΔT만큼 올리는 데 걸리는 시간 t = m·c·ΔT/P */
function heatingTime(m, c, dT, P) { return m * c * dT / P; }

if (typeof module !== "undefined" && module.exports) {
  module.exports = { heatAbsorbed, specificHeat, SUBSTANCES, tempRise, equilibriumTemp, heatingTime };
}
