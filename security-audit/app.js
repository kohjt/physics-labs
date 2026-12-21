/* RepoGuard — read-only GitHub repository security review.
 * No repository code is executed. Tokens stay in memory and are sent only to api.github.com.
 */
(function () {
  'use strict';

  const API = 'https://api.github.com';
  const RAW = 'https://raw.githubusercontent.com';
  const MAX_FILES = 40;
  const MAX_BYTES = 2_500_000;
  const MAX_FILE_BYTES = 200_000;
  const SEV_ORDER = { critical: 0, high: 1, medium: 2, low: 3, info: 4 };
  const SEV_LABEL = { critical: '치명', high: '높음', medium: '중간', low: '낮음', info: '정보' };
  const CAT_LABEL = { secret: '비밀', xss: 'XSS', web: '웹', storage: '저장', backend: '백엔드', ci: 'CI/CD', supply: '공급망', repo: '저장소' };
  const $ = (sel) => document.querySelector(sel);

  const state = {
    scanning: false,
    abort: null,
    token: '',
    repo: null,
    meta: null,
    branch: '',
    treeSha: '',
    truncated: false,
    paths: [],
    files: [],
    findings: [],
    selectedTotal: 0,
    treeTotal: 0,
    rate: null,
    filter: { sev: 'all', cat: 'all', q: '' }
  };

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };

  function parseRepo(input) {
    let s = String(input || '').trim().replace(/\/+$/, '').replace(/\.git$/i, '');
    s = s.replace(/^https?:\/\/(?:www\.)?github\.com\//i, '');
    const m = s.match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/);
    if (!m || m[1] === '.' || m[1] === '..' || m[2] === '.' || m[2] === '..') {
      throw new Error('저장소를 owner/repo 또는 https://github.com/owner/repo 형식으로 입력하세요.');
    }
    return { owner: m[1], repo: m[2] };
  }

  function encodePath(path) {
    return String(path).split('/').map(encodeURIComponent).join('/');
  }

  async function gh(path, token, accept) {
    const url = path.startsWith('http') ? path : API + path;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 25000);
    const onUserAbort = () => ctrl.abort();
    if (state.abort) state.abort.signal.addEventListener('abort', onUserAbort, { once: true });
    const headers = { Accept: accept || 'application/vnd.github+json' };
    if (!path.startsWith('http')) headers['X-GitHub-Api-Version'] = '2022-11-28';
    if (token) headers.Authorization = 'Bearer ' + token;
    try {
      const res = await fetch(url, { headers, signal: ctrl.signal, credentials: 'omit', cache: 'no-store' });
      const rate = {
        remaining: res.headers.get('x-ratelimit-remaining'),
        limit: res.headers.get('x-ratelimit-limit'),
        reset: res.headers.get('x-ratelimit-reset')
      };
      if (!res.ok) {
        let detail = '';
        try { const j = await res.json(); detail = j && j.message ? j.message : ''; } catch (e) {}
        if (res.status === 401) throw new Error('GitHub 인증에 실패했습니다. 토큰 권한·만료를 확인하세요.');
        if (res.status === 403 && detail && /rate limit/i.test(detail)) throw new Error('GitHub API 레이트리밋에 도달했습니다. 잠시 후 또는 토큰으로 다시 시도하세요.');
        if (res.status === 404) throw new Error('저장소·브랜치·파일을 찾을 수 없습니다. 비공개 저장소는 토큰이 필요합니다.');
        throw new Error('GitHub API ' + res.status + (detail ? ': ' + detail : ''));
      }
      return { res, rate };
    } catch (e) {
      if (e && e.name === 'AbortError') {
        if (state.abort && state.abort.signal.aborted) throw new Error('사용자가 점검을 중단했습니다.');
        throw new Error('GitHub 응답 시간이 초과되었습니다.');
      }
      throw e;
    } finally {
      clearTimeout(timer);
      if (state.abort) state.abort.signal.removeEventListener('abort', onUserAbort);
    }
  }

  async function getJSON(path, token) {
    const { res, rate } = await gh(path, token);
    state.rate = rate;
    return res.json();
  }

  async function getTree(owner, repo, branch, token) {
    try {
      const tree = await getJSON('/repos/' + owner + '/' + repo + '/git/trees/' + encodeURIComponent(branch) + '?recursive=1', token);
      return tree;
    } catch (e) {
      if (!String(branch).includes('/')) throw e;
      const ref = await getJSON('/repos/' + owner + '/' + repo + '/git/ref/heads/' + branch.split('/').map(encodeURIComponent).join('/'), token);
      const sha = ref && ref.object && ref.object.sha;
      if (!sha) throw e;
      return getJSON('/repos/' + owner + '/' + repo + '/git/trees/' + sha + '?recursive=1', token);
    }
  }

  function selectFiles(entries) {
    const excluded = /(^|\/)(node_modules|vendor|dist|build|coverage|\.git|\.next|out|target|\.cache|__pycache__)\//i;
    const binary = /\.(png|jpe?g|gif|webp|ico|pdf|zip|gz|tgz|bz2|xz|woff2?|ttf|otf|eot|mp[34]|wav|ogg|webm|mov|avi|wasm|jar|exe|dll|so|dylib|class|pyc|lockb)$/i;
    const code = /\.(html?|js|mjs|cjs|ts|tsx|jsx|vue|svelte|py|go|rb|php|java|cs|sh|ps1|bat|ya?ml|json|toml|xml|sql|md|txt|env|ini|conf|cfg|properties|gradle|dockerfile)$/i;
    const special = /(^|\/)(dockerfile|docker-compose[^/]*|package\.json|package-lock\.json|yarn\.lock|pnpm-lock\.yaml|cargo\.lock|go\.sum|security\.md|vercel\.json|netlify\.toml|_headers|render\.yaml|\.env(?:\.[^/]+)?)$/i;

    const candidates = entries.filter(e => e && e.type === 'blob' && Number(e.size) <= MAX_FILE_BYTES
      && !excluded.test(e.path) && !binary.test(e.path) && (code.test(e.path) || special.test(e.path)));

    const scored = candidates.map(e => {
      let score = 0;
      const p = e.path;
      if (/security\.md$/i.test(p)) score += 220;
      if (/^\.github\/workflows\//i.test(p)) score += 180;
      if (special.test(p)) score += 150;
      if (code.test(p)) score += 80;
      if (/(auth|login|admin|api|server|bridge|config|secret|token|security|session|oauth|cors)/i.test(p)) score += 60;
      if (/(^|\/)(test|tests|spec|fixture|example|sample)/i.test(p)) score -= 30;
      score -= Math.min(40, Math.floor(Number(e.size) / 10000));
      return { entry: e, score };
    }).sort((a, b) => b.score - a.score || (a.entry.size - b.entry.size));

    const selected = [];
    let bytes = 0;
    for (const item of scored) {
      if (selected.length >= MAX_FILES) break;
      if (bytes + Number(item.entry.size) > MAX_BYTES) continue;
      selected.push(item.entry);
      bytes += Number(item.entry.size);
    }
    return { selected, candidates: candidates.length, bytes };
  }

  function decodeBase64Utf8(b64) {
    const bin = atob(String(b64).replace(/\s+/g, ''));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  async function fetchContent(owner, repo, branch, path, token, isPrivate) {
    if (isPrivate || String(branch).includes('/')) {
      const url = '/repos/' + owner + '/' + repo + '/contents/' + encodePath(path) + '?ref=' + encodeURIComponent(branch);
      const { res } = await gh(url, token, 'application/vnd.github.raw');
      return res.text();
    }
    const url = RAW + '/' + owner + '/' + repo + '/' + encodeURIComponent(branch) + '/' + encodePath(path);
    const { res } = await gh(url, '', 'text/plain');
    return res.text();
  }

  async function mapLimit(items, limit, fn) {
    let idx = 0;
    const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (true) {
        const i = idx++;
        if (i >= items.length) return;
        await fn(items[i], i);
      }
    });
    await Promise.all(workers);
  }

  function progress(pct, text, count) {
    $('#status').hidden = false;
    $('#progress-bar').style.width = Math.max(0, Math.min(100, pct)) + '%';
    $('#status-text').textContent = text;
    $('#status-count').textContent = count || '';
  }

  function showError(msg) {
    const box = $('#error');
    box.textContent = msg;
    box.hidden = false;
    $('#status').hidden = true;
  }

  function setBusy(busy) {
    state.scanning = busy;
    $('#scan-btn').disabled = busy;
    $('#scan-btn').textContent = busy ? '점검 중…' : '점검 시작';
    $('#cancel-btn').hidden = !busy;
  }

  async function scan(event) {
    if (event) event.preventDefault();
    if (state.scanning) return;
    let parsed;
    try { parsed = parseRepo($('#repo-input').value); }
    catch (e) { showError(e.message); return; }

    const token = $('#token-input').value.trim();
    const branchInput = $('#branch-input').value.trim();
    state.token = token;
    state.abort = new AbortController();
    state.repo = parsed;
    state.findings = [];
    state.files = [];
    state.paths = [];
    state.meta = null;
    state.rate = null;
    $('#error').hidden = true;
    $('#summary').hidden = true;
    $('#results').hidden = true;
    setBusy(true);
    progress(2, '저장소 정보 확인 중…');

    try {
      const meta = await getJSON('/repos/' + parsed.owner + '/' + parsed.repo, token);
      if (meta.private && !token) throw new Error('비공개 저장소입니다. 고급 설정에 읽기 권한 토큰을 입력하세요.');
      const branch = branchInput || meta.default_branch || 'main';
      state.meta = meta;
      state.branch = branch;
      progress(8, '파일 트리 불러오는 중…', branch);

      const tree = await getTree(parsed.owner, parsed.repo, branch, token);
      const entries = Array.isArray(tree.tree) ? tree.tree : [];
      state.treeSha = tree.sha || '';
      state.truncated = !!tree.truncated;
      state.treeTotal = entries.length;
      state.paths = entries.filter(e => e.type === 'blob').map(e => e.path);

      const picked = selectFiles(entries);
      state.selectedTotal = picked.selected.length;
      if (!picked.selected.length) throw new Error('점검할 소스·설정 파일을 찾지 못했습니다.');

      let done = 0;
      let failed = 0;
      const skip = [];
      await mapLimit(picked.selected, 4, async (entry) => {
        if (state.abort.signal.aborted) return;
        try {
          const content = await fetchContent(parsed.owner, parsed.repo, branch, entry.path, token, !!meta.private);
          if (content && content.indexOf('\u0000') === -1) {
            state.files.push({ path: entry.path, size: Number(entry.size), content });
          } else {
            failed++;
          }
        } catch (e) {
          if (e.message.includes('중단')) throw e;
          if (/인증|레이트리밋|찾을 수 없습니다/.test(e.message)) throw e;
          failed++;
          skip.push(entry.path);
        }
        done++;
        progress(15 + (done / picked.selected.length) * 65, '파일 분석 중…', done + '/' + picked.selected.length);
      });

      progress(84, '규칙 적용 중…');
      const findings = [];
      for (const file of state.files) {
        try { findings.push(...window.RepoGuardRules.scanFile(file, meta)); }
        catch (e) { /* keep scanning; one malformed file must not stop the report */ }
      }
      findings.push(...window.RepoGuardRules.repoChecks(state.paths, meta, state.files));
      state.findings = dedupe(findings).sort(compareFinding);
      progress(100, '점검 완료', state.files.length + '개 파일');

      renderSummary(failed, skip);
      renderFindings();
      renderChecklist(failed, skip);
      renderReport();
      $('#summary').hidden = false;
      $('#results').hidden = false;
      $('#status').hidden = true;
      window.setTimeout(() => { $('#summary').scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 80);
    } catch (e) {
      if (state.abort && state.abort.signal.aborted) showError('점검이 중단되었습니다.');
      else showError(e.message || '점검 중 오류가 발생했습니다.');
    } finally {
      setBusy(false);
    }
  }

  function dedupe(findings) {
    const seen = new Set();
    const out = [];
    for (const f of findings) {
      const key = [f.ruleId, f.file, f.line, f.evidence].join('|');
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(f);
    }
    return out;
  }

  function compareFinding(a, b) {
    return (SEV_ORDER[a.severity] - SEV_ORDER[b.severity])
      || String(a.file).localeCompare(String(b.file))
      || (a.line - b.line)
      || String(a.ruleId).localeCompare(String(b.ruleId));
  }

  function computeScore(findings) {
    const weight = window.RepoGuardRules.SEVERITY_WEIGHT;
    const seen = {};
    let penalty = 0;
    for (const f of findings) {
      seen[f.ruleId] = (seen[f.ruleId] || 0) + 1;
      if (seen[f.ruleId] <= 3) penalty += (weight[f.severity] || 0);
    }
    return Math.max(0, 100 - Math.round(penalty));
  }

  function gradeOf(score) {
    if (score >= 90) return 'A';
    if (score >= 80) return 'B';
    if (score >= 70) return 'C';
    if (score >= 60) return 'D';
    return 'F';
  }

  function counts() {
    const c = { critical: 0, high: 0, medium: 0, low: 0, info: 0 };
    for (const f of state.findings) if (c[f.severity] !== undefined) c[f.severity]++;
    return c;
  }

  function renderSummary(failed, skip) {
    const c = counts();
    const score = computeScore(state.findings);
    $('#score-value').textContent = String(score);
    $('#score-grade').textContent = '등급 ' + gradeOf(score);
    $('#score-ring').style.setProperty('--score', String(score));
    ['critical', 'high', 'medium', 'low', 'info'].forEach(s => { $('#count-' + s).textContent = String(c[s]); });

    const metaBox = $('#repo-meta');
    metaBox.replaceChildren();
    const repoLink = el('a', '', state.repo.owner + '/' + state.repo.repo);
    repoLink.href = 'https://github.com/' + state.repo.owner + '/' + state.repo.repo;
    repoLink.target = '_blank';
    repoLink.rel = 'noopener noreferrer';
    const bits = [
      ['저장소', repoLink],
      ['브랜치', el('b', '', state.branch)],
      ['커밋 트리', el('b', '', state.treeSha ? state.treeSha.slice(0, 10) : '—')],
      ['파일', el('b', '', state.files.length + ' / ' + state.selectedTotal + ' (트리 ' + state.treeTotal + ')')],
      ['모드', el('b', '', state.meta.private ? '비공개 (토큰)' : '공개')]
    ];
    if (state.rate && state.rate.remaining !== null) bits.push(['API 잔여', el('b', '', String(state.rate.remaining))]);
    if (state.truncated) bits.push(['트리', el('b', '', '일부만 수신(truncated)')]);
    if (failed) bits.push(['읽기 실패', el('b', '', String(failed))]);
    for (const [label, value] of bits) {
      const wrap = el('span', '');
      wrap.append(el('span', '', label + ' '), value);
      metaBox.append(wrap);
    }
    if (skip && skip.length) {
      const note = el('span', '', '일부 파일 읽기 실패: ' + skip.slice(0, 3).join(', ') + (skip.length > 3 ? ' 외' : ''));
      metaBox.append(note);
    }
  }

  function categoryOptions() {
    const sel = $('#category-filter');
    const current = sel.value;
    const cats = [...new Set(state.findings.map(f => f.category))].sort();
    sel.replaceChildren(new Option('모든 범주', 'all'));
    for (const c of cats) sel.append(new Option(CAT_LABEL[c] || c, c));
    sel.value = cats.includes(current) ? current : 'all';
  }

  function renderFindings() {
    categoryOptions();
    const list = $('#finding-list');
    list.replaceChildren();
    const q = state.filter.q.toLowerCase();
    const filtered = state.findings.filter(f => {
      if (state.filter.sev !== 'all' && f.severity !== state.filter.sev) return false;
      if (state.filter.cat !== 'all' && f.category !== state.filter.cat) return false;
      if (q && !(f.file + ' ' + f.title + ' ' + f.ruleId + ' ' + f.evidence).toLowerCase().includes(q)) return false;
      return true;
    });

    if (!filtered.length) {
      list.append(el('div', 'empty', '선택한 조건에 해당하는 발견 항목이 없습니다.'));
    } else {
      const frag = document.createDocumentFragment();
      for (const f of filtered.slice(0, 250)) frag.append(findingNode(f));
      list.append(frag);
    }
    $('#finding-note').textContent = filtered.length > 250
      ? '총 ' + filtered.length + '건 중 250건 표시 — 검색·필터로 좁히세요.'
      : '총 ' + filtered.length + '건';
  }

  function findingNode(f) {
    const item = el('article', 'finding sev-' + f.severity);
    const head = el('div', 'finding-head');
    head.append(el('span', 'sev sev-' + f.severity, SEV_LABEL[f.severity] || f.severity));
    head.append(el('h3', '', f.title));
    head.append(el('span', 'cat', CAT_LABEL[f.category] || f.category));
    if (f.confidence && f.confidence !== 'high') head.append(el('span', 'conf', '신뢰도 ' + f.confidence));
    item.append(head);
    item.append(el('div', 'loc', f.file + (f.line ? ':' + f.line : '')));
    if (f.evidence) item.append(el('pre', 'evidence', f.evidence));
    const details = el('details');
    details.append(el('summary', '', '수정 방법'));
    details.append(el('p', '', f.remediation));
    item.append(details);
    return item;
  }

  function hasRule(id) { return state.findings.some(f => f.ruleId === id); }
  function severityHas(sev) { return state.findings.some(f => f.severity === sev); }
  function hasPath(name) { return state.paths.some(p => p.toLowerCase() === name || p.toLowerCase().endsWith('/' + name)); }

  function checklistItems() {
    const items = [];
    const add = (status, title, detail) => items.push({ status, title, detail });

    const secret = state.findings.filter(f => f.category === 'secret');
    add(secret.some(f => f.severity === 'critical' || f.severity === 'high') ? 'fail' : secret.length ? 'warn' : 'pass',
      '비밀키 노출 없음', secret.length ? '비밀 의심 항목 ' + secret.length + '건 — 즉시 회전/제거 검토' : '알려진 토큰 패턴이 발견되지 않았습니다.');

    const cspBad = hasRule('web-csp-missing') || hasRule('web-csp-unsafe-eval') || hasRule('web-csp-wildcard');
    add(cspBad ? 'fail' : hasRule('web-csp-unsafe-inline') ? 'warn' : 'pass',
      'CSP 적용', cspBad ? 'CSP 누락·unsafe-eval·와일드카드 발견' : hasRule('web-csp-unsafe-inline') ? 'unsafe-inline 사용 — nonce/hash 권장' : '제한적인 CSP가 확인되었습니다.');

    const xssHigh = state.findings.some(f => f.category === 'xss' && f.severity === 'high');
    const xssAny = state.findings.some(f => f.category === 'xss' && f.severity !== 'info');
    add(xssHigh ? 'fail' : xssAny ? 'warn' : 'pass',
      'XSS sink', xssHigh ? '고위험 sink 발견' : xssAny ? '검토가 필요한 sink 발견' : 'eval/innerHTML 등 고위험 sink가 뚜렷하지 않습니다.');

    add(hasRule('web-external-script') ? 'fail' : 'pass', '외부 스크립트 무결성',
      hasRule('web-external-script') ? 'SRI 없는 외부 스크립트가 있습니다.' : '외부 스크립트/SRI 문제가 발견되지 않았습니다.');

    add(hasPath('security.md') ? 'pass' : 'fail', 'SECURITY.md', hasPath('security.md') ? '보안 정책 문서가 있습니다.' : '비공개 신고 채널을 담은 SECURITY.md를 추가하세요.');

    const hasPkg = hasPath('package.json');
    const hasLock = hasPath('package-lock.json') || hasPath('yarn.lock') || hasPath('pnpm-lock.yaml');
    add(!hasPkg ? 'na' : hasLock ? 'pass' : 'fail', '의존성 락파일', !hasPkg ? 'package.json 없음' : hasLock ? '락파일이 있습니다.' : 'package.json만 있고 락파일이 없습니다.');

    const ciBad = hasRule('ci-pr-target') || hasRule('ci-write-all') || hasRule('ci-secret-echo');
    const ciWarn = hasRule('ci-unpinned-action') || hasRule('ci-curl-pipe');
    add(ciBad ? 'fail' : ciWarn ? 'warn' : 'pass', 'CI/CD 최소권한', ciBad ? '권한/시크릿 위험 워크플로 발견' : ciWarn ? '고정되지 않은 action·다운로드 실행 검토' : '치명적 워크플로 패턴이 발견되지 않았습니다.');

    add(hasRule('repo-env') ? 'fail' : 'pass', '.env 미커밋', hasRule('repo-env') ? '.env 파일이 저장소에 있습니다.' : '.env 파일이 발견되지 않았습니다.');

    const hosts = outboundHosts();
    add('manual', '외부 송신지', hosts.length ? hosts.slice(0, 12).join(', ') + (hosts.length > 12 ? ' 외' : '') : '스캔한 파일에서 외부 URL을 찾지 못했습니다.');

    const deps = packageDeps();
    add('manual', '의존성 n-day', deps.length ? deps.slice(0, 10).join(', ') + (deps.length > 10 ? ' 외' : '') + ' — 버전·CVE 수동 확인' : 'package.json 의존성 정보 없음');

    add(hasPath('_headers') || hasPath('netlify.toml') || hasPath('vercel.json') ? 'manual' : 'warn', '배포 보안 헤더',
      '저장소만으로 실제 HTTP 헤더를 알 수 없습니다. 호스팅/프록시에서 CSP·X-Frame-Options를 확인하세요.');

    return items;
  }

  function outboundHosts() {
    const set = new Set();
    const skip = /github\.com|githubusercontent\.com|w3\.org|schema\.org|example\.com/i;
    for (const f of state.files) {
      const re = /https?:\/\/([a-z0-9.-]+)/gi;
      let m;
      while ((m = re.exec(f.content))) {
        if (!skip.test(m[1])) set.add(m[1]);
      }
    }
    return [...set].sort();
  }

  function packageDeps() {
    const pkg = state.files.find(f => /(^|\/)package\.json$/i.test(f.path));
    if (!pkg) return [];
    try {
      const j = JSON.parse(pkg.content);
      const deps = Object.assign({}, j.dependencies || {}, j.devDependencies || {});
      return Object.keys(deps).slice(0, 30).map(k => k + '@' + deps[k]);
    } catch (e) { return []; }
  }

  function renderChecklist(failed, skip) {
    const box = $('#checklist');
    box.replaceChildren();
    for (const item of checklistItems()) {
      const row = el('div', 'check');
      row.append(el('span', 'check-status ' + item.status, item.status.toUpperCase()));
      const body = el('div');
      body.append(el('h3', '', item.title));
      body.append(el('p', '', item.detail));
      row.append(body);
      box.append(row);
    }
  }

  function buildReport() {
    const c = counts();
    const score = computeScore(state.findings);
    const lines = [];
    lines.push('# GitHub 저장소 보안 점검 리포트');
    lines.push('');
    lines.push('- 저장소: `' + state.repo.owner + '/' + state.repo.repo + '`');
    lines.push('- 브랜치: `' + state.branch + '`');
    lines.push('- 점검 파일: ' + state.files.length + ' / ' + state.selectedTotal + ' (트리 ' + state.treeTotal + ')');
    lines.push('- 점수: **' + score + ' / 100 (' + gradeOf(score) + ')**');
    lines.push('- 발견: 치명 ' + c.critical + ' · 높음 ' + c.high + ' · 중간 ' + c.medium + ' · 낮음 ' + c.low + ' · 정보 ' + c.info);
    lines.push('- 방식: 정적 휴리스틱, 코드 실행·공격 없음');
    lines.push('');
    lines.push('## 발견 항목');
    if (!state.findings.length) lines.push('발견된 항목이 없습니다.');
    for (const f of state.findings) {
      lines.push('### [' + (SEV_LABEL[f.severity] || f.severity) + '] ' + f.title);
      lines.push('- 위치: `' + f.file + (f.line ? ':' + f.line : '') + '`');
      lines.push('- 규칙: `' + f.ruleId + '` · 범주: ' + (CAT_LABEL[f.category] || f.category) + ' · 신뢰도: ' + f.confidence);
      if (f.evidence) lines.push('- 증거: `' + String(f.evidence).replace(/\n/g, ' ').slice(0, 180) + '`');
      lines.push('- 수정: ' + f.remediation);
      lines.push('');
    }
    lines.push('## 체크리스트');
    for (const item of checklistItems()) lines.push('- [' + item.status.toUpperCase() + '] ' + item.title + ' — ' + item.detail);
    lines.push('');
    lines.push('## 한계');
    lines.push('- 정적 패턴 분석이며 실제 취약점 악용/코드 실행이 아닙니다.');
    lines.push('- Git 기록·삭제 파일·브랜치 보호·Secret Scanning·실제 HTTP 헤더는 확인하지 않습니다.');
    lines.push('- 의존성 CVE는 자동 조회하지 않습니다. 버전은 수동 확인이 필요합니다.');
    lines.push('- 결과는 참고용이며, 조치 전 코드와 배포 설정을 함께 검토하세요.');
    return lines.join('\n');
  }

  function renderReport() {
    $('#report-text').textContent = buildReport();
  }

  async function copyReport() {
    const text = $('#report-text').textContent;
    try {
      await navigator.clipboard.writeText(text);
      $('#copy-report').textContent = '복사됨';
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.append(ta);
      ta.select();
      try { document.execCommand('copy'); $('#copy-report').textContent = '복사됨'; }
      catch (err) { $('#copy-report').textContent = '복사 실패'; }
      ta.remove();
    }
    window.setTimeout(() => { $('#copy-report').textContent = 'Markdown 복사'; }, 1400);
  }

  function downloadReport() {
    const blob = new Blob([$('#report-text').textContent], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = state.repo.owner + '-' + state.repo.repo + '-security-report.md';
    document.body.append(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function setTab(name) {
    document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === name));
    document.querySelectorAll('.panel').forEach(p => p.classList.toggle('active', p.id === 'panel-' + name));
  }

  function bind() {
    $('#scan-form').addEventListener('submit', scan);
    $('#cancel-btn').addEventListener('click', () => {
      if (state.abort) state.abort.abort();
    });
    document.querySelectorAll('.chip[data-repo]').forEach(b => b.addEventListener('click', () => {
      $('#repo-input').value = b.dataset.repo;
      $('#repo-input').focus();
    }));
    document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => setTab(t.dataset.tab)));
    document.querySelectorAll('.filter[data-sev]').forEach(b => b.addEventListener('click', () => {
      document.querySelectorAll('.filter[data-sev]').forEach(x => x.classList.toggle('active', x === b));
      state.filter.sev = b.dataset.sev;
      renderFindings();
    }));
    $('#category-filter').addEventListener('change', (e) => { state.filter.cat = e.target.value; renderFindings(); });
    $('#search-input').addEventListener('input', (e) => { state.filter.q = e.target.value.trim(); renderFindings(); });
    $('#copy-report').addEventListener('click', copyReport);
    $('#download-report').addEventListener('click', downloadReport);
  }

  bind();
})();
