# 자소서 작업실

회사 분석, 지원 직무와 관련된 경험, 입사 후 포부를 모아 **ChatGPT에 붙여넣을 자기소개서 프롬프트**를 만드는 정적 웹 도구입니다. 브라우저에서 프롬프트를 만들고 입력 내용을 저장합니다.

## 주요 기능

- 회사의 오늘·내일·가치관과 조사 출처를 정리합니다.
- 지원동기에 사용할 경험을 선택하고, ChatGPT에 상황·과제·행동·결과(STAR)에서 보완할 부분을 짚도록 요청합니다.
- 입사 후 1년 계획, 3~5년 계획, 장기 비전까지 포함한 프롬프트를 한 번에 복사합니다.

처음 이용할 때는 사이트 상단의 **예시 불러오기**로 세 단계의 입력 예시를 확인할 수 있습니다. 각 입력란과 복사 방법은 사이트 상단의 **사용법**에 안내되어 있습니다. [사용법 문서](docs/guide.md)

## 참고 자료

기업 조사 내용을 지원 직무와 경험에 연결하는 방법은 다음 게시글을 참고했습니다. [원문 게시글 · 자소서 지원동기 쓰는법 with AI 자소서 ver 2.0 beta](https://gall.dcinside.com/mgallery/board/view/?id=electricity2&no=1365)

## 로컬 실행

Ruby 3.3과 Python 3가 설치된 환경에서 저장소 루트에서 다음 명령을 실행합니다.

```sh
ruby scripts/build_pages.rb
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

서버가 시작되면 로컬 사이트를 엽니다. [자소서 작업실 로컬 미리보기](http://127.0.0.1:8000/)

## 파일 구성

- `public/`에 입력 화면, 스타일, 프롬프트 생성 코드가 있습니다.
- `docs/guide.md`를 수정하면 사이트의 **사용법** 내용이 바뀝니다.
- `scripts/build_pages.rb`는 `public/`의 웹 파일을 복사하고 사용법 문서를 `dist/guide.html`로 변환합니다.

## GitHub Pages 배포

1. 저장소의 **Settings → Pages → Build and deployment → Source**에서 **GitHub Actions**를 선택합니다.
2. `main`에 변경 사항을 푸시하면 `.github/workflows/pages.yml`이 `dist/`를 빌드하고 배포합니다. 수동으로 실행하려면 **Actions → Deploy to GitHub Pages → Run workflow**를 선택합니다.
3. 배포가 끝나면 워크플로의 `github-pages` 환경에 표시된 주소로 접속합니다.
