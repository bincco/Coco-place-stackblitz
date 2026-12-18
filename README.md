# 📍 코코플레이스 (CocoPlace)

쇼핑몰 진열대 스타일의 **장소 수집 보드**(`/`)와 **폴라로이드 지도**(`/map`)로 가고 싶은 곳·다녀온 곳을 모아 관리하는 Vite + React + TypeScript 웹앱입니다.
StackBlitz에서 바로 열어 실행·테스트할 수 있도록 구성했습니다.

## ✨ 주요 기능

- **수집 보드 (`/`)**
  - `전체` / `가볼 곳` / `가본 곳` 상태 탭, 지역·카테고리 `<select>`, 검색창 필터
  - 모바일 2열 → 데스크톱 3~4열 반응형 카드 그리드
  - 4:3 대표 이미지(로드 실패 시 카테고리별 인라인 SVG 자동 대체)
  - 카드 우측 상단 `가본 곳` 토글(누르면 `visited_at`에 방문 시각 기록)
  - 지역·카테고리 태그, 제목, 요약, `원본 ↗` 링크, `✏️ 수정/메모` 버튼
- **폴라로이드 지도 (`/map`)**
  - `leaflet`을 React `useEffect` 안에서 직접 사용 (react-leaflet 의존성 없음) + OpenStreetMap 타일
  - `pin_rotation`(-5~5°)이 적용된 커스텀 HTML 폴라로이드 사진 핀
  - `가본 곳(폴라로이드)` / `가볼 곳 포함` 전환 토글, 지역 필터 칩
  - `📌 미배치 장소 (N)` 서랍 → `위치 찍기` → 지도 클릭으로 `lat`/`lng` 배치·재배치
  - 핀 클릭 시 미리보기 카드(수정/원본 링크/위치 다시 찍기)
- **장소 추가·수정 모달**
  - 링크(URL) + `링크 확인`, 장소명, 요약, 대표 이미지 URL/파일 업로드(미리보기), 지역, 카테고리, 방문 상태, 방문일, 메모, `lat`/`lng`, `pin_rotation` 슬라이더
  - **📸 캡처에서 자동 추출(핵심)**: 모달 안에 스크린샷을 올리거나 `Ctrl+V`로 붙여넣고 `✨ 캡처에서 자동 추출`을 누르면
    Gemini Vision(`gemini-2.5-flash`) 또는 OpenAI(`gpt-4o-mini`)가 `{ title, phone, address, region, category, summary }`를 뽑아 **빈 칸만** 채웁니다.
    `phone`·`address`는 메모가 비어 있을 때만 `전화: … / 주소: …` 형태로 메모에 들어갑니다.
  - **🧩 캡처 JSON 채우기**: 다른 AI가 뽑아 준 JSON을 붙여넣어 빈 칸을 채우는 수동 대체 입력
- **데이터**: `localStorage`(`coco_place_v1`)에 CRUD 저장. 첫 실행 시 샘플 장소 6곳(그중 4곳은 좌표·기울기 포함)이 들어 있어 `/map`을 열자마자 폴라로이드 핀이 보입니다. 상단 `샘플 초기화`(인라인 확인)로 되돌리기 가능.

## 🚀 StackBlitz에서 열기

### 방법 1 — zip 업로드 (추천)
1. [stackblitz.com](https://stackblitz.com)에 접속(로그인 불필요, 무료).
2. 대시보드에서 **Upload project** / **Open Project → Upload** 를 선택하고 `coco-place-stackblitz.zip`을 올립니다.
   - 또는 StackBlitz 새 창에 zip 파일을 드래그 앤 드롭해도 됩니다.
3. 자동으로 `npm install` → `npm run dev`가 실행되며 오른쪽 미리보기 창에 앱이 뜹니다.
4. `/map` 탭은 미리보기 창 상단의 주소 뒤에 `/map`을 붙이거나(또는 새 탭에서 열어) 확인할 수 있고, 앱 안의 **폴라로이드 지도** 탭 버튼으로도 바로 전환됩니다.

### 방법 2 — GitHub
이 폴더를 GitHub 저장소에 올린 뒤 `https://stackblitz.com/github/<계정>/<저장소>` 로 엽니다.

### 로컬 실행
```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # 타입 체크 + 프로덕션 빌드
```

## 🔑 캡처 자동 추출 테스트 방법

1. 앱 상단의 **`API 키 설정`** 버튼을 누릅니다.
2. **Google Gemini**를 선택하고 키를 붙여넣습니다. (무료 키 발급: <https://aistudio.google.com/apikey>)
   - OpenAI를 쓸 경우 **OpenAI**를 선택하고 `sk-...` 키를 입력하면 `gpt-4o-mini`로 동작합니다.
3. `저장`을 누릅니다. 키는 이 브라우저의 `localStorage`(`coco_place_api_keys_v1`)에만 저장되며, 다른 곳으로 전송되지 않습니다.
   - 대안: 프로젝트 루트에 `.env` 파일을 만들어 `VITE_GEMINI_API_KEY=...` / `VITE_OPENAI_API_KEY=...` 로 지정할 수도 있습니다. (`.env.example` 참고)
4. **`+ 장소 추가`** → 모달 맨 위 **📸 캡처에서 자동 추출** 영역에서:
   - `이미지 고르기`로 지도·블로그·예약 화면 스크린샷을 선택하거나, 모달이 열린 상태에서 스크린샷을 `Ctrl+V`(macOS `⌘+V`)로 붙여넣습니다.
   - **`✨ 캡처에서 자동 추출`** 버튼을 누릅니다.
   - 결과 배너에 `빈 칸에 채움: …` / `이미 내용이 있어 유지: …` 와 추출된 전화·주소가 표시되고, 빈 칸이 자동으로 채워집니다.
   - 실패(키 오류·한도 초과·네트워크 등) 시 빨간 배너에 원인이 표시됩니다.
5. API 키 없이도 `🧩 캡처 JSON 채우기`에 아래 형식 JSON을 붙여넣어 빈 칸 채우기를 테스트할 수 있습니다.
   ```json
   {
     "title": "성밖숲 한옥 로스터리",
     "phone": "054-933-0000",
     "address": "경북 성주군 성주읍 성밖숲길 12",
     "region": "성주",
     "category": "카페",
     "summary": "왕버들 숲이 보이는 한옥 카페."
   }
   ```

### 참고 — `API 키 설정`의 노출 주의
브라우저에서 Vision API를 직접 호출하므로 키가 클라이언트에 들어갑니다. StackBlitz 테스트·개인용으로만 쓰고, 공개 배포 시에는 키를 서버리스 함수 뒤로 옮기세요.

## 🔗 `링크 확인` (OG 메타데이터) 동작

- `.env`의 `VITE_OG_FUNCTION_URL`에 **OG 메타데이터를 반환하는 서버리스 함수 주소**를 지정하면 `링크 확인`이 그 함수를 호출합니다.
  - 호출 형식: `GET {VITE_OG_FUNCTION_URL}?url={인코딩된 링크}`
  - 기대 응답(JSON): `{ "title": "...", "description": "...", "image": "..." }` (중첩 `og`/`data` 객체도 허용)
  - 채워지는 빈 칸: 장소명 ← title, 요약 ← description, 대표 이미지 ← image
- `VITE_OG_FUNCTION_URL`이 없거나 호출이 실패하면, `링크 확인`은 **수동 입력 안내 배너**를 보여 주고 앱은 그대로 정상 동작합니다. (직접 입력·캡처 자동 추출은 영향 없음)

## 📁 프로젝트 구조

```
coco-place-stackblitz/
├─ index.html
├─ package.json
├─ vite.config.ts
├─ tsconfig.json
├─ .env.example
├─ public/covers/            # 샘플 카드용 SVG 커버 6종
└─ src/
   ├─ main.tsx
   ├─ App.tsx                # 상태·라우팅·localStorage 저장
   ├─ types.ts
   ├─ styles.css
   ├─ hooks/usePathname.ts   # '/' ↔ '/map' History API 라우터
   ├─ data/starterPlaces.ts  # 샘플 장소 6곳(4곳 좌표·기울기 포함)
   ├─ lib/
   │  ├─ storage.ts          # localStorage CRUD
   │  ├─ vision.ts           # Gemini 2.5 Flash / GPT-4o mini 캡처 추출
   │  ├─ og.ts               # VITE_OG_FUNCTION_URL 링크 메타데이터
   │  └─ imageFallback.ts    # 인라인 SVG 대체 이미지
   └─ components/
      ├─ TopBar.tsx
      ├─ BoardPage.tsx
      ├─ PlaceCard.tsx
      ├─ CoverFallback.tsx
      ├─ MapPage.tsx         # leaflet 직접 사용 + 폴라로이드 핀
      ├─ PlaceModal.tsx      # 추가/수정 + 캡처 자동 추출 + JSON 대체
      └─ ApiKeyModal.tsx     # Vision API 키 설정
```

## 🧪 기술 메모

- **의존성**: `react@18`, `react-dom@18`, `leaflet@1.9`, `@types/leaflet`, `vite@6`, `typescript`, `@vitejs/plugin-react`
- `react-leaflet`은 React 18/19 peer dependency 충돌이 잦아 사용하지 않았고, `MapPage.tsx`의 `useEffect`에서 `L.map` / `L.tileLayer` / `L.marker(L.divIcon(...))`를 직접 다룹니다. (StrictMode에서도 깨지지 않게 cleanup에서 `map.remove()` 처리)
- 지도 타일은 OpenStreetMap 공개 타일(`https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png`)을 사용합니다. 대량 트래픽에는 OSM 타일 사용 정책을 확인하세요.
- 모든 데이터는 브라우저 `localStorage`에만 저장됩니다. (`coco_place_v1` = 장소 목록, `coco_place_api_keys_v1` = API 키)
