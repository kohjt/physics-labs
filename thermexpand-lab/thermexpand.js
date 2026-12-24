/* 열팽창 엔진 — ΔL = α·L₀·ΔT */
"use strict";

function expansion(alpha, L0, dT) { return alpha * L0 * dT; }
function newLength(alpha, L0, dT) { return L0 * (1 + alpha * dT); }
/* 선팽창 계수 α (1/K) */
const MATERIALS = [
  { id: "invar", name: "인바", alpha: 1.2e-6, color: "#64748b" },
  { id: "glass", name: "유리", alpha: 9e-6, color: "#93c5fd" },
  { id: "steel", name: "강철", alpha: 12e-6, color: "#475569" },
  { id: "copper", name: "구리", alpha: 17e-6, color: "#d97706" },
  { id: "brass", name: "황동", alpha: 19e-6, color: "#ca8a04" },
  { id: "alum", name: "알루미늄", alpha: 23e-6, color: "#94a3b8" },
];
/* 면적 팽창 β = 2α, 부피 팽창 γ = 3α */
function areaExpansion(alpha) { return 2 * alpha; }
function volumeExpansion(alpha) { return 3 * alpha; }
/* 이중 금속 띠 휨 (개념): ΔL 차이로 휜다 */
function bimetallicDiff(a1, a2, L0, dT) { return Math.abs(a1 - a2) * L0 * dT; }

if (typeof module !== "undefined" && module.exports) {
  module.exports = { expansion, newLength, MATERIALS, areaExpansion, volumeExpansion, bimetallicDiff };
}
