# mark

**한 번 이해한 것을, 다음 개발에도.**

개발하며 알아낸 제품 규칙과 결정, 그 근거를 남기고 다음 작업에서 다시 꺼내 쓰는 데스크톱 앱입니다. 별도 시연은 필요하지 않습니다.

목표 사용 형태는 **바탕화면에 떠 있는 작은 mark**입니다. 평소에는 투명 배경의 노란 형광펜 워드마크만 보이고, 클릭하면 옆에 맥락 지도가 펼쳐집니다. 드래그로 위치를 옮기고, 바깥 클릭이나 단계별 Escape로 접어 다시 작은 mark만 남기는 흐름을 계획합니다.

## 화면

평소에는 mark 로고만 표시됩니다.

<img width="181" height="111" alt="스크린샷 2026-12-09 오후 8 43 48" src="https://github.com/user-attachments/assets/b949cd4a-ab45-4199-a78e-eedf5d26ad0e" />

### 맥락 지도와 프롬프트

맥락 노드를 선택하면 바로 아래에 입력창이 열립니다.


<img width="418" height="382" alt="스크린샷 2026-12-09 오후 8 42 41" src="https://github.com/user-attachments/assets/40ce6655-ac60-4f75-a3f9-5d212a6c5372" />

<img width="419" height="321" alt="스크린샷 2026-12-09 오후 8 46 13" src="https://github.com/user-attachments/assets/fe9794f5-e2dd-4dff-a410-1e247bddcca7" />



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
