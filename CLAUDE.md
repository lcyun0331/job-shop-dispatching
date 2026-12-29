# 프로젝트
디스패칭(FIFO, SPT, EDD, MWKR 등)으로 job shop schedule을 만들고 간트 차트 생성, makespan을 비교하는 정적 웹사이트. 서버와 DB는 쓰지 않는다.

# 명령어
- 테스트: `node --test`

# 구조
- src/scheduler.js: 스케줄 계산 (화면 코드 넣지 않기)
- src/validator.js: 결과 검사
- src/ui.js: 입력 화면과 간트 차트
- data/lawrence.json: Lawrence 문제(LA01~LA40), 최적값, 납기
- scripts/export_lawrence.py: 위 파일을 만드는 파이썬 코드 (처음 한 번만 실행)

# 필수 규칙
- 모든 스케줄은 화면에 보여주기 전에 validator.js를 통과해야 한다.
- 코드를 고치면 테스트를 실행하고 결과를 알려준다.
- 테스트를 통과시키려고 테스트의 정답을 바꾸지 않는다.
- 배포하기 전에 나에게 먼저 물어본다.
- data/lawrence.json의 숫자를 직접 고치거나 기억으로 채우지 않는다.
- Lawrence 문제의 makespan이 최적값보다 작게 나오면 코드 오류로 보고 원인을 찾는다.

# 문서
- 디스패칭 규칙이나 납기 기준을 추가하거나 고칠 때: docs/rules.md 읽기
