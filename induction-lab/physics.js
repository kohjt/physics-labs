/* ============================================================
 * 전자기 유도 물리 엔진 — 아크릴 통로 속 네오디뮴 자석 낙하 실험
 * 좌표: z [m] = 통로 아래쪽이 0, 위쪽이 +. 자석은 축상을 아래로 낙하.
 * 근거: 패러데이 법칙 emf = −N·dΦ/dt, 축상 자기 쌍극자의 코일 자속
 *   Φ(z_rel) = μ0·m·R² / (2·(R²+z_rel²)^(3/2))  (1턴)
 * 오실로스코프 부하(1 MΩ)에서는 제동이 작아 자석은 거의 자유 낙하.
 * ============================================================ */

"use strict";

const MU0 = 4 * Math.PI * 1e-7;   // T·m/A
const G = 9.8;                    // m/s²

/* 1턴 자속 [Wb] — 자석이 코일 축상에서 zrel만큼 떨어졌을 때 */
function fluxPerTurn(zrel, R, m) {
  const r2 = R * R + zrel * zrel;
  return MU0 * m * R * R / (2 * r2 * Math.sqrt(r2));
}

/* 1턴 자속의 z미분 [Wb/m] (zrel = z코일 − z자석) */
function dFluxPerTurn(zrel, R, m) {
  const r2 = R * R + zrel * zrel;
  return -3 * MU0 * m * R * R * zrel / (2 * r2 * r2 * Math.sqrt(r2));
}

/* ---------- 낙하 시뮬레이션 ----------
 * opts: { m[A·m²], mass[kg], R[코일반경 m], z1, z2 [코일 높이 m],
 *         N1, N2 [턴 수], releaseZ [m], Rload1, Rload2 [Ω] }
 * 반환: { dt, t[], z[], v[](아래로 양수), e1[], e2[] [V],
 *         tExit, pass1, pass2, peak1, peak2, dt12, vAvg } */
function simulateDrop(opts) {
  const o = Object.assign({ m: 1.6, mass: 0.02, R: 0.022, z1: 0.62, z2: 0.32, N1: 120, N2: 120, releaseZ: 0.95, Rload1: 1e6, Rload2: 1e6, dt: 0.0005 }, opts);
  const dt = o.dt;
  const t = [], z = [], v = [], e1 = [], e2 = [];
  let zm = o.releaseZ, vdn = 0, tt = 0;
  let pass1 = null, pass2 = null, tExit = null;
  const maxSteps = 8000;
  for (let i = 0; i < maxSteps; i++) {
    // 자속 변화율 (아래로 vdn>0 → zrel 증가)
    const d1 = dFluxPerTurn(o.z1 - zm, o.R, o.m);
    const d2 = dFluxPerTurn(o.z2 - zm, o.R, o.m);
    const emf1 = -o.N1 * d1 * vdn;   // −N·dΦ/dt
    const emf2 = -o.N2 * d2 * vdn;
    // 제동력 (렌츠): F = −v·Σ(N·dΦ/dz)²/R — 오실로스코프 1MΩ에선 거의 0
    let kbr = 0;
    if (o.Rload1 < 1e18) kbr += (o.N1 * d1) * (o.N1 * d1) / o.Rload1;
    if (o.Rload2 < 1e18) kbr += (o.N2 * d2) * (o.N2 * d2) / o.Rload2;
    const a = G - (kbr / o.mass) * vdn;
    t.push(tt); z.push(zm); v.push(vdn); e1.push(emf1); e2.push(emf2);
    // 통과 시각 (자석이 코일 높이를 지나는 순간)
    if (pass1 === null && zm <= o.z1) pass1 = tt;
    if (pass2 === null && zm <= o.z2) pass2 = tt;
    // 적분
    vdn += a * dt;
    zm -= vdn * dt;
    tt += dt;
    if (zm < -0.02) { tExit = tt; break; }
  }
  // 코일 파형 피크·시간차
  let pk1 = 0, pI1 = 0, pk2 = 0, pI2 = 0, p1n = 0, p2n = 0;
  for (let i = 1; i < e1.length; i++) {
    if (e1[i] > pk1) { pk1 = e1[i]; pI1 = i; }
    if (Math.abs(e1[i]) > Math.abs(p1n) && e1[i] < p1n) p1n = e1[i];
    if (e2[i] > pk2) { pk2 = e2[i]; pI2 = i; }
    if (Math.abs(e2[i]) > Math.abs(p2n) && e2[i] < p2n) p2n = e2[i];
  }
  const dt12 = (pass1 !== null && pass2 !== null) ? Math.abs(pass1 - pass2) : null;
  const vAvg = (pass1 !== null && pass2 !== null && dt12 > 0) ? Math.abs(o.z1 - o.z2) / dt12 : null;
  return { dt, t, z, v, e1, e2, tExit, pass1, pass2, peak1: pk1, peak2: pk2, neg1: p1n, neg2: p2n, iPk1: pI1, iPk2: pI2, dt12, vAvg, opts: o };
}

/* 오실로스코프 화면 창 계산: 트리거 지점 기준
 * cap: simulateDrop 결과, src: 'e1'|'e2', level[V], tdivMs, connected: 소스 채널 연결 여부
 * 반환 {i0, i1, ok} — 화면에 그릴 샘플 범위 (8·tdiv 폭, 트리거를 왼쪽 20% 지점에) */
function scopeWindow(cap, src, level, tdivMs, connected) {
  if (!cap) return { i0: 0, i1: 0, ok: false };
  const win = Math.max(10, Math.round(8 * (tdivMs / 1000) / cap.dt));
  const n = cap.t.length;
  if (!connected) return { i0: 0, i1: Math.min(n - 1, win), ok: false };
  const arr = cap[src];
  for (let i = 1; i < n; i++) {
    if (arr[i] >= level && arr[i - 1] < level) {
      const i0 = Math.max(0, i - Math.round(win * 0.2));
      return { i0, i1: Math.min(n - 1, i0 + win), ok: true };
    }
  }
  return { i0: 0, i1: Math.min(n - 1, win), ok: false };
}

/* 측정값: Vpp, 양피크 시각, 두 코일 피크 시간차 [ms], 평균 속도 */
function measure(cap) {
  if (!cap) return null;
  const vpp1 = cap.peak1 - cap.neg1, vpp2 = cap.peak2 - cap.neg2;
  const t1 = cap.iPk1 * cap.dt * 1000, t2 = cap.iPk2 * cap.dt * 1000;
  const dPeak = (cap.iPk2 > cap.iPk1) ? (cap.iPk2 - cap.iPk1) * cap.dt * 1000 : (cap.iPk1 - cap.iPk2) * cap.dt * 1000;
  const speed = cap.vAvg !== null ? cap.vAvg : null;
  return { vpp1, vpp2, t1, t2, dPeak, speed, pass1: cap.pass1, pass2: cap.pass2 };
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { MU0, G, fluxPerTurn, dFluxPerTurn, simulateDrop, scopeWindow, measure };
}
