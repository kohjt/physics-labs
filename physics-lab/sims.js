/* ============================================================
 * 실험 전 시뮬레이션 3종 (자체 구현, 캔버스 기반)
 * 1. boyle   — 기체 압력–부피 (보일 법칙)          → [9과06-02] [12역에02-04]
 * 2. ohm     — 전압–전류–저항 (옴의 법칙, 과전류 경고) → [9과14-02] [12물리02-02] [12물실03-03]
 * 3. falling — 자유 낙하와 역학적 에너지 보존      → [9과19-04] [12물실02-04]
 * ============================================================ */

"use strict";

function makeCanvas(el, w, h) {
  el.innerHTML = "";
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  c.style.width = "100%"; c.style.maxWidth = w + "px";
  c.className = "sim-canvas";
  el.appendChild(c);
  return c;
}

function makeControls(el, defs) {
  const bar = document.createElement("div");
  bar.className = "sim-controls";
  defs.forEach(d => {
    const wrap = document.createElement("label");
    wrap.className = "sim-ctl";
    wrap.innerHTML = `<span>${d.label}: <b data-out="${d.id}"></b></span>`;
    const inp = document.createElement("input");
    inp.type = "range"; inp.min = d.min; inp.max = d.max; inp.step = d.step; inp.value = d.value;
    inp.id = "ctl-" + d.id;
    wrap.appendChild(inp);
    bar.appendChild(wrap);
  });
  el.appendChild(bar);
  return bar;
}

function readCtls(el, ids) {
  const out = {};
  ids.forEach(id => { out[id] = parseFloat(el.querySelector("#ctl-" + id).value); });
  return out;
}

function showVals(el, ids, fmt) {
  ids.forEach(id => {
    const o = el.querySelector(`[data-out="${id}"]`);
    if (o) o.textContent = fmt[id]();
  });
}

/* ---------- 1. 보일 법칙 (기체 압력–부피) ---------- */
function simBoyle(el) {
  const W = 520, H = 300;
  const c = makeCanvas(el, W, H);
  const ctx = c.getContext("2d");
  makeControls(el, [
    { id: "v", label: "부피", min: 25, max: 100, step: 1, value: 70 },
  ]);
  const btnRow = document.createElement("div");
  btnRow.className = "sim-btns";
  btnRow.innerHTML = `<button class="btn small" data-act="rec">P–V 그래프에 기록</button>
    <button class="btn small" data-act="reset">기록 지우기</button>`;
  el.appendChild(btnRow);
  const log = document.createElement("div");
  log.className = "sim-log";
  el.appendChild(log);

  let pts = [];
  let particles = [];
  for (let i = 0; i < 48; i++) particles.push({ x: Math.random(), y: Math.random(), vx: (Math.random() - 0.5) * 2.2, vy: (Math.random() - 0.5) * 2.2 });

  function cylBox() {
    const V = readCtls(el, ["v"]).v / 100; // 0.25..1
    const x0 = 90, x1 = 430, yBase = 270, yTop = 40;
    const h = yBase - yTop - (1 - V) * (yBase - yTop - 10); // 높이 ∝ 부피
    return { x0, x1, yBase, yTop, h, V };
  }

  function pressure() {
    const { V } = cylBox();
    return 48 * 1 / V; // P ∝ N/V (N 고정) — 임의 단위
  }

  function draw() {
    const { x0, x1, yBase, yTop, h, V } = cylBox();
    ctx.clearRect(0, 0, W, H);
    // 실린더
    ctx.strokeStyle = "#334155"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x0, yTop - 8); ctx.lineTo(x0, yBase); ctx.lineTo(x1, yBase); ctx.lineTo(x1, yTop - 8); ctx.stroke();
    // 피스톤
    const pistonY = yBase - h;
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(x0 - 8, pistonY - 12, (x1 - x0) + 16, 12);
    ctx.strokeStyle = "#475569"; ctx.lineWidth = 3;
    ctx.strokeRect(x0 - 8, pistonY - 12, (x1 - x0) + 16, 12);
    ctx.beginPath(); ctx.moveTo((x0 + x1) / 2, pistonY - 12); ctx.lineTo((x0 + x1) / 2, yTop - 20); ctx.stroke();
    // 입자
    const px = x0 + 6, py = yBase - h - 2, pw = x1 - x0 - 12, ph = h - 4;
    ctx.fillStyle = "#2563eb";
    particles.forEach(p => {
      p.x += p.vx * 0.012 * (1 + (1 - V)); p.y += p.vy * 0.012 * (1 + (1 - V));
      if (p.x < 0 || p.x > 1) p.vx *= -1;
      if (p.y < 0 || p.y > 1) p.vy *= -1;
      const X = px + p.x * pw, Y = py + p.y * ph;
      ctx.beginPath(); ctx.arc(X, Y, 4, 0, Math.PI * 2); ctx.fill();
    });
    // 압력 게이지
    const P = pressure();
    ctx.fillStyle = "#0f172a"; ctx.font = "bold 15px sans-serif";
    ctx.fillText(`압력 P = ${P.toFixed(1)} (임의 단위)`, 30, 24);
    ctx.fillStyle = "#94a3b8"; ctx.fillRect(250, 12, 150, 14);
    ctx.fillStyle = P > 150 ? "#dc2626" : "#2563eb";
    ctx.fillRect(250, 12, Math.min(150, (P / 200) * 150), 14);
    ctx.strokeStyle = "#94a3b8"; ctx.strokeRect(250, 12, 150, 14);
    // 정보
    ctx.fillStyle = "#334155"; ctx.font = "13px sans-serif";
    ctx.fillText("T 일정 (등온) · N 일정 → P × V = 일정 (보일 법칙)", 30, 58);
    // 기록 점
    ctx.fillStyle = "#7c3aed";
    pts.forEach(pt => { ctx.beginPath(); ctx.arc(pt.x, pt.y, 5, 0, Math.PI * 2); ctx.fill(); });
    ctx.fillStyle = "#334155";
    ctx.fillText(`기록된 측정점: ${pts.length}개 — P∝1/V 곡선 위에 놓이는지 확인`, 30, H - 8);
  }

  function loop() {
    draw();
    raf = requestAnimationFrame(loop);
  }
  let raf = 0;
  raf = requestAnimationFrame(loop);

  function refresh() {
    showVals(el, ["v"], { v: () => readCtls(el, ["v"]).v + " %" });
  }
  el.querySelector("#ctl-v").addEventListener("input", refresh);
  btnRow.querySelector('[data-act="rec"]').addEventListener("click", () => {
    const { V } = cylBox(); const P = pressure();
    const gx = 60 + (1 - V) * 440, gy = 280 - (P / 200) * 250;
    pts.push({ x: gx, y: gy, V, P });
    log.innerHTML = pts.map(p => `V=${(p.V * 100).toFixed(0)}% → P=${p.P.toFixed(1)}`).join(" · ");
  });
  btnRow.querySelector('[data-act="reset"]').addEventListener("click", () => { pts = []; log.textContent = ""; });
  refresh();
  return { stop: () => cancelAnimationFrame(raf) };
}

/* ---------- 2. 옴의 법칙 (전압–전류–저항, 과전류 경고) ---------- */
function simOhm(el) {
  const W = 520, H = 300;
  const c = makeCanvas(el, W, H);
  const ctx = c.getContext("2d");
  makeControls(el, [
    { id: "v", label: "전압 V", min: 1.5, max: 12, step: 0.5, value: 4.5 },
    { id: "r", label: "저항 R", min: 10, max: 1000, step: 10, value: 100 },
  ]);
  const btnRow = document.createElement("div");
  btnRow.className = "sim-btns";
  btnRow.innerHTML = `<button class="btn small" data-act="rec">V–I 그래프에 기록</button>
    <button class="btn small" data-act="reset">기록 지우기</button>`;
  el.appendChild(btnRow);
  const log = document.createElement("div");
  log.className = "sim-log";
  el.appendChild(log);

  let pts = [];
  let dots = Array.from({ length: 14 }, (_, i) => i / 14);

  function vals() { return readCtls(el, ["v", "r"]); }

  function draw() {
    const { v, r } = vals();
    const I = v / r; // A
    ctx.clearRect(0, 0, W, H);
    // 회로
    const x0 = 60, y0 = 40, x1 = 320, y1 = 250;
    ctx.strokeStyle = "#334155"; ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x0, y0); ctx.lineTo(x1, y0); ctx.lineTo(x1, y1); ctx.lineTo(x0, y1); ctx.closePath(); ctx.stroke();
    // 건전지
    ctx.fillStyle = "#f59e0b"; ctx.fillRect(x0 - 16, (y0 + y1) / 2 - 22, 18, 44);
    ctx.fillStyle = "#0f172a"; ctx.font = "12px sans-serif";
    ctx.fillText(`${v.toFixed(1)} V`, x0 - 12, (y0 + y1) / 2 + 40);
    // 저항
    const rx = 200, ry = y0;
    ctx.fillStyle = "#94a3b8"; ctx.fillRect(rx, ry - 12, 70, 24);
    ctx.fillStyle = "#0f172a"; ctx.font = "bold 12px sans-serif";
    ctx.fillText(`${r.toFixed(0)} Ω`, rx + 16, ry + 5);
    // 전류(전자) 이동
    const speed = Math.min(6, I * 40);
    ctx.fillStyle = I > 0.5 ? "#dc2626" : "#2563eb";
    dots.forEach(d => {
      d = (d + speed * 0.0022) % 1;
      let X, Y;
      const per = d * 4;
      if (per < 1) { X = x0 + (per) * (x1 - x0); Y = y0; }
      else if (per < 2) { X = x1; Y = y0 + (per - 1) * (y1 - y0); }
      else if (per < 3) { X = x1 - (per - 2) * (x1 - x0); Y = y1; }
      else { X = x0; Y = y1 - (per - 3) * (y1 - y0); }
      ctx.beginPath(); ctx.arc(X, Y, 4, 0, Math.PI * 2); ctx.fill();
    });
    // 전류 표시
    ctx.fillStyle = "#0f172a"; ctx.font = "bold 16px sans-serif";
    ctx.fillText(`전류 I = ${(I * 1000).toFixed(1)} mA`, 350, 70);
    ctx.font = "13px sans-serif"; ctx.fillStyle = "#334155";
    ctx.fillText("I = V / R", 350, 95);
    if (I > 0.5) {
      ctx.fillStyle = "#dc2626"; ctx.font = "bold 14px sans-serif";
      ctx.fillText("⚠ 과전류 — 전원 차단!", 350, 120);
      ctx.font = "12px sans-serif";
      ctx.fillText("실험실 기준: 0.5 A 이상은 합선 위험", 350, 138);
    } else {
      ctx.fillStyle = "#16a34a"; ctx.font = "bold 13px sans-serif";
      ctx.fillText("✔ 안전 전류 범위", 350, 120);
    }
    // 기록 점 (V-I 그래프)
    pts.forEach(p => { ctx.fillStyle = "#7c3aed"; ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, Math.PI * 2); ctx.fill(); });
    ctx.fillStyle = "#334155"; ctx.font = "12px sans-serif";
    ctx.fillText(`기록점 ${pts.length}개 — V–I 그래프의 기울기 = 1/R`, 60, H - 8);
  }

  let raf = requestAnimationFrame(function loop() { draw(); raf = requestAnimationFrame(loop); });

  function refresh() {
    showVals(el, ["v", "r"], { v: () => vals().v.toFixed(1) + " V", r: () => vals().r.toFixed(0) + " Ω" });
  }
  ["v", "r"].forEach(id => el.querySelector("#ctl-" + id).addEventListener("input", refresh));
  btnRow.querySelector('[data-act="rec"]').addEventListener("click", () => {
    const { v, r } = vals(); const I = v / r;
    const gx = 60 + (v / 12) * 240, gy = 260 - Math.min(230, (I / 0.6) * 200);
    pts.push({ x: gx, y: gy });
    log.innerHTML = pts.map(p => `V=${((p.x - 60) / 240 * 12).toFixed(1)}V → I=${((260 - p.y) / 200 * 0.6 * 1000).toFixed(1)}mA`).join(" · ");
  });
  btnRow.querySelector('[data-act="reset"]').addEventListener("click", () => { pts = []; log.textContent = ""; });
  refresh();
  return { stop: () => cancelAnimationFrame(raf) };
}

/* ---------- 3. 자유 낙하와 역학적 에너지 ---------- */
function simFalling(el) {
  const W = 520, H = 300;
  const c = makeCanvas(el, W, H);
  const ctx = c.getContext("2d");
  makeControls(el, [
    { id: "h", label: "낙하 높이", min: 1, max: 10, step: 0.5, value: 6 },
  ]);
  const btnRow = document.createElement("div");
  btnRow.className = "sim-btns";
  btnRow.innerHTML = `<button class="btn small" data-act="go">떨어뜨리기</button>
    <button class="btn small" data-act="reset">초기화</button>`;
  el.appendChild(btnRow);
  const log = document.createElement("div");
  log.className = "sim-log";
  el.appendChild(log);

  const g = 9.8;
  let t = 0, running = false, done = false;
  let height = 6;

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const ground = 260, top = 40;
    const scale = (ground - top) / 10;
    // 지면
    ctx.fillStyle = "#334155"; ctx.fillRect(60, ground, 340, 6);
    // 시작 높이 눈금
    ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 1;
    for (let hh = 0; hh <= 10; hh++) {
      const y = ground - hh * scale;
      ctx.beginPath(); ctx.moveTo(56, y); ctx.lineTo(66, y); ctx.stroke();
      if (hh % 2 === 0) { ctx.fillStyle = "#64748b"; ctx.font = "11px sans-serif"; ctx.fillText(hh + "m", 22, y + 4); }
    }
    // 공
    const dropped = t * t * g / 2; // m
    const cur = Math.max(0, height - dropped);
    const y = ground - cur * scale;
    const x = 240;
    ctx.fillStyle = "#2563eb"; ctx.beginPath(); ctx.arc(x, y, 12, 0, Math.PI * 2); ctx.fill();
    // 에너지 막대
    const m = 1; // kg
    const Ep = m * g * cur, Ek = m * g * (height - cur), Et = m * g * height;
    const bw = 90, bx = 400;
    const drawBar = (label, val, color, idx) => {
      const by = 60 + idx * 62;
      ctx.fillStyle = "#0f172a"; ctx.font = "bold 12px sans-serif"; ctx.fillText(label, bx, by - 6);
      ctx.fillStyle = "#e2e8f0"; ctx.fillRect(bx, by, bw, 18);
      ctx.fillStyle = color; ctx.fillRect(bx, by, bw * Math.min(1, val / (Et || 1)), 18);
      ctx.fillStyle = "#334155"; ctx.font = "11px sans-serif"; ctx.fillText(val.toFixed(0) + " J", bx + bw + 6, by + 13);
    };
    drawBar("위치에너지 Ep", Ep, "#2563eb", 0);
    drawBar("운동에너지 Ek", Ek, "#dc2626", 1);
    drawBar("역학적 에너지 E", Et, "#16a34a", 2);
    ctx.fillStyle = "#0f172a"; ctx.font = "bold 13px sans-serif";
    ctx.fillText(`t = ${t.toFixed(2)} s`, 240, 24);
    ctx.fillText(`v = ${(g * t).toFixed(1)} m/s`, 330, 24);
    // 안전 안내
    ctx.fillStyle = "#b45309"; ctx.font = "11px sans-serif";
    ctx.fillText("실습 안전: 낙하 경로 아래에 서지 않기", 240, H - 8);
  }

  let raf = requestAnimationFrame(function loop() {
    if (running) {
      t += 0.016;
      if (t * t * g / 2 >= height) { t = Math.sqrt(height / g); running = false; done = true; finish(); }
    }
    draw();
    raf = requestAnimationFrame(loop);
  });

  function finish() {
    const tt = Math.sqrt(2 * height / g);
    log.innerHTML = `낙하 시간 t = ${tt.toFixed(2)} s (이론: t=√(2h/g)), 착지 속력 v = ${(g * tt).toFixed(2)} m/s, ` +
      `Ep→Ek 전환: (Ep+Ek) 합 일정 = ${(9.8 * height).toFixed(1)} J`;
  }

  function refresh() {
    height = readCtls(el, ["h"]).h;
    t = 0; running = false; done = false;
    showVals(el, ["h"], { h: () => height + " m" });
  }
  el.querySelector("#ctl-h").addEventListener("input", refresh);
  btnRow.querySelector('[data-act="go"]').addEventListener("click", () => { t = 0; running = true; done = false; });
  btnRow.querySelector('[data-act="reset"]').addEventListener("click", refresh);
  refresh();
  return { stop: () => cancelAnimationFrame(raf) };
}

const SIMS = { boyle: simBoyle, ohm: simOhm, falling: simFalling };
