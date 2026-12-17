# Daily Widget

**읽고 싶은 뉴스와 이어지는 기사를 한곳에서 보는 웹 서비스**

RSS에서 기사를 수집하고 본문을 요약합니다. 사용자가 기사를 선택하면 저장된 임베딩을 비교해 관련 기사를 제안합니다. 로그인하면 관심사를 설정하고 나중에 읽을 기사를 저장할 수 있습니다.

**[로그인 없이 공개 데모 체험하기 →](https://seonyu00.github.io/daily-widget/)**

관심 키워드에서 **풍력**을 선택해 첫 기사가 바뀌는지 확인해 보세요. 기사를 열어 관련 기사로 이동하고 북마크를 누르면 보관함에서 다시 읽을 수 있습니다.

공개 데모는 가상 기사 12편과 예시 벡터를 사용합니다. [빌드 스크립트](scripts/buildDemo.js)가 서버의 추천 함수로 관련 기사를 미리 계산하므로 RSS나 Gemini를 호출하지 않습니다. 관심 키워드와 보관함은 현재 브라우저에만 저장됩니다.

[로컬 추천 데모](#추천-데모) · [API 명세](api_specification.md) · [추천 코드](utils/relatedNews.js) · [테스트](tests) · [CI](.github/workflows/test.yml)

## 프로젝트와 역할

팀 프로젝트에서 뉴스 화면을 시작으로 프론트엔드와 백엔드 개발에 참여했습니다. 아래에서는 저장소에서 확인할 수 있는 서비스 흐름과 이후에 보완한 테스트를 구분합니다.

| 구간 | 구현 | 주요 코드 |
|---|---|---|
| 기사 수집 | RSS를 읽고 원문 URL을 기준으로 중복 저장 방지 | [수집 서비스](services/newsFetcherService.js) |
| 본문 처리 | Gemini로 요약·키워드·분류와 임베딩 생성 | [AI 처리](services/aiProcessorService.js) |
| 관련 기사 | 최신 후보 최대 500건에서 코사인 유사도 상위 5건 선별 | [뉴스 API](controllers/newsController.js) |
| 사용자 기능 | JWT 인증, 관심사 관리, 사용자별 북마크 | [사용자 라우트](routes/userRoutes.js) |
| 화면 | JavaScript로 뉴스 피드와 저장한 기사 표시 | [메인 화면](frontend/index.html) |

## 추천 데모

Node.js 22에서 아래 명령을 실행하면 DB와 외부 API 키 없이 실제 API의 순위 계산 함수를 확인할 수 있습니다.

```sh
npm run demo
```

기준 기사인 ‘전기차 배터리 연구 동향’과 가상의 후보 다섯 건을 고정 벡터로 비교합니다. 실제 모델의 추천 정확도를 측정하는 실험은 아닙니다.

| 선택된 기사 | 코사인 유사도 |
|---|---:|
| 배터리 수명 늘리는 기술 | 1.00 |
| 전기차 충전소 확충 | 0.80 |

나머지 세 건은 주제가 다르거나 벡터가 없거나 손상된 경우입니다. [예제 데이터](scripts/demoRelated.js)를 바꿔 결과를 비교할 수 있습니다.

## 후속 개선과 검증

**추천 후보 하나의 저장값이 깨지면 어떻게 될까?** 기존에는 후보를 반복하면서 JSON을 바로 파싱했습니다. 한 건만 잘못돼도 전체 조회가 실패할 수 있어 벡터를 개별 검증하고 차원이 맞는 후보만 비교하도록 변경했습니다. 유사도 0.7은 제외하고 그보다 큰 값만 반환합니다.

**저장이 실패했는데 성공 메시지가 보인다면?** 로컬 작업본에서 비밀번호 변경 중 저장 오류가 발생해도 성공으로 응답하는 상황을 재현했습니다. 예외 발생 시 HTTP 500과 실패 상태를 반환하도록 수정하고 회귀 테스트를 추가했습니다.

```sh
npm ci --ignore-scripts
npm test
```

[API 테스트](tests/api.test.js)는 인증 없는 요청, 사용자별 북마크, 기사 중복, AI 키 누락, 저장 오류를 확인합니다. [추천 테스트](tests/related.test.js)는 손상된 벡터, 차원 불일치, 임계값과 순위를 확인합니다. 모델 호출과 DB 접근은 대체하거나 생략하므로 실제 MySQL과 외부 서비스 연동은 별도 검증이 필요합니다.

## 외부 뉴스·AI 호출 없이 화면과 API 검증하기

Node.js 22, Docker, Python 3 환경에서 실행합니다. 아래 명령은 PowerShell 기준입니다. 별도 MySQL 8.4 컨테이너를 루프백에만 연결하며 기존 개발 DB를 사용하지 않습니다. Docker 이미지와 npm 의존성은 처음 준비할 때 내려받습니다.

```powershell
npm ci --ignore-scripts
$env:MYSQL_PASSWORD = [guid]::NewGuid().ToString('N')
docker run -d --name daily-widget-demo -e MYSQL_RANDOM_ROOT_PASSWORD=yes -e MYSQL_USER=widget -e MYSQL_PASSWORD -e MYSQL_DATABASE=widget -p 127.0.0.1:33519:3306 mysql:8.4
$env:NODE_ENV = "development"
$env:DATABASE_URL_DEV = "mysql://widget:$($env:MYSQL_PASSWORD)@127.0.0.1:33519/widget"
$env:JWT_SECRET = [guid]::NewGuid().ToString('N')
$env:HOST = "127.0.0.1"
$env:PORT = "5001"
$env:DISABLE_SCHEDULER = "true"
```

MySQL 초기화가 끝나면 같은 터미널에서 아래 명령을 순서대로 실행합니다. 마이그레이션이 실패하면 DB가 준비되었는지 확인하고 성공한 뒤에만 다음 단계로 넘어갑니다.

```powershell
npm run db:migrate
node scripts/seedDemo.js
npm start
```

별도 터미널에서 `python -m http.server 8080 --bind 127.0.0.1 --directory frontend`를 실행하고 [로컬 피드](http://127.0.0.1:8080/)를 엽니다. [가상 기사 12건](frontend/sample.json)과 고정 벡터를 사용하며 원문도 로컬에서 표시합니다. 기존 기사나 인기 토픽이 있으면 초기 데이터 추가를 거부합니다.

API 검증은 세 번째 터미널에서 실행합니다. [검증 스크립트](scripts/verifyLocal.js)는 실행할 때마다 테스트 계정 2개를 전용 DB에 생성합니다.

```powershell
$env:DW_LOCAL_DEMO = "1"
node scripts/verifyLocal.js
```

| 확인 대상 | 검증 내용 |
|---|---|
| MySQL 8.4 | 빈 DB에서 마이그레이션 11개 적용 후 서버 시작 |
| Express API | 23개 요청으로 페이징, 검색, 정렬, 관련 기사, 인증과 사용자별 저장 결과 확인 |
| 브라우저 | 회원가입, 로그인, 저장 및 취소, 관심 키워드, 검색 초기화, 기사 모달, 모바일 레이아웃 |

화면 확인 후 서버 두 개는 각각 Ctrl+C로 종료하고 `docker stop daily-widget-demo`로 DB를 중지합니다. 데모 환경 변수는 해당 터미널에만 유지하세요. 실제 RSS 응답과 Gemini 모델의 품질·가용성은 이 검증에 포함되지 않습니다.

## 일반 개발 환경에서 실행

1. Node.js 22와 빈 개발용 MySQL 데이터베이스를 준비하고 `npm ci`로 의존성을 설치합니다.
2. [.env.example](.env.example)을 로컬에서 `.env`로 복사하고 개발 DB 연결 주소와 JWT 서명용 난수를 설정합니다. 실제 키는 저장소에 올리지 않습니다.
3. `npm start`로 API를 실행합니다. 현재 서버는 시작 시 Sequelize의 `sync({ force: false })`를 호출합니다. 기존 DB에 적용하기 전에 스키마를 확인하세요.
4. 별도 터미널에서 `python -m http.server 8080 --bind 127.0.0.1 --directory frontend`를 실행하고 [뉴스 화면](http://127.0.0.1:8080/)을 엽니다. 프론트엔드는 API 주소를 `http://localhost:5001`로 사용합니다.

예제 환경 파일에서는 외부 작업을 끕니다. 실제 수집을 원할 때만 `DISABLE_SCHEDULER=false`를 설정합니다. 이때 서버가 시작되면 인기 주제를 계산한 뒤 30분마다 갱신합니다. [스케줄러](scheduler.js)는 매시 정각에 RSS를 수집하고 매분 AI 처리 대상을 확인합니다. 새 DB에서는 첫 수집 전까지 목록이 비어 있을 수 있습니다. 실제 AI 처리는 유효한 키와 사용 가능한 모델이 필요하며 외부 호출 비용이 발생할 수 있습니다. 키가 없으면 AI 처리를 건너뜁니다.
