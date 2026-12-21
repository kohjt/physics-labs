/* ============================================================
 * 앱 로직 — 실험 탐색 → 실험 상세 6단계 학습 흐름
 * [0] 개요 → [1] 실험 전 시뮬레이션 → [2] 5분 안전지도
 * → [3] 안전 체크리스트·퀴즈 → [4] 실습·기록 → [5] 실험 후 처리
 * ============================================================ */

"use strict";

const SUBS = ["과학 1", "과학 2", "과학 3", "통합과학1", "통합과학2", "과학탐구실험1", "과학탐구실험2", "물리학", "역학과 에너지", "전자기와 양자", "물리학 실험"];
const LEVELS = ["중1", "중2", "중3", "고1", "고2·3"];
const AREAS = ["물리", "화학", "생명", "지구", "통합", "안전"];
const STEPS = ["개요", "실험 전 시뮬레이션", "5분 안전지도", "안전 체크·퀴즈", "실습·기록", "실험 후 처리"];

const state = {
  filter: { level: "전체", sub: "전체", area: "전체", risk: "전체", q: "" },
  current: null,          // 열려 있는 실험 객체
  step: 0,
  checks: {},             // 체크리스트 완료 상태
  quizAnswers: {},        // { qIndex: chosenIdx }
  quizPassed: false,
  rows: [],               // 실습 기록 행
  conclusion: "",
  simHandle: null,
};

const $ = sel => document.querySelector(sel);
const esc = s => String(s).replace(/[&<>"]/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m]));

function phetURL(slug) { return "https://phet.colorado.edu/ko/simulations/" + slug; }

/* ---------------- 필터링된 목록 ---------------- */
function filtered() {
  const f = state.filter;
  return EXPERIMENTS.filter(e =>
    (f.level === "전체" || e.s === f.level) &&
    (f.sub === "전체" || e.sub === f.sub) &&
    (f.area === "전체" || e.a === f.area) &&
    (f.risk === "전체" || e.r.includes(f.risk)) &&
    (f.q === "" || (e.n + e.u + e.sub + e.c).includes(f.q))
  );
}

/* ---------------- 목록 뷰 ---------------- */
function renderStats() {
  const simN = EXPERIMENTS.filter(e => e.sim).length;
  const phetN = EXPERIMENTS.filter(e => e.phet).length;
  $("#stats").innerHTML =
    `전체 실험 <b>${EXPERIMENTS.length}</b>개 · 자체 시뮬레이션 <b>${simN}</b>개 · PhET 연계 <b>${phetN}</b>개 · ` +
    `위험요인 실험(비-L) <b>${EXPERIMENTS.filter(e => e.r.length > 1 || e.r[0] !== "L").length}</b>개`;
}

function renderFilters() {
  $("#f-level").innerHTML = `<option>전체</option>` + LEVELS.map(l => `<option>${l}</option>`).join("");
  $("#f-sub").innerHTML = `<option>전체</option>` + SUBS.map(s => `<option>${s}</option>`).join("");
  $("#f-area").innerHTML = `<option>전체</option>` + AREAS.map(a => `<option>${a}</option>`).join("");
  $("#f-risk").innerHTML = `<option>전체</option>` + Object.entries(TAGS).map(([k, t]) => `<option value="${k}">${k} · ${t.name}</option>`).join("");
}

function tagChips(tags) {
  return tags.map(t => `<span class="chip" style="background:${TAGS[t].color}">${t} ${TAGS[t].name}</span>`).join("");
}

function renderList() {
  const list = filtered();
  $("#count").textContent = `검색 결과 ${list.length}개`;
  $("#exp-list").innerHTML = list.map((e, i) => {
    const badges =
      (e.sim ? `<span class="badge sim">▶ 자체 시뮬레이션</span>` : "") +
      (e.phet ? `<span class="badge phet">▶ PhET 연계</span>` : "") +
      (e.app ? `<span class="badge app">🧲 전용 실험 앱</span>` : "");
    return `<div class="card" data-i="${EXPERIMENTS.indexOf(e)}">
      <div class="card-top"><span class="lvl">${e.s}</span><span class="sub">${e.sub}</span><span class="area a-${e.a}">${e.a}</span>${badges}</div>
      <div class="card-name">${esc(e.n)}</div>
      <div class="card-meta">${esc(e.u)} · [${e.c}]</div>
      <div class="card-tags">${tagChips(e.r)}</div>
      <div class="card-foot"><button class="btn small open">실험 흐름 열기 →</button></div>
    </div>`;
  }).join("");
  document.querySelectorAll("#exp-list .card .open").forEach(b =>
    b.addEventListener("click", ev => openExp(parseInt(ev.target.closest(".card").dataset.i, 10))));
}

/* ---------------- 상세 뷰 (6단계) ---------------- */
function openExp(i) {
  state.current = EXPERIMENTS[i];
  state.step = 0;
  state.checks = {};
  state.quizAnswers = {};
  state.quizPassed = false;
  state.rows = [];
  state.conclusion = "";
  state.planQ = state.planV = "";
  $("#list-view").classList.add("hidden");
  $("#detail-view").classList.remove("hidden");
  window.scrollTo(0, 0);
  renderDetail();
}

function closeExp() {
  stopSim();
  state.current = null;
  $("#detail-view").classList.add("hidden");
  $("#list-view").classList.remove("hidden");
}

function stopSim() {
  if (state.simHandle && state.simHandle.stop) state.simHandle.stop();
  state.simHandle = null;
}

function renderDetail() {
  const e = state.current;
  $("#detail-head").innerHTML = `
    <button class="btn small" id="back">← 목록으로</button>
    <div class="card-top"><span class="lvl">${e.s}</span><span class="sub">${e.sub}</span><span class="area a-${e.a}">${e.a}</span></div>
    <h2 class="detail-name">${esc(e.n)}</h2>
    <div class="card-meta">${esc(e.u)} · 성취기준 [${e.c}] ${e.sim ? "· ▶ 자체 시뮬레이션" : ""}${e.phet ? " · PhET 연계" : ""}</div>
    <div class="card-tags">${tagChips(e.r)}</div>`;

  const done = [];
  for (let i = 0; i < state.step; i++) done.push(i);
  $("#steps").innerHTML = STEPS.map((s, i) =>
    `<button class="step ${i === state.step ? "on" : ""}" data-s="${i}">${done.includes(i) ? "✔ " : ""}${i + 1}. ${s}</button>`).join("");

  stopSim();
  const body = $("#step-body");
  body.innerHTML = "";
  [renderStepIntro, renderStepSim, renderStepGuide, renderStepCheck, renderStepLab, renderStepAfter][state.step](body);
  renderDetailEvents();
}

function renderDetailEvents() {
  $("#back").addEventListener("click", closeExp);
  document.querySelectorAll("#steps .step").forEach(b =>
    b.addEventListener("click", () => { state.step = parseInt(b.dataset.s, 10); renderDetail(); }));
  const next = $("#next"); const prev = $("#prev");
  if (next) next.addEventListener("click", () => { state.step = Math.min(5, state.step + 1); renderDetail(); });
  if (prev) prev.addEventListener("click", () => { state.step = Math.max(0, state.step - 1); renderDetail(); });
}

function stepNav() {
  return `<div class="step-nav">
    <button class="btn small" id="prev">← 이전</button>
    <span class="step-pos">${state.step + 1} / 6</span>
    <button class="btn small" id="next">다음 →</button></div>`;
}

/* --- [0] 개요 --- */
function renderStepIntro(body) {
  const e = state.current;
  const riskLines = e.r.map(t => `<li><b>${t} ${TAGS[t].name}</b> — ${SAFETY_GUIDE[t] ? SAFETY_GUIDE[t].name : ""}</li>`).join("");
  body.innerHTML = `
    <div class="panel">
      <h3>실험 정보</h3>
      <table class="tbl">
        <tr><th>과목</th><td>${e.sub} (${e.s})</td></tr>
        <tr><th>단원</th><td>${esc(e.u)}</td></tr>
        <tr><th>성취기준</th><td>[${e.c}]</td></tr>
        <tr><th>영역</th><td>${e.a}</td></tr>
        <tr><th>위험요인</th><td>${tagChips(e.r)}</td></tr>
        ${e.note ? `<tr><th>특이사항</th><td>⚠ ${esc(e.note)}</td></tr>` : ""}
      </table>
      <h3>탐구 계획 (실험 전 작성)</h3>
      <label class="field"><span>탐구 문제 / 가설</span><textarea id="plan-q" rows="2" placeholder="예: 온도가 일정할 때 기체의 압력은 부피에 반비례할 것이다">${esc(state.planQ || "")}</textarea></label>
      <label class="field"><span>변인 통제 (독립·종속·통제 변인)</span><textarea id="plan-v" rows="2" placeholder="예: 독립-부피, 종속-압력, 통제-온도·입자 수">${esc(state.planV || "")}</textarea></label>
      <h3>이 실험의 위험요인 (${e.r.length}개)</h3>
      <ul class="mini">${riskLines}</ul>
      <p class="hint">다음 단계에서 이 위험요인에 맞춘 <b>실험 전 시뮬레이션</b>과 <b>5분 안전지도</b>를 제공합니다.</p>
    </div>
    ${stepNav()}`;
  body.querySelector("#plan-q").addEventListener("input", ev => { state.planQ = ev.target.value; });
  body.querySelector("#plan-v").addEventListener("input", ev => { state.planV = ev.target.value; });
}

/* --- [1] 실험 전 시뮬레이션 --- */
function renderStepSim(body) {
  const e = state.current;
  body.innerHTML = `<div class="panel"><h3>실험 전 시뮬레이션 (가상 실험)</h3><div id="sim-box"></div></div>${stepNav()}`;
  const box = body.querySelector("#sim-box");
  if (e.sim && SIMS[e.sim]) {
    box.innerHTML = `<div class="sim-title">${SIM_INFO[e.sim].title}</div><p class="hint">${SIM_INFO[e.sim].desc}</p>`;
    state.simHandle = SIMS[e.sim](box);
  } else if (e.app) {
    const LABS = {
      "induction-lab": { name: "🌀 전자기 유도 실험실 열기 ↗", desc: "대상 실험: 코일 유도 기전력 — 아크릴 통로 속 네오디뮴 자석 낙하, 오실로스코프 조작, 코일 감은 수·위치·낙하 위치 조절" },
      "motion-lab": { name: "🏎️ 힘과 가속도 실험실 열기 ↗", desc: "대상 실험: 힘과 가속도 — 종이테이프 타이머 측정부터 MBL 모션 센서·힘-가속도/질량-가속도 관계까지" },
      "rc-lab": { name: "⚡ RC 회로 실험실 열기 ↗", desc: "대상 실험: RC 회로 — 직류/교류 전원 선택, 충전·방전 시뮬레이션, 커서로 시상수 τ = RC 측정, 저역통과 필터" },
      "optics-lab": { name: "🔭 광학 실험실 열기 ↗", desc: "대상 실험: 빛의 경로와 상·간섭 — 레이저·거울·렌즈 직접 배치, 렌즈 방정식, 이중슬릿 간섭·단일슬릿 회절·슬랩 광경로차" },
      "magnet-lab": { name: "🧲 자기장 실험실 열기 ↗", desc: "대상 실험: 전류가 흐를 때의 자기장 — 수평 도선·수직 도선·세운 원형 코일·솔레노이드" },
      "gas-lab": { name: "💨 기체 실험실 열기 ↗", desc: "대상 실험: 기체 압력–부피·온도 — 실린더 피스톤(입자 모형), 보일·샤를 실험 데이터를 이론 곡선과 비교" },
      "ohm-lab": { name: "⚡ 옴의 법칙 실험실 열기 ↗", desc: "대상 실험: 옴의 법칙과 저항 연결 — 전압·저항 슬라이더, 직렬(전압 분배)·병렬(전류 분배), V–I 그래프 기울기 = 1/R" },
      "fall-lab": { name: "🍎 낙하 실험실 열기 ↗", desc: "대상 실험: 자유 낙하·역학적 에너지 보존·중력 가속도 — 실시간 PE/KE 바, g = 2h/t² 측정(오차 포함 10회 통계)" },
      "photo-lab": { name: "💡 광전효과 실험실 열기 ↗", desc: "대상 실험: 광전효과로 빛의 입자성 — 파장·세기·금속(일함수) 조절, 문턱 파장 λ₀, 정지 전압, K_max–ν 그래프(기울기 h)" },
      "kettle-lab": { name: "🫖 주전자 실험실 열기 ↗", desc: "대상 실험: 열역학 제1법칙 — 가열(분자 운동 가속·ΔU)→끓는 구간(기화잠열·뚜껑 들썩 일 W), Q·ΔU·W 누적 검산" },
      "measure-lab": { name: "📐 측정·오차 실험실 열기 ↗", desc: "대상 실험: 측정 계기의 정확도·정밀도 — 오차 전파, 유효숫자, 최소제곱법 추세선, 신뢰구간" },
      "scope-lab": { name: "📈 오실로스코프 실험실 열기 ↗", desc: "대상 실험: 오실로스코프 사용법 — V/div·T/div 조절, 커서 측정, 주기·진폭·주파수 판독" },
      "friction-lab": { name: "🛷 마찰력 실험실 열기 ↗", desc: "대상 실험: 접촉면 성질에 따른 마찰력 — 수평면 최대정지마찰·운동마찰, 경사면 임계각" },
      "circular-lab": { name: "🎠 구심력 실험실 열기 ↗", desc: "대상 실험: 원운동 구심력 — F = mv²/r 실시간 계산, 실 끊어지는 조건" },
      "pendulum-lab": { name: "⏱ 진자 실험실 열기 ↗", desc: "대상 실험: 진자 주기·용수철 에너지 — 단진자 T = 2π√(L/g), 용수철 PE/KE 보존" },
      "collision-lab": { name: "🎱 충돌 실험실 열기 ↗", desc: "대상 실험: 운동량 보존 — 탄성/비탄성 충돌, 회복계수 e, 충격량, 벽 반사" },
      "thermal-lab": { name: "🔥 열량계 실험실 열기 ↗", desc: "대상 실험: 융해열·열의 일당량 — 얼음 융해열 측정, 줄의 장치 J = 4.186 J/cal" },
      "equip-lab": { name: "🗺️ 등전위선 실험실 열기 ↗", desc: "대상 실험: 전하 분포별 등전위선 — 전기력선과 등전위선의 수직 관계, 전위 계단" },
      "capacitor-lab": { name: "🔋 축전기 실험실 열기 ↗", desc: "대상 실험: 간이 축전기 — 극판 거리·면적별 전기용량, 충전·방전 시간 상수" },
      "bridge-lab": { name: "⚖️ 휘트스톤 브리지 실험실 열기 ↗", desc: "대상 실험: 휘트스톤브리지 미지 저항 측정·건전지 내부 저항 — 평형 조건 R₁/R₂ = R₃/R₄" },
      "wireforce-lab": { name: "🧲 도선 힘 실험실 열기 ↗", desc: "대상 실험: 자기장 속 도선이 받는 힘 — F = BIL·sinθ, 방향(왼손 법칙)" },
      "diode-lab": { name: "🔀 정류 회로 실험실 열기 ↗", desc: "대상 실험: p-n 접합 다이오드 — 반파·전파 정류, 평균 전압 Vp/π − Vd/2" },
      "standing-lab": { name: "〰️ 정상파 실험실 열기 ↗", desc: "대상 실험: 정상파와 공명 — 마디·배 조건, 공명 길이, 진행 속력 측정" },
      "polar-lab": { name: "🕶️ 편광 실험실 열기 ↗", desc: "대상 실험: 편광 — 말루스 법칙 I = I₀cos²θ, 편광판 두 장 회전" },
      "emratio-lab": { name: "🧪 음극선 실험실 열기 ↗", desc: "대상 실험: 음극선·전자의 비전하 — 전기·자기 편향으로 e/m 측정 (고전압 진공관 가상 실험)" },
      "frank-lab": { name: "💡 프랑크-헤르츠 실험실 열기 ↗", desc: "대상 실험: 원자 에너지 준위 — 네온 원자 충돌 여자(16.6 eV)·주황빛 발광(585 nm)" },
      "heatengine-lab": { name: "🔥 열기관 실험실 열기 ↗", desc: "대상 실험: 열역학 제2법칙·열기관 — 카르노·오토·디젤·브레이턴·랭킨 사이클 P-V 다이어그램, 산키 에너지 흐름, 열기관/비열기관 효율 분리 비교" },
      "secondlaw-lab": { name: "⚖️ 열역학 제2법칙 실험실 열기 ↗", desc: "대상 실험: 엔트로피로 보는 가능·불가능 — 자연 열흐름/역방향 열흐름/100% 일 변환/열기관 4시나리오 ΔS 판정" },
      "thevenin-lab": { name: "🔄 테브냉·노턴 실험실 열기 ↗", desc: "대상 실험: 등가회로 — 테브냉(V_th+R_th)·노턴(I_N+R_N) 변환, 부하 곡선, 최대 전력 전달(R_L = R_th)" },
      "kirchhoff-lab": { name: "🔀 키르히호프 실험실 열기 ↗", desc: "대상 실험: 복잡한 회로 풀기 — KCL(전류 보존)·KVL(에너지 보존) 연립방정식, 밀만 정리, 전력 균형" },
      "deltawye-lab": { name: "🔺 델타-와이 실험실 열기 ↗", desc: "대상 실험: 저항망 단순화 — Δ↔Y 등가 변환, 두 단자 저항 동일 확인, 대칭 Δ(R)↔Y(R/3)" },
      "neuron-lab": { name: "🧠 신경 회로 실험실 열기 ↗", desc: "대상 실험: 회로 법칙의 신경 응용 — 호지킨-헉슬리 모델 C·dV/dt = I_ext − ΣI_이온, 활동전위·역치·불응기" },
      "buoyancy-lab": { name: "🌊 부력 실험실 열기 ↗", desc: "대상 실험: 부력 측정 — 아르키메데스 원리 F_b = ρ_유체·g·V_잠김, 흘러넘친 물 = 부력, ρ 비교로 침몰·부양 판정, 잠김 비율" },
      "diffusion-lab": { name: "💧 확산 실험실 열기 ↗", desc: "대상 실험: 확산 현상 — 입자 무작위 보행(브라운 운동), 간막이 제거 후 균등 혼합, 확산 계수 D = a²/4Δt" },
      "doppler-lab": { name: "🚗 도플러 실험실 열기 ↗", desc: "대상 실험: 도플러 효과 — 이동 음원 파동면 애니메이션, 접근·멀어짐 주파수 변화, 마하 수·소닉붐" },
      "eddy-lab": { name: "🧲 자기 브레이크 실험실 열기 ↗", desc: "대상 실험: 자기 브레이크 — 도체판 와전류, 패러데이·렌츠 법칙, 감속력 F = B²L²v/R, 접촉 없는 제동" },
      "thinfilm-lab": { name: "🫧 비누막 실험실 열기 ↗", desc: "대상 실험: 비누막 간섭 — 박막 간섭 Δ = 2nd + λ/2, 두께별 무지개 색, 배수 → 검은 반점" },
      "qslit-lab": { name: "🔬 전자 이중 슬릿 실험실 열기 ↗", desc: "대상 실험: 전자 이중 슬릿 모의실험 — 드 브로이 λ = h/mv, 하나씩 쏴도 간섭 축적, 관측하면 간섭 소멸" },
      "spectrum-lab": { name: "🌈 수소 스펙트럼 실험실 열기 ↗", desc: "대상 실험: 스펙트럼·에너지 준위 — 리드버그 공식, 발머 계열 4줄(656·486·434·410 nm), E_n = −13.6/n² eV" },
      "insulation-lab": { name: "🧊 단열 실험실 열기 ↗", desc: "대상 실험: 단열재 보온 — 푸리에 Q/t = kAΔT/L, R값 = L/k, 냉각 곡선, 열전도율 7종 비교" },
      "specheat-lab": { name: "🌡️ 비열 실험실 열기 ↗", desc: "대상 실험: 비열 비교 — Q = m·c·ΔT, 물질 6종 가열 곡선, 비열 역산, 열평형 온도" },
    };
    const lab = LABS[e.app] || { name: "🧪 실험실 열기 ↗", desc: "대상 실험: 직접 조작형 시뮬레이션" };
    const labName = lab.name;
    const labDesc = lab.desc;
    box.innerHTML = `<div class="panel soft">
      <p>이 실험에는 <b>직접 조작형 전용 실험 앱</b>이 연결되어 있습니다. 새 탭에서 실험 과정을 직접 진행할 수 있습니다.</p>
      <a class="btn" target="_blank" rel="noopener" href="../${e.app}/index.html">${labName}</a>
      <p class="hint">${labDesc}</p></div>`;
  } else if (e.phet) {
    box.innerHTML = `<div class="panel soft">
      <p>이 실험은 <b>PhET 인터랙티브 시뮬레이션</b>과 연계됩니다. 새 탭에서 열어 변인을 조작해 보세요.</p>
      <a class="btn" target="_blank" rel="noopener" href="${phetURL(e.phet)}">PhET "${e.phet}" 열기 ↗</a>
      <a class="btn ghost" target="_blank" rel="noopener" href="https://phet.colorado.edu/ko/simulations/browse">PhET 전체 목록 ↗</a>
      </div>`;
  } else {
    box.innerHTML = `<div class="panel soft">
      <p><b>자체 시뮬레이션 개발 대상</b> 실험입니다. 프로토타입에서는 아래 유사 시뮬레이션으로 개념을 예행할 수 있습니다.</p>
      <a class="btn ghost" target="_blank" rel="noopener" href="https://phet.colorado.edu/ko/simulations/browse">PhET 시뮬레이션 탐색 ↗</a></div>`;
  }
}

/* --- [2] 5분 안전지도 --- */
function renderStepGuide(body) {
  const e = state.current;
  const cards = e.r.map(t => {
    const g = SAFETY_GUIDE[t];
    if (!g) return "";
    return `<div class="guide-card g-${t}">
      <h4>${t} · ${g.name}</h4>
      <div class="g-cols">
        <div><b>실험 전</b><ul class="mini">${g.pre.map(x => `<li>${x}</li>`).join("")}</ul></div>
        <div><b>실험 중</b><ul class="mini">${g.during.map(x => `<li>${x}</li>`).join("")}</ul></div>
        <div><b>실험 후</b><ul class="mini">${g.post.map(x => `<li>${x}</li>`).join("")}</ul></div>
      </div>
      <div class="g-manual">📖 근거: ${g.manual}</div></div>`;
  }).join("");
  body.innerHTML = `
    <div class="panel"><h3>5분 안전지도 — 실험 시작 전 반드시 확인</h3>
    <div class="ccc">${COMMON_SAFETY.title}<ul class="mini">${COMMON_SAFETY.items.map(x => `<li>${x}</li>`).join("")}</ul>
    <div class="g-manual">📖 ${COMMON_SAFETY.manual}</div></div>
    ${cards}</div>${stepNav()}`;
}

/* --- [3] 안전 체크리스트 · 퀴즈 --- */
function shuffleQuiz(q) {
  const idx = q.opts.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return { ...q, opts: idx.map(i => q.opts[i]), a: idx.indexOf(q.a) };
}

function renderStepCheck(body) {
  const e = state.current;
  const seen = new Set();
  const checks = [];
  e.r.forEach(t => (SAFETY_CHECKS[t] || []).forEach(x => { if (!seen.has(x)) { seen.add(x); checks.push({ t, x }); } }));

  body.innerHTML = `<div class="panel">
    <h3>1. 안전 체크리스트 (${checks.length}항목 — 전부 확인)</h3>
    <div id="check-list">${checks.map((c, i) =>
      `<label class="check ${state.checks[i] ? "ok" : ""}"><input type="checkbox" data-i="${i}" ${state.checks[i] ? "checked" : ""}><span>${c.x}</span><span class="chip mini-chip" style="background:${TAGS[c.t].color}">${c.t}</span></label>`).join("")}
    </div>
    <div id="check-progress" class="hint"></div>
    <h3>2. 안전 퀴즈 (모두 정답 시 실습 잠금 해제)</h3>
    <div id="quiz-box"></div>
  </div>${stepNav()}`;

  const quizQs = [];
  e.r.forEach(t => (QUIZ_BANK[t] || []).slice(0, 2).forEach(q => quizQs.push(shuffleQuiz({ ...q, t }))));
  state.quizQs = quizQs;

  body.querySelectorAll("#check-list input").forEach(cb => cb.addEventListener("change", () => {
    state.checks[cb.dataset.i] = cb.checked;
    cb.closest(".check").classList.toggle("ok", cb.checked);
    updateGate();
  }));

  const quizBox = body.querySelector("#quiz-box");
  function renderQuiz() {
    quizBox.innerHTML = quizQs.length === 0
      ? `<p class="hint">이 실험은 위험도가 낮아(L) 퀴즈가 생략됩니다. 체크리스트만 완료하면 진행됩니다.</p>`
      : quizQs.map((q, i) => {
        const chosen = state.quizAnswers[i];
        const wrong = chosen !== undefined && chosen !== q.a;
        return `<div class="quiz ${wrong ? "wrong" : state.quizAnswers[i] !== undefined ? "right" : ""}">
          <div class="quiz-q">${i + 1}. [${q.t}] ${q.q}</div>
          ${q.opts.map((o, oi) => `<label class="opt ${chosen === oi ? (oi === q.a ? "right" : "bad") : ""}">
            <input type="radio" name="q${i}" value="${oi}" ${chosen === oi ? "checked" : ""}> ${o}</label>`).join("")}
          ${state.quizAnswers[i] !== undefined ? `<div class="quiz-ex">${wrong ? "❌ " : "✅ "}${q.ex}</div>` : ""}
        </div>`;
      }).join("") + `<div class="quiz-foot"><button class="btn small" id="quiz-submit">퀴즈 채점</button>
        <span id="quiz-result"></span></div>`;
    quizBox.querySelectorAll("input[type=radio]").forEach(r =>
      r.addEventListener("change", () => { state.quizAnswers[parseInt(r.name.slice(1), 10)] = parseInt(r.value, 10); renderQuiz(); }));
    const submit = quizBox.querySelector("#quiz-submit");
    if (submit) submit.addEventListener("click", () => {
      let correct = 0, answered = 0;
      quizQs.forEach((q, i) => { if (state.quizAnswers[i] !== undefined) { answered++; if (state.quizAnswers[i] === q.a) correct++; } });
      const allRight = correct === quizQs.length && answered === quizQs.length;
      state.quizPassed = allRight;
      $("#quiz-result").innerHTML = allRight
        ? `<span class="ok">🎉 통과! (${correct}/${quizQs.length}) — 실습 잠금 해제</span>`
        : `<span class="bad">미통과 (${answered === 0 ? "0" : correct}/${quizQs.length}) — 틀린 문항의 해설을 확인하고 다시 응시하세요.</span>`;
      updateGate();
    });
  }
  renderQuiz();
  updateGate();

  function updateGate() {
    const allChecked = Object.keys(state.checks).length === checks.length && Object.values(state.checks).every(Boolean);
    const ok = allChecked && (quizQs.length === 0 || state.quizPassed);
    const prog = body.querySelector("#check-progress");
    if (prog) prog.textContent = `체크리스트 ${Object.values(state.checks).filter(Boolean).length}/${checks.length} 완료 · 퀴즈 ${state.quizPassed ? "통과" : "미통과"} — 두 항목 모두 완료 시 실습 단계가 잠금 해제됩니다.`;
    const next = body.querySelector("#next");
    if (next) next.disabled = !ok && state.step === 3;
    if (next) next.title = ok ? "" : "체크리스트·퀴즈 완료 필요";
  }
}

/* --- [4] 실습·기록 --- */
function renderStepLab(body) {
  const e = state.current;
  const locked = !(Object.values(state.checks).length > 0 && Object.values(state.checks).every(Boolean)) ||
    (!state.quizPassed && (QUIZ_BANK[e.r[0]] || Object.keys(QUIZ_BANK).some(k => e.r.includes(k))));
  body.innerHTML = `
    <div class="panel ${locked ? "locked" : ""}">
      <h3>실습 기록 ${locked ? "🔒" : ""}</h3>
      ${locked ? `<p class="hint lock-note">안전 체크리스트와 퀴즈를 완료하면 실습 기록이 활성화됩니다. (3단계로 돌아가기)</p>` : ""}
      <p class="hint">기록 항목: ${e.sim ? SIM_INFO[e.sim].title + " 측정값" : "실험 데이터"} — 여러 모둠 데이터 공유를 권장합니다.</p>
      <table class="tbl lab-tbl"><thead><tr><th style="width:60px">시도</th><th>측정값 1</th><th>측정값 2</th><th>비고</th><th style="width:40px"></th></tr></thead>
      <tbody id="rows">${state.rows.map((r, i) =>
        `<tr><td>${i + 1}</td><td contenteditable data-r="${i}" data-c="0">${r[0] || ""}</td><td contenteditable data-r="${i}" data-c="1">${r[1] || ""}</td><td contenteditable data-r="${i}" data-c="2">${r[2] || ""}</td><td><button class="btn tiny del" data-i="${i}">✕</button></td></tr>`).join("")}
      </tbody></table>
      <button class="btn small" id="add-row">+ 행 추가</button>
      <label class="field"><span>관찰 / 결과 / 결론</span><textarea id="conclusion" rows="3">${state.conclusion}</textarea></label>
    </div>${stepNav()}`;
  body.querySelector("#add-row").addEventListener("click", () => {
    if (locked) return;
    state.rows.push(["", "", ""]); renderDetail();
  });
  body.querySelectorAll(".del").forEach(b => b.addEventListener("click", () => {
    if (locked) return;
    state.rows.splice(parseInt(b.dataset.i, 10), 1); renderDetail();
  }));
  body.querySelectorAll("[contenteditable]").forEach(td => td.addEventListener("input", () => {
    state.rows[parseInt(td.dataset.r, 10)][parseInt(td.dataset.c, 10)] = td.textContent;
  }));
  const c = body.querySelector("#conclusion");
  if (c) c.addEventListener("input", () => { state.conclusion = c.value; });
}

/* --- [5] 실험 후 처리 --- */
function renderStepAfter(body) {
  const e = state.current;
  const hasC = e.r.includes("C");
  body.innerHTML = `<div class="panel">
    <h3>실험 후 처리 — 폐수·폐기물과 정리</h3>
    ${hasC ? `<div class="guide-card g-C"><h4>C · 화학약품 폐기물</h4><ul class="mini">
      <li>폐시약·폐수는 종류별(산/염기/유기용제) <b>분별 수집</b> — 혼합 금지</li>
      <li>보관 용기 밀봉 + 경고표지, 격리·잠금 장소 보관</li>
      <li>폐수·폐기물 관리대장에 기록 (월 1회 기록·보존)</li>
      <li>교육청 신고 후 전문업체 위탁 처리 (학교 자체 처리 금지)</li></ul>
      <div class="g-manual">📖 도교육청 「과학실험 폐수·폐기물 처리 지침」(매년 공문)</div></div>` : ""}
    <div class="guide-card g-L"><h4>기본 정리</h4><ul class="mini">
      <li>사용한 기구 세척·제자리 보관</li>
      <li>실험대 소독·정리, 전원·가스 잠금 확인</li>
      <li>보고서 제출 — 탐구 계획 → 데이터 → 해석 → 결론</li></ul></div>
    <h3>보고서 요약 (자동 생성)</h3>
    <div class="panel soft report" id="report"></div>
  </div>${stepNav()}`;
  body.querySelector("#report").innerHTML = `
    <b>${state.current.n}</b> [${state.current.c}]<br>
    탐구 문제·가설: ${state.planQ ? esc(state.planQ) : "(미작성)"} · 변인: ${state.planV ? esc(state.planV) : "(미작성)"}<br>
    측정 시도 ${state.rows.length}회 · 마지막 기록: ${state.rows.length ? esc(state.rows[state.rows.length - 1].filter(Boolean).join(" / ")) || "(기록 없음)" : "(기록 없음)"}<br>
    결론: ${state.conclusion ? esc(state.conclusion) : "(미작성)"}<br>
    안전: 체크리스트 ${Object.values(state.checks).filter(Boolean).length}항목 완료 · 퀴즈 ${state.quizPassed ? "통과" : "미통과"}<br>
    <i class="hint">※ 실물 보고서는 학교 양식을 따르되, 위 내용을 초안으로 활용할 수 있습니다.</i>`;
}

/* ---------------- 확장 실험실 (교육과정 밖 자체 개발 앱) ---------------- */
const EXT_APPS = [
  { app: "yut-lab", icon: "🎲", name: "윷놀이 확률 실험실", desc: "뒷면 확률 2/3 윷 — 모1/81·도8/81·개24/81·걸32/81·윷16/81, 이항분포 B(4,2/3), 대수의 법칙 수렴 그래프" },
  { app: "coin-lab", icon: "🪙", name: "동전 확률 실험실", desc: "이항분포 B(N,½) — 표본평균·분산, 확률 수렴, 통계적 추정" },
  { app: "entropy-lab", icon: "🔀", name: "엔트로피 실험실", desc: "볼츠만 S = k_B·ln W — 좌우 배열 수 계산, 온도 슬라이더·맥스웰 도깨비, ΔS = 2N·k_B·ln2" },
  { app: "heatengine-lab", icon: "🔥", name: "열기관 실험실", desc: "열역학 제2법칙 — 카르노·오토·디젤·브레이턴·랭킨 P-V 사이클, 산키 에너지 흐름, 열기관/비열기관(연료전지·모터) 분리 비교" },
  { app: "secondlaw-lab", icon: "⚖️", name: "열역학 제2법칙 실험실", desc: "엔트로피로 판정하는 가능·불가능 — 자연 열흐름/역방향/100% 일 변환/열기관 4시나리오 ΔS 분석, 냉장고 최소 일" },
  { app: "thevenin-lab", icon: "🔄", name: "테브냉·노턴 실험실", desc: "등가회로 변환 — V_th+R_th ↔ I_N+R_N, 부하 곡선, 최대 전력 전달 R_L = R_th (효율 50%)" },
  { app: "kirchhoff-lab", icon: "🔀", name: "키르히호프 실험실", desc: "2루프 회로 KCL·KVL 연립방정식 — 밀만 정리, 가우스 소거, 전력 균형 검증" },
  { app: "deltawye-lab", icon: "🔺", name: "델타-와이 실험실", desc: "Δ↔Y 등가 변환 — 두 단자 저항 동일 확인, 왕복 변환 검증, 대칭 Δ(R)↔Y(R/3)" },
  { app: "neuron-lab", icon: "🧠", name: "신경 회로 실험실", desc: "호지킨-헉슬리 모델 — 막을 회로로(KCL), 활동전위·역치·불응기, 이온 채널 게이트 m·h·n" },
  { app: "quantum-lab", icon: "⚛️", name: "양자 클라우드 플랫폼", desc: "QUAFU-K — 양자 회로 편집·상태벡터 시뮬레이터, D-Wave(어닐링)·IonQ·Rigetti 멀티 백엔드 연동과 SDK 코드 생성" },
  { app: "humanoid-lab", icon: "🤖", name: "휴머노이드 평형 복구 RL", desc: "MiniSwan RL — Unitree G1 외력 교란 복구 정책을 ES/ARS로 실시간 학습, 안정성 텔레메트리와 3D 시각화" },
  { app: "electric-field-lab", icon: "⚡", name: "전기장·파동 실험실", desc: "전하 배치·드래그, 2D 전기장·등전위선, Poisson FD(SOR), 2D 파동 방정식과 3D 포텐셜 표면" },
  { app: "robotarm-lab", icon: "🦾", name: "로봇팔 스튜디오", desc: "MiniSwan Studio — 4축 직교좌표 IK·엔코더 비교, Gemini 텍스트/영상 제어, 율동·모방학습·RL 복구" },
];

function renderExt() {
  const box = $("#ext-list");
  if (!box) return;
  box.innerHTML = EXT_APPS.map(x => `
    <div class="card" style="cursor:pointer" onclick="window.open('../${x.app}/index.html','_blank','noopener')">
      <div class="card-top"><span class="lvl">확장</span><span class="badge app">🧲 자체 개발</span></div>
      <div class="card-name">${x.icon} ${x.name}</div>
      <div class="card-meta">${x.desc}</div>
      <div class="card-foot"><button class="btn small open" onclick="event.stopPropagation();window.open('../${x.app}/index.html','_blank','noopener')">실험실 열기 →</button></div>
    </div>`).join("");
}

/* ---------------- 초기화 ---------------- */
function init() {
  renderFilters();
  ["level", "sub", "area", "risk"].forEach(k =>
    $("#f-" + k).addEventListener("change", ev => { state.filter[k] = ev.target.value; renderList(); }));
  $("#f-q").addEventListener("input", ev => { state.filter.q = ev.target.value.trim(); renderList(); });
  renderStats();
  renderList();
  renderExt();
}

document.addEventListener("DOMContentLoaded", init);
