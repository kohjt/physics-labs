/* ============================================================
 * 주전자 열역학 엔진 — 열역학 제1법칙: ΔU = Q − W
 * 계 = 주전자 안의 물 (액체 + 증기), 고립계 아님(히터로 열 유입)
 *
 * 상수 (100°C 물 증기표 기준):
 *   물 비열   c      = 4186 J/(kg·K)
 *   기화잠열  L      = 2 256 500 J/kg   (= 내부에너지 증가 + 팽창 일)
 *   증기 내부에너지 증가 u_fg = 2 087 000 J/kg   (액→기 내부에너지)
 *   팽창 일   p·Δv   = 169 500 J/kg     (증기가 대기·뚜껑을 밀어낸 일)
 *   → L = u_fg + pΔv:  제1법칙이 상변화에서도 성립함을 보여줌
 *
 * 가열 구간 (T < 100°C):  Q → 액체 분자 운동에너지 증가 (온도 상승), W ≈ 0
 *   dT = dQ / (m·c)  — 온도가 오르면 분자가 빨라짐 = 내부에너지 증가
 * 끓는 구간 (T = 100°C):  Q → 기화잠열, 온도는 고정
 *   증기질량 dm = dQ / L · W(뚜껑 들썩·대기 밀어내기) = dm · pΔv
 *   ΔU 증가 = dm · u_fg = dQ − W  (제1법칙: ΔU = Q − W 항상 성립)
 * 내부에너지: ΔU = m·c·(T − T0) + m_v·u_fg
 * ============================================================ */

"use strict";

const C_WATER = 4186;          // 물 비열 [J/(kg·K)]
const L_VAP = 2256500;         // 기화잠열 [J/kg]
const U_VAP = 2087000;         // 기화 시 내부에너지 증가 u_fg [J/kg]
const W_VAP = 169500;          // 기화 시 팽창 일 pΔv [J/kg]
const T_BOIL = 100;            // 끓는점 [°C]
const T0 = 20;                 // 시작 온도 [°C]

/* 주전자(계) 초기화: 물 질량 m [kg] */
function makeKettle(m) {
  return { m, T: T0, mv: 0, Q: 0, W: 0, phase: "가열 전" };
}

/* 한 스텝: 히터 전력 P [W]로 dt [s] 가열
 * 반환: 이번 스텝에 기화된 질량 dm [kg] (시각화용) */
function stepKettle(k, P, dt) {
  if (P <= 0 || k.mv >= k.m) { k.phase = k.mv >= k.m ? "증기 완료" : "가열 전"; return 0; }
  const dQ = P * dt;
  let dm = 0;
  if (k.T < T_BOIL) {
    const dQheat = (T_BOIL - k.T) * k.m * C_WATER;   // 100°C까지 필요한 열
    if (dQ <= dQheat) {
      k.T += dQ / (k.m * C_WATER);
      k.Q += dQ;
      k.phase = "가열 중";
    } else {
      // 이번 스텝에서 100°C 도달 — 남는 열은 즉시 기화에 사용
      k.T = T_BOIL;
      k.Q += dQheat;
      dm = (dQ - dQheat) / L_VAP;
      k.mv += dm;
      k.W += dm * W_VAP;
      k.Q += dQ - dQheat;
      k.phase = "끓는 중";
    }
  } else {
    k.T = T_BOIL;
    dm = dQ / L_VAP;
    if (k.mv + dm >= k.m) {
      // 마지막 물까지 기화 — 물이 흡수한 열만 계상 (남는 열: 물이 없어 계에 유입 없음)
      dm = k.m - k.mv;
      k.mv = k.m;
      k.W += dm * W_VAP;
      k.Q += dm * L_VAP;
      k.phase = "증기 완료";
    } else {
      k.Q += dQ;
      k.mv += dm;
      k.W += dm * W_VAP;
      k.phase = "끓는 중";
    }
  }
  return dm;
}

/* 내부에너지 변화 ΔU [J] = 액체 가열 + 기화 내부에너지 */
function deltaU(k) {
  return k.m * C_WATER * (k.T - T0) + k.mv * U_VAP;
}

/* 제1법칙 검산용 잔차: ΔU − (Q − W) — 항상 0이어야 함 */
function firstLawResidual(k) {
  return deltaU(k) - (k.Q - k.W);
}

/* 끓는 구간 예상 시간 [s]: 물 m kg을 P [W]로 모두 기화 */
function boilTime(m, P) { return m * L_VAP / P; }

/* 가열 구간 예상 시간 [s]: T0 → 100°C */
function heatTime(m, P) { return m * C_WATER * (T_BOIL - T0) / P; }

/* 온도 → 분자 색 (파랑 20°C → 빨강 100°C): css rgb */
function tempColor(T) {
  const f = Math.max(0, Math.min(1, (T - T0) / (T_BOIL - T0)));
  const r = Math.round(37 + f * (220 - 37));
  const g = Math.round(99 + f * (38 - 99));
  const b = Math.round(235 + f * (50 - 235));
  return `rgb(${r},${g},${b})`;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { C_WATER, L_VAP, U_VAP, W_VAP, T_BOIL, T0, makeKettle, stepKettle, deltaU, firstLawResidual, boilTime, heatTime, tempColor };
}
