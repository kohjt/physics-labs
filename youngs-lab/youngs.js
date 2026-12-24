/* 영률 엔진 — Y = (F/A)/(ΔL/L) */
"use strict";

/* 응력 (Pa): σ = F/A */
function stress(F, A) { return F / A; }
/* 변형률: ε = ΔL/L */
function strain(dL, L) { return dL / L; }
/* 영률: Y = σ/ε = F·L/(A·ΔL) */
function youngsModulus(F, A, L, dL) { return (F / A) / (dL / L); }
/* 늘어난 길이: ΔL = F·L/(Y·A) */
function elongation(F, L, Y, A) { return F * L / (Y * A); }
/* 단면적 (원형 와이어): A = πd²/4 */
function wireArea(d) { return Math.PI * d * d / 4; }

/* 재료 프리셋 (Y: GPa) */
const MATERIALS = [
  { id: "steel", name: "강철", Y: 200e9, color: "#475569" },
  { id: "copper", name: "구리", Y: 110e9, color: "#d97706" },
  { id: "alum", name: "알루미늄", Y: 70e9, color: "#94a3b8" },
  { id: "brass", name: "황동", Y: 100e9, color: "#ca8a04" },
  { id: "rubber", name: "고무", Y: 0.05e9, color: "#7c2d12" },
];

/* 항복 판정 (변형률 0.2% 초과 시 소성 변형 위험) */
function isYielded(dL, L) { return (dL / L) > 0.002; }

if (typeof module !== "undefined" && module.exports) {
  module.exports = { stress, strain, youngsModulus, elongation, wireArea, MATERIALS, isYielded };
}
