/* 전자 이중 슬릿 엔진 — 확률 진폭·물질파 (드 브로이) */
"use strict";

/* 드 브로이 파장: λ = h/p = h/(mv) */
function debroglieWavelength(m, v) {
  const h = 6.626e-34;
  return h / (m * v);
}

/* 가속 전압으로 전자 속도: v = √(2eV/m) */
function electronVelocity(V) {
  const e = 1.602e-19, m = 9.109e-31;
  return Math.sqrt(2 * e * V / m);
}

/* 간섭 무늬 간격: Δy = λL/d (L: 스크린 거리, d: 슬릿 간격) */
function fringeSpacing(lambda, L, d) { return lambda * L / d; }

/* 확률 밀도 (이중 슬릿 간섭): I = I₀·cos²(πdy/λL)·sinc²(πay/λL)
 * a: 슬릿 폭 — 회절 포락선 */
function intensity(y, lambda, L, d, a) {
  const k = Math.PI / (lambda * L);
  const interference = Math.cos(k * d * y) ** 2;
  const ka = k * a * y;
  const envelope = ka === 0 ? 1 : (Math.sin(ka) / ka) ** 2;   // sinc²(0) = 1
  return interference * envelope;
}

/* 단일 전자 축적 — 개별 도착 위치 (확률에 따른 무작위, 몬테카를로) */
function electronHit(lambda, L, d, a, rnd) {
  rnd = rnd || Math.random;
  // 거절 샘플링
  for (let i = 0; i < 1000; i++) {
    const y = (rnd() * 2 - 1) * (lambda * L / d) * 6;   // ±6 무늬 범위
    const I = intensity(y, lambda, L, d, a);
    if (I > rnd()) return y;
  }
  return 0;
}

/* 관측(어느 슬릿 통과 확인)하면 간섭 소멸 → 단일 슬릿 회절만 */
function intensityObserved(y, lambda, L, a) {
  const k = Math.PI / (lambda * L);
  const ka = k * a * y;
  return ka === 0 ? 1 : (Math.sin(ka) / ka) ** 2;
}

/* 전자 vs 광자 vs 공 대비 — 파장 차이 */
const H = 6.626e-34;
const E_MASS = 9.109e-31, E_CHARGE = 1.602e-19;

if (typeof module !== "undefined" && module.exports) {
  module.exports = { debroglieWavelength, electronVelocity, fringeSpacing, intensity, electronHit, intensityObserved, H, E_MASS, E_CHARGE };
}
