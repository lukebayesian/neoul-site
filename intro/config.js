// 누구나 볼 수 있는 파일이다. 암호나 키를 넣지 않는다.
// TODO: 너울 전용 새 스프레드시트의 Apps Script 웹 앱 주소(…/exec)를 넣는다(README.md 참고).
//       nvtms 나 기존 너울 설문의 주소를 쓰지 않는다. 비워 두면 "미리보기 모드"로, 아무것도 저장하지 않는다.
window.NEOUL_ENDPOINT = 'https://script.google.com/macros/s/AKfycbyP_6cuSBSYG0Sk1fhe9mU2McofR3pcrmkhLmIsBybDZaAe4NpT4lFLRVf9siYSVSH_Tg/exec';

// 개인정보 안내에 나오는 운영자 정보. TODO(임시 값): 연락처 파기 기한. 바꾸면 index.html 안내도 확인한다.
window.NEOUL_OPERATOR = { name: '박슬기', email: 'lukebayesian@gmail.com', keepUntil: '2027년 3월 20일' };
