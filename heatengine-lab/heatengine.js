/* ============================================================
 * 열기관 엔진 — 열역학 제2법칙·카르노 효율·실제 열기관 사이클
 * 카르노 효율: η_C = 1 − T_C/T_H
 * 에너지 보존: Q_H = W + Q_C
 * 엔트로피: ΔS = −Q_H/T_H + Q_C/T_C ≥ 0 (제2법칙)
 * 실제 엔진 효율 = 카르노 × 기계 효율 계수
 * P-V 사이클: 각 열기관의 이론적 P-V 다이어그램
 * ============================================================ */

"use strict";

/* 카르노 효율 */
function carnotEff(T_H, T_C) {
  if (T_H <= T_C) return 0;
  return 1 - T_C / T_H;
}

function workOut(Q_H, eta) { return Q_H * eta; }
function wasteQ(Q_H, eta) { return Q_H * (1 - eta); }
function entropyGen(Q_H, T_H, Q_C, T_C) { return -Q_H / T_H + Q_C / T_C; }
function engineTemp(T_H, T_C) { return (T_H + T_C) / 2; }

const ENGINES = [
  { id: "carnot", name: "카르노", icon: "🔬", factor: 1.0, color: "#7c3aed", desc: "이론 최대 — 가역 사이클", heat: true },
  { id: "otto", name: "오토 (가솔린)", icon: "🚗", factor: 0.55, color: "#f59e0b", desc: "압축비 ≈ 10, 효율 25~35%", heat: true },
  { id: "diesel", name: "디젤", icon: "🚛", factor: 0.65, color: "#334155", desc: "높은 압축비 ≈ 18, 효율 35~45%", heat: true },
  { id: "brayton", name: "브레이턴 (제트 터빈)", icon: "✈️", factor: 0.55, color: "#06b6d4", desc: "연속 흐름, 효율 35~42%", heat: true },
  { id: "rankine", name: "증기 기관", icon: "🏭", factor: 0.6, color: "#64748b", desc: "증기 터빈, 효율 30~45%", heat: true },
  { id: "fuelcell", name: "연료 전지", icon: "🔋", factor: 0.6, color: "#16a34a", desc: "열기관 아님 — 화학에너지 → 전기 직접 변환, 카르노 제약 없음, 효율 50~60%", heat: false },
  { id: "motor", name: "전기 모터", icon: "⚡", factor: 0.92, color: "#2563eb", desc: "열기관 아님 — 전기에너지 → 운동 에너지, 카르노 제약 없음, 효율 90~95%", heat: false },
];

/* 실제 효율:
 * 열기관(heat: true) — 카르노 효율 × 표준화 계수 (열역학 제2법칙 제약)
 * 비열기관(heat: false) — 고정 효율 (카르노 제약 없음: 열 이동 없는 에너지 직접 변환) */
function actualEff(T_H, T_C, factor, isHeat) {
  if (isHeat === false) return factor;
  return Math.min(1, carnotEff(T_H, T_C) * factor);
}
function secondLawCheck(Q_H, T_H, eta, T_C) {
  return entropyGen(Q_H, T_H, wasteQ(Q_H, eta), T_C) >= 0;
}

/* ---------- P-V 사이클 계산 ---------- */
const GAMMA = 1.4;

/* 등온선: PV = C */
function isothermPts(V1, V2, C) {
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const V = V1 + (V2 - V1) * i / 40;
    pts.push([V, C / V]);
  }
  return pts;
}
/* 단열선: PV^γ = C */
function adiabatPts(V1, V2, P1) {
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const V = V1 + (V2 - V1) * i / 40;
    pts.push([V, P1 * Math.pow(V1 / V, GAMMA)]);
  }
  return pts;
}
/* 등압선 */
function isobarPts(V1, V2, P) {
  return [[V1, P], [V2, P]];
}
/* 등적선 */
function isochorePts(V, P1, P2) {
  return [[V, P1], [V, P2]];
}

/* 각 열기관의 P-V 사이클 경로 생성 */
function pvCycle(engineId) {
  let pts = [], labels = [], procs = [];
  if (engineId === "carnot") {
    // 카르노: 등온(TH) → 단열 → 등온(TC) → 단열
    const TH = 4, TC = 2, VA = 1, VB = 2;
    const VC = VB * Math.pow(TH / TC, 1 / (GAMMA - 1));
    const VD = VA * Math.pow(TH / TC, 1 / (GAMMA - 1));
    pts = [
      ...isothermPts(VA, VB, TH),
      ...adiabatPts(VB, VC, TH / VB),
      ...isothermPts(VC, VD, TC).reverse(),
      ...adiabatPts(VD, VA, TC / VD).reverse().map(p => p).reverse(),
    ];
    // 단열 압축 방향 수정
    pts = [
      ...isothermPts(VA, VB, TH),
      ...adiabatPts(VB, VC, TH / VB),
      ...isothermPts(VC, VD, TC).reverse(),
      ...adiabatPts(VA, VD, TH / VA).reverse(),
    ];
    labels = [[VA, TH / VA, "A"], [VB, TH / VB, "B"], [VC, TC / VC, "C"], [VD, TC / VD, "D"]];
    procs = ["등온 팽창 (T_H)", "단열 팽창", "등온 압축 (T_C)", "단열 압축"];
  } else if (engineId === "otto") {
    // 오토: 단열 압축 → 등적 가열 → 단열 팽창 → 등적 냉각
    const V1 = 8, V2 = 2, P_A = 1;
    const P_B = P_A * Math.pow(V1 / V2, GAMMA);
    const P_C = P_B * 2.5;
    const P_D = P_C / Math.pow(V1 / V2, GAMMA);
    pts = [
      ...adiabatPts(V1, V2, P_A),
      ...isochorePts(V2, P_B, P_C),
      ...adiabatPts(V2, V1, P_C).reverse(),
      ...isochorePts(V1, P_D, P_A).reverse().map(p => p),
    ];
    pts = [
      ...adiabatPts(V2, V1, P_C).reverse(),
      ...isochorePts(V1, P_D, P_A),
      ...adiabatPts(V1, V2, P_A),
      ...isochorePts(V2, P_B, P_C),
    ];
    labels = [[V1, P_A, "A"], [V2, P_B, "B"], [V2, P_C, "C"], [V1, P_D, "D"]];
    procs = ["단열 압축", "등적 가열 (점화)", "단열 팽창 (일!)", "등적 배기"];
  } else if (engineId === "diesel") {
    const V1 = 10, V2 = 2, V3 = 3.5, P_A = 1;
    const P_B = P_A * Math.pow(V1 / V2, GAMMA);
    const P_C = P_B;
    const P_D = P_C * Math.pow(V3 / V1, GAMMA);
    pts = [
      ...adiabatPts(V2, V1, P_C).reverse(),
      ...isochorePts(V1, P_D, P_A),
      ...adiabatPts(V1, V2, P_A),
      ...isobarPts(V2, V3, P_B),
      ...adiabatPts(V3, V1, P_D).reverse().map(p => p),
    ];
    pts = [
      ...adiabatPts(V2, V1, P_C).reverse(),
      ...isochorePts(V1, P_D, P_A),
      ...adiabatPts(V1, V2, P_A),
      ...isobarPts(V2, V3, P_B),
      ...adiabatPts(V2, V3, P_C),
    ];
    labels = [[V1, P_A, "A"], [V2, P_B, "B"], [V3, P_C, "C"], [V1, P_D, "D"]];
    procs = ["단열 압축", "등압 가열 (연료 분사)", "단열 팽창 (일!)", "등적 배기"];
  } else if (engineId === "brayton") {
    // 브레이턴: 단열 압축 → 등압 가열 → 단열 팽창 → 등압 방열
    const Pa = 1, Pb = 8;
    const Vb = 2, Vc = 5, V1 = 8;
    const P_D = Pb * Math.pow(Vb / V1, GAMMA);
    pts = [
      ...adiabatPts(V1, Vb, Pa * Math.pow(V1 / Vb, GAMMA)),
      ...isobarPts(Vb, Vc, Pb),
      ...adiabatPts(Vb, V1, Pb * Math.pow(Vb / Vc, GAMMA)),
      ...isobarPts(V1, V1, Pa),
    ];
    labels = [[V1, Pa, "A"], [Vb, Pb, "B"], [Vc, Pb, "C"], [V1, P_D, "D"]];
    procs = ["단열 압축 (압축기)", "등압 가열 (연소실)", "단열 팽창 (터빈)", "등압 방열 (배기)"];
  } else if (engineId === "rankine") {
    // 랭킨: 포화선 근처 — 단순화된 사다리꼴 형태
    pts = [
      [1, 1], [1, 8], [4, 8], [6, 3], [1, 1],
    ];
    labels = [[1, 1, "A"], [1, 8, "B"], [4, 8, "C"], [6, 3, "D"]];
    procs = ["펌프 (압축)", "보일러 (등압 가열)", "터빈 (단열 팽창)", "응축기 (등압 냉각)"];
  } else {
    // 연료전지·전기모터 — P-V 사이클 없음 (열기관 아님)
    return { pts: [], labels: [], procs: [], noCycle: true };
  }
  return { pts, labels, procs };
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { carnotEff, workOut, wasteQ, entropyGen, ENGINES, actualEff, secondLawCheck, engineTemp, pvCycle, GAMMA };
}
