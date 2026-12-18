/* ============================================================
 * 파동 광학 엔진 — 이중슬릿 간섭 · 단일슬릿 회절 (프라운호퍼 근사)
 * 이중슬릿: I(θ) = I₀·cos²(π·Δ/λ)·(sin β/β)²
 *   Δ = d·sinθ + (n−1)t   (슬랩 광경로차 추가분)
 *   β = π·a·sinθ/λ        (각 슬릿 회절 포락)
 *   최대(밝은 무늬): d·sinθ + (n−1)t = mλ · 최소(세기 0): = (m+½)λ
 *   포락 극소(회절): a·sinθ = mλ (m≠0)
 * 단일슬릿(회절): I(θ) = I₀·(sin β/β)², β = π·a·sinθ/λ
 *   최소(세기 0): a·sinθ = mλ (m = ±1, ±2, …) · 중앙 띠 폭 2λL/a
 * 근사: sinθ = y/√(y²+L²) · 무늬 간격 Δy = λL/d · 슬랩 무늬 이동 = (n−1)t·L/d
 * ============================================================ */

"use strict";

/* 가시광선 파장(380~780nm) → CSS 색 */
function wavelengthColor(nm) {
  let r = 0, g = 0, b = 0;
  if (nm < 380) nm = 380; if (nm > 780) nm = 780;
  if (nm < 440) { r = -(nm - 440) / 60; b = 1; }
  else if (nm < 490) { g = (nm - 440) / 50; b = 1; }
  else if (nm < 510) { g = 1; b = -(nm - 510) / 20; }
  else if (nm < 580) { r = (nm - 510) / 70; g = 1; }
  else if (nm < 645) { r = 1; g = -(nm - 645) / 65; }
  else { r = 1; }
  // 끝쪽 감쇠
  let f = 1;
  if (nm < 420) f = 0.3 + 0.7 * (nm - 380) / 40;
  else if (nm > 700) f = 0.3 + 0.7 * (780 - nm) / 80;
  const gamma = c => Math.round(255 * Math.pow(Math.max(0, c) * f, 0.8));
  return `rgb(${gamma(r)},${gamma(g)},${gamma(b)})`;
}

/* sinθ ≈ y/√(y²+L²) — y: 스크린 위치(m), L: 슬릿-스크린 거리(m) */
function sinTheta(y, L) { return y / Math.hypot(y, L); }

/* 슬랩 광경로차 추가분 (m): 슬랩을 지나는 경로만 (n−1)·t 만큼 길어짐 */
function slabPathDiff(n, t) { return (n - 1) * t; }

/* 슬릿면 위쪽 슬릿에 슬랩이 있을 때의 상대 세기 (0~1)
 * kind: "double" | "single"
 * p: { lambda(m), d(m), a(m), L(m), slabN (null=없음), slabT (m) } */
function waveIntensity(kind, y, p) {
  const s = sinTheta(y, p.L);
  const beta = Math.PI * p.a * s / p.lambda;
  const env = beta === 0 ? 1 : Math.pow(Math.sin(beta) / beta, 2);
  if (kind === "single") return env;
  const pd = p.d * s + (p.slabN != null ? (p.slabN - 1) * p.slabT : 0);
  const alpha = Math.PI * pd / p.lambda;
  return Math.pow(Math.cos(alpha), 2) * env;
}

/* 이중슬릿 무늬 간격 Δy = λL/d (m) */
function fringeSpacing(p) { return p.lambda * p.L / p.d; }

/* 슬랩에 의한 무늬 이동 = (n−1)t·L/d (m, 위쪽으로 지나는 경로가 길어지면 무늬는 아래로) */
function slabShift(p) { return (p.slabN != null ? (p.slabN - 1) * p.slabT : 0) * p.L / p.d; }

/* 국소 최대/최소 탐색 (수치) — 범위 [−yMax, yMax]
 * 1) 최대: 완만한 봉우리 — 기울기 부호 변화 구간을 황금분할
 * 2) 최소: 인접 최대(및 경계) 사이 골짜기를 황금분할 — 샘플 간격과 무관하게
 *    간섭 영점(세기 0)을 잡을 수 있음
 * 반환 { max: [{y, I}…], min: [{y, I}…] } — y 오름차순 */
function findExtrema(fn, yMax, samples) {
  const N = samples || 8000;
  const gr = (Math.sqrt(5) - 1) / 2;
  const gold = (a, b, wantMax) => {
    let c = b - gr * (b - a), d = a + gr * (b - a);
    for (let k = 0; k < 60; k++) {
      const fc = fn(c), fd = fn(d);
      if (wantMax ? fc > fd : fc < fd) { b = d; d = c; c = b - gr * (b - a); }
      else { a = c; c = d; d = a + gr * (b - a); }
    }
    const y = (a + b) / 2;
    return { y, I: fn(y) };
  };
  // 1) 최대 탐색
  const max = [];
  let yPrev = -yMax, fPrev = fn(yPrev), sPrev = 0;
  for (let i = 1; i <= N; i++) {
    const y = -yMax + 2 * yMax * i / N;
    const f = fn(y), s = f - fPrev;
    if (sPrev > 1e-12 && s <= 1e-12) max.push(gold(yPrev, y, true));
    yPrev = y; fPrev = f; sPrev = s;
  }
  max.sort((p, q) => p.y - q.y);
  // 2) 최소 탐색 — 인접 최대 사이 골짜기
  const min = [];
  const bounds = [-yMax, ...max.map(M2 => M2.y), yMax];
  for (let i = 0; i < bounds.length - 1; i++) {
    const a = bounds[i], b = bounds[i + 1];
    if (b - a <= (2 * yMax) / N) continue;
    const m = gold(a, b, false);
    if (m.I < Math.min(fn(a), fn(b)) - 1e-15) min.push(m);
  }
  min.sort((p, q) => p.y - q.y);
  return { max, min };
}

/* 이중슬릿 무늬 번호 m: 이론 y_m = m·Δy − 슬랩이동 */
function maxOrder(y, p) { return Math.round((y + slabShift(p)) / fringeSpacing(p)); }
/* 단일슬릿 극소 번호 m: 이론 y_m = m·λL/a */
function minOrderSingle(y, p) { return Math.round(y / (p.lambda * p.L / p.a)); }

if (typeof module !== "undefined" && module.exports) {
  module.exports = { wavelengthColor, sinTheta, slabPathDiff, waveIntensity, fringeSpacing, slabShift, findExtrema, maxOrder, minOrderSingle };
}
