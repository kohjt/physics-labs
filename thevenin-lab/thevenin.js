/* ============================================================
 * 회로 정리 엔진 — 테브냉·노턴 등가회로 (물리학 실험 03-03 확장)
 * 테브냉 정리: 어떤 선형 회로도 전압원 V_th + 직렬 저항 R_th로 등가
 * 노턴 정리: 어떤 선형 회로도 전류원 I_N + 병렬 저항 R_N으로 등가
 * 관계: V_th = I_N·R_N, R_th = R_N
 * 부하 저항 R_L에 흐르는 전류: I_L = V_th/(R_th + R_L) (동일한 결과)
 * 최대 전력 전달: R_L = R_th일 때 P_L = V_th²/(4R_th) 최대
 * ============================================================ */

"use strict";

/* 테브냉 등가 전압·저항: 전원 V_s, 내부 저항 R_s, 부하 없음 상태 */
function thevenin(Vs, Rs, RL) {
  const Vth = Vs;                    // 개방 전압 = 기전력
  const Rth = Rs;                    // 내부 저항 = 등가 저항
  const IL = Vth / (Rth + RL);       // 부하 전류
  const VL = IL * RL;                // 부하 전압
  return { Vth, Rth, IL, VL, PL: IL * VL };
}

/* 노턴 등가 전류·저항: I_N = V_th/R_th, R_N = R_th */
function norton(Vs, Rs, RL) {
  const IN = Vs / Rs;                // 단락 전류 = 전류원
  const RN = Rs;                     // 병렬 저항
  // 부하 전류: 전류 분배 법칙
  const IL = IN * RN / (RN + RL);
  const VL = IL * RL;
  return { IN, RN, IL, VL, PL: IL * VL };
}

/* 두 방법 비교: 동일한 결과 (등가성 확인) */
function compareEquivalence(Vs, Rs, RL) {
  const tv = thevenin(Vs, Rs, RL);
  const nt = norton(Vs, Rs, RL);
  return { vth: tv, norton: nt, equivalent: Math.abs(tv.IL - nt.IL) < 1e-9 && Math.abs(tv.VL - nt.VL) < 1e-9 };
}

/* 최대 전력 전달: R_L = R_th일 때 P_L 최대 */
function maxPowerTransfer(Vs, Rs) {
  const RL = Rs;
  const IL = Vs / (2 * Rs);
  const PL = IL * IL * RL;
  return { RL, IL, PL, eff: PL / (Vs * IL) };   // 효율 50% (최대 전력 전달 조건)
}

/* 부하 전류·전압·전력 — R_L 슬라이더로 변화 관찰 */
function loadSweep(Vs, Rs, RLmin, RLmax, N) {
  const pts = [];
  for (let i = 0; i <= N; i++) {
    const RL = RLmin + (RLmax - RLmin) * i / N;
    const t = thevenin(Vs, Rs, RL);
    pts.push({ RL, IL: t.IL, VL: t.VL, PL: t.PL });
  }
  return pts;
}

/* V-I 특성: 부하선 (load line) — V_th = I·R_th + V_L → V_L = V_th − I·R_th */
function loadLine(Vth, Rth, Imax) {
  return [{ I: 0, V: Vth }, { I: Imax, V: Vth - Rth * Imax }];
}

/* 전력 이득 (dB): 두 전력 비 */
function powerGaindB(P_out, P_in) { return 10 * Math.log10(P_out / P_in); }

if (typeof module !== "undefined" && module.exports) {
  module.exports = { thevenin, norton, compareEquivalence, maxPowerTransfer, loadSweep, loadLine, powerGaindB };
}
