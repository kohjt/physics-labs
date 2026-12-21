# 보안 정책 (Security Policy)

이 문서는 **physics-labs**(`https://kohjt.github.io/physics-labs/`)와 저장소에 포함된
로컬 로봇 브리지의 보안 범위·신고 절차·적용된 통제·알려진 한계를 정리합니다.
ARTEX 글로벌판의 보안 정책과 방어 가이드 체크리스트를 참고했습니다.

## 신고 방법

보안 취약점은 **공개 이슈로 올리지 마십시오.** GitHub 저장소의
**Security → Report a vulnerability**(비공개 보안 권고)를 사용해 주십시오.
비공개 기능이 없으면 민감한 세부 내용 없이 비공개 연락을 요청하는 최소 이슈만 열어 주십시오.

신고에 포함할 내용:

- 영향을 받는 페이지·파일·커밋 해시
- 재현 절차와 영향(무엇을 할 수 있게 되는지)
- 가능하면 PoC와 제안 완화책

## 지원 범위

- 최신 `master` 브랜치만 지원합니다. 과거 커밋·릴리스로의 백포트는 보장하지 않습니다.
- 대상: 이 저장소의 정적 페이지, `vendor/`에 포함된 로컬 라이브러리, `robotarm-lab`의
  **로컬 전용** Python WebSocket 브리지.
- 범위 밖: Google Gemini API, PhET 사이트, GitHub Pages 플랫폼 자체, 사용자가 실행하는
  운영체제·로봇 하드웨어·서드파티 프로그램.

## 자산과 신뢰 경계

| 자산 | 위치 | 보호 방식 |
|---|---|---|
| API 키(양자·Gemini) | 브라우저 `sessionStorage`(탭 종료 시 삭제), 메모리 | 자동 전송 없음, Gemini는 `x-goog-api-key` 헤더 |
| 로봇 접속 토큰 | 실행 시 콘솔 표시, 브라우저 `sessionStorage` | 1회성 세션, 로컬 브리지에서 상수시간 비교 |
| 로봇 제어 명령 | `ws://localhost:8765` | 토큰 인증 + Origin 허용목록 |
| AI 프록시 | 로컬 브리지 → Google | 호스트 허용목록·443 포트만·리다이렉트 미추적 |
| 실험 데이터·자세 | 브라우저 메모리/`localStorage` | 민감정보 아님, 렌더링 시 HTML 이스케이프 |
| 정적 자산 | GitHub Pages, 로컬 `vendor/` | 외부 CDN 미사용, CSP로 출처 제한 |

## 적용된 통제

- **CSP**: 전 페이지에 `Content-Security-Policy` 메타 적용. `unsafe-eval` 없음,
  `object-src`·`frame-src` 차단. 외부 연결은 `robotarm-lab`만 Google API와 로컬 WS 허용,
  나머지 페이지는 `connect-src 'self'`.
- **참조자·아이콘**: `referrer: no-referrer`, 로컬 `favicon.svg`.
- **XSS 완화**: 사용자 입력(양자 API 키, 로봇 자세 이름)은 HTML 이스케이프, 토스트는 `textContent`.
  동적 보고서의 사용자 입력도 이스케이프.
- **비밀 최소화**: API 키는 탭 수명의 `sessionStorage`에만 저장하고 페이지 로드 시 자동 전송하지 않음.
  Gemini 키는 URL 쿼리가 아니라 헤더로 전송.
- **브리지**: `localhost` 바인딩, 실행 시 표시되는 96-bit 토큰, Origin 허용목록
  (파일·localhost·GitHub Pages·사설 IP), 인증 전 텔레포트/명령 차단, 인증 실패 지연,
  AI 프록시 호스트 허용목록·443 포트 제한·userinfo 거부·리다이렉트 차단.
- **공급망**: 런타임 CDN 의존 없이 `vendor/`에 고정. 외부 스크립트·iframe 없음.
- **최소 권한**: 브리지는 로컬에서만 수신하고, GitHub Pages에서는 브라우저 정책상
  로컬 WS가 차단됨(아래 한계).

## 알려진 한계

- **GitHub Pages 보안 헤더**: `X-Frame-Options`, `frame-ancestors`, `X-Content-Type-Options` 등
  HTTP 헤더를 저장소에서 설정할 수 없습니다. 메타 CSP로 일부만 완화하며, 클릭재킹은
  플랫폼/리버스 프록시 수준에서만 완전히 막을 수 있습니다.
- **클라이언트 측 비밀**: 정적 사이트이므로 API 키는 최종적으로 브라우저가 보관합니다.
  같은 출처(`kohjt.github.io`)의 다른 프로젝트나 브라우저 확장, XSS가 발생하면 키가 노출될 수 있습니다.
  고위험 환경에서는 키를 짧게 유지하고, 가능하면 백엔드 프록시로 이전하십시오.
- **HTTPS + 로컬 브리지**: Chrome의 Private Network Access 정책이 HTTPS 페이지에서
  `ws://localhost` 연결을 차단합니다. 실제 로봇 제어는 저장소를 내려받아 로컬에서 여십시오.
- **의존성 노후화**: `vendor/three.min.js`는 r128(2021)입니다. 알려진 CVE 중
  CVE-2020-28496은 0.125.0에서 수정되어 해당 없고, CVE-2022-0177은 철회된 항목이나,
  최신 릴리스가 아닌 점은 유지보수 위험입니다. 3D API 호환성 검증 후 업데이트가 권장됩니다.
- **로그·탐지**: 정적 호스팅에는 서버 접근 로그·WAF가 없습니다. 브리지는 콘솔 로그만 남기므로
  운영 환경에서는 출력을 파일로 리다이렉트하고 인증 실패·알 수 없는 Origin·비정상 명령을 모니터링하십시오.
- **카메라/음성**: 사용자가 명시적으로 켠 경우에만 권한을 요청하며, Gemini Vision 사용 시
  프레임이 Google로 전송됩니다. 민감한 장면은 전송하지 마십시오.

## 방어 체크리스트 매핑

| ARTEX 방어 가이드 항목 | 이 사이트 |
|---|---|
| 노출 자산·관리 콘솔 최소화 | 정적 페이지만 공개, 브리지는 localhost 전용 |
| 알려진 n-day 신속 패치 | 로컬 고정 라이브러리, Three.js 업데이트 검토 필요 |
| 인증 상태 서버 재검증 | 서버 인증 없음(해당 없음). 브리지는 토큰+Origin 검증 |
| IDOR·권한 상승 | 서버 객체 API 없음(해당 없음) |
| 레이트리밋·MFA·크리덴셜 스터핑 | 로그인 없음(해당 없음). 브리지 인증 실패 지연 |
| 세션·토큰·비밀 최소화 | sessionStorage·탭 수명, 헤더 전송, 자동 전송 없음 |
| 비밀을 응답·로그·오류에 노출 금지 | 키를 URL·콘솔 로그에 남기지 않음 |
| WAF·SIEM·다단계 상관 탐지 | 정적 호스팅 한계, 브리지 로그·외부 프록시 권장 |
| 자동 차단·격리 | 브리지 인증 실패 시 연결 종료, E-STOP 제공 |

## 점검 재현

```bash
# 정적 링크·CSP·외부 출처 점검
grep -R "Content-Security-Policy" --include="*.html" .

# 의심스러운 실행 sink
grep -RInE "eval\\(|new Function|document.write|srcdoc|<iframe" --include="*.js" --include="*.html" .

# 브리지 Python 문법
python3 - <<'PY'
import re
s=open('robotarm-lab/index.html',encoding='utf-8').read()
open('/tmp/bridge.py','w',encoding='utf-8').write(re.search(r'const pyCode = `(.*?)`;',s,re.S).group(1))
PY
python3 -m py_compile /tmp/bridge.py
```

## 변경 이력

- 2026-12-21: 페이지별 CSP 최소권한, 브리지 인증 실패 지연, 보안 정책 문서 추가.
- 2026-12-21: 브리지 토큰·Origin·AI 호스트 허용목록, XSS 이스케이프, sessionStorage, 전 페이지 CSP.
