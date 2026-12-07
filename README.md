# mark

<img src="assets/brand/mark-wordmark.png" alt="mark" width="260" />

**한 번 이해한 것을, 다음 개발에도.**

개발하며 알아낸 제품 규칙과 결정, 그 근거를 남기고 다음 작업에서 다시 꺼내 쓰는 데스크톱 앱입니다. 별도 시연은 필요하지 않습니다.

목표 사용 형태는 **바탕화면에 떠 있는 작은 mark**입니다. 평소에는 투명 배경의 노란 형광펜 워드마크만 보이고, 클릭하면 옆에 맥락 지도가 펼쳐집니다. 드래그로 위치를 옮기고, 바깥 클릭이나 단계별 Escape로 접어 다시 작은 mark만 남기는 흐름을 계획합니다.

## 화면

평소에는 mark 로고만 표시됩니다.

<img src="docs/images/mark-floating.jpg" alt="노란 형광펜 위의 작은 mark 오브젝트" width="224" />

### 맥락 지도와 프롬프트

맥락 노드를 선택하면 바로 아래에 입력창이 열립니다. 아래 이미지는 동일한 React UI의 **브라우저 미리보기**를 캡처한 것으로, 네이티브 창 배치와 투명 효과는 포함하지 않습니다.

<img src="docs/images/mark-context-panel.jpg" alt="선택한 맥락과 그 아래 펼쳐진 프롬프트 입력창" width="400" />

#### 폴더 구조

```text
mark/
├── apps/
│   ├── desktop/   # Electron + React + TypeScript + Vite
│   └── api/       # Java 21 + Spring Boot, 향후 서버 기능 기반
├── assets/brand/  # 공식 워드마크 원본
├── docs/          # 제품 방향과 구조
└── pnpm-workspace.yaml
```
