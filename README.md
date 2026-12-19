# 너울 소개·설문 페이지 (로컬 초안)

주소: `https://lukebayesian.github.io/neoul-site/intro/`

| 파일 | 내용 |
|---|---|
| `intro/index.html` | 소개 페이지와 설문 3종(사장님 12, 직원 8, 손님 7문항) |
| `intro/results.html` | 합계 화면(암호 필요, 소개 페이지에 링크 없음) |
| `intro/config.js` | 저장 주소, 운영자 정보. 비밀 값 금지 |
| `apps-script/Code.gs` | 저장·합계 서버. GitHub Pages 가 아니라 Apps Script 에 붙여 넣는다 |

## 내 PC에서 보기 (PowerShell, 한 줄)

```powershell
python -m http.server 8177 --bind 127.0.0.1 --directory .
```

<http://127.0.0.1:8177/intro/> 를 연다. `config.js` 의 주소가 비어 있으면 **미리보기 모드**라 아무것도 저장하지 않는다.

## 저장 연결

nvtms 와 기존 너울 설문의 시트·스크립트를 **쓰지 않고 새로 만든다.**

1. <https://sheets.google.com> 에서 "빈 스프레드시트"를 만들고 이름을 `neoul-site 설문` 으로 바꾼다. 공유는 "제한됨"(나만)으로 둔다.
2. 메뉴 [확장 프로그램 > Apps Script]를 누른다. `Code.gs` 의 내용을 모두 지우고 `apps-script/Code.gs` 전체를 붙여 넣은 뒤 저장(디스크 아이콘)한다.
3. 왼쪽 톱니바퀴 [프로젝트 설정] > 맨 아래 [스크립트 속성] > [스크립트 속성 추가]. 속성 `OWNER_KEY`, 값은 **12자 이상**의 새 암호(다른 곳에서 쓰지 않는 것). 저장한다. 암호는 비밀번호 관리자에만 보관하고 파일에 적지 않는다.
4. 오른쪽 위 [배포] > [새 배포] > 톱니바퀴에서 [웹 앱] 선택. 실행 계정 "나", 액세스 권한 "모든 사용자" > [배포]. 처음이면 권한 승인 창이 뜬다.
5. 나온 `…/exec` 주소를 복사해 `intro/config.js` 의 `window.NEOUL_ENDPOINT = '';` 따옴표 안에 넣는다.
6. 확인: `…/intro/?src=test` 로 접속해 설문을 하나 제출한다. 시트에 `events`, `owner`(또는 `worker`, `customer`) 탭이 생기고 `test` 칸이 `Y` 이면 정상이다. `test` 기록은 합계에서 빠진다.
7. `…/intro/results.html` 에서 암호를 넣어 합계가 열리는지, 틀린 암호가 거절되는지 확인한다.

`Code.gs` 를 고치면 [배포 > 배포 관리 > 연필 > 버전: 새 버전 > 배포]를 해야 반영된다(주소는 그대로).

암호를 5번 틀리면 15분 잠긴다(맞는 암호도 거절). 바로 풀려면 스크립트 속성의 `LOCK_UNTIL` 을 지운다.

## 채널별 링크

`?src=` 뒤에는 영어 소문자·숫자·`_` 30자까지 쓴다. 새 이름도 그 이름 그대로 합계에 나온다. 없으면 `direct`, 형식이 다르면 `other`.

| 채널 | 링크 |
|---|---|
| 인스타그램 | `https://lukebayesian.github.io/neoul-site/intro/?src=instagram` |
| 틱톡 | `https://lukebayesian.github.io/neoul-site/intro/?src=tiktok` |
| 이메일 | `https://lukebayesian.github.io/neoul-site/intro/?src=email` |
| 카카오 오픈채팅 | `https://lukebayesian.github.io/neoul-site/intro/?src=kakao_open` |
| 네이버 카페 | `https://lukebayesian.github.io/neoul-site/intro/?src=naver_cafe` |
| 방별로 나누기(예) | `https://lukebayesian.github.io/neoul-site/intro/?src=kakao_open_anyang` |
| 내 시험 | `https://lukebayesian.github.io/neoul-site/intro/?src=test` |

## 임시 값 (확정되면 바꾸기, 코드에 TODO 표시)

- 유료 시범 월 4만 9천 원(49,000원, 화면 글자만 바꿨고 저장되는 내부 이름은 "4.9만" 그대로): `intro/index.html`(요금 카드, 12번 보기, 신청 버튼의 `data-offer`), `apps-script/Code.gs`(`PILOT_VALUES`)
- 연락처 파기 2027-03-20: `intro/config.js`. 날짜가 되면 시트의 `nickname`, `contact` 칸을 직접 지운다(자동 삭제 없음).
- `noindex`: `intro/index.html`. 공개 홍보를 시작할 때 지운다.

## 알려진 한계

- 누구나 저장 주소로 요청할 수 있다. 정해진 값만 받고 1분 120건에서 끊지만, 같은 사람의 반복 제출이나 가짜 응답은 막지 못한다.
- 누군가 일부러 암호를 틀려 합계 화면을 잠글 수 있다(자료는 안전하다).
- 저장 시트를 보는 사람은 답변 한 건 한 건과 직접 쓴 글을 볼 수 있다. 직원·손님 답변은 날짜만 남기지만 응답이 적으면 누구인지 짐작될 수 있으니 시트를 공유하지 않는다.
