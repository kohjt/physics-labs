/* 와전류(에디) 브레이크 엔진 — 패러데이 법칙·렌츠 법칙 응용 */
"use strict";

/* 유도 기전력: 회로 속 자속 변화율 ε = −dΦ/dt */
function inducedEmf(dPhiDt) { return -dPhiDt; }

/* 와전류 브레이크 힘: 도체가 자기장(B)을 속도 v로 통과할 때
 * F = B²·L²·v / R (L: 자기장 폭 내 도체 폭, R: 도체 저항) — 속도에 비례하는 저항력 */
function eddyForce(B, L, v, R) { return B * B * L * L * v / R; }

/* 감속 운동: m·dv/dt = −F_eddy − 마찰. 오일러 적분 */
function brakeStep(v, m, B, L, R, dt) {
  const F = eddyForce(B, L, Math.abs(v), R);
  const dv = (-F - Math.sign(v) * 0.1) / m * dt;
  return v + dv;
}

/* 정지까지 시간 근사 (수치 적분) */
function stopTime(v0, m, B, L, R) {
  let v = v0, t = 0;
  for (let i = 0; i < 100000 && Math.abs(v) > 0.01; i++) {
    v = brakeStep(v, m, B, L, R, 0.001);
    t += 0.001;
  }
  return t;
}

/* 렌츠 법칙: 유도 전류의 방향은 자속 변화를 반대하는 방향 */
function lenzDirection(v, B) {
  return v > 0 ? "유도 전류는 속도를 반대하는 방향 — 감속" : "정지";
}

/* 자기 브레이크 없이 vs 있을 때 — 정지 거리 비교 */
function stoppingDistance(v0, m, B, L, R) {
  let v = v0, x = 0;
  for (let i = 0; i < 100000 && Math.abs(v) > 0.01; i++) {
    v = brakeStep(v, m, B, L, R, 0.001);
    x += Math.abs(v) * 0.001;
  }
  return x;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { inducedEmf, eddyForce, brakeStep, stopTime, lenzDirection, stoppingDistance };
}
