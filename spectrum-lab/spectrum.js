/* 수소 스펙트럼 엔진 — 발머·라이머 계열 (리드버그 공식) */
"use strict";

/* 리드버그 공식: 1/λ = R·(1/n₁² − 1/n₂²), R = 1.097×10⁷ m⁻¹ */
const R_H = 1.097e7;

function rydberg(n1, n2) {
  return 1 / (R_H * (1 / (n1 * n1) - 1 / (n2 * n2)));
}

/* 계열: n₁ = 1 라이머(자외), 2 발머(가시), 3 파셴(적외선) */
function seriesLines(n1, n2max) {
  const lines = [];
  for (let n2 = n1 + 1; n2 <= n2max; n2++) {
    const lam = rydberg(n1, n2);          // m
    const E = 1240 / (lam * 1e9);         // eV (λ nm → E eV)
    lines.push({ n1, n2, lam: lam * 1e9, E });
  }
  return lines;
}

/* 에너지 준위: E_n = −13.6/n² eV */
function energyLevel(n) { return -13.6 / (n * n); }

/* 전이 에너지: 방출 광자 에너지 = E_{n₂} − E_{n₁} (n₂ > n₁, 양수) */
function transitionEnergy(n1, n2) {
  return energyLevel(n2) - energyLevel(n1);
}

/* 발머 계열 가시광선 4줄 (656, 486, 434, 410 nm) */
function balmerVisible() {
  return seriesLines(2, 8).filter(l => l.lam > 380 && l.lam < 780);
}

/* 파장 → RGB */
function lambdaToRGB(lam) {
  if (lam < 380 || lam > 780) return null;
  let r = 0, g = 0, b = 0;
  if (lam < 440) { r = -(lam - 440) / 60; b = 1; }
  else if (lam < 490) { g = (lam - 440) / 50; b = 1; }
  else if (lam < 510) { g = 1; b = -(lam - 510) / 20; }
  else if (lam < 580) { r = (lam - 510) / 70; g = 1; }
  else if (lam < 645) { r = 1; g = -(lam - 645) / 65; }
  else { r = 1; }
  const to255 = c => Math.round(255 * Math.max(0, Math.min(1, c)));
  return [to255(r), to255(g), to255(b)];
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { R_H, rydberg, seriesLines, energyLevel, transitionEnergy, balmerVisible, lambdaToRGB };
}
