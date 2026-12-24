/* 회전관성·각운동량 엔진 */
"use strict";

/* 원판 회전관성: I = ½mr² */
function diskInertia(m, r) { return 0.5 * m * r * r; }
/* 회전 막대 (중심축): I = mL²/12 */
function rodInertia(m, L) { return m * L * L / 12; }
/* 토크: τ = Iα */
function torque(I, alpha) { return I * alpha; }
/* 각가속도: α = τ/I */
function angularAccel(tau, I) { return tau / I; }
/* 각운동량: L = Iω */
function angularMomentum(I, omega) { return I * omega; }
/* 각운동량 보존: I₁ω₁ = I₂ω₂ → ω₂ */
function omegaAfter(I1, w1, I2) { return I1 * w1 / I2; }
/* 회전 운동에너지: KE = ½Iω² */
function rotKE(I, omega) { return 0.5 * I * omega * omega; }
/* 각속도 → 선속도: v = ωr */
function linearSpeed(omega, r) { return omega * r; }

if (typeof module !== "undefined" && module.exports) {
  module.exports = { diskInertia, rodInertia, torque, angularAccel, angularMomentum, omegaAfter, rotKE, linearSpeed };
}
