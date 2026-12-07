# mark

<img src="assets/brand/mark-wordmark.png" alt="mark" width="260" />

**한 번 이해한 것을, 다음 개발에도.**

개발하며 알아낸 제품 규칙과 결정, 그 근거를 남기고 다음 작업에서 다시 꺼내 쓰는 데스크톱 앱입니다. 별도 시연은 필요하지 않습니다.

목표 사용 형태는 **바탕화면에 떠 있는 작은 mark**입니다. 평소에는 투명 배경의 노란 형광펜 워드마크만 보이고, 클릭하면 옆에 맥락 지도가 펼쳐집니다. 드래그로 위치를 옮기고, 바깥 클릭이나 단계별 Escape로 접어 다시 작은 mark만 남기는 흐름을 계획합니다.

**현재 구현은 투명한 mark 창(112×56px)과 펼침 패널(최대 400×620px)**입니다. 클릭·드래그·패널 숨김·위치 복원 코드가 포함되어 있으며, 실제 다중 모니터와 클릭 전달 검증은 남아 있습니다. 패널에서는 맥락을 마인드맵으로 탐색합니다. 검색창은 상시 표시하지 않으며 앱에 포커스가 있을 때 `⌘K`(Windows/Linux: `Ctrl+K`)로 열고 `Esc`로 닫습니다. 노드를 클릭하면 바로 아래에 프롬프트 입력창이 열리고, 자연스럽게 적은 원문이 저장됩니다. 노드를 선택하고 입력하면 그 노드의 하위 맥락으로 연결됩니다.

## 화면

### 떠 있는 mark

실행 중인 Electron 오브젝트 창을 캡처했습니다. 평소에는 작은 mark만 표시됩니다.

<img src="docs/images/mark-floating.jpg" alt="노란 형광펜 위의 작은 mark 오브젝트" width="224" />

### 맥락 지도와 프롬프트

맥락 노드를 선택하면 바로 아래에 입력창이 열립니다. 아래 이미지는 동일한 React UI의 **브라우저 미리보기**를 캡처한 것으로, 네이티브 창 배치와 투명 효과는 포함하지 않습니다.

<img src="docs/images/mark-context-panel.jpg" alt="선택한 맥락과 그 아래 펼쳐진 프롬프트 입력창" width="400" />

## 다음 구현 순서

1. 투명·프레임 없는 상주 mark와 드래그·포커스·클릭 전달 검증
2. 기존 지도·프롬프트를 펼친 패널에 연결하고 초안·선택·저장 결과 유지
3. 실제 Electron에서 화면 가장자리·다중 모니터·위치 복원·숨기기/종료 검증
4. 그래프 DB·근거 파일 연결·변경 검토·AI 연동

약 400×620px은 펼친 패널의 시작 기준으로만 사용합니다. 브라우저 미리보기에서는 네이티브 상주 동작을 검증할 수 없습니다. 상세 동작과 완료 기준은 [제품 방향](docs/product.md)에 정리했습니다.

## 시작하기

Node.js 20.19 이상과 pnpm 10.11.0을 사용합니다.

```sh
pnpm install
pnpm dev
```

`pnpm dev`는 Vite 개발 서버와 Electron 창을 함께 시작합니다. 개발 서버는 `127.0.0.1:5180`을 사용합니다. macOS에서는 모든 창을 닫아도 앱이 유지될 수 있으므로 종료할 때는 앱 종료 또는 실행 터미널에서 Ctrl+C를 사용하세요.

```sh
pnpm dev:preview # 브라우저 UI 미리보기, 데스크톱과 별도 데이터
pnpm build       # TypeScript 검사 및 렌더러 빌드
pnpm test        # 로컬 저장소 검증
pnpm --filter @mark/desktop start # 빌드된 렌더러를 Electron으로 실행
```

현재 `build`는 설치 파일을 생성하지 않습니다. 서명·배포 패키징은 후속 범위입니다.

## 첫 버전에서 가능한 것

- 폼 대신 하나의 프롬프트 입력창으로 맥락 추가·수정
- 입력 원문 보존, 첫 줄을 짧은 노드 제목으로 사용
- 부모·자식 연결을 저장하고 선택한 맥락 주변을 마인드맵으로 탐색
- 저장한 맥락의 제목·내용·근거 검색 및 상세 조회
- AI에게 전달할 Markdown 복사
- 노란 형광펜 워드마크를 적용한 데스크톱 화면

데스크톱 데이터는 Electron의 `userData` 디렉터리에 `marks.json`으로 저장됩니다. macOS 기본 경로는 `~/Library/Application Support/mark/marks.json`입니다. 브라우저 미리보기는 해당 브라우저의 localStorage를 사용하며 데스크톱 데이터와 동기화하지 않습니다. 외부로 데이터를 보내는 AI 호출은 없습니다. 프롬프트 형태는 입력 UI이며, 현재는 AI가 내용을 해석하거나 답변하지 않습니다. 관계는 사용자의 선택에 따라 저장합니다. 현재 저장소는 JSON이며 Neo4j 등 그래프 DB 연결은 아직 구현하지 않았습니다.

AI 초안·의미 검색·저장소 자동 분석·코드 변경 감지·기존 AI 도구 연동은 아직 구현하지 않았습니다. 근거 경로는 현재 텍스트로 저장되며 자동으로 읽거나 감시하지 않습니다.

## 모노레포

```text
mark/
├── apps/
│   ├── desktop/   # Electron + React + TypeScript + Vite
│   └── api/       # Java 21 + Spring Boot, 향후 서버 기능 기반
├── assets/brand/  # 공식 워드마크 원본
├── docs/          # 제품 방향과 구조
└── pnpm-workspace.yaml
```

JS 패키지는 pnpm workspace, Java는 Maven Wrapper로 관리합니다. 데스크톱 앱 실행에는 Java·서버·DB가 필요하지 않습니다.

## 선택적 API 개발

JDK 21이 필요합니다.

```sh
pnpm dev:api
pnpm test:api
```

API는 `http://127.0.0.1:8080/api/health`에서 상태를 제공합니다. 사용자·동기화·AI API는 아직 없습니다. PostgreSQL 드라이버와 로컬 Compose 설정은 향후 서버 저장소를 위한 준비 상태이며 현재 앱은 DB에 연결하지 않습니다.

```sh
docker compose up -d postgres
```

DB 기본 이름·계정은 `mark`입니다. `.env.example`은 설정 예시이며 Spring Boot가 자동으로 읽는 파일이 아닙니다. 필요할 때 실행 환경에서 설정하세요.

[아키텍처](docs/architecture.md) · [제품 방향](docs/product.md) · [GitHub](https://github.com/namdaeun/mark)
