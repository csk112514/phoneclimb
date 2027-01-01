# Heads Down

폰만 보고 걷는 스몸비가 물이 차오르는 밤의 빌딩을 올라가는 3D 브라우저 게임이에요. 영어권 사용자 대상이라 게임과 사이트의 모든 화면은 영어예요.
3D 등반 점프와 화면 속 폰 미니게임을 동시에 해야 해요.

- 사이트 (Odd Lemma 게임 모음): https://oddlemma.com/
- Heads Down 소개: https://oddlemma.com/heads-down/
- 게임 바로 하기: https://oddlemma.com/heads-down/play/
- 조작: WASD 이동, Space 점프, ↑ 또는 J 폰 게임 점프 (터치·게임패드 지원)

## 사이트 구조

사이트는 Odd Lemma라는 이름의 게임 모음이에요. [Astro](https://astro.build)로 만들고, 게임은 각자 `/<게임>/play/` 아래에 빌드 없이 그대로 올라가요.

| 주소 | 파일 |
|---|---|
| `/` 첫 화면 (Odd Lemma, 게임 목록) | `src/pages/index.astro` |
| `/heads-down/` Heads Down 소개 | `src/pages/heads-down/index.astro` |
| `/heads-down/play/` 게임 | `public/heads-down/play/` |
| `/lofi-walk/` Lofi Walk 소개 | `src/pages/lofi-walk/index.astro` |
| `/lofi-walk/play/` 게임 (HTML 한 파일 + `vendor/`) | `public/lofi-walk/play/` |
| `/sixfold/` SIXFOLD 소개 | `src/pages/sixfold/index.astro` |
| `/sixfold/play/` 게임 (Vite 빌드 결과, 소스는 csk112514/sixfold) | `public/sixfold/play/` |
| `/dual-runner/` Dual Runner 소개 | `src/pages/dual-runner/index.astro` |
| `/dual-runner/play/` 게임 (Vite 빌드 결과) | `public/dual-runner/play/` |
| `/dribble-rush/` Dribble Rush 소개 | `src/pages/dribble-rush/index.astro` |
| `/dribble-rush/play/` 게임 (Vite 빌드 결과) | `public/dribble-rush/play/` |
| `/chessboxing/` Chess Boxing..? 소개 | `src/pages/chessboxing/index.astro` |
| `/chessboxing/play/` 게임 (Godot 4.7 웹 빌드, 소스는 csk112514/chessboxing) | `public/chessboxing/play/` |
| `/swipe-rpg/` Swipe RPG 소개 | `src/pages/swipe-rpg/index.astro` |
| `/swipe-rpg/play/` 게임 (Godot 4.7 웹 빌드, 소스는 csk112514/SwipeRPG의 `tools/build_web.sh`) | `public/swipe-rpg/play/` |
| `/man-vs-mammoth/` Man vs Mammoth 소개 | `src/pages/man-vs-mammoth/index.astro` |
| `/man-vs-mammoth/play/` 게임 (Godot 4.7 웹 빌드, 소스는 csk112514/PrimSim의 `tools/build_web.sh`, 친구와 하기의 방 서버는 같은 저장소의 `server/`) | `public/man-vs-mammoth/play/` |
| `/tap-or-boom/` Tap or Boom 소개 | `src/pages/tap-or-boom/index.astro` |
| `/tap-or-boom/play/` 게임 (Godot 4.7 웹 빌드, 소스는 csk112514/Heads-Down의 `tools/build_web.sh`) | `public/tap-or-boom/play/` |
| `/crespo/` The Forest of Crespo 소개 | `src/pages/crespo/index.astro` |
| `/crespo/play/` 게임 (Godot 4.7 웹 빌드, 소스는 비공개) | `public/crespo/play/` |
| `/play/` 옛 주소, 새 주소로 넘겨줌 | `public/heads-down/play/index.html` |
| `/about/` 소개 (맨 아래 숨은 버튼 ∎ → Math Sculpt) | `src/pages/about.astro` |
| `/math-sculpt/` Math Sculpt (게임 목록에 없음, 검색 제외 `noindex`, Vite 빌드 결과를 `BASE_PATH=/math-sculpt/`로 빌드) | `public/math-sculpt/` |
| `/privacy/` 개인정보처리방침 | `src/pages/privacy.astro` |
| `/contact/` 문의 | `src/pages/contact.astro` |

모든 페이지(게임 제외)는 `src/layouts/Base.astro` 레이아웃(머리글, 바닥글)과 `src/styles/site.css`를 같이 써요.
새 페이지는 `src/pages/`에 `.astro` 파일을 하나 추가하면 돼요.
새 게임은 `public/<게임>/play/`에 게임을, `src/pages/<게임>/index.astro`에 소개 화면을 두고 `src/pages/index.astro`의 `games` 목록에 한 줄 추가해요.

### 광고 자리

광고 자리는 Odd Lemma 첫 화면에 한 곳(게임 목록 아래), Heads Down 소개 화면에 두 곳(큰 그림 아래, 마지막 Play 버튼 위) 있어요. 지금은 비어 있어서 화면에 보이지 않아요.
AdSense 승인 후 `src/ads.ts`에 `ADSENSE_CLIENT`(ca-pub-...)와 자리별 slot 번호를 넣으면 광고가 나와요. 그 전에 개인정보처리방침의 광고 항목을 갱신하세요.

## 게임 폴더 구조

```
public/heads-down/play/index.html     화면 뼈대(HUD, 메뉴, 폰)
public/heads-down/play/css/           화면 스타일, 글꼴 등록
public/heads-down/play/js/main.js     게임 본체 (렌더링, 물리, 폰 미니게임, 오디오)
public/heads-down/play/js/assets.js   3D 모델(glTF) 불러오기, 재채색 도구
public/heads-down/play/js/hero.js     주인공 모델과 애니메이션
public/heads-down/play/fonts/         직접 호스팅하는 글꼴 (영문 서브셋)
public/heads-down/play/vendor/three/  three.js r160 와 GLTFLoader (직접 호스팅)
public/heads-down/play/assets/        CC0 3D 모델과 효과음
CREDITS.md                 사용한 에셋과 라이선스
```

## 내 컴퓨터에서 실행

```
npm install
npm run dev
```

그다음 터미널에 나온 주소(보통 http://localhost:4321/)로 접속하세요. 게임은 `/heads-down/play/`예요.

## 배포 (GitHub Pages)

`main` 브랜치에 푸시하면 `.github/workflows/pages.yml`이 사이트를 빌드해서 배포해요. 게임 파일 주소에는 커밋 버전이 자동으로 붙어서 새 버전이 바로 보여요.
처음 한 번은 저장소 **Settings → Pages → Build and deployment → Source**를 **GitHub Actions**로 바꿔 주세요.

### 내 도메인 연결하기

1. `public/CNAME` 파일에 도메인 한 줄만 적어요 (지금은 `oddlemma.com`). 사이트 주소와 경로는 이 파일을 보고 자동으로 바뀌어요.
2. 도메인 업체의 DNS에 GitHub Pages 주소를 등록해요 ([GitHub 안내](https://docs.github.com/ko/pages/configuring-a-custom-domain-for-your-github-pages-site)).
3. 저장소 **Settings → Pages → Custom domain**에 같은 도메인을 넣고 **Enforce HTTPS**를 켜요.

## 크레딧

[CREDITS.md](CREDITS.md)를 보세요.
