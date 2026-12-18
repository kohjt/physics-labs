/* ============================================================
 * 정상파·공명 엔진 (물리학 실험 04-01)
 * 양단 고정 줄: 파장 λ = 2L/n (n = 1, 2, 3… 하모닉) · 진동수 f = v/λ
 * 파속 v = √(T/µ) — 장력 T·선밀도 µ에 의해 결정
 * 정상파: y(x,t) = A·sin(nπx/L)·cos(2πf·t) — 마디(진폭 0)·배(최대)
 * 공명: 재생 진동수 = 고유 진동수와 일치할 때 큰 진폭
 * 관악(한쪽 개방): λ = 4L/(2n−1) — 홀수 하모닉만
 * ============================================================ */

"use strict";

/* 파속 [m/s]: 장력 T [N], 선밀도 µ [kg/m] */
function waveSpeed(T, mu) { return Math.sqrt(T / mu); }

/* n번째 하모닉 파장 [m]: 양단 고정 */
function wavelength(L, n) { return 2 * L / n; }

/* n번째 하모닉 진동수 [Hz] */
function harmonicFreq(L, n, T, mu) { return waveSpeed(T, mu) / wavelength(L, n); }

/* 정상파 진폭 [정규화]: 위치 비 x/L, 시각 t */
function standingShape(n, xOverL, t, f) {
  const phase = 2 * Math.PI * f * t;
  return Math.sin(n * Math.PI * xOverL) * Math.cos(phase);
}

/* 마디 개수 = n+1 · 배 개수 = n */
function nodes(n) { return n + 1; }
function antinodes(n) { return n; }

/* 마디 위치들 [x/L 비] */
function nodePositions(n) {
  const arr = [];
  for (let i = 0; i <= n; i++) arr.push(i / n);
  return arr;
}

/* 공명 여부: 재생 진동수가 고유 진동수 ±2 Hz 이내 */
function isResonance(fDrive, f0) { return Math.abs(fDrive - f0) < 2; }

/* 한쪽 개-open 파이프 (관악): λ = 4L/(2n−1) */
function pipeFreq(L, n, v) { const m = 2 * n - 1; return v * m / (4 * L); }

if (typeof module !== "undefined" && module.exports) {
  module.exports = { waveSpeed, wavelength, harmonicFreq, standingShape, nodes, antinodes, nodePositions, isResonance, pipeFreq };
}
