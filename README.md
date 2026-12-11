# Heads Down

폰만 보고 걷는 스몸비가 물이 차오르는 밤의 빌딩을 올라가는 3D 브라우저 게임이에요. 게임 화면은 영어예요.
3D 등반 점프와 화면 속 폰 미니게임을 동시에 해야 해요.

- 사이트: https://csk112514.github.io/phoneclimb/
- 게임 바로 하기: https://csk112514.github.io/phoneclimb/play/
- 조작: WASD 이동, Space 점프, ↑ 또는 J 폰 게임 점프 (터치·게임패드 지원)

## 사이트 구조

사이트는 [Astro](https://astro.build)로 만들고, 게임은 `/play/` 아래에 빌드 없이 그대로 올라가요.

| 주소 | 파일 |
|---|---|
| `/` 첫 화면 (게임 소개 + 플레이 버튼) | `src/pages/index.astro` |
| `/play/` 게임 | `public/play/` |
| `/about/` 소개 | `src/pages/about.astro` |
| `/privacy/` 개인정보처리방침 | `src/pages/privacy.astro` |
| `/contact/` 문의 | `src/pages/contact.astro` |
| `/blog/` 블로그 목록, `/blog/글이름/` 글 | `src/content/blog/*.md` |

모든 페이지(게임 제외)는 `src/layouts/Base.astro` 레이아웃(머리글, 바닥글)과 `src/styles/site.css`를 같이 써요.
새 페이지는 `src/pages/`에 `.astro` 파일을 하나 추가하면 돼요.

### 블로그 글 쓰기

`src/content/blog/`에 마크다운 파일을 하나 만들면 `/blog/파일이름/` 페이지가 생기고 목록과 첫 화면에 자동으로 올라가요.

```md
---
title: 글 제목
description: 목록과 검색 결과에 보일 한 줄 요약
date: 2026-12-20
draft: false   # true면 공개하지 않음
---

본문을 마크다운으로 써요.
```

## 게임 폴더 구조

```
public/play/index.html     화면 뼈대(HUD, 메뉴, 폰)
public/play/css/           화면 스타일, 글꼴 등록
public/play/js/main.js     게임 본체 (렌더링, 물리, 폰 미니게임, 오디오)
public/play/js/assets.js   3D 모델(glTF) 불러오기, 재채색 도구
public/play/js/hero.js     주인공 모델과 애니메이션
public/play/fonts/         직접 호스팅하는 글꼴 (영문 서브셋)
public/play/vendor/three/  three.js r160 와 GLTFLoader (직접 호스팅)
public/play/assets/        CC0 3D 모델과 효과음
CREDITS.md                 사용한 에셋과 라이선스
```

## 내 컴퓨터에서 실행

```
npm install
npm run dev
```

그다음 터미널에 나온 주소(보통 http://localhost:4321/phoneclimb/)로 접속하세요. 게임은 `/phoneclimb/play/`예요.

## 배포 (GitHub Pages)

`main` 브랜치에 푸시하면 `.github/workflows/pages.yml`이 사이트를 빌드해서 배포해요. 게임 파일 주소에는 커밋 버전이 자동으로 붙어서 새 버전이 바로 보여요.
처음 한 번은 저장소 **Settings → Pages → Build and deployment → Source**를 **GitHub Actions**로 바꿔 주세요.

### 내 도메인 연결하기

1. `public/CNAME` 파일을 만들고 도메인 한 줄만 적어요 (예: `headsdown.kr`). 사이트 주소와 경로는 이 파일을 보고 자동으로 바뀌어요.
2. 도메인 업체의 DNS에 GitHub Pages 주소를 등록해요 ([GitHub 안내](https://docs.github.com/ko/pages/configuring-a-custom-domain-for-your-github-pages-site)).
3. 저장소 **Settings → Pages → Custom domain**에 같은 도메인을 넣고 **Enforce HTTPS**를 켜요.

## 크레딧

[CREDITS.md](CREDITS.md)를 보세요.
