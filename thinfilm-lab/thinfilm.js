/* 박막 간섭 엔진 — 비누막·기름층 간섭 */
"use strict";

/* 광학적 경로차: Δ = 2·n·d (수직 입사, 두 번 반사 경로)
 * 상면 반사(밀도 높은 매질) 시 π 위상 반전 (λ/2 추가) */
function pathDifference(n, d) { return 2 * n * d; }

/* 상면 반사 여부에 따른 구성 위상차: Δ + (상면 반사면 λ/2) */
function phaseCondition(n, d, lambda, topReflection) {
  const od = pathDifference(n, d);
  return topReflection ? od + lambda / 2 : od;
}

/* 밝은 무늬 조건 (상면 반사 있음): 2nd = (m + 1/2)·λ — 공기막 표준형
 * 어두운 무늬: 2nd = m·λ */
function constructiveWavelengths(n, d) {
  const out = [];
  for (let m = 0; m < 8; m++) {
    const lam = 4 * n * d / (2 * m + 1);
    if (lam > 380 && lam < 780) out.push({ m, lam });
  }
  return out;
}
function destructiveWavelengths(n, d) {
  const out = [];
  for (let m = 1; m < 8; m++) {
    const lam = 2 * n * d / m;
    if (lam > 380 && lam < 780) out.push({ m, lam });
  }
  return out;
}

/* 파장 → RGB (가시광선 색상 근사) */
function lambdaToRGB(lam) {
  if (lam < 380 || lam > 780) return null;
  let r = 0, g = 0, b = 0;
  if (lam < 440) { r = -(lam - 440) / 60; b = 1; }
  else if (lam < 490) { g = (lam - 440) / 50; b = 1; }
  else if (lam < 510) { g = 1; b = -(lam - 510) / 20; }
  else if (lam < 580) { r = (lam - 510) / 70; g = 1; }
  else if (lam < 645) { r = 1; g = -(lam - 645) / 65; }
  else { r = 1; }
  const gamma = 0.8;
  const to255 = c => Math.round(255 * Math.pow(Math.max(0, c), gamma));
  return [to255(r), to255(g), to255(b)];
}

/* 두께에 따른 색 계산 (비누막: 공기-비누-공기, 양면 반사) */
function filmColor(n, d) {
  // 밝은 파장들 찾기
  const bright = constructiveWavelengths(n, d);
  if (bright.length === 0) return [200, 200, 200];
  // RGB 합성
  let r = 0, g = 0, b = 0;
  bright.forEach(({ lam }) => {
    const rgb = lambdaToRGB(lam);
    if (rgb) { r += rgb[0]; g += rgb[1]; b += rgb[2]; }
  });
  const cnt = bright.length;
  return [Math.min(255, r / cnt), Math.min(255, g / cnt), Math.min(255, b / cnt)];
}

/* 중력 배수(두께 구배): 비누막 아래로 갈수록 두꺼움 — 무지개 줄무늬 */
function filmProfile(y, H, dTop, dBottom) {
  return dTop + (dBottom - dTop) * (y / H);
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { pathDifference, phaseCondition, constructiveWavelengths, destructiveWavelengths, lambdaToRGB, filmColor, filmProfile };
}
