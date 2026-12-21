/* RepoGuard rules — static, read-only GitHub repository checks.
 * Derived from the ARTEX defense guide (§3 attack surface, §3.5 secrets,
 * §4 detection, §5 hardening) and common web hardening practice.
 * This file never executes repository code.
 */
(function () {
  'use strict';

  const R = {
    'secret-private-key': {
      title: 'Private key committed',
      severity: 'critical', category: 'secret',
      remediation: 'Revoke and rotate the key immediately, purge it from git history, and load it from a secret manager at runtime.'
    },
    'secret-github': {
      title: 'GitHub token exposed',
      severity: 'critical', category: 'secret',
      remediation: 'Revoke the token in GitHub Settings → Developer settings, rotate it, and use short-lived scoped credentials.'
    },
    'secret-aws': {
      title: 'AWS access key exposed',
      severity: 'critical', category: 'secret',
      remediation: 'Deactivate the key in IAM, rotate credentials, and prefer OIDC/instance roles over static keys.'
    },
    'secret-google': {
      title: 'Google API key exposed',
      severity: 'high', category: 'secret',
      remediation: 'Restrict the key by HTTP referrer/API, rotate it, and keep it server-side where possible.'
    },
    'secret-openai': {
      title: 'API secret token exposed',
      severity: 'critical', category: 'secret',
      remediation: 'Revoke and rotate the token; proxy model calls through a backend that keeps the key server-side.'
    },
    'secret-slack': {
      title: 'Slack token exposed',
      severity: 'critical', category: 'secret',
      remediation: 'Revoke the token in Slack admin, rotate it, and store it only in a secret manager.'
    },
    'secret-env': {
      title: 'Committed .env secret',
      severity: 'high', category: 'secret',
      remediation: 'Remove the file from the repository and history, rotate every value, and commit a .env.example with placeholders.'
    },
    'secret-generic': {
      title: 'Possible hard-coded credential',
      severity: 'medium', category: 'secret', confidence: 'low',
      remediation: 'Confirm whether this is a real credential. Replace it with an environment variable or secret manager and rotate if real.'
    },
    'xss-eval': {
      title: 'eval() usage',
      severity: 'high', category: 'xss',
      remediation: 'Remove eval; parse data with JSON.parse or explicit logic. Treat any user-controlled input as code execution.'
    },
    'xss-function': {
      title: 'new Function() usage',
      severity: 'medium', category: 'xss',
      remediation: 'Avoid dynamic code generation. Use a fixed dispatch table and validated data.'
    },
    'xss-docwrite': {
      title: 'document.write() usage',
      severity: 'medium', category: 'xss',
      remediation: 'Build DOM nodes with textContent/createElement instead of writing HTML strings.'
    },
    'xss-innerhtml': {
      title: 'innerHTML sink with untrusted-looking input',
      severity: 'high', category: 'xss', confidence: 'medium',
      remediation: 'Use textContent/createElement, or sanitize with a tested HTML sanitizer. Escape attribute values separately.'
    },
    'xss-innerhtml-info': {
      title: 'innerHTML used (review for untrusted data)',
      severity: 'info', category: 'xss', confidence: 'low',
      remediation: 'Confirm the inserted values are trusted/static. Prefer textContent for user-controlled strings.'
    },
    'xss-adjacent': {
      title: 'insertAdjacentHTML() usage',
      severity: 'medium', category: 'xss',
      remediation: 'Prefer createElement/textContent, especially when the HTML includes values from input, storage, or URL.'
    },
    'xss-react-html': {
      title: 'dangerouslySetInnerHTML / v-html usage',
      severity: 'high', category: 'xss',
      remediation: 'Sanitize with a maintained sanitizer or avoid raw HTML. Do not pass user input directly.'
    },
    'xss-srcdoc': {
      title: 'iframe srcdoc HTML injection surface',
      severity: 'medium', category: 'xss',
      remediation: 'Avoid srcdoc with dynamic data. Use a sandboxed iframe from a separate origin and validate content.'
    },
    'xss-js-url': {
      title: 'javascript: URL',
      severity: 'medium', category: 'xss',
      remediation: 'Use normal hrefs and event listeners; never place javascript: URLs in templates or data.'
    },
    'web-csp-missing': {
      title: 'No Content-Security-Policy meta',
      severity: 'medium', category: 'web',
      remediation: 'Add a restrictive CSP (or set it as an HTTP header at the host/proxy). Keep connect-src and script-src minimal.'
    },
    'web-csp-unsafe-eval': {
      title: 'CSP allows unsafe-eval',
      severity: 'high', category: 'web',
      remediation: 'Remove unsafe-eval and refactor code that relies on eval/new Function.'
    },
    'web-csp-unsafe-inline': {
      title: 'CSP allows unsafe-inline scripts',
      severity: 'medium', category: 'web',
      remediation: 'Move inline scripts/handlers to files and use nonces or hashes. unsafe-inline weakens XSS protection.'
    },
    'web-csp-wildcard': {
      title: 'CSP uses wildcard source',
      severity: 'high', category: 'web',
      remediation: 'Replace * with explicit trusted origins. Wildcards let injected markup load attacker-controlled resources.'
    },
    'web-external-script': {
      title: 'External script without integrity',
      severity: 'medium', category: 'web',
      remediation: 'Self-host the asset or add a correct SRI integrity hash and crossorigin attribute.'
    },
    'web-mixed-content': {
      title: 'HTTP resource on an HTTPS page',
      severity: 'medium', category: 'web',
      remediation: 'Use HTTPS URLs. Mixed active content is blocked or weakens transport security.'
    },
    'web-target-blank': {
      title: '_blank link without noopener',
      severity: 'low', category: 'web',
      remediation: 'Add rel="noopener noreferrer" to target="_blank" links.'
    },
    'web-iframe-sandbox': {
      title: 'iframe without sandbox',
      severity: 'low', category: 'web',
      remediation: 'Add a restrictive sandbox attribute and avoid embedding untrusted pages.'
    },
    'storage-token': {
      title: 'Token/key written to web storage',
      severity: 'medium', category: 'storage',
      remediation: 'Keep long-lived secrets out of localStorage/sessionStorage. Prefer httpOnly cookies or a backend proxy.'
    },
    'storage-cookie': {
      title: 'document.cookie assignment',
      severity: 'low', category: 'storage',
      remediation: 'Set cookies server-side with Secure, HttpOnly, and SameSite. Avoid writing sensitive values from JS.'
    },
    'backend-shell': {
      title: 'Shell command execution',
      severity: 'high', category: 'backend',
      remediation: 'Avoid shell=True/os.system. Use argument arrays, an allowlist, and strict input validation.'
    },
    'backend-deserialize': {
      title: 'Unsafe deserialization',
      severity: 'medium', category: 'backend',
      remediation: 'Use safe loaders (yaml.safe_load, JSON) and never unpickle untrusted data.'
    },
    'backend-cors': {
      title: 'Permissive CORS with credentials',
      severity: 'high', category: 'backend',
      remediation: 'Do not combine Access-Control-Allow-Origin: * with credentials. Use an explicit origin allowlist.'
    },
    'backend-ws': {
      title: 'Plain ws:// WebSocket to a remote host',
      severity: 'medium', category: 'backend',
      remediation: 'Use wss:// and authenticate the connection. Plain ws exposes commands and telemetry.'
    },
    'backend-ssrf': {
      title: 'Possible SSRF (variable URL)',
      severity: 'medium', category: 'backend', confidence: 'low',
      remediation: 'Allowlist schemes and hosts, reject credentials/odd ports, disable redirects, and validate resolved addresses.'
    },
    'ci-pr-target': {
      title: 'pull_request_target with PR head checkout',
      severity: 'high', category: 'ci',
      remediation: 'Do not execute untrusted PR code with a privileged token. Use pull_request with read-only permissions or a separate workflow.'
    },
    'ci-write-all': {
      title: 'Workflow has write-all permissions',
      severity: 'medium', category: 'ci',
      remediation: 'Set least-privilege permissions (contents: read) and grant write scopes only to the job that needs them.'
    },
    'ci-unpinned-action': {
      title: 'Action pinned to a moving branch',
      severity: 'low', category: 'ci',
      remediation: 'Pin third-party actions to a full commit SHA and review updates.'
    },
    'ci-curl-pipe': {
      title: 'curl/wget piped to a shell',
      severity: 'medium', category: 'ci',
      remediation: 'Download, verify a checksum/signature, then execute a pinned artifact.'
    },
    'ci-secret-echo': {
      title: 'Secret echoed in workflow',
      severity: 'high', category: 'ci',
      remediation: 'Never print secrets. Mask values and pass them through environment variables only where required.'
    },
    'supply-postinstall': {
      title: 'npm postinstall script present',
      severity: 'info', category: 'supply',
      remediation: 'Review install scripts; they run automatically during npm install. Pin dependencies and use --ignore-scripts where possible.'
    },
    'repo-env': {
      title: '.env file committed',
      severity: 'high', category: 'repo',
      remediation: 'Delete the file from the repo/history, rotate values, and add it to .gitignore.'
    },
    'repo-security-md': {
      title: 'No SECURITY.md',
      severity: 'low', category: 'repo',
      remediation: 'Add a security policy with a private reporting channel and supported versions.'
    },
    'repo-lockfile': {
      title: 'package.json without a lockfile',
      severity: 'low', category: 'repo',
      remediation: 'Commit package-lock.json, yarn.lock, or pnpm-lock.yaml to make installs reproducible.'
    },
    'repo-license': {
      title: 'No license detected',
      severity: 'info', category: 'repo',
      remediation: 'Add a license so reuse terms are clear.'
    },
    'supply-docker-latest': {
      title: 'Dockerfile uses :latest base image',
      severity: 'low', category: 'supply',
      remediation: 'Pin the base image to a specific digest/tag so builds are reproducible and reviewed.'
    }
  };

  const SEVERITY_WEIGHT = { critical: 30, high: 15, medium: 7, low: 2, info: 0 };

  function lineStarts(text) {
    const starts = [0];
    for (let i = 0; i < text.length; i++) if (text.charCodeAt(i) === 10) starts.push(i + 1);
    return starts;
  }
  function lineOf(starts, idx) {
    let lo = 0, hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (starts[mid] <= idx) lo = mid; else hi = mid - 1;
    }
    return lo + 1;
  }
  function lineText(text, starts, n) {
    const begin = starts[n - 1] || 0;
    const end = n < starts.length ? starts[n] - 1 : text.length;
    return text.slice(begin, end).trim();
  }
  function redact(value) {
    const s = String(value);
    if (s.length <= 8) return '***';
    return s.slice(0, 4) + '…' + s.slice(-4);
  }
  function placeholderContext(line) {
    return /example|sample|your[_-]?|replace|dummy|fake|redacted|placeholder|xxxx|test[_-]?key/i.test(line);
  }

  const SECRETS = [
    ['secret-private-key', /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/g],
    ['secret-github', /\bgh[pousr]_[A-Za-z0-9]{30,}\b/g],
    ['secret-aws', /\bAKIA[0-9A-Z]{16}\b/g],
    ['secret-google', /\bAIza[0-9A-Za-z_-]{35}\b/g],
    ['secret-openai', /\bsk-[A-Za-z0-9]{32,}\b/g],
    ['secret-slack', /\bxox[baprs]-[A-Za-z0-9-]{20,}\b/g]
  ];

  function scanFile(file, meta) {
    const path = file.path || '';
    const text = file.content || '';
    if (!text || text.indexOf('\u0000') !== -1) return [];
    const lower = path.toLowerCase();
    if (/(^|\/)(node_modules|vendor|dist|build|coverage|\.git)\//.test(lower)) return [];
    if (/\.min\.(js|css)$/.test(lower)) return [];

    const starts = lineStarts(text);
    const out = [];
    const seen = new Set();
    const add = (ruleId, idx, evidence, extra) => {
      const line = lineOf(starts, Math.max(0, idx));
      const key = ruleId + ':' + line;
      if (seen.has(key)) return;
      seen.add(key);
      const rule = R[ruleId];
      if (!rule) return;
      out.push({
        ruleId, title: rule.title, severity: rule.severity, category: rule.category,
        confidence: (extra && extra.confidence) || rule.confidence || 'medium',
        remediation: rule.remediation, file: path, line,
        evidence: String(evidence || '').slice(0, 220)
      });
    };

    // Known secret formats
    for (const [ruleId, re] of SECRETS) {
      re.lastIndex = 0;
      let m, n = 0;
      while ((m = re.exec(text)) && n < 5) {
        const line = lineText(text, starts, lineOf(starts, m.index));
        if (ruleId !== 'secret-private-key' && placeholderContext(line)) continue;
        add(ruleId, m.index, ruleId === 'secret-private-key' ? '-----BEGIN … PRIVATE KEY-----' : redact(m[0]));
        n++;
      }
    }

    // Committed .env values
    if (/(^|\/)\.env(\.[^/]+)?$/.test(path) && !/\.example$/i.test(path)) {
      const lines = text.split('\n');
      let n = 0;
      for (let i = 0; i < lines.length && n < 3; i++) {
        const l = lines[i];
        if (/^\s*#/.test(l) || !/=/.test(l)) continue;
        const value = l.split('=').slice(1).join('=').trim().replace(/^["']|["']$/g, '');
        if (!value || placeholderContext(l) || /^\$\{?[A-Z_]+\}?$/.test(value)) continue;
        add('secret-env', starts[i], l.split('=')[0].trim() + '=***');
        n++;
      }
    }

    // Generic credential-looking assignments (low confidence, config/source only)
    if (/\.(js|mjs|cjs|ts|tsx|jsx|py|json|ya?ml|toml|env|sh)$/i.test(path)) {
      const re = /\b(api[_-]?key|secret|token|password|passwd|client[_-]?secret)\b\s*[:=]\s*["']([^"']{12,})["']/gi;
      let m, n = 0;
      while ((m = re.exec(text)) && n < 2) {
        const line = lineText(text, starts, lineOf(starts, m.index));
        if (placeholderContext(line) || /process\.env|os\.environ|\$\{|<[^>]+>/.test(line)) continue;
        add('secret-generic', m.index, m[1] + ' = ' + redact(m[2]), { confidence: 'low' });
        n++;
      }
    }

    const isJs = /\.(js|mjs|cjs|ts|tsx|jsx|vue|svelte|html?)$/i.test(path);
    if (isJs) {
      const lines = text.split('\n');
      let evalN = 0, fnN = 0, dwN = 0, adjN = 0, innerN = 0, riskyInner = false;
      for (let i = 0; i < lines.length; i++) {
        const l = lines[i];
        if (evalN < 3 && /\beval\s*\(/.test(l)) { add('xss-eval', starts[i], l); evalN++; }
        if (fnN < 3 && /\bnew\s+Function\s*\(/.test(l)) { add('xss-function', starts[i], l); fnN++; }
        if (dwN < 3 && /\bdocument\.write\s*\(/.test(l)) { add('xss-docwrite', starts[i], l); dwN++; }
        if (adjN < 3 && /\.insertAdjacentHTML\s*\(/.test(l)) { add('xss-adjacent', starts[i], l); adjN++; }
        if (/dangerouslySetInnerHTML|\bv-html\b/.test(l)) add('xss-react-html', starts[i], l);
        if (/\.srcdoc\s*=/.test(l)) add('xss-srcdoc', starts[i], l);
        if (/["']javascript:/i.test(l)) add('xss-js-url', starts[i], l);
        if (/\.innerHTML\s*=/.test(l)) {
          innerN++;
          const rhs = l.slice(l.indexOf('innerHTML') + 9);
          const risky = /\$\{[^}]*(?:\.value\b|location|search|hash|localStorage|sessionStorage|URLSearchParams|\.message|dataset|req\.|params|query)/i.test(rhs)
            || /(?:\+|\|\|)[^;]*(?:\.value\b|location|search|hash|localStorage|sessionStorage)/i.test(rhs)
            || /\$\{\s*(?:message|msg|userInput|inputText|query|search|hash|location)\b/i.test(rhs);
          if (risky) {
            riskyInner = true;
            add('xss-innerhtml', starts[i], l, { confidence: 'medium' });
          }
        }
      }
      if (innerN > 0 && !riskyInner) {
        add('xss-innerhtml-info', 0, 'innerHTML assignments: ' + innerN, { confidence: 'low' });
      }
    }

    if (/\.html?$/i.test(path)) {
      const cspTag = (text.match(/<meta\b[^>]*http-equiv\s*=\s*["']?content-security-policy["']?[^>]*>/i) || [])[0] || '';
      const cspMatch = cspTag.match(/content\s*=\s*"([^"]*)"/i) || cspTag.match(/content\s*=\s*'([^']*)'/i);
      const csp = cspMatch ? cspMatch[1] : '';
      if (!csp) {
        add('web-csp-missing', 0, 'CSP meta not found');
      } else {
        if (/unsafe-eval/i.test(csp)) add('web-csp-unsafe-eval', 0, csp.slice(0, 180));
        const script = (csp.match(/script-src[^;]*/i) || [''])[0];
        if (/unsafe-inline/i.test(script)) add('web-csp-unsafe-inline', 0, script.slice(0, 180));
        const connect = (csp.match(/connect-src[^;]*/i) || [''])[0];
        const dflt = (csp.match(/default-src[^;]*/i) || [''])[0];
        if (/\*/.test(script) || /\*/.test(connect) || /\*/.test(dflt)) add('web-csp-wildcard', 0, (script + ' ' + connect + ' ' + dflt).slice(0, 180));
      }

      let extN = 0;
      const scriptRe = /<script\b[^>]*\bsrc\s*=\s*["'](https?:\/\/[^"']+)["'][^>]*>/gi;
      let sm;
      while ((sm = scriptRe.exec(text)) && extN < 5) {
        if (!/\bintegrity\s*=/i.test(sm[0])) add('web-external-script', sm.index, sm[1], { confidence: 'high' });
        extN++;
      }

      const mixedRe = /\b(?:src|href)\s*=\s*["'](http:\/\/[^"']+)["']/gi;
      let mm, mixN = 0;
      while ((mm = mixedRe.exec(text)) && mixN < 5) {
        if (/www\.w3\.org/i.test(mm[1])) continue;
        add('web-mixed-content', mm.index, mm[1]);
        mixN++;
      }

      const aRe = /<a\b[^>]*target\s*=\s*["']_blank["'][^>]*>/gi;
      let am, abN = 0;
      while ((am = aRe.exec(text)) && abN < 5) {
        if (!/\brel\s*=\s*["'][^"']*(noopener|noreferrer)/i.test(am[0])) add('web-target-blank', am.index, am[0]);
        abN++;
      }

      const iframeRe = /<iframe\b[^>]*>/gi;
      let im, ifN = 0;
      while ((im = iframeRe.exec(text)) && ifN < 3) {
        if (!/\bsandbox\s*=/i.test(im[0])) add('web-iframe-sandbox', im.index, im[0]);
        ifN++;
      }
    }

    if (/\.(js|mjs|cjs|ts|tsx|jsx|html?)$/i.test(path)) {
      const lines = text.split('\n');
      let n = 0;
      for (let i = 0; i < lines.length && n < 3; i++) {
        const l = lines[i];
        if (/(?:localStorage|sessionStorage)\.setItem\s*\([^)]*(?:token|key|secret|auth|password|credential|jwt)/i.test(l)) {
          add('storage-token', starts[i], l);
          n++;
        }
      }
      if (/document\.cookie\s*=/.test(text)) add('storage-cookie', text.indexOf('document.cookie'), lineText(text, starts, lineOf(starts, text.indexOf('document.cookie'))));
    }

    if (/\.(py|js|mjs|cjs|ts|go|rb|php|java|cs|sh)$/i.test(path)) {
      const lines = text.split('\n');
      let shN = 0, ssrfN = 0;
      for (let i = 0; i < lines.length; i++) {
        const l = lines[i];
        const shellLine = /\.(?:py|go|rb|php|java|cs|sh)$/i.test(path)
          ? (/\bshell\s*=\s*True\b/.test(l) || /\bos\.system\s*\(/.test(l) || /\bsubprocess\.(?:call|run|Popen)\s*\(/.test(l))
          : (/\.(?:js|mjs|cjs|ts)$/i.test(path) && /\bchild_process\.(?:exec|execSync)\s*\(/.test(l));
        if (shN < 3 && shellLine) {
          add('backend-shell', starts[i], l);
          shN++;
        }
        if (/\bpickle\.loads\s*\(/.test(l)) add('backend-deserialize', starts[i], l);
        if (/\byaml\.load\s*\(/.test(l) && !/SafeLoader/.test(l)) add('backend-deserialize', starts[i], l);
        if (/\bAccess-Control-Allow-Origin\b/.test(l) && /\*/.test(l) && /credential/i.test(text)) add('backend-cors', starts[i], l);
        if (/\bws:\/\//.test(l) && !/localhost|127\.0\.0\.1|\[::1\]/.test(l)) add('backend-ws', starts[i], l);
        if (ssrfN < 2 && /\b(?:urlopen|requests\.(?:get|post)|axios\.(?:get|post)|fetch)\s*\(/.test(l)
          && /(?:\+|\$\{|req\.|request\.|params|query|\.value)/.test(l)
          && !/ALLOWED|allowlist|ALLOWED_HOSTS/i.test(text)) {
          add('backend-ssrf', starts[i], l, { confidence: 'low' });
          ssrfN++;
        }
      }
    }

    if (/\.github\/workflows\/.+\.ya?ml$/i.test(path)) {
      const textLower = text;
      if (/pull_request_target/.test(textLower) && /github\.event\.pull_request\.head/.test(textLower)) add('ci-pr-target', 0, 'pull_request_target + PR head checkout');
      if (/permissions\s*:\s*write-all/i.test(textLower)) add('ci-write-all', 0, 'permissions: write-all');
      let useN = 0;
      const useRe = /uses\s*:\s*[^\s@]+@(main|master)\b/g;
      let um;
      while ((um = useRe.exec(textLower)) && useN < 3) { add('ci-unpinned-action', um.index, um[0]); useN++; }
      if (/(?:curl|wget)[^\n|]*\|\s*(?:ba)?sh\b/i.test(textLower)) add('ci-curl-pipe', 0, 'download piped to shell');
      if (/echo[^\n]*\$\{\{\s*secrets\./i.test(textLower)) add('ci-secret-echo', 0, 'secret echoed');
    }

    if (/package\.json$/i.test(path) && /"postinstall"\s*:/.test(text)) {
      add('supply-postinstall', text.indexOf('postinstall'), '"postinstall" script present');
    }
    if (/Dockerfile$/i.test(path)) {
      const from = text.match(/^\s*FROM\s+([^\s]+)/im);
      if (from && /:latest\b/i.test(from[1])) add('supply-docker-latest', 0, 'FROM ' + from[1]);
    }

    return out;
  }

  function repoChecks(paths, meta, files) {
    const out = [];
    const set = new Set(paths.map(p => p.toLowerCase()));
    const has = (p) => set.has(p.toLowerCase());
    const addRepo = (ruleId, evidence) => {
      const rule = R[ruleId];
      out.push({ ruleId, title: rule.title, severity: rule.severity, category: rule.category, confidence: 'high', remediation: rule.remediation, file: '(repository)', line: 0, evidence });
    };

    if (paths.some(p => /(^|\/)\.env(\.[^/]+)?$/.test(p) && !/\.example$/i.test(p))) addRepo('repo-env', 'committed .env file');
    if (!has('SECURITY.md') && !paths.some(p => /^security\.md$/i.test(p) || /^docs\/security\.md$/i.test(p))) addRepo('repo-security-md', 'SECURITY.md not found');
    if (has('package.json') && !has('package-lock.json') && !has('yarn.lock') && !has('pnpm-lock.yaml')) addRepo('repo-lockfile', 'package.json without lockfile');
    if (!meta.license && !paths.some(p => /^licen[cs]e(\.|$)/i.test(p))) addRepo('repo-license', 'no license detected');

    return out;
  }

  window.RepoGuardRules = { scanFile, repoChecks, SEVERITY_WEIGHT };
})();
