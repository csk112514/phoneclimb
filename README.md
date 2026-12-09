# Heads Down

폰만 보고 걷는 스몸비가 물이 차오르는 밤의 빌딩을 올라가는 3D 브라우저 게임이에요. 게임 화면은 영어예요.
3D 등반 점프와 화면 속 폰 미니게임을 동시에 해야 해요.

- 플레이: https://csk112514.github.io/phoneclimb/
- 조작: WASD 이동, Space 점프, ↑ 또는 J 폰 게임 점프 (터치·게임패드 지원)

## 폴더 구조

```
index.html            화면 뼈대(HUD, 메뉴, 폰)
css/style.css         화면 스타일
css/fonts.css         글꼴 등록
js/main.js            게임 본체 (렌더링, 물리, 폰 미니게임, 오디오)
js/assets.js          3D 모델(glTF) 불러오기, 재채색 도구
js/hero.js            주인공 모델과 애니메이션
fonts/                직접 호스팅하는 글꼴 (영문 서브셋)
vendor/three/         three.js r160 와 GLTFLoader (직접 호스팅)
assets/models/        CC0 3D 모델 (Kenney: 캐릭터, 발판, 건물, 고층빌딩, 차 / Quaternius: 실외기)
CREDITS.md            사용한 에셋과 라이선스
```

빌드 과정은 없어요. 정적 파일 그대로 올리면 돼요.

## 내 컴퓨터에서 실행

ES 모듈과 glTF는 `file://`로 열면 막히니까 간단한 서버로 열어 주세요.

```
python3 -m http.server 8000
```

그다음 http://localhost:8000 에 접속하세요.

## 배포 (GitHub Pages)

`main` 브랜치에 푸시하면 `.github/workflows/pages.yml`이 자동으로 배포해요.
처음 한 번은 저장소 **Settings → Pages → Build and deployment → Source**를 **GitHub Actions**로 바꿔 주세요.

## 크레딧

[CREDITS.md](CREDITS.md)를 보세요.
