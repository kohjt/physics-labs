/* 확산 엔진 — 브라운 운동·자기확산 계수 (2D 격자 무작위 보행) */
"use strict";

/* 확산 계수: D = a²/(2d·Δt) (a: 격자 간격, d: 차원) — 2D면 a²/(4Δt) */
function diffusionCoeff(a, dt) { return a * a / (4 * dt); }

/* 자기확산 거리 (평균 제곱 변위): ⟨r²⟩ = 2d·D·t */
function meanSquareDisplacement(D, t, d) { return 2 * d * D * t; }

/* 확산 시간 척도: 방 크기 L²/D */
function diffusionTime(L, D) { return L * L / D; }

/* 한 스텝 무작위 보행 (2D, 4방향 등확률) */
function randomStep(x, y, a, rnd) {
  const r = Math.floor((rnd || Math.random)() * 4);
  if (r === 0) return [x + a, y];
  if (r === 1) return [x - a, y];
  if (r === 2) return [x, y + a];
  return [x, y - a];
}

/* 격자 밀도 카운트 — 좌/우 반쪽 입자 수 (불균형 지수) */
function sideCounts(grid) {
  let L = 0, R = 0;
  grid.forEach(row => row.forEach((v, ci) => { v ? (ci < grid[0].length / 2 ? L++ : R++) : 0; }));
  return { L, R, imbalance: L - R };
}

/* 균등 분포 검증: 시간이 지나면 L ≈ R */
function mixedCheck(L, R, N) { return Math.abs(L - R) / N < 0.05; }

if (typeof module !== "undefined" && module.exports) {
  module.exports = { diffusionCoeff, meanSquareDisplacement, diffusionTime, randomStep, sideCounts, mixedCheck };
}
