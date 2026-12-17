/* global window, document, AbortController */
// 합계 화면. 서버에서 받은 값은 모두 textContent 로만 넣는다(innerHTML 금지).
(function () {
  const endpoint = window.NEOUL_ENDPOINT || '';
  const dashboard = document.querySelector('#dashboard');
  const form = document.querySelector('#key-form');
  const error = document.querySelector('#key-error');
  const button = document.querySelector('#load');

  const ROLES = { owner: '사장님·운영자', worker: '직원', customer: '손님' };
  const PILOT = { owner: '유료 시범 신청', worker: '시범 참여 의사', customer: '가입 의향' };
  const TITLES = {
    position: '역할', venue: '매장 형태', staff: '일하는 사람 수', pos: 'POS 사용', close_time: '마감에 걸린 시간',
    mismatch: '장부와 안 맞은 횟수', found: '원인을 찾은 방법', regular_share: '단골 매출 비중', churn_notice: '끊긴 단골을 알아차린 때',
    spend: '월 지출', price_cheap: '가격: 너무 싸다', price_good: '가격: 괜찮다', price_high: '가격: 비싸지만 고려', price_too_high: '가격: 너무 비싸다',
    pilot_tier: '유료 시범 선택', job: '하는 일', employment: '근무 형태', schedule_how: '근무 희망 전달', recount: '다시 세는 시간',
    phone: '휴대폰을 볼 수 있는 때', memo: '단골 취향 기억', ten_sec: '10초 입력', pilot: '4주 시범',
    reason: '온 이유', before_info: '알고 싶었던 정보', hesitate: '가입을 망설이는 이유', notify_name: '알림의 매장 이름',
    go_home: '귀가 방법', benefit: '다시 오게 하는 혜택', join: '별명 멤버십',
  };
  const EVENTS = {
    view: '방문', cta_nav: '버튼: 상단 메뉴', cta_hero: '버튼: 첫 화면', cta_float_survey: '버튼: 떠 있는 버튼',
    cta_offer_close: '버튼: 마감 돕기', cta_offer_sales: '버튼: 매출 늘리기', pick_owner: '사장님 설문 열기',
    pick_worker: '직원 설문 열기', pick_customer: '손님 설문 열기', survey_start: '답하기 시작', step_2: '2단계 도달',
    step_3: '3단계 도달', scroll_75: '75% 이상 읽음',
  };

  function add(parent, tag, value, className) {
    const element = document.createElement(tag);
    if (value !== undefined && value !== '') element.textContent = String(value);
    if (className) element.className = className;
    parent.appendChild(element);
    return element;
  }

  function table(parent, headers, rows) {
    const node = add(add(parent, 'div', '', 'table-scroll'), 'table');
    const head = add(add(node, 'thead'), 'tr');
    headers.forEach((label) => { add(head, 'th', label).scope = 'col'; });
    const body = add(node, 'tbody');
    rows.forEach((cells) => {
      const row = add(body, 'tr');
      cells.forEach((cell) => add(row, 'td', cell));
    });
  }

  const percent = (part, whole) => (whole ? `${((part / whole) * 100).toFixed(1)}%` : '-');

  function render(data) {
    dashboard.textContent = '';
    add(dashboard, 'h2', '유입 경로별');
    add(dashboard, 'p', '테스트 기록은 뺐습니다. 비율은 제출 ÷ 방문입니다.', 'note');
    table(dashboard, ['경로', '방문', '사장님', '그중 신청', '직원', '손님', '제출 비율'],
      data.sources.map((s) => [s.source, s.views, s.owner, s.ownerPilot, s.worker, s.customer,
        percent(s.owner + s.worker + s.customer, s.views)]));

    add(dashboard, 'h2', '클릭과 단계 (방문 수)');
    table(dashboard, ['동작', '방문 수'], Object.keys(EVENTS).map((key) => [EVENTS[key], data.events[key] || 0]));

    Object.keys(ROLES).forEach((role) => {
      const result = data.roles[role];
      add(dashboard, 'h2', `${ROLES[role]} ${result.total}건 · ${PILOT[role]} ${result.pilot}건`);
      if (!result.total) return;
      Object.keys(result.counts).forEach((key) => {
        const card = add(dashboard, 'section', '', 'q');
        add(card, 'p', TITLES[key] || key, 'q-title');
        table(card, ['보기', '응답', '비율'], Object.keys(result.counts[key])
          .map((value) => [value, result.counts[key][value], percent(result.counts[key][value], result.total)]));
      });
    });
  }

  const MESSAGES = {
    key: '암호가 맞지 않습니다.',
    locked: '여러 번 틀려 잠겼습니다. 15분 뒤에 다시 눌러 주세요.',
    setup: '서버에 암호(OWNER_KEY, 12자 이상)가 설정되지 않았습니다.',
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    error.textContent = '';
    dashboard.textContent = '';
    const key = form.elements.key.value;
    if (!endpoint) {
      error.textContent = '미리보기 모드입니다. 저장 주소가 없어 결과가 없습니다.';
      return;
    }
    if (!key) {
      error.textContent = '암호를 입력해 주세요.';
      return;
    }
    button.disabled = true;
    button.textContent = '불러오는 중…';
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 20000);
    try {
      // 암호가 주소(URL)에 남지 않도록 POST 본문으로 보낸다.
      const response = await window.fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ type: 'results', key }),
        signal: controller.signal,
      });
      const result = await response.json();
      if (result.ok) render(result);
      else error.textContent = MESSAGES[result.error] || '결과를 불러오지 못했습니다.';
    } catch {
      error.textContent = '결과를 불러오지 못했습니다. 잠시 후 다시 눌러 주세요.';
    } finally {
      window.clearTimeout(timer);
      button.disabled = false;
      button.textContent = '결과 보기';
    }
  });
})();
