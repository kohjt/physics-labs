/* ============================================================
 * 힘과 가속도 물리 엔진 — 종이테이프 실험부터 MBL 실험까지
 * 장치: 트랙 위 트롤리(카트) + 종이테이프 타이머 / 모션 센서(MBL) / 포토게이트
 * 좌표: x [m] = 카트 진행 방향, 트랙 길이 1.15 m
 * 모델: 경사각 θ, 마찰계수 μ, 카트 질량 m, 추 질량 M
 *   경사면 모드:   a = g(sinθ − μcosθ)   (정지 마찰보다 작으면 0)
 *   추 연결 모드:  a = (Mg − m·g·sinθ − μ·m·g·cosθ) / (m + M)
 *   장력:          T = M(g − a)   (추가 아래로 가속할 때)
 * ============================================================ */

"use strict";

const G = 9.8;
const D2R = Math.PI / 180;

/* 가속도와 장력 계산 */
function cartAccel(o) {
  const th = (o.thetaDeg || 0) * D2R;
  const m = o.mCart, M = o.mHang || 0, mu = o.mu || 0;
  let a, tension = null, blocked = false;
  if (M > 0) {
    a = (M * G - m * G * Math.sin(th) - mu * m * G * Math.cos(th)) / (m + M);
    if (a < 0) { a = 0; blocked = true; }         // 정지 마찰
    tension = M * (G - a);
  } else {
    a = G * (Math.sin(th) - mu * Math.cos(th));
    if (a < 0) { a = 0; blocked = true; }
  }
  return { a, tension, blocked, sinT: Math.sin(th), cosT: Math.cos(th) };
}

/* 트랙 위 카트 운동 적분
 * run({thetaDeg, mu, mCart, mHang, trackLen=1.15, tEnd=2.6, dt=0.0005})
 * → { t[], x[], v[], a, tension, ended } */
function simulateRun(o) {
  const dt = o.dt || 0.0005;
  const trackLen = o.trackLen || 1.15;
  const tEnd = o.tEnd || 2.6;
  const acc = cartAccel(o);
  const t = [], x = [], v = [];
  let tt = 0, xx = 0.05, vv = 0, ended = false;
  const maxT = Math.min(tEnd, Math.sqrt(2 * trackLen / Math.max(acc.a, 1e-6)) + 1.5);
  while (tt <= maxT) {
    t.push(tt); x.push(xx); v.push(vv);
    if (xx >= trackLen - 0.05) { ended = true; break; }
    vv += acc.a * dt;
    xx += vv * dt;
    tt += dt;
    if (vv < 0.002 && tt > 0.3) break;   // 못 미끄러짐
  }
  return { t, x, v, a: acc.a, tension: acc.tension, blocked: acc.blocked, ended, dt, trackLen };
}

/* 종이테이프 점 (타이머 주파수 Hz → 점 간격 1/f s) */
function tapeDots(run, freq) {
  const dtTick = 1 / freq;
  const dots = [];              // { t, x }
  for (let i = 0; i * dtTick <= run.t[run.t.length - 1]; i++) {
    const tt = i * dtTick;
    const idx = Math.min(run.t.length - 1, Math.round(tt / run.dt));
    dots.push({ t: tt, x: run.x[idx], i });
  }
  return { dtTick, dots };
}

/* MBL 모션 센서 샘플 (fs Hz, 잡음 σ[m]) */
function sensorSamples(run, fs, sigma) {
  const dts = 1 / fs;
  const ts = [], xs = [];
  const n2 = Math.sqrt(2) / 2;
  for (let tt = 0.05; tt <= run.t[run.t.length - 1]; tt += dts) {
    const idx = Math.min(run.t.length - 1, Math.round(tt / run.dt));
    const noise = sigma * ((Math.random() - 0.5) * 2 * n2 + (Math.random() - 0.5) * 2 * n2);
    ts.push(tt); xs.push(run.x[idx] + noise);
  }
  return { ts, xs, dts };
}

/* 센서 데이터 → 속도 (중앙 차분) */
function mblVelocity(s) {
  const vs = [];
  for (let i = 0; i < s.ts.length; i++) {
    if (i === 0 || i === s.ts.length - 1) { vs.push(null); continue; }
    vs.push((s.xs[i + 1] - s.xs[i - 1]) / (s.ts[i + 1] - s.ts[i - 1]));
  }
  return vs;
}

/* 최소제곱 직선 fit: pts [[x,y],...] → {m, b} */
function fitSlope(pts) {
  const n = pts.length;
  if (n < 2) return { m: 0, b: 0 };
  let sx = 0, sy = 0, sxx = 0, sxy = 0;
  pts.forEach(([x, y]) => { sx += x; sy += y; sxx += x * x; sxy += x * y; });
  const d = n * sxx - sx * sx;
  if (Math.abs(d) < 1e-12) return { m: 0, b: sy / n };
  const m = (n * sxy - sx * sy) / d;
  return { m, b: (sy - m * sx) / n };
}

/* 포토게이트 2개: v = 플래그폭/차단시간 근사 — 여기서는 순간속도 사용
 * a = (v2² − v1²) / (2·Δx) */
function photogate(run, x1, x2, useSensorNoise) {
  const vAt = xx => {
    const idx = Math.min(run.t.length - 1, Math.round(xx / (run.v[1] - run.v[0]) / (run.t[1] - run.t[0]) * 0 + 0));
    return null; // (구현은 아래에서 보간)
  };
  const interp = arr => xx => {
    // 등가속도이므로 해석적 보간이 더 정확: v = v0 + a·t, t from x via quadratic — 선형 보간 사용
    for (let i = 1; i < run.x.length; i++) {
      if (run.x[i] >= xx) {
        const f = (xx - run.x[i - 1]) / (run.x[i] - run.x[i - 1]);
        return run.v[i - 1] + f * (run.v[i] - run.v[i - 1]);
      }
    }
    return run.v[run.v.length - 1];
  };
  const vi = interp(run);
  const v1 = vi(x1), v2 = vi(x2);
  return { v1, v2, aGate: (v2 * v2 - v1 * v1) / (2 * (x2 - x1)) };
}

/* 종이테이프 구간 속도: 점 i→j (j>i): v = (x[j]−x[i]) / ((j−i)·dtTick)
 * dots: tapeDots의 반환({dtTick, dots}) 또는 점 배열 모두 허용 */
function tapeIntervalVelocity(dots, i, j) {
  const D = Array.isArray(dots) ? dots : dots.dots;
  return (D[j].x - D[i].x) / ((j - i) * (D.dtTick ?? dots.dtTick));
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { G, D2R, cartAccel, simulateRun, tapeDots, sensorSamples, mblVelocity, fitSlope, photogate, tapeIntervalVelocity };
}
