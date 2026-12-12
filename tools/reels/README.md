# 릴스 자동 녹화 도구

봇이 Heads Down을 실제로 플레이하는 장면을 가상 시간으로 한 프레임씩 찍어서, 컴퓨터 성능과 상관없이 끊김 없는 1080×1920 30fps 세로 영상을 만들어요. 게임 효과음도 같은 타이밍으로 다시 합성해요.

```
python3 tools/reels/prepare.py                 # /tmp/hdgame 에 녹화용 게임 사본
npx http-server /tmp/hdgame -p 8123 -s &       # 사본을 로컬에서 띄움
npm i -g playwright && npx playwright install chromium
NODE_PATH=$(npm root -g) node tools/reels/rec.js full3 62 '{"seed":3}'  # /tmp/frames/full3/ 에 프레임
python3 tools/reels/compose.py spec.json       # 자막 + 효과음 입혀서 mp4
```

`rec.js` 옵션 (세 번째 인자, JSON)

| 옵션 | 뜻 |
|---|---|
| `seed` | 폰 게임 장애물 순서 |
| `diff` | 0 쉬움, 1 보통, 2 어려움 |
| `phoneOffAt` | 이 초부터 폰 게임을 안 함 (폰 속 아이가 넘어지는 장면) |
| `fallAt` | 이 초부터 탑 바깥쪽으로 걸어가서 떨어짐 |
| `shotFrom` | 이 초부터 스크린샷 저장 (앞부분은 계산만) |
| `w`, `h`, `dpr` | 화면 크기. 기본 720×1280 ×1.5 = 1080×1920. 가로는 1200×675 ×1.6 (1280 이상이면 광고 칸이 생김) |

`compose.py` 의 spec 예시는 `specs.json` 을 보세요.
