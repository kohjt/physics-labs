/* ============================================================
 * 자기장 속 도선에 작용하는 힘 (물리학 실험 03-06)
 * F = B·I·L·sinθ (I 방향·B 방향에 수직) — 방향은 왼손(플레밍) 법칙
 * U자형 도선 실험: 도선이 위로 튀는 조건 F > mg → B·I·L > mg
 * 균형 척: 반대쪽 추 질량으로 힘 측정 (전자저울 원리)
 * ============================================================ */

"use strict";

/* 힘 [N]: B [T], I [A], L [m], θ [°] — B와 I 사이 각도 */
function forceOnWire(B, I, L, thetaDeg) {
  return B * I * L * Math.sin(thetaDeg * Math.PI / 180);
}

/* 부유 조건: F > m·g → 위로 튀어 오름 */
function levitation(F, m) { return F > m * 9.8; }

/* 균형 척: 반대편 추 [g] = F/9.8×1000 (전자저울이 느끼는 힘) */
function balanceMassG(F) { return F / 9.8 * 1000; }

/* 왼손(플레밍) 법칙 방향 문자열: B(자기장)·I(전류) → F */
function flemingDirection(Bdir, Idir) {
  // B × I 방향 (오른손 벡터곱의 반대가 힘 — F = IL×B이므로 I×B)
  const cross = { x: Idir.y * Bdir.z - Idir.z * Bdir.y, y: Idir.z * Bdir.x - Idir.x * Bdir.z, z: Idir.x * Bdir.y - Idir.y * Bdir.x };
  const dirs = ["x", "y", "z"];
  let best = "x", mv = 0;
  dirs.forEach(d => { if (Math.abs(cross[d]) > Math.abs(mv)) { mv = cross[d]; best = d; } });
  const names = { x: "+x (오른쪽)", y: "+y (위쪽)", z: "+z (앞쪽)" };
  const neg = { x: "−x (왼쪽)", y: "−y (아래쪽)", z: "−z (뒤쪽)" };
  return { dir: best, mag: mv, text: mv >= 0 ? names[best] : neg[best] };
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { forceOnWire, levitation, balanceMassG, flemingDirection };
}
