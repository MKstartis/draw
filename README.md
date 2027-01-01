# draw

웹프로그래밍 팀 프로젝트로 만든 HTML, CSS, JavaScript 그림판 사이트입니다. 로그인과 회원가입 화면, 그림판, 일기장 화면이 들어 있습니다. 별도 서버나 빌드 도구 없이 브라우저에서 바로 열어서 씁니다.

그림판 기능은 `main.html`과 `app.js`에 있습니다. 캔버스에 그림을 그리고, 색과 펜 굵기를 바꾸거나, 배경 채우기, 지우개, 되돌리기, 전체 지우기, PNG 저장, 이미지 불러오기를 쓸 수 있습니다.

## 실행 방법

1. 이 저장소를 내려받습니다.
2. `main.html`을 브라우저로 엽니다. 로그인 화면부터 보려면 `index.html`을 엽니다.

`python3 -m http.server 8000` 같은 로컬 서버로 열어도 됩니다.

## 폴더 구성

| 파일 | 설명 |
| --- | --- |
| `main.html` | 그림판 화면과 도구 버튼 |
| `app.js` | 캔버스 그리기, 색 선택, 굵기 조절, 채우기, 지우개, 되돌리기, 저장 로직 |
| `login.js` | 로그인과 회원가입 입력 검사 |
| `index.html`, `sign.html` | 로그인과 회원가입 화면 |
| `doc1.html`, `doc.html`, `view.html` | 일기장 목록, 글쓰기, 보기 화면 |
| `style.css`, `reset.css` | 화면 스타일 |
| `background.jpg`, `team.jpg` | 배경과 일기장 예시 이미지 |
| `tests/app.test.js` | 가짜 DOM으로 `app.js` 동작을 확인하는 Node 테스트 |

## 그림판 기능

- 색 팔레트에서 색을 고르면 펜 색과 채우기 색이 같이 바뀝니다.
- 슬라이더로 펜 굵기를 0.1부터 10까지 조절합니다.
- `Fill` 버튼을 누르면 캔버스를 고른 색으로 채우고, `Paint`로 바꾸면 다시 그리기로 돌아갑니다.
- 화면 크기에 따라 캔버스가 작게 보여도 보이는 위치 그대로 그려집니다.
- 마우스로 누르기만 해도 점이 찍히고, 모바일에서는 손가락으로 그립니다.
- `Erase` 버튼으로 지우개를 켜고 끕니다. 지우개는 흰색으로 칠해 지우고, 빠르게 움직여도 끊기지 않게 이어서 지웁니다.
- `Undo`는 바로 전 단계로 돌아갑니다. 최근 30단계까지 기억합니다. 되돌리기를 연달아 눌러도 늦게 끝난 복원이 새 그림을 덮지 않습니다.
- `Remove`는 캔버스를 흰색으로 비웁니다. 되돌리기로 복구할 수 있습니다.
- 지우개, `Remove`, 이미지 불러오기를 쓴 뒤에도 골라 둔 색이 채우기 색으로 그대로 남습니다.
- `Save`는 이름을 입력받아 PNG 파일로 내려받습니다.
- 파일 선택으로 이미지를 고르면 그 이미지를 캔버스 크기에 맞춰 그립니다.

## 구현 메모

- 되돌리기는 `canvas.toDataURL()`로 캔버스 상태를 저장해 두고 다시 그리는 방식이라 메모리를 꽤 씁니다. 그래서 최근 30개만 남깁니다.
- 캔버스는 내부 크기가 700x700인데 CSS로 화면 너비의 70%에 맞춰 줄여 보여 줍니다. 그래서 포인터 좌표는 `getBoundingClientRect()` 값으로 비율을 계산해 캔버스 좌표로 바꿉니다.
- 테스트는 `node --test tests/app.test.js`로 실행합니다. 추가 패키지는 필요 없습니다.
- 로그인과 회원가입은 브라우저에서만 도는 예제라 실제 계정 확인 없이 빈칸인지만 검사하고 페이지를 넘깁니다. 비밀번호를 포함한 입력값을 콘솔에 찍지 않고, 공백만 넣은 경우도 빈칸으로 봅니다.
- 일기장 화면은 화면 구성만 있고 글 저장 기능은 없습니다.

## English

A small HTML canvas drawing board made for a web programming team project. It has login and sign up pages, a drawing page, and a diary mockup. Open `main.html` in a browser to use the drawing board: pick a color, draw on the canvas, change brush size, fill the background, erase, undo up to 30 steps, clear, load an image, or save as PNG. The chosen color stays as the fill color after erasing, clearing, or loading an image. The drawing position is corrected for the scaled canvas size, a single click leaves a dot, and touch input works. Run `node --test tests/app.test.js` to check the drawing logic. No build step or server is needed.

## 日本語

ウェブプログラミングのチーム制作で作った HTML キャンバスお絵かきアプリです。`main.html` をブラウザで開くだけで使えます。色の選択、筆の太さの変更、背景の塗りつぶし、消しゴム、元に戻す、全消去、画像の読み込み、PNG 保存に対応しています。消しゴムや全消去、画像の読み込みの後も選んだ色は塗りつぶしの色としてそのまま残ります。画面サイズでキャンバスが縮んで表示されても位置はそのまま描かれ、1 回押すだけでも点が打てて、タッチ入力にも対応しています。動作確認は `node --test tests/app.test.js` で実行できます。
