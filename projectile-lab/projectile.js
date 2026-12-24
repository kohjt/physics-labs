/* 포사체 운동 엔진 — R = v₀²sin2θ/g */
"use strict";

function range(v0, thetaDeg, g) {
  const t = thetaDeg * Math.PI / 180;
  return v0 * v0 * Math.sin(2 * t) / g;
}
function maxHeight(v0, thetaDeg, g) {
  const t = thetaDeg * Math.PI / 180;
  return v0 * v0 * Math.sin(t) ** 2 / (2 * g);
}
function flightTime(v0, thetaDeg, g) {
  const t = thetaDeg * Math.PI / 180;
  return 2 * v0 * Math.sin(t) / g;
}
function velocityComponents(v0, thetaDeg) {
  const t = thetaDeg * Math.PI / 180;
  return { vx: v0 * Math.cos(t), vy: v0 * Math.sin(t) };
}
/* 궤적: x(t) = vx·t, y(t) = vy·t − ½gt² */
function trajectory(v0, thetaDeg, g, N) {
  N = N || 60;
  const T = flightTime(v0, thetaDeg, g);
  const { vx, vy } = velocityComponents(v0, thetaDeg);
  const pts = [];
  for (let i = 0; i <= N; i++) {
    const t = T * i / N;
    pts.push({ t, x: vx * t, y: vy * t - 0.5 * g * t * t });
  }
  return pts;
}
/* 최적 각도 (공기저항 무시 시 45°) */
const OPTIMAL_ANGLE = 45;
/* 같은 거리를 내는 두 각도 (θ, 90−θ) */
function complementaryAngle(thetaDeg) { return 90 - thetaDeg; }

if (typeof module !== "undefined" && module.exports) {
  module.exports = { range, maxHeight, flightTime, velocityComponents, trajectory, OPTIMAL_ANGLE, complementaryAngle };
}
