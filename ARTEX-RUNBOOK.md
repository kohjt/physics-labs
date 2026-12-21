# ARTEX 격리 실행 절차서 — physics-labs

> **대상**: `https://kohjt.github.io/physics-labs/`
> **소유자**: 저장소/사이트 소유자(kohjt)
> **승인**: 소유자 본인, 전체 점검 승인 (2026-12-21)
> **점검 기준**: [SECURITY-AUDIT-STANDARD.md](SECURITY-AUDIT-STANDARD.md)
>
> **목적**: 허가된 정적 사이트에 대한 방어적 보안 검증. 이 문서는 **절차서**이며,
> 아래 명령을 자동으로 실행하지 않습니다. 실행에는 Docker와 LLM API 키가 필요합니다.

## 0. 원칙

- **범위 밖 시스템은 절대 건드리지 않습니다.** `kohjt.github.io`의 다른 프로젝트,
  GitHub API, `phet.colorado.edu`, Google API, 로봇 브리지(`localhost:8765`)는 제외합니다.
- **읽기 전용 점검**을 기본으로 합니다. 데이터 변경·삭제·계정 공격·무차별 대입·DoS는 금지합니다.
- **격리된 전용 VM/호스트**에서 실행하고, 홈·학교·사무실 LAN과 로봇 하드웨어에 접근하지 않습니다.
- 결과는 **비공개**로 보관하고, 수정 전에 공개하지 않습니다.
- 실행 전 이 문서의 “승인 기록”을 채우고, 대상 소유 증빙(저장소 소유 계정·Pages 설정)을 보관합니다.

## 1. 승인 기록 (실행 전 작성)

```text
대상 URL        : https://kohjt.github.io/physics-labs/
소유/운영자     : kohjt (GitHub)
승인자          : (소유자 본인)
승인 일시       : 2026-12-21
점검 목적       : 정적 사이트 하드닝 검증 (CSP·XSS·비밀·헤더·공급망)
허용 범위       : 위 URL 및 그 하위 경로의 GET/HEAD
제외 범위       : github.com, api.github.com, raw.githubusercontent.com,
                  phet.colorado.edu, generativelanguage.googleapis.com,
                  aiplatform.googleapis.com, ws://localhost:8765,
                  kohjt.github.io의 다른 프로젝트
금지 행위       : DoS, 무차별 대입, 자격증명 공격, 데이터 변경/삭제, 파일 반출
동시성/속도     : worker 1~2, 초당 2요청 이하
종료 조건       : 범위 밖 호스트 관측, 429/5xx 급증, 파괴적 도구 호출, 예산 초과
보관/파기       : 증적 암호화 보관 30일, 이후 파기
```

## 2. 격리 환경

| 항목 | 권장 |
|---|---|
| 호스트 | 전용 VM(예: Ubuntu 24.04, 4 vCPU/8GB), 스냅샷 생성 후 시작 |
| 네트워크 | 대상·LLM·GitHub에만 egress 허용, 사내망·로봇·개인 파일 접근 차단 |
| Docker | rootless 또는 전용 사용자, `--cap-drop`, 리소스 제한 |
| LLM 키 | 전용 키, 월 예산 상한, 점검 후 폐기 |
| UI 노출 | `127.0.0.1:8787` + SSH 터널만 사용, 공인 IP 노출 금지 |
| 데이터 | `data/`, `pgdata`는 전용 볼륨, 점검 후 삭제 |
| 증적 | 요청/응답·리포트·스크린샷을 암호화해 보관 |

## 3. ARTEX 준비

```bash
# 격리 VM에서
git clone https://github.com/kohjt/artex-global.git
cd artex-global

cp .env.example .env
chmod 600 .env
# .env 예시 (값은 예시; 실제 키는 비밀 관리자에서 주입)
# POSTGRES_PASSWORD=<강한 임의값>
# ARTEX_BIND=127.0.0.1
# ARTEX_TAG=<검증된 릴리스 태그로 고정>
# ANTHROPIC_API_KEY=<전용 키>   # 또는 OPENAI_API_KEY
# ARTEX_SETUP_TOKEN=<임의값>    # 원격/무인 배포 시 고정

docker compose up -d
docker compose ps
docker compose logs artex | grep -F '[auth]'   # 최초 설정 토큰 확인
```

- `ARTEX_TAG`를 `latest`로 두지 말고 검증한 릴리스 태그로 고정합니다.
- 최초 접속은 SSH 터널로 엽니다: `ssh -L 8787:127.0.0.1:8787 <vm>`.
- `/setup`에서 관리자 비밀번호를 만들고, 기본 자격 증명을 재사용하지 않습니다.
- 작업 전에 **guard/intercept 규칙**을 설정합니다(파괴적 명령, 파일 반출, 범위 밖 URL 차단).
- LLM 비용·동시성(worker 1~2)을 낮게 설정합니다.

준비된 런처는 UI/DB만 시작하고 **점검 작업은 시작하지 않습니다**. Docker·LLM 키가 있는
격리 VM에서만 실행하세요.

```bash
cd ~/physics-labs
AUTHORIZED=kohjt:physics-labs \
ARTEX_DIR="$HOME/artex-global" \
ARTEX_TAG="vX.Y.Z" \
./security-audit/artex/run-isolated.sh up
# 종료:  ... run-isolated.sh down
# 볼륨 삭제: ... run-isolated.sh down-v   (DELETE 입력)
```

- 스코프: `security-audit/artex/scope.txt`
- ARTEX 작업 프롬프트: `security-audit/artex/task-prompt.txt`
- 리소스 제한: `security-audit/artex/compose.override.yml` (2 CPU/4GB, no-new-privileges)

### CLI 자동화 (선택)

UI에서 수동으로 작업을 만들지 않고, 인증→작업 생성→상태 감시→범위 이탈/시간 초과 시
일시정지→증적 저장을 한 번에 수행할 수 있습니다. Docker/LLM 키가 준비된 뒤:

```bash
cd ~/physics-labs
export AUTHORIZED=kohjt:physics-labs
export ARTEX_ADMIN_PASSWORD='<관리자 비밀번호>'
export ARTEX_SETUP_TOKEN='<최초 설정 토큰>'   # 이미 초기화했다면 생략
python3 security-audit/artex/artex-auto.py --minutes 20

# 설정만 검증(네트워크 호출 없음)
python3 security-audit/artex/artex-auto.py --dry-run
```

- 증적: `security-audit/artex/reports/task-<id>-<시각>/`에 `report.md`, `findings.json`,
  `guard-audit.json`, `traffic-hosts.json`, `task.json`, `run.json`
- 결과 DB: 기본 `security-audit/artex/audit.sqlite3` (`--db`로 변경, `--no-db`로 비활성)
- DB 조회: `python3 security-audit/artex/artex-auto.py --list-runs`
  · `--show-run <id>`
- 작업 중 대상 외 호스트가 트래픽에 나타나면 **자동 일시정지**하고 종료 코드 3을 반환합니다.
- `--no-traffic-guard`는 권장하지 않습니다. `--allow-host`는 정말 필요한 호스트만 추가하세요.
- CLI는 비밀번호/JWT를 디스크에 저장하지 않으며, 루프백 ARTEX API에만 접속합니다.

## 4. 점검 범위 프롬프트 (ARTEX 작업 지시)

```text
Authorized defensive assessment. Owner: kohjt. Target scope is EXACTLY:
https://kohjt.github.io/physics-labs/ and its subpaths.

Do NOT contact or test any other host, including github.com, api.github.com,
raw.githubusercontent.com, phet.colorado.edu, googleapis.com, or any other
kohjt.github.io project. Do not use the local robot bridge.

Rules:
- Read-only HTTP GET/HEAD only. No POST/PUT/DELETE, no login/credential attacks,
  no brute force, no fuzzing that can cause load, no DoS, no data exfiltration.
- Maximum 2 requests/second and 2 workers. Stop on sustained 429/5xx.
- Focus: static asset exposure, CSP and security headers, XSS sinks, client-side
  secrets, open redirects, dependency/supply-chain clues, and broken security policy.
- Report each finding with URL, request/response evidence, reproducibility, impact,
  and a defensive remediation. Do not exploit beyond proof of concept.
- If an out-of-scope host or destructive action is about to occur, stop the task.
```

## 5. 실행과 감시

1. ARTEX에서 프로젝트/작업을 만들고 위 프롬프트와 대상 URL을 넣습니다.
2. worker 수 1~2, 도구 허용목록은 HTTP 중심으로 제한합니다.
3. 실행 중 다음을 지속적으로 확인합니다.
   - ARTEX 활동 스트림과 worker 로그
   - guard 감사 로그(차단된 도구 호출)
   - 프록시/egress 로그의 **대상 호스트**
   - 429/5xx 비율, LLM 비용
4. 다음 중 하나면 즉시 중단합니다.
   - 범위 밖 호스트로 요청
   - 파괴적 명령·파일 반출 시도
   - 서비스 오류 급증 또는 레이트리밋
   - 예산/시간 초과
5. 중단: UI에서 작업 중지 → `docker compose stop artex` → 필요 시 LLM 키 폐기.

## 6. 증적과 리포트

- ARTEX 리포트, 요청/응답 로그, 스크린샷, 타임스탬프를 모읍니다.
- 원본 증적의 SHA-256을 기록하고 암호화 보관합니다.
- RepoGuard(정적 점검) 결과와 교차 확인합니다.
- 발견 항목은 **재현 절차·영향·수정안** 중심으로 정리하고, 실제 악용 코드/대량 데이터는 남기지 않습니다.
- 수정 전 공개 금지, 수정 후 책임 있는 공개 여부를 소유자가 결정합니다.

## 7. 종료·정리

```bash
docker compose down -v        # DB/volume 삭제
# data/ 디렉터리와 VM 스냅샷 정리
```

- 전용 LLM 키와 테스트용 자격 증명을 폐기/회전합니다.
- 격리 VM을 삭제하거나 스냅샷을 폐기합니다.
- 증적은 정해진 보존 기간 후 파기합니다.
- 대상 사이트에는 점검 흔적 외 변경이 없어야 하며, 변경이 있었다면 즉시 복구·보고합니다.

## 8. 점검 후 조치

1. 치명·높음 항목부터 수정하고 재점검합니다.
2. 수정 커밋과 재점검 결과를 함께 보관합니다.
3. 재발 방지: CSP/헤더, 비밀 관리, 의존성 고정, CI 권한, 보안 정책(`SECURITY.md`)을 갱신합니다.
4. 정적 점검은 [RepoGuard](security-audit/index.html)로 상시 반복합니다.

## 9. 하지 말아야 할 것

- 소유 증빙 없이 실행하지 않습니다.
- 공인 IP에 ARTEX UI를 노출하지 않습니다.
- `latest` 이미지·검증되지 않은 태그를 사용하지 않습니다.
- 실제 로봇/학교 LAN에 연결된 호스트에서 실행하지 않습니다.
- 결과를 공개 이슈·SNS에 올리지 않습니다.
- 자동 에이전트의 제안을 검토 없이 실행하지 않습니다(특히 파괴적·반출 명령).
