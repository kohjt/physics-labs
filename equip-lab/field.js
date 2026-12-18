/* 등전위선·전기장 엔진 (물리학 실험 03-01)
 * 점전하 N개의 전위·전장 중첩 — V = Σ kq/r, E = Σ kq/r² (벡터 합)
 * 등전위선: 전위가 같은 점들의 모임 · 전기력선: E에 수직·밀도 ∝ 세기
 * 실험: 회로 시험기로 두 점 전위차 측정 → 등전위선 그리기 */

"use strict";

const K_E = 8.988e9;             // 쿨롱 상수 [N·m²/C²] — 표시용 스케일링

/* 전위 [V]: 위치 (x,y)[m], 전하 배열 [{x,y,q}] — q [µC] 단위 */
function potential(x, y, charges) {
  let V = 0;
  charges.forEach(c => {
    const r = Math.max(0.01, Math.hypot(x - c.x, y - c.y));
    V += K_E * (c.q * 1e-6) / r / 1000;        // 표시 스케일 (kV급)
  });
  return V;
}

/* 전기장 벡터 [정규화 표시]: 벡터 합 (q 부호 반영) */
function fieldVec(x, y, charges) {
  let ex = 0, ey = 0;
  charges.forEach(c => {
    const dx = x - c.x, dy = y - c.y;
    const r = Math.max(0.01, Math.hypot(dx, dy));
    const f = (c.q * 1e-6) / (r * r);
    ex += f * dx / r; ey += f * dy / r;
  });
  return { x: ex, y: ey };
}

/* 두 점 전위차 [V] */
function potentialDiff(x1, y1, x2, y2, charges) {
  return potential(x1, y1, charges) - potential(x2, y2, charges);
}

/* 등전위선 측정 시뮬레이션: 회로 시험기 탐침을 격자로 이동하며
 * 목표 전위에 가까운 점 기록 (실제 실험의 탐침 탐색) */
function traceEquipotential(targetV, charges, xRange, yRange, tol) {
  const pts = [];
  const N = 90;
  for (let i = 0; i <= N; i++) {
    for (let j = 0; j <= N; j++) {
      const x = xRange[0] + (xRange[1] - xRange[0]) * i / N;
      const y = yRange[0] + (yRange[1] - yRange[0]) * j / N;
      if (Math.abs(potential(x, y, charges) - targetV) < tol) pts.push([x, y]);
    }
  }
  return pts;
}

/* 전기력선: 한 점에서 시작해 E 방향으로 스텝 진행 */
function traceFieldLine(x0, y0, charges, steps, dt) {
  const pts = [[x0, y0]];
  let x = x0, y = y0;
  for (let i = 0; i < (steps || 200); i++) {
    const E = fieldVec(x, y, charges);
    const mag = Math.hypot(E.x, E.y);
    if (mag < 1e-9) break;
    x += E.x / mag * (dt || 0.015);
    y += E.y / mag * (dt || 0.015);
    pts.push([x, y]);
  }
  return pts;
}

/* 전하 배치 프리셋 */
const PRESETS = {
  dipole: [
    { x: 0.35, y: 0.5, q: 5, label: "+5 µC" },
    { x: 0.65, y: 0.5, q: -5, label: "−5 µC" },
  ],
  like: [
    { x: 0.38, y: 0.5, q: 4, label: "+4 µC" },
    { x: 0.62, y: 0.5, q: 4, label: "+4 µC" },
  ],
  single: [{ x: 0.5, y: 0.5, q: 6, label: "+6 µC" }],
  plates: [
    { x: 0.35, y: 0.3, q: 6, label: "+6 µC" },
    { x: 0.35, y: 0.7, q: 6, label: "+6 µC" },
    { x: 0.65, y: 0.3, q: -6, label: "−6 µC" },
    { x: 0.65, y: 0.7, q: -6, label: "−6 µC" },
  ],
};

if (typeof module !== "undefined" && module.exports) {
  module.exports = { K_E, potential, fieldVec, potentialDiff, traceEquipotential, traceFieldLine, PRESETS };
}
