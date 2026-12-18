/* ============================================================
 * 기체 물리 엔진 — 이상기체 상태 방정식 + 입자 모형
 * 이상기체 상태방정식: PV = nRT (R = 8.314 J/(mol·K))
 * 실험 관계:
 *   온도 고정: P₁V₁ = P₂V₂ (보일 법칙 — P ∝ 1/V, 반비례)
 *   압력 고정: V/T = 일정 (샤를 법칙 — V ∝ T, 절대온도에 정비례, 0 K에서 V→0)
 *   부피 고정: P/T = 일정 (게이뤼삭 법칙)
 * 입자 모형: 분자 수 nN_A개(시각화는 대표 입자)가 벽에 충돌 → 압력
 *   압력 ∝ (입자 수)·(운동에너지 평균)/부피 · 온도 ↑ = 분자 속력² ∝ T
 * 단위: V [L]·P [kPa]·T [K]로 n=0.04 mol일 때 PV = nRT numerically 편함:
 *   시각용 스케일: P[kPa] = nRT/V[m³] / 1000 · V[L] = V[m³]·1000
 * ============================================================ */

"use strict";

const R_GAS = 8.314;                 // 기체상수 [J/(mol·K)]
const N_VIS = 60;                    // 시각화 대표 입자 수

/* 결정론적 난수 (mulberry32) — 테스트용 */
function makeRng(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* 이상기체: 압력 [kPa] — V [L], T [K], n [mol] */
function pressure(n, V_L, T_K) {
  if (V_L <= 0) return Infinity;
  return n * R_GAS * T_K / (V_L / 1000) / 1000;
}

/* 이상기체: 부피 [L] — P [kPa], T [K] 고정 압력에서 피스톤 평형 */
function volume(n, P_kPa, T_K) {
  if (P_kPa <= 0) return Infinity;
  return n * R_GAS * T_K / (P_kPa * 1000) * 1000;
}

/* 보일 법칙 검증: 온도 고정에서 두 상태의 P₁V₁ = P₂V₂ */
function boyleCheck(n, V1, V2, T_K) {
  const P1 = pressure(n, V1, T_K), P2 = pressure(n, V2, T_K);
  return { P1, P2, lhs: P1 * V1, rhs: P2 * V2, ok: Math.abs(P1 * V1 - P2 * V2) < Math.abs(P1 * V1) * 1e-9 };
}

/* 샤를 법칙: 압력 고정에서 V/T 일정 — 두 온도에서 V₁/T₁ = V₂/T₂ */
function charlesCheck(n, P_kPa, T1, T2) {
  const V1 = volume(n, P_kPa, T1), V2 = volume(n, P_kPa, T2);
  return { V1, V2, lhs: V1 / T1, rhs: V2 / T2, ok: Math.abs(V1 / T1 - V2 / T2) < Math.abs(V1 / T1) * 1e-9 };
}

/* 게이뤼삭 법칙: 부피 고정에서 P/T 일정 */
function gayLussacCheck(n, V_L, T1, T2) {
  const P1 = pressure(n, V_L, T1), P2 = pressure(n, V_L, T2);
  return { P1, P2, lhs: P1 / T1, rhs: P2 / T2, ok: Math.abs(P1 / T1 - P2 / T2) < Math.abs(P1 / T1) * 1e-9 };
}

/* 절대온도 변환 */
const toK = c => c + 273.15;
const toC = k => k - 273.15;

/* 입자 모형: N개 입자가 상자(정규화 좌표) 안에서 등속 직선 + 벽 반사
 * 속력 ∝ √T — 온도가 높을수록 빠르게 움직임 (입자별 속력 계수 f 저장) */
function makeParticles(N, T_C, rng) {
  const rand = rng || Math.random;
  const speed = Math.sqrt(toK(T_C) / 300);
  return Array.from({ length: N }, () => {
    const f = 0.4 + 0.6 * rand();
    const dir = rand() * Math.PI * 2;
    return {
      x: 0.05 + rand() * 0.9,
      y: 0.05 + rand() * 0.9,
      vx: Math.cos(dir) * speed * f,
      vy: Math.sin(dir) * speed * f,
      f,
    };
  });
}

/* 입자 스텝: 이동 + 벽 반사 · xMax = 부피에 따른 오른쪽 벽 (0~1)
 * 온도가 바뀌면 속력 크기를 speed·f로 재조정 (방향 유지) */
function stepParticles(parts, dt, xMax, T_C) {
  const speed = Math.sqrt(toK(T_C) / 300);
  parts.forEach(p => {
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.x < 0.02) { p.x = 0.02; p.vx = Math.abs(p.vx); }
    if (p.x > xMax - 0.02) { p.x = xMax - 0.02; p.vx = -Math.abs(p.vx); }
    if (p.y < 0.02) { p.y = 0.02; p.vy = Math.abs(p.vy); }
    if (p.y > 0.98) { p.y = 0.98; p.vy = -Math.abs(p.vy); }
    const s = Math.hypot(p.vx, p.vy) || 1e-9;
    const target = speed * (p.f != null ? p.f : 0.75);
    const k = target / s;
    p.vx *= k; p.vy *= k;
  });
  return parts;
}

/* 벽 충돌로부터 압력 추정 (입자 모형 검증용): 오른쪽 벽에 부딪히는 운동량 흐름
 * P = Σ (2m|vx|) / (시간·벽면적) — 정규화 단위, 이론값과 비례하는지 확인용 */
function wallPressure(parts, dt, xMax) {
  let impulses = 0;
  parts.forEach(p => {
    const next = p.x + p.vx * dt;
    if (next > xMax - 0.02 && p.vx > 0) impulses += 2 * Math.abs(p.vx);
  });
  return impulses / dt;
}

/* 이론 평균 속력 비 (두 온도): v₂/v₁ = √(T₂/T₁) */
function speedRatio(T1_K, T2_K) { return Math.sqrt(T2_K / T1_K); }

if (typeof module !== "undefined" && module.exports) {
  module.exports = { R_GAS, N_VIS, makeRng, pressure, volume, boyleCheck, charlesCheck, gayLussacCheck, toK, toC, makeParticles, stepParticles, wallPressure, speedRatio };
}
