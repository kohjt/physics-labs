/* ============================================================
 * 자기장 물리 엔진 — 전류가 흐를 때의 자기장 (중2 [9과14-04])
 * 좌표계(월드): x 오른쪽(+동쪽), y 화면 위쪽(+북쪽), z 실험대에서 위쪽(+).
 * 단위: m, A, T.  도선은 z = WIRE_Z(0.02m) 평면 또는 수직(ẑ)으로 놓임.
 * 나침반은 실험대 평면(z=0)에서 수평 회전 → 자기장의 수평 성분(Bx, By)만 사용.
 * 근거: 비오–사바르 법칙 (유한 직선 세그먼트 해석해), μ0/4π = 1e-7
 * ============================================================ */

"use strict";

const MU0_4PI = 1e-7;          // μ0/4π [T·m/A]
const WIRE_Z = 0.02;           // 수평 도선의 높이 (나침반 위 2cm)
const EARTH_B = 30e-6;         // 지구 자기장 수평 성분 [T] (북쪽 방향, 한반도 약 30μT)

/* ---------- 벡터 헬퍼 ---------- */
function vsub(a, b) { return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }; }
function vdot(a, b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
function vcross(a, b) {
  return { x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x };
}
function vlen(a) { return Math.sqrt(vdot(a, a)); }

/* ---------- 유한 직선 세그먼트의 자기장 (비오–사바르 해석해) ----------
 * B = (μ0·I / 4π·d) · (sinα2 − sinα1) · (l̂ × r̂)
 * P1→P2 방향으로 전류 I가 흐를 때 점 X에서의 B 벡터 [T] */
function segB(P1, P2, I, X) {
  const l = vsub(P2, P1);
  const L = vlen(l);
  if (L < 1e-9) return { x: 0, y: 0, z: 0 };
  const lh = { x: l.x / L, y: l.y / L, z: l.z / L };
  const v = vsub(X, P1);
  const t = vdot(v, lh);                    // X의 도선축 성분
  const d2 = vdot(v, v) - t * t;            // 수직거리²
  if (d2 < 1e-10) return { x: 0, y: 0, z: 0 }; // 도선 근처(특이점) 제외
  const d = Math.sqrt(d2);
  const s1 = -t, s2 = L - t;
  const Bmag = (MU0_4PI * I / d) * (s2 / Math.sqrt(d2 + s2 * s2) - s1 / Math.sqrt(d2 + s1 * s1));
  const F = { x: P1.x + lh.x * t, y: P1.y + lh.y * t, z: P1.z + lh.z * t };
  const r = vsub(X, F);
  const rh = { x: r.x / d, y: r.y / d, z: r.z / d };
  const h = vcross(lh, rh);
  return { x: Bmag * h.x, y: Bmag * h.y, z: Bmag * h.z };
}

/* ---------- 도선 형태 정의 (세그먼트 배열) ----------
 * 각 형태는 { segs:[{P1,P2}], label, nPoll } — 세그먼트에 공통 전류 I가 흐름 */
function buildWire(mode) {
  const segs = [];
  const S = (x1, y1, z1, x2, y2, z2) => segs.push({ P1: { x: x1, y: y1, z: z1 }, P2: { x: x2, y: y2, z: z2 } });
  if (mode === "horizontal") {
    // 수평 직선 도선: 동–서(x축) 방향, 나침반 위 2cm
    S(-0.30, 0, WIRE_Z, 0.30, 0, WIRE_Z);
  } else if (mode === "vertical") {
    // 수직 도선: 실험대 중심을 위로 관통 (고전 철분 동심원 실험)
    S(0, 0, -0.06, 0, 0, 0.38);
  } else if (mode === "coil") {
    // 세워 세운 원형 코일: 축이 남–북(y축) 방향, 중심 (0,0,0.10)
    const C = { x: 0, y: 0, z: 0.10 }, R = 0.10, N = 28;
    for (let i = 0; i < N; i++) {
      const a1 = (i / N) * 2 * Math.PI, a2 = ((i + 1) / N) * 2 * Math.PI;
      S(C.x + R * Math.cos(a1), C.y, C.z + R * Math.sin(a1),
        C.x + R * Math.cos(a2), C.y, C.z + R * Math.sin(a2));
    }
  } else if (mode === "solenoid") {
    // 솔레노이드: 축이 동–서(x축), 코일 6회, 중심 (0,0,0.09)
    const R = 0.075, N = 20, turns = [-0.20, -0.12, -0.04, 0.04, 0.12, 0.20];
    turns.forEach(tx => {
      for (let i = 0; i < N; i++) {
        const a1 = (i / N) * 2 * Math.PI, a2 = ((i + 1) / N) * 2 * Math.PI;
        S(tx, R * Math.cos(a1), 0.09 + R * Math.sin(a1), tx, R * Math.cos(a2), 0.09 + R * Math.sin(a2));
      }
    });
  }
  return { mode, segs };
}

/* ---------- 점에서의 자기장 (수평 성분) ----------
 * 도선 전체 기여 합 + 지구 자기장. 반환: 월드 좌표 (x, y) [T]
 * earth: 수평 지구 자기장 벡터 {x(동), y(북)} [T] — 생략 시 기본(북쪽 30μT) */
function fieldAt(wire, I, X, earth) {
  const E = earth || { x: 0, y: EARTH_B };
  let bx = 0, by = 0;
  for (const s of wire.segs) {
    const B = segB(s.P1, s.P2, I, X);
    bx += B.x; by += B.y;         // 나침반은 수평 회전 → 수평 성분만
  }
  return { x: bx + E.x, y: by + E.y };
}

/* ---------- 나침반 배치 (형태별 기본 레이아웃, 월드 좌표 m) ---------- */
function defaultCompasses(mode) {
  const mk = (x, y) => ({ x, y, angle: 0, omega: 0 });
  if (mode === "horizontal") {
    return [-0.24, -0.12, 0, 0.12, 0.24].map(x => mk(x, -0.05));
  }
  if (mode === "vertical") {
    const out = [], R = 0.12, N = 8;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * 2 * Math.PI;
      out.push(mk(R * Math.cos(a), R * Math.sin(a)));
    }
    return out;
  }
  if (mode === "coil") {
    return [-0.16, -0.08, 0, 0.08, 0.16].map(y => mk(0, y));
  }
  if (mode === "solenoid") {
    return [-0.28, -0.16, -0.05, 0, 0.05, 0.16, 0.28].map(x => mk(x, 0));
  }
  return [];
}

/* ---------- 코일의 N/S 극 (오른손 법칙) ----------
 * 코일 축 방향의 전류 감김으로 결정: 축 위 중심점에서 B 방향 = 내부 필드.
 * 내부 필드가 나가는 쪽 끝이 N극. 반환 {nEnd: "E"|"W", axisDir} */
function coilPoles(wire, I) {
  if (I === 0 || (wire.mode !== "coil" && wire.mode !== "solenoid")) return null;
  const center = wire.mode === "coil" ? { x: 0, y: 0, z: 0.10 } : { x: 0, y: 0, z: 0.09 };
  const axis = wire.mode === "coil" ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
  // 중심에서 약간 축 방향으로 떨어진 점의 B (내부 필드 방향)
  const p1 = { x: center.x + axis.x * 0.03, y: center.y + axis.y * 0.03, z: center.z + axis.z * 0.03 };
  let B = { x: 0, y: 0, z: 0 };
  for (const s of wire.segs) { const b = segB(s.P1, s.P2, I, p1); B.x += b.x; B.y += b.y; B.z += b.z; }
  const dir = (B.x * axis.x + B.y * axis.y + B.z * axis.z) > 0 ? 1 : -1;
  // 축: coil = y(남북), solenoid = x(동서). 내부 B가 향하는 쪽 끝 = N극
  if (wire.mode === "coil") return { nEnd: dir > 0 ? "N" : "S", axis: "NS", detail: dir > 0 ? "북쪽 끝" : "남쪽 끝" };
  return { nEnd: dir > 0 ? "E" : "W", axis: "EW", detail: dir > 0 ? "동쪽 끝" : "서쪽 끝" };
}

/* ---------- 관찰 요약 텍스트 ---------- */
function deflectSummary(wire, I, compasses, earth) {
  const E = earth || { x: 0, y: EARTH_B };
  if (!compasses.length) return "";
  const X = compasses.map(c => ({ x: c.x, y: c.y, z: 0 }));
  const B = fieldAt(wire, I, X[Math.floor(X.length / 2)], E);
  const mag = Math.sqrt(B.x * B.x + B.y * B.y);
  const Elen = Math.sqrt(E.x * E.x + E.y * E.y);
  const north = { x: 0, y: 1 };
  const cosA = (B.x * north.x + B.y * north.y) / mag;
  let ang = Math.acos(Math.max(-1, Math.min(1, cosA))) * 180 / Math.PI;
  const cw = B.x > 0; // 동쪽(+x) 쪽으로 기울면 시계 방향
  if (I === 0) return `나침반 바늘 N극: 지구 자기장 방향 (약 ${(mag * 1e6).toFixed(0)} μT)`;
  const deg = ang.toFixed(0);
  const side = ang < 5 ? "거의 북쪽" : cw ? `북쪽 기준 약 ${deg}° 시계 방향(동쪽으로)` : `북쪽 기준 약 ${deg}° 반시계 방향(서쪽으로)`;
  const bw = Math.sqrt((B.x - E.x) ** 2 + (B.y - E.y) ** 2);
  return `나침반 바늘 N극: ${side} — 전류 자기장 약 ${(bw * 1e6).toFixed(0)} μT vs 지구 ${(Elen * 1e6).toFixed(0)} μT`;
}

/* ---------- 위치별 지구 자기장 ----------
 * 주요 도시: 실측 근사값 프리셋(WMM/관측치 요약, 소수점 1자리 근사).
 * 임의 좌표: 기울어진 자기 쌍극자 근사(북 지자기 극 80.7°N·72.7°W, M=7.75e22 A·m²,
 * 쌍극자만으로는 실측보다 작아 1.15배 보정). 복각은 비쌍극자 성분 때문에 ±10° 차이 가능.
 * 결과: { H[μT], F[μT], incl[° 아래 양수], decl[° 동+], vec:{x(동),y(북)}[T], model } */
const GEO_POLE = { lat: 80.7, lon: -72.7 };
const GEO_M = 7.75e22;         // A·m²
const RE = 6.371e6;            // m
const GEO_SCALE = 1.15;        // 비쌍극자 성분 보정
const D2R = Math.PI / 180;

const CITIES = {
  "서울":   { lat: 37.57, lon: 126.98, F: 50.7, H: 29.5, decl: -7.7, incl: 54.4 },
  "인천":   { lat: 37.45, lon: 126.71, F: 50.5, H: 29.5, decl: -7.9, incl: 54.2 },
  "대전":   { lat: 36.35, lon: 127.38, F: 50.1, H: 29.6, decl: -7.8, incl: 53.7 },
  "대구":   { lat: 35.87, lon: 128.60, F: 49.8, H: 29.6, decl: -7.4, incl: 53.5 },
  "부산":   { lat: 35.18, lon: 129.08, F: 49.4, H: 29.5, decl: -7.2, incl: 53.2 },
  "광주":   { lat: 35.16, lon: 126.85, F: 49.0, H: 29.9, decl: -8.0, incl: 51.8 },
  "제주":   { lat: 33.50, lon: 126.53, F: 47.9, H: 30.2, decl: -8.3, incl: 49.6 },
  "도쿄":   { lat: 35.68, lon: 139.69, F: 47.6, H: 29.6, decl: -7.1, incl: 49.6 },
  "베이징": { lat: 39.90, lon: 116.40, F: 54.6, H: 27.9, decl: -7.4, incl: 59.0 },
  "시애틀": { lat: 47.61, lon: -122.33, F: 54.4, H: 19.4, decl: 15.4, incl: 69.2 },
  "런던":   { lat: 51.51, lon: -0.13, F: 50.2, H: 18.9, decl: -0.2, incl: 67.8 },
  "시드니": { lat: -33.87, lon: 151.21, F: 52.9, H: 23.2, decl: 12.7, incl: -63.9 },
};

function earthField(lat, lon, preset) {
  if (preset && CITIES[preset]) {
    const c = CITIES[preset];
    const dr = c.decl * D2R;
    return {
      H: c.H, F: c.F, decl: c.decl, incl: c.incl, model: "실측 근사 프리셋",
      vec: { x: c.H * 1e-6 * Math.sin(dr), y: c.H * 1e-6 * Math.cos(dr) },
    };
  }
  const p = latLonToVec(GEO_POLE.lat, GEO_POLE.lon);      // 지자기 북극 방향 단위벡터
  const m = { x: -p.x, y: -p.y, z: -p.z };                // 쌍극자 모멘트 방향(지자기 남극쪽)
  const r = latLonToVec(lat, lon);                        // 관측점 단위벡터
  const dot = m.x * r.x + m.y * r.y + m.z * r.z;
  // B = C·(3(m·r̂)r̂ − m̂), C = (μ0/4π)·M/r³
  const C = 1e-7 * GEO_M / (RE * RE * RE) * GEO_SCALE;
  const B = { x: 3 * dot * r.x - m.x, y: 3 * dot * r.y - m.y, z: 3 * dot * r.z - m.z };
  const bx = B.x * C, by = B.y * C, bz = B.z * C;
  // 국소 좌표(동·북·상) 성분
  const e = { x: -Math.sin(lon * D2R), y: Math.cos(lon * D2R), z: 0 };               // 동쪽
  const n = { x: -Math.sin(lat * D2R) * Math.cos(lon * D2R), y: -Math.sin(lat * D2R) * Math.sin(lon * D2R), z: Math.cos(lat * D2R) }; // 북쪽
  const up = r;
  const Be = bx * e.x + by * e.y + bz * e.z;
  const Bn = bx * n.x + by * n.y + bz * n.z;
  const Bu = bx * up.x + by * up.y + bz * up.z;
  const H = Math.sqrt(Be * Be + Bn * Bn);
  const F = Math.sqrt(Be * Be + Bn * Bn + Bu * Bu);
  const decl = Math.atan2(Be, Bn) / D2R;           // 동쪽 양(+) 복각
  const incl = Math.atan2(-Bu, H) / D2R;           // 기복각(아래쪽 양수)
  return {
    H: H * 1e6, F: F * 1e6, incl, decl, model: "쌍극자 근사 (복각 ±10° 오차 가능)",
    vec: { x: Be, y: Bn },   // 실험대 좌표(동=+x, 북=+y)의 수평 지구 자기장 [T]
  };
}

function latLonToVec(lat, lon) {
  const la = lat * D2R, lo = lon * D2R;
  return { x: Math.cos(la) * Math.cos(lo), y: Math.cos(la) * Math.sin(lo), z: Math.sin(la) };
}

/* 내보내기 (테스트용) */
if (typeof module !== "undefined" && module.exports) {
  module.exports = { segB, buildWire, fieldAt, defaultCompasses, coilPoles, deflectSummary, earthField, latLonToVec, CITIES, MU0_4PI, WIRE_Z, EARTH_B };
}
