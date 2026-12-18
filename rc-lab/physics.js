/* ============================================================
 * RC 회로 물리 엔진 — 충전·방전(DC)과 교류(AC) 응답
 * 1차 RC 회로: dVc/dt = (Vs − Vc)/(RC),  i = (Vs − Vc)/R
 * 시상수 τ = RC · 충전 Vc = V0(1−e^(−t/τ)) · 방전 Vc = V0·e^(−t/τ)
 * AC 정상상태: |Vc| = Vm/√(1+(ωRC)²), 위상 −atan(ωRC), 커트오프 fc = 1/(2πRC)
 * ============================================================ */

"use strict";

function tau(R, C) { return R * C; }

/* τ를 읽기 좋은 단위로 */
function fmtTime(s) {
  if (s >= 1) return s.toFixed(2) + " s";
  if (s >= 1e-3) return (s * 1e3).toFixed(2) + " ms";
  if (s >= 1e-6) return (s * 1e6).toFixed(1) + " µs";
  return (s * 1e9).toFixed(1) + " ns";
}

/* DC 충전/방전 시뮬레이션
 * {V0, R, C, v0(초기 Vc), charge, dtFactor}
 * 반환 {t[], vc[], vs[](전원 단 전압), i[](A, 방전 시 음수), tEnd, tau} */
function simulateDC(o) {
  const T = tau(o.R, o.C);
  const dt = Math.max((T / (o.dtFactor || 200)), 1e-6);
  const tEnd = o.tEnd != null ? o.tEnd : 5 * T;
  const t = [], vc = [], vs = [], ii = [];
  let v = o.v0 || 0, tt = 0;
  const n = Math.min(4000, Math.ceil(tEnd / dt));
  const step = tEnd / n;
  for (let k = 0; k <= n; k++) {
    const src = o.charge ? o.V0 : 0;
    const cur = (src - v) / o.R;             // A (충전 +, 방전 −)
    t.push(tt); vc.push(v); vs.push(src); ii.push(cur);
    v += cur / o.C * step;                    // dVc/dt = i/C
    tt += step;
  }
  return { t, vc, vs, i: ii, tEnd, tau: T, dt: step, V0: o.V0 };
}

/* 데이터에서 시상수 측정: 충전은 63.2%·방전은 36.8% 도달 시각 (선형 보간) */
function measureTau(sim, V0, charge) {
  const target = charge ? 0.632 * V0 : 0.368 * V0;
  const arr = sim.vc;
  for (let k = 1; k < arr.length; k++) {
    const crossed = charge ? (arr[k - 1] < target && arr[k] >= target) : (arr[k - 1] > target && arr[k] <= target);
    if (crossed) {
      const f = (target - arr[k - 1]) / (arr[k] - arr[k - 1]);
      return sim.t[k - 1] + f * (sim.t[k] - sim.t[k - 1]);
    }
  }
  return null;
}

/* AC 응답 수치 적분: {Vm, f, R, C, cycles}
 * 반환 {t[], vs[], vc[], i[]} — 과도가 사라진 마지막 주기 포함 */
function simulateAC(o) {
  const T = tau(o.R, o.C);
  const w = 2 * Math.PI * o.f;
  const dt = Math.min(T / 200, 1 / o.f / 300);
  const tEnd = Math.max(o.cycles / o.f, 6 * T);
  const n = Math.min(6000, Math.ceil(tEnd / dt));
  const step = tEnd / n;
  const t = [], vs = [], vc = [], ii = [];
  let v = 0, tt = 0;
  for (let k = 0; k <= n; k++) {
    const src = o.Vm * Math.sin(w * tt);
    const cur = (src - v) / o.R;
    t.push(tt); vs.push(src); vc.push(v); ii.push(cur);
    v += cur / o.C * step;
    tt += step;
  }
  return { t, vs, vc, i: ii, tau: T, f: o.f, Vm: o.Vm };
}

/* AC 정상상태 이론값 */
function acTheory(Vm, f, R, C) {
  const w = 2 * Math.PI * f;
  const denom = Math.sqrt(1 + (w * R * C) * (w * R * C));
  return {
    vcAmp: Vm / denom,                      // 콘덴서 전압 진폭
    vrAmp: (Vm * w * R * C) / denom,        // 저항 전압 진폭
    phase: -Math.atan(w * R * C),           // Vc의 위상 지연 [rad]
    fc: 1 / (2 * Math.PI * R * C),          // 커트오프 주파수
  };
}

/* AC 데이터의 마지막 주기 진폭 측정 */
function acAmp(sim, key) {
  const arr = sim[key];
  const tEnd = sim.t[sim.t.length - 1];
  const Tsrc = 1 / sim.f;
  let max = -1e18, min = 1e18;
  for (let k = 0; k < arr.length; k++) {
    if (sim.t[k] < tEnd - Tsrc) continue;   // 마지막 한 주기만
    if (arr[k] > max) max = arr[k];
    if (arr[k] < min) min = arr[k];
  }
  return (max - min) / 2;
}

/* AC 위상 지연 측정 [rad]: 마지막 주기에서 소스와 Vc의 영상교차 시각 차이 */
function acPhase(sim) {
  const tEnd = sim.t[sim.t.length - 1];
  const Tsrc = 1 / sim.f;
  const cross = (arr, dir) => {
    for (let k = arr.length - 2; k >= 0; k--) {
      if (sim.t[k] < tEnd - 2 * Tsrc) break;
      if (dir === "up" && arr[k] <= 0 && arr[k + 1] > 0) return sim.t[k] + (0 - arr[k]) / (arr[k + 1] - arr[k]) * (sim.t[k + 1] - sim.t[k]);
      if (dir === "down" && arr[k] >= 0 && arr[k + 1] < 0) return sim.t[k] + (0 - arr[k]) / (arr[k + 1] - arr[k]) * (sim.t[k + 1] - sim.t[k]);
    }
    return null;
  };
  // Vs는 sin → 상승 영영교차가 주기 시작. Vc는 지연된 sin → 같은 상승 교차 시각 비교
  const tS = cross(sim.vs, "up", 0);
  const tC = cross(sim.vc, "up");
  if (tS == null || tC == null) return null;
  let d = tC - tS;
  while (d > Tsrc) d -= Tsrc;
  while (d < 0) d += Tsrc;
  return d / Tsrc * 2 * Math.PI;
}

/* ============================================================
 * RL · RLC 확장 — 소자 구성(hasL·hasC)에 따른 직류 과도와 교류 응답
 * 직류 (일반): hasL&&hasC → L·dI/dt = Vs − R·I − Vc,  C·dVc/dt = I
 *              hasL only → L·dI/dt = Vs − R·I (τ = L/R, 역기전력 V_L = L·dI/dt)
 *              hasC only → 기존 RC 지수 응답 (τ = RC)
 * 교류 정상상태: Z = √(R² + (ωL − 1/ωC)²), I = Vm/Z, 공진 f0 = 1/(2π√LC)
 * ============================================================ */

/* 직류 과도 응답 (소자 구성 일반형)
 * o: {V0, R, L, C, hasL, hasC, v0, i0, charge, dtFactor}
 * 반환 {t, vs, vc, i, vl, ch2, tEnd, tau, tauKind, T0, hasL, hasC, R, V0, charge}
 *   ch2: hasC → vc (콘덴서 전압), !hasC → vl (인덕터 전압) */
function simulateStep(o) {
  const hasL = !!o.hasL, hasC = !!o.hasC;
  const Rt = o.R;
  const T0 = (hasL && hasC) ? 2 * Math.PI * Math.sqrt(o.L * o.C) : 0;
  const tauL = hasL ? o.L / Rt : 0;
  const tauRC = hasC ? Rt * o.C : 0;
  let dt, tEnd, tau, tauKind;
  if (hasL && hasC) { dt = Math.min(T0 / 300, tauL / 40); tEnd = 8 * T0; tau = T0; tauKind = "T0"; }
  else if (hasL) { dt = tauL / 300; tEnd = 6 * tauL; tau = tauL; tauKind = "τ"; }
  else { dt = tauRC / 300; tEnd = 6 * tauRC; tau = tauRC; tauKind = "τ"; }
  dt = Math.max(dt, 1e-7);
  const n = Math.min(4000, Math.ceil(tEnd / dt));
  const step = tEnd / n;
  const t = [], vs = [], vc = [], ii = [], vl = [], ch2 = [];
  let i = o.i0 || 0, v = o.v0 || 0, tt = 0;
  for (let k = 0; k <= n; k++) {
    const Vs = o.charge ? o.V0 : 0;
    const vLval = hasL ? Vs - Rt * i - (hasC ? v : 0) : 0;
    t.push(tt); vs.push(Vs); vc.push(hasC ? v : 0); ii.push(i); vl.push(vLval);
    ch2.push(hasC ? v : vLval);
    if (hasL && hasC) {
      i += (Vs - Rt * i - v) / o.L * step;
      v += i / o.C * step;
    } else if (hasL) {
      i += (Vs - Rt * i) / o.L * step;
    } else {
      i = (Vs - v) / Rt;
      v += i / o.C * step;
    }
    tt += step;
  }
  return { t, vs, vc, i: ii, vl, ch2, tEnd, tau, tauKind, T0, hasL, hasC, R: Rt, V0: o.V0, charge: o.charge };
}

/* 교류 응답 (소자 구성 일반형) — 해석적 정상상태로 초기화하므로
 * 어떤 진동수(0.5 Hz ~ 100 kHz)·시상수 조합이든 8주기만 계산하면 정확한 정상상태 */
function simulateACstep(o) {
  const hasL = !!o.hasL, hasC = !!o.hasC;
  const Rt = o.R;
  const w = 2 * Math.PI * o.f;
  const th = rlcTheory({ Vm: o.Vm, f: o.f, R: Rt, L: o.L, C: o.C, hasL, hasC });
  // 해석적 정상상태 초기값: i = I·sin(ωt − φ),  vc = Vc·sin(ωt − φ − π/2)
  const i0 = -th.Iamp * Math.sin(th.phase);
  const v0 = hasC ? -th.VcAmp * Math.cos(th.phase) : 0;
  const dt = Math.max(1 / o.f / 250, 1e-12);       // 주기당 250 표본 (100 MHz까지 지원)
  const tEnd = o.cycles / o.f;                     // 8주기면 충분 (과도 없음)
  const n = Math.min(4000, Math.ceil(tEnd / dt));
  const step = tEnd / n;
  const t = [], vs = [], vc = [], ii = [], vl = [], ch2 = [];
  let i = i0, v = v0, tt = 0;
  for (let k = 0; k <= n; k++) {
    const Vs = o.Vm * Math.sin(w * tt);
    const vLval = hasL ? Vs - Rt * i - (hasC ? v : 0) : 0;
    t.push(tt); vs.push(Vs); vc.push(hasC ? v : 0); ii.push(i); vl.push(vLval);
    ch2.push(hasC ? v : vLval);
    if (hasL && hasC) {
      i += (Vs - Rt * i - v) / o.L * step;   // 심플렉틱 오일러
      v += i / o.C * step;
    } else if (hasL) {
      i += (Vs - Rt * i) / o.L * step;
    } else {
      i = (Vs - v) / Rt;
      v += i / o.C * step;
    }
    tt += step;
  }
  return { t, vs, vc, i: ii, vl, ch2, f: o.f, Vm: o.Vm, hasL, hasC, R: Rt, tau: hasL && !hasC ? o.L / Rt : (hasC ? Rt * o.C : 0), steady: true };
}

/* 교류 정상상태 이론값 (소자 구성 일반형)
 * 반환 {Z, Iamp, phase, VrAmp, VlAmp, VcAmp, f0, T0, Q, bw, f1, f2}
 *   f0: 공진(RLC) 또는 반치주파수(RC·RL 코너) — 없는 소자는 0/null
 *   Q: 팩터, bw: 반치폭 Δf = f0/Q (hasL&&hasC일 때), f1·f2: 반치주파수 */
function rlcTheory(o) {
  const w = 2 * Math.PI * o.f;
  const XL = o.hasL ? w * o.L : 0;
  const XC = o.hasC ? 1 / (w * o.C) : null;
  const X = o.hasL && o.hasC ? XL - XC : XL - (XC || 0);
  const Xnet = o.hasC && o.hasL ? XL - XC : (o.hasC ? -XC : XL);
  const Z = Math.sqrt(o.R * o.R + Xnet * Xnet);
  const Iamp = o.Vm / Z;
  const f0 = (o.hasL && o.hasC) ? 1 / (2 * Math.PI * Math.sqrt(o.L * o.C)) : null;
  const Q = (o.hasL && o.hasC && f0) ? (2 * Math.PI * f0 * o.L) / o.R : 0;
  const out = {
    Z, Iamp,
    phase: Math.atan2(Xnet, o.R),
    VrAmp: Iamp * o.R,
    VlAmp: o.hasL ? Iamp * XL : 0,
    VcAmp: o.hasC ? Iamp * XC : 0,
    f0, T0: f0 ? 1 / f0 : null,
    Q,
    bw: Q ? f0 / Q : null,   // 반치폭 Δf = f0/Q
    f1: null, f2: null,
  };
  // 반치주파수 f1·f2 (|Z|² = 2R², 해석해): ω = ∓R/(2L) + √(R²/(4L²) + 1/(LC))
  if (o.hasL && o.hasC) {
    const k = Math.sqrt((o.R * o.R) / (4 * o.L * o.L) + 1 / (o.L * o.C));
    const w1 = -o.R / (2 * o.L) + k, w2 = o.R / (2 * o.L) + k;
    out.f1 = w1 / (2 * Math.PI);
    out.f2 = w2 / (2 * Math.PI);
  } else if (o.hasC) {
    out.f1 = out.f2 = 1 / (2 * Math.PI * o.R * o.C);   // RC 코너 = 반치주파수
  } else if (o.hasL) {
    out.f1 = out.f2 = o.R / (2 * Math.PI * o.L);        // RL 코너 = 반치주파수
  }
  return out;
}
/* 감쇠 진동 주기 측정: ch2(또는 i) 영영교차 간격 평균 */
function measurePeriod(sim, key) {
  const arr = sim[key || "ch2"];
  const crosses = [];
  for (let k = 1; k < arr.length; k++) {
    if (arr[k - 1] <= 0 && arr[k] > 0) crosses.push(sim.t[k]);
  }
  if (crosses.length < 3) return null;
  return (crosses[crosses.length - 1] - crosses[0]) / (crosses.length - 1);
}

/* RL 전류 시상수 측정: 최종 전류의 63.2% 도달 시각 */
function measureTauI(sim, Ifinal) {
  const target = 0.632 * Ifinal;
  const arr = sim.i;
  for (let k = 1; k < arr.length; k++) {
    if (arr[k - 1] < target && arr[k] >= target) {
      const f = (target - arr[k - 1]) / (arr[k] - arr[k - 1]);
      return sim.t[k - 1] + f * (sim.t[k] - sim.t[k - 1]);
    }
  }
  return null;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { tau, fmtTime, simulateDC, measureTau, simulateAC, acTheory, acAmp, acPhase, simulateStep, simulateACstep, rlcTheory, measurePeriod, measureTauI };
}
