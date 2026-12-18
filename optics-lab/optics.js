/* ============================================================
 * 광학 물리 엔진 — 빛의 경로·반사·굴절·렌즈·거울
 * 좌표: cm 단위, x = 광학 벤치 진행 방향(0~100 cm), y = 축에서 수직 오프셋
 * 반사: d' = d − 2(d·n)n · 스넬: n1·sinθ1 = n2·sinθ2
 * 얇은 렌즈 (paraxial ray transfer): 나간 뒤 기울기 u' = u − y/f
 * 렌즈 방정식: 1/f = 1/do + 1/di, 배율 m = −di/do
 * ============================================================ */

"use strict";

const N_GLASS = 1.5;

/* 단위 벡터화 */
function norm(v) { const l = Math.hypot(v.x, v.y) || 1e-12; return { x: v.x / l, y: v.y / l }; }

/* 반사: 법선 n(단위)에 대한 반사 방향 */
function reflectDir(d, n) {
  const dn = d.x * n.x + d.y * n.y;
  return { x: d.x - 2 * dn * n.x, y: d.y - 2 * dn * n.y };
}

/* 스넬 굴절: n(단위 법선, 입사 쪽 향함, d·n < 0), η = n1/n2
 * 전반사(TIR)면 null */
function refractDir(d, n, n1, n2) {
  const eta = n1 / n2;
  const dn = d.x * n.x + d.y * n.y;
  const cosI = -dn;
  const sin2T = eta * eta * (1 - cosI * cosI);
  if (sin2T > 1) return null;                    // 전반사
  const cosT = Math.sqrt(1 - sin2T);
  const b = eta * cosI - cosT;
  return { x: eta * d.x + b * n.x, y: eta * d.y + b * n.y };
}

/* 각도(도) → 방향 벡터 (x축 기준) */
function dirFromDeg(deg) { const r = deg * Math.PI / 180; return { x: Math.cos(r), y: Math.sin(r) }; }

/* 얇은 렌즈 통과: 입사 기울기 u(=dy/dx), 렌즈에서의 높이 y, 초점거리 f
 * → 나간 뒤 기울기 u' = u − y/f  (볼록 f>0, 오목 f<0) */
function lensSlope(u, y, f) { return u - y / f; }

/* 렌즈 방정식: do(물체거리) → di(상거리), 배율 m
 * |do| < |f| → di < 0 (허상) */
function lensImage(do_, f) {
  if (Math.abs(do_ - f) < 1e-9) return { di: Infinity, m: -Infinity, virtual: true };
  const di = do_ * f / (do_ - f);
  return { di, m: -di / do_, virtual: di < 0 };
}

/* 거울 방정식 (오목 f>0, 볼록 f<0): 1/f = 1/do + 1/di, 배율 m = −di/do
 * do < f(오목)·f<0(볼록) → di < 0 (허상 — 거울 뒤) */
function mirrorImage(do_, f) {
  if (Math.abs(do_ - f) < 1e-9) return { di: Infinity, m: -Infinity, virtual: true };
  const di = do_ * f / (do_ - f);
  return { di, m: -di / do_, virtual: di < 0 };
}

/* 두 광선의 교차점 (실상/허상 판정용): p1+t·d1 = p2+s·d2
 * 반환 {x, y, t1, t2} — t1은 첫 광선 매개변수(음수면 뒤쪽=허상 쪽) */
function rayIntersect(p1, d1, p2, d2) {
  const den = d1.x * d2.y - d1.y * d2.x;
  if (Math.abs(den) < 1e-12) return null;        // 평행
  const dx = p2.x - p1.x, dy = p2.y - p1.y;
  const t1 = (dx * d2.y - dy * d2.x) / den;
  const t2 = (dx * d1.y - dy * d1.x) / den;
  return { x: p1.x + t1 * d1.x, y: p1.y + t1 * d1.y, t1, t2 };
}

/* 광선-선분 교차: p+t·d 와 q+s·v(|s|≤half) */
function raySeg(p, d, q, v, half) {
  const den = d.x * (-v.y) - d.y * (-v.x);       // det(M), M = [[d.x, −v.x], [d.y, −v.y]]
  if (Math.abs(den) < 1e-12) return null;
  const dp = { x: q.x - p.x, y: q.y - p.y };
  const t = (dp.x * (-v.y) - (-v.x) * dp.y) / den;
  const s = (d.x * dp.y - d.y * dp.x) / den;
  if (t <= 1e-6 || Math.abs(s) > half) return null;
  return { t, s };
}

/* 광선 추적 (소자 배열 → 광선 경로 + 계측값)
 * els: [{type:"laser"|"mirror"|"cmirror"|"vmirror"|"lensC"|"lensD"|"block"|"iris"|"screen", x, angle?, f?, n?, w?, ap?, yOff?, mode?}]
 * laser: {x, yOff(점광원 높이 cm), mode:"point"|"parallel", angleDeg}
 * iris: {x, ap(반구멍 cm)} · cmirror/vmirror: 얇은 곡면거울 f(오목>0, 볼록<0)
 * 반환 {rays:[{pts:[[x,y]…], dim?, dashed?}], mirrorHits:[{thetaI,thetaR}], refrHits:[{thetaI,thetaT}], spots:[[x,y]…], stops:[[x,y]…], iris:{pass,block}, image:{x,y,virtual,kind}|null, lensX} */
function traceOptics(els, laser) {
  const las = els.find(e => e.type === "laser") || { x: 5, yOff: 2, mode: "point", angleDeg: 0 };
  const rays = [];
  const mirrorHits = [], refrHits = [], spots = [], stops = [];
  const irisStat = { pass: 0, block: 0 };
  const hist = {};                                // 광선별 소자 통과 이력 [{x,f,p,d,kind,elKey}…]
  const bounds = { x0: -3, x1: 103, y0: -26, y1: 26 };

  // 발산 광선 생성
  const origins = [];
  if (las.mode === "parallel") {
    const d0 = dirFromDeg(las.angleDeg || 0);
    [-1.2, 0, 1.2].forEach(oy => origins.push({ p: { x: las.x, y: oy }, d: { x: d0.x, y: d0.y } }));
  } else {
    // 점광원: 앞쪽 렌즈가 있으면 렌즈 조리개를 향해 부채꼴, 없으면 ±14° 부채꼴
    const lensAhead = els.find(e => (e.type === "lensC" || e.type === "lensD") && e.x > las.x);
    const yo = las.yOff != null ? las.yOff : 2;
    const base = { x: las.x, y: yo };
    const targets = lensAhead ? [-10, -5, 0, 5, 10] : [-7, -3.5, 0, 3.5, 7];
    targets.forEach(deg => {
      let d;
      if (lensAhead) d = norm({ x: lensAhead.x - base.x, y: deg - base.y });
      else d = dirFromDeg((las.angleDeg || 0) + deg);
      origins.push({ p: { ...base }, d });
    });
  }

  origins.forEach((o, ri) => {
    let p = { x: o.p.x, y: o.p.y }, d = norm(o.d);
    const pts = [[p.x, p.y]];
    for (let seg = 0; seg < 26; seg++) {
      // 가장 가까운 소자 교차 탐색
      let best = null;
      els.forEach(e => {
        if (e.type === "laser") return;
        if (e.type === "lensC" || e.type === "lensD") {
          if (Math.abs(d.x) < 1e-9) return;
          const t = (e.x - p.x) / d.x;
          if (t <= 0.02) return;
          const y = p.y + d.y * t;
          if (Math.abs(y) > 24) return;            // 렌즈 조리개
          if (!best || t < best.t) best = { t, e, kind: "lens", y, f: e.f };
        } else if (e.type === "iris") {
          if (Math.abs(d.x) < 1e-9) return;
          const t = (e.x - p.x) / d.x;
          if (t <= 0.02) return;
          const y = p.y + d.y * t;
          const ap = e.ap != null ? e.ap : 6;
          if (Math.abs(y) <= ap) { if (!best || t < best.t) best = { t, e, kind: "irisPass" }; }
          else if (!best || t < best.t) best = { t, e, kind: "irisStop", y };
        } else if (e.type === "cmirror" || e.type === "vmirror") {
          if (Math.abs(d.x) < 1e-9) return;
          const t = (e.x - p.x) / d.x;
          if (t <= 0.02) return;
          const y = p.y + d.y * t;
          if (Math.abs(y) > 20) return;            // 곡면거울 유효 반경
          // +x 진행: 반사면에 입사 → 반사 / −x 진행: 불투명 뒷면 → 흡수
          if (!best || t < best.t) best = { t, e, kind: d.x > 0 ? "cmirror" : "cback", y };
        } else if (e.type === "mirror") {
          const a = (e.angleDeg || 45) * Math.PI / 180;
          const v = { x: Math.cos(a), y: Math.sin(a) };
          const hit = raySeg(p, d, { x: e.x, y: 0 }, v, 6);
          if (hit && (!best || hit.t < best.t)) best = { t: hit.t, e, kind: "mirror", hit };
        } else if (e.type === "block") {
          const w = e.w || 4;
          let t = null, face = null;
          if (d.x > 1e-9 && p.x < e.x) { t = (e.x - p.x) / d.x; face = "in"; }
          else if (d.x > 1e-9 && p.x < e.x + w) { t = (e.x + w - p.x) / d.x; face = "out"; }
          if (t == null || t <= 0.02) return;
          const y = p.y + d.y * t;
          if (Math.abs(y) > 12) return;   // 유리 블록 높이 ±12 cm
          if (!best || t < best.t) best = { t, e, kind: "block", face, y };
        } else if (e.type === "screen") {
          if (Math.abs(d.x) < 1e-9) return;
          const t = (e.x - p.x) / d.x;
          if (t <= 0.02) return;
          const y = p.y + d.y * t;
          if (Math.abs(y) > 16) return;
          if (!best || t < best.t) best = { t, e, kind: "screen", y };
        }
      });
      // 경계
      const tb = [];
      if (d.x > 1e-9) tb.push((bounds.x1 - p.x) / d.x);
      if (d.x < -1e-9) tb.push((bounds.x0 - p.x) / d.x);
      if (d.y > 1e-9) tb.push((bounds.y1 - p.y) / d.y);
      if (d.y < -1e-9) tb.push((bounds.y0 - p.y) / d.y);
      const tBound = Math.min(...tb.filter(t => t > 0.02), 1e9);

      if (!best || best.t > tBound) {
        const tEnd = Math.min(tBound, 60);
        p = { x: p.x + d.x * tEnd, y: p.y + d.y * tEnd };
        pts.push([p.x, p.y]);
        break;
      }
      const hp = { x: p.x + d.x * best.t, y: p.y + d.y * best.t };
      pts.push([hp.x, hp.y]);
      if (best.kind === "lens") {
        const u = d.y / d.x;
        // 얇은 렌즈: +x 진행 u' = u − y/f · −x 진행(역방향) u' = u + y/f
        const u2 = d.x > 0 ? lensSlope(u, best.y, best.f) : u + best.y / best.f;
        d = norm(d.x > 0 ? { x: 1, y: u2 } : { x: -1, y: -u2 });
        (hist[ri] = hist[ri] || []).push({ x: best.e.x, f: best.f, p: { ...hp }, d: { ...d }, kind: "lens", elKey: best.e.id || "lens@" + best.e.x });
        p = hp;
      } else if (best.kind === "cmirror") {
        // 얇은 곡면거울 (오목 f>0, 볼록 f<0): 반사 후 절대기울기 v = −u + y/f
        const u = d.y / d.x;
        const v = -u + best.y / best.e.f;
        d = norm({ x: -1, y: -v });
        (hist[ri] = hist[ri] || []).push({ x: best.e.x, f: best.e.f, p: { ...hp }, d: { ...d }, kind: "mirror", elKey: best.e.id || best.e.type + "@" + best.e.x });
        p = hp;
      } else if (best.kind === "irisPass") {
        irisStat.pass++;
        p = hp;
      } else if (best.kind === "irisStop") {
        irisStat.block++;
        stops.push([hp.x, hp.y]);
        break;
      } else if (best.kind === "cback") {
        stops.push([hp.x, hp.y]);                    // 곡면거울 뒷면 흡수
        break;
      } else if (best.kind === "mirror") {
        const a = (best.e.angleDeg || 45) * Math.PI / 180;
        let n = norm({ x: Math.sin(a), y: -Math.cos(a) });
        if (d.x * n.x + d.y * n.y > 0) n = { x: -n.x, y: -n.y };
        const cosI = -(d.x * n.x + d.y * n.y);
        const thetaI = Math.acos(Math.max(-1, Math.min(1, cosI))) * 180 / Math.PI;
        d = norm(reflectDir(d, n));
        mirrorHits.push({ x: hp.x, y: hp.y, thetaI, thetaR: thetaI, mirrorX: best.e.x });
        p = hp;
      } else if (best.kind === "block") {
        const nIn = { x: -1, y: 0 }, nOut = { x: 1, y: 0 };
        if (best.face === "in") {
          const d2 = refractDir(d, nIn, 1, best.e.n || N_GLASS);
          if (d2) {
            const cosI = -(d.x * nIn.x);
            const thetaI = Math.acos(Math.max(-1, Math.min(1, cosI))) * 180 / Math.PI;
            const cosT = -(d2.x * nIn.x) * -1; // |d2·n|
            const thetaT = Math.acos(Math.max(-1, Math.min(1, Math.abs(d2.x)))) * 180 / Math.PI;
            refrHits.push({ x: hp.x, y: hp.y, thetaI, thetaT, n: (best.e.n || N_GLASS) });
            // 약한 반사광 (표면 반사 일부)
            rays.push({ pts: [[hp.x, hp.y], norm(reflectDir(d, nIn)) ? [hp.x + reflectDir(d, nIn).x * 30, hp.y + reflectDir(d, nIn).y * 30] : [hp.x + 30, hp.y]], dim: true, stop: 1 });
            d = norm(d2);
          } else {
            d = norm(reflectDir(d, nIn));       // 전반사
          }
        } else {
          const d2 = refractDir(d, nOut, best.e.n || N_GLASS, 1);
          if (d2) d = norm(d2); else d = norm(reflectDir(d, { x: -1, y: 0 }));
        }
        p = hp;
      } else if (best.kind === "screen") {
        spots.push([hp.x, best.y]);
        p = hp;
        pts.push([hp.x, best.y]);
        break;
      }
    }
    rays.push({ pts, dim: false });
  });

  // 실상/허상 판정 — (소자, 통과 단계)가 같은 광선군으로 판정
  // 다중 반사 설정에서는 마지막으로 공유된 통과 단계(깊은 pi 우선)의 상을 표시
  let image = null;
  const ris = Object.keys(hist);
  if (ris.length >= 2) {
    let bestGroup = null;
    for (let pi = 9; pi >= 0 && !bestGroup; pi--) {
      const byEl = {};
      ris.forEach(ri => { const r = hist[ri][pi]; if (r) (byEl[r.elKey] = byEl[r.elKey] || []).push(r); });
      Object.values(byEl).forEach(g => { if (g.length >= 2 && (!bestGroup || g.length > bestGroup.length)) bestGroup = g; });
    }
    if (bestGroup) {
      const a = bestGroup[0], b = bestGroup[bestGroup.length - 1];
      const ix = rayIntersect(a.p, a.d, b.p, b.d);
      if (ix) {
        // 실상: 두 광선 모두 진행 방향 앞쪽에서 만남 (t>0) · 하나라도 뒤쪽이면 허상
        // (진행 방향에 독립 — +x 렌즈광선과 −x 거울 반사광 모두 적용)
        const virtual = ix.t1 < 0 || ix.t2 < 0;
        image = { x: ix.x, y: ix.y, virtual, lensX: a.x, kind: a.kind };
        // 허상: 뒤쪽 점선 연장선
        if (virtual) {
          [a, b].forEach(L => {
            rays.push({ pts: [[L.p.x, L.p.y], [ix.x, ix.y]], dashed: true, fromLens: L.x });
          });
        }
      }
    }
  }
  return { rays, mirrorHits, refrHits, spots, stops, iris: irisStat, image, lensX: image ? image.lensX : null };
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { N_GLASS, reflectDir, refractDir, dirFromDeg, lensSlope, lensImage, mirrorImage, rayIntersect, raySeg, traceOptics, norm };
}
