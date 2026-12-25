/* 잡음 분석 실험실 — FFT 스펙트럼 (일반물리학실험Ⅰ #13) */
"use strict";
const CW = 960, CH = 560;
const $ = s2 => document.querySelector(s2);

/* ---------- 신호 처리 ---------- */
/* DFT (교재 부록: 푸리에 변환·DFT·FFT) */
function dft(samples) {
  const N = samples.length, out = [];
  for (let k = 0; k < N / 2; k++) {
    let re = 0, im = 0;
    for (let n = 0; n < N; n++) {
      const ang = -2 * Math.PI * k * n / N;
      re += samples[n] * Math.cos(ang);
      im += samples[n] * Math.sin(ang);
    }
    out.push({ k, mag: 2 * Math.hypot(re, im) / N });
  }
  return out;
}
/* 주파수 축: f_k = k·fs/N */
function freqOf(k, fs, N) { return k * fs / N; }
/* 사인 + 잡음 합성 */
function synth(t, comps, noise, rnd) {
  let v = 0;
  comps.forEach(c => { v += c.A * Math.sin(2 * Math.PI * c.f * t + (c.phase || 0)); });
  if (noise) v += (rnd() * 2 - 1) * noise;
  return v;
}
/* SNR (dB) */
function snr(peak, floor) { return 20 * Math.log10(peak / Math.max(floor, 1e-9)); }
if (typeof module !== "undefined" && module.exports) module.exports = { dft, freqOf, synth, snr };

const FS = 1000, N = 512;
const state = { f1: 100, A1: 1.0, f2: 250, A2: 0.5, noise: 0.15, time: 0, spectrum: [], samples: [] };
const rnd = Math.random;

function buildSignal() {
  const comps = [{ f: state.f1, A: state.A1 }, { f: state.f2, A: state.A2 }];
  if (state.f2 === 0) comps.pop();
  state.samples = [];
  for (let n = 0; n < N; n++) state.samples.push(synth(n / FS, comps, state.noise, rnd));
  state.spectrum = dft(state.samples);
}
function peaks() {
  const s = state.spectrum;
  const out = [];
  for (let k = 1; k < s.length - 1; k++) {
    if (s[k].mag > s[k - 1].mag && s[k].mag > s[k + 1].mag && s[k].mag > 0.05) out.push({ f: freqOf(k, FS, N), mag: s[k].mag });
  }
  return out.sort((a, b) => b.mag - a.mag).slice(0, 3);
}
function updateLive() {
  if (!state.spectrum.length) buildSignal();
  const pk = peaks();
  const floor = state.spectrum.filter(s2 => s2.mag < 0.05).length / state.spectrum.length;
  $("#nf-out").innerHTML = `<span class="badge-on blue">fs = ${FS} Hz · N = ${N}</span><br>
    <div class="data-card blue"><div class="dc-label">1순위 성분</div><div class="dc-value">${pk[0] ? pk[0].f.toFixed(0) : "—"}</div><div class="dc-unit">Hz</div></div>
    <div class="data-card orange"><div class="dc-label">2순위 성분</div><div class="dc-value">${pk[1] ? pk[1].f.toFixed(0) : "—"}</div><div class="dc-unit">Hz</div></div>
    <div class="data-card green"><div class="dc-label">주파수 분해능</div><div class="dc-value">${(FS / N).toFixed(1)}</div><div class="dc-unit">Hz</div></div><br>
    주파수 축: f_k = k·f_s/N = k × ${(FS / N).toFixed(2)} Hz — 한 칸이 분해능<br>
    나이퀴스트: 최대 측정 주파수 = f_s/2 = <b>${FS / 2} Hz</b> (그 이상은 접힘·왜곡)<br>
    검출된 성분: ${pk.map(p => `${p.f.toFixed(0)} Hz (${p.mag.toFixed(2)})`).join(" · ") || "없음"}<br>
    <span class="hint">FFT는 파형에 숨은 주파수 성분을 드러낸다 — 소음 속에서 특정 진동수를 찾거나, 악기 음색·기계 진동·심전도 분석에 쓴다. 측정 시간 T = N/f_s = ${(N / FS).toFixed(2)} s 길수록 분해능이 좋아진다(Δf = 1/T).</span>`;
}
const canvas = typeof document !== "undefined" ? document.getElementById("bench") : null;
let ctx = null;
if (canvas) { try { ctx = canvas.getContext("2d"); } catch (e) { ctx = null; } }
function glowText(t, x, y, o) { o = o || {}; ctx.save(); ctx.font = o.font || "13px 'Malgun Gothic'"; ctx.textAlign = o.align || "left"; ctx.fillStyle = o.color || "#1e293b"; ctx.fillText(t, x, y); ctx.restore(); }
function draw() {
  if (!ctx) return;
  ctx.fillStyle = "#f5f2ea"; ctx.fillRect(0, 0, CW, CH);
  ctx.strokeStyle = "#b0a684"; ctx.lineWidth = 4; ctx.strokeRect(4, 4, CW - 8, CH - 8);
  if (!state.spectrum.length) buildSignal();
  glowText("잡음 분석 — 시간 파형과 FFT 스펙트럼", 24, 40, { font: "bold 14px 'Malgun Gothic'", color: "#7c2d12" });
  // 시간 파형
  const gx = 80, gy = 80, gw = 800, gh = 150;
  glowText("시간 영역 파형 (x(t))", gx, gy - 10, { font: "bold 11.5px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1; ctx.strokeRect(gx, gy, gw, gh);
  ctx.strokeStyle = "#1d4ed8"; ctx.lineWidth = 1.6;
  ctx.beginPath();
  const amax = 2.2;
  state.samples.forEach((v, i) => {
    const x = gx + i / N * gw, y = gy + gh / 2 - v / amax * gh / 2;
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  });
  ctx.stroke();
  glowText(`0 ~ ${(N / FS).toFixed(2)} s`, gx + gw / 2, gy + gh + 16, { font: "10.5px 'Malgun Gothic'", color: "#475569", align: "center" });
  // 스펙트럼
  const sy = 290, sh = 190;
  glowText("주파수 영역 (FFT 진폭 스펙트럼)", gx, sy - 10, { font: "bold 11.5px 'Malgun Gothic'", color: "#1e293b" });
  ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1; ctx.strokeRect(gx, sy, gw, sh);
  const mmax = Math.max(...state.spectrum.map(s2 => s2.mag), 0.1);
  state.spectrum.forEach((s2, k) => {
    const x = gx + k / (N / 2) * gw;
    const h = s2.mag / mmax * sh;
    ctx.fillStyle = s2.mag > mmax * 0.35 ? "#dc2626" : "#94a3b8";
    ctx.fillRect(x, sy + sh - h, Math.max(1.4, gw / (N / 2) - 0.5), h);
  });
  // 축
  [0, 125, 250, 375, 500].forEach(f => {
    const x = gx + f / (FS / 2) * gw;
    glowText(f + "", x, sy + sh + 16, { font: "9.5px 'Malgun Gothic'", color: "#64748b", align: "center" });
  });
  glowText("주파수 (Hz) — 나이퀴스트 한계 500 Hz", gx + gw / 2, sy + sh + 34, { font: "bold 11px 'Malgun Gothic'", color: "#475569", align: "center" });
  // 피크 라벨
  peaks().forEach(p => {
    const x = gx + p.f / (FS / 2) * gw;
    const h = p.mag / mmax * sh;
    glowText(`${p.f.toFixed(0)} Hz`, x, sy + sh - h - 6, { font: "bold 10.5px 'Malgun Gothic'", color: "#b91c1c", align: "center" });
  });
  glowText("진짜 성분: " + [state.f1, state.f2].filter(Boolean).join(", ") + " Hz · 잡음 진폭 " + state.noise, gx, CH - 30, { font: "bold 11.5px 'Malgun Gothic'", color: "#166534" });
}
function loop() {
  state.time += 0.016;
  if (Math.floor(state.time * 60) % 20 === 0) { buildSignal(); updateLive(); }
  draw(); requestAnimationFrame(loop);
}
function init() {
  $("#f1-slider").addEventListener("input", ev => { state.f1 = parseInt(ev.target.value, 10); $("#f1-out").textContent = state.f1 + " Hz"; buildSignal(); updateLive(); });
  $("#a1-slider").addEventListener("input", ev => { state.A1 = parseFloat(ev.target.value); $("#a1-out").textContent = state.A1.toFixed(1); buildSignal(); updateLive(); });
  $("#f2-slider").addEventListener("input", ev => { state.f2 = parseInt(ev.target.value, 10); $("#f2-out").textContent = state.f2 + " Hz"; buildSignal(); updateLive(); });
  $("#a2-slider").addEventListener("input", ev => { state.A2 = parseFloat(ev.target.value); $("#a2-out").textContent = state.A2.toFixed(1); buildSignal(); updateLive(); });
  $("#n-slider").addEventListener("input", ev => { state.noise = parseFloat(ev.target.value); $("#n-out").textContent = state.noise.toFixed(2); buildSignal(); updateLive(); });
  buildSignal(); updateLive();
  if (canvas) requestAnimationFrame(loop);
}
if (typeof document !== "undefined") { document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init(); }
if (typeof module !== "undefined" && module.exports) module.exports = { state, updateLive, draw, dft, freqOf, synth, snr, peaks };
