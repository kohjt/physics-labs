/* ============================================================
 * 원운동·구심력 엔진 (물리학 실험 02-05)
 * 구심력 F = m·v²/r = m·ω²·r · ω = 2πf · v = ω·r
 * 주기 T = 2π/ω · 원주 운동 (x = r·cosωt, y = r·sinωt)
 * 실험 (회전 낫): 실 장력 = 구심력 — 속도·질량·반지름 조절
 * 산포 원리: 실이 끊어지면 접선 방향으로 날아간다
 * ============================================================ */

"use strict";

/* 구심력 [N] */
function centripetal(m, v, r) { return m * v * v / r; }

/* 각속도 [rad/s] */
function omega(v, r) { return v / r; }

/* 주기 [s] */
function period(v, r) { return 2 * Math.PI * r / v; }

/* 회전수 [Hz] */
function freqHz(v, r) { return v / (2 * Math.PI * r); }

/* 위치 (t [s]) */
function posAt(r, w, t) { return { x: r * Math.cos(w * t), y: r * Math.sin(w * t) }; }

/* 접선 방향 단위벡터 (진행 방향) — 실이 끊어졌을 때 날아가는 방향 */
function tangentDir(w, t) {
  return { x: -Math.sin(w * t), y: Math.cos(w * t) };
}

/* 실이 견디는 최대 장력 T_max에서 이탈 속도: v_break = √(T_max·r/m) */
function breakSpeed(Tmax, r, m) { return Math.sqrt(Tmax * r / m); }

/* 실장력 = 구심력 (회전 낫) — 표시용 */
function stringTension(m, v, r) { return centripetal(m, v, r); }

if (typeof module !== "undefined" && module.exports) {
  module.exports = { centripetal, omega, period, freqHz, posAt, tangentDir, breakSpeed, stringTension };
}
