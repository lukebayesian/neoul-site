// 너울 소개·설문 페이지 전용. 새 Google 스프레드시트의 [확장 프로그램 > Apps Script]에 붙여 넣는다.
// 결과 화면 암호는 코드에 적지 않는다. [프로젝트 설정 > 스크립트 속성]에 OWNER_KEY(12자 이상)를 만든다.
// 시트 "events", "owner", "worker", "customer" 는 처음 요청이 올 때 자동으로 만들어진다.

// 문항별로 받을 수 있는 값. intro/index.html 의 보기와 같아야 한다.
const PRICES = ['1만 원', '2만 원', '3만 원', '5만 원', '7만 원', '10만 원', '15만 원', '20만 원 이상'];
// TODO(임시 값): 유료 시범 가격 월 4만 9천 원(49,000원). 아래 "4.9만" 은 시트에 저장되는 내부 이름이다. 바꾸면 index.html 의 value·data-offer 도 함께 바꾼다.
const PILOT_VALUES = {
  owner: { key: 'pilot_tier', values: ['마감 돕기 4.9만', '매출 늘리기 4.9만'] },
  worker: { key: 'pilot', values: ['참여', '사장님 동의 시'] },
  customer: { key: 'join', values: ['바로 가입', '조건부'] },
};

const SPEC = {
  owner: {
    choices: {
      position: ['대표', '운영 책임자', '기타'],
      venue: ['클럽', '나이트', '포차·펍', '모던바', '혼술바', '기타'],
      staff: ['3명 이하', '4~9명', '10명 이상'],
      pos: ['사용', '미사용'],
      adult: ['확인'],
      close_time: ['30분 미만', '30분~1시간', '1~2시간', '2시간 이상'],
      mismatch: ['0회', '1~3회', '4~8회', '9회 이상'],
      found: ['POS·장부 재확인', '직원에게 확인', '다시 실사', '못 찾음', '해당 없음'],
      regular_share: ['20% 미만', '20~40%', '40~60%', '60% 이상'],
      churn_notice: ['1주 안', '한 달 안', '몇 달 뒤', '모름'],
      spend: ['0원', '3만 원 미만', '3~10만 원', '10만 원 이상'],
      price_cheap: PRICES,
      price_good: PRICES,
      price_high: PRICES,
      price_too_high: PRICES,
      pilot_tier: PILOT_VALUES.owner.values.concat(['설명 듣고 결정', '의향 없음']),
    },
    text: { why: 300 },
    contact: true,
  },
  worker: {
    choices: {
      job: ['바텐더', '홀', '안내', '매니저', '기타'],
      employment: ['정규', '시간제'],
      adult: ['확인'],
      schedule_how: ['단톡방', '개인 메시지', '종이 근무표', '앱', '정해진 대로'],
      recount: ['안 함', '15분 미만', '15~30분', '30분 이상'],
      phone: ['언제나', '쉬는 시간', '마감 후', '거의 불가'],
      memo: ['외움', '휴대폰 메모', '종이 장부', '안 함'],
      ten_sec: ['매일 가능', '사장님이 요청하면', '귀찮을 것'],
      pilot: PILOT_VALUES.worker.values.concat(['안 함']),
    },
    text: { comment: 300 },
    contact: true,
  },
  customer: {
    choices: {
      adult: ['확인'],
      reason: ['대화', '술', '음악', '새로운 사람', '기타'],
      before_info: ['혼잡도', '메뉴·품절', '음악·행사', '가격', '없음'],
      hesitate: ['방문 노출', '알림', '연락처', '앱 설치', '없음'],
      notify_name: ['괜찮음', '숨겨야', '알림 싫음'],
      go_home: ['대중교통', '택시', '대리운전', '도보', '숙소'],
      benefit: ['할인권', '키핑 알림', '등급·도장', '행사 공지', '없음'],
      join: PILOT_VALUES.customer.values.concat(['안 함']),
    },
    text: { comment: 300 },
    contact: false,
  },
};

const EVENTS = [
  'view', 'cta_nav', 'cta_hero', 'cta_float_survey', 'cta_offer_close', 'cta_offer_sales',
  'pick_owner', 'pick_worker', 'pick_customer', 'survey_start', 'step_2', 'step_3', 'scroll_75',
];

const MAX_BODY = 5000;
const MAX_WRITES_PER_MINUTE = 120; // 도배를 막는 전체 한도
const MAX_FAILS = 5; // 암호를 이만큼 틀리면 잠근다
const LOCK_MINUTES = 15;
const MIN_KEY_LENGTH = 12;
const MAX_SOURCES = 40;

function doPost(e) {
  const lock = LockService.getScriptLock();
  let locked = false;
  try {
    const raw = e.postData.contents;
    if (raw.length > MAX_BODY) return reply(false);
    const body = JSON.parse(raw);
    if (!body || typeof body !== 'object') return reply(false);
    lock.waitLock(10000);
    locked = true;

    if (body.type === 'results') {
      const error = checkKey(body.key);
      return error ? json({ ok: false, error: error }) : json(summary());
    }
    if (body.type === 'event') return saveEvent(body);
    if (body.type === 'response') return saveResponse(body);
    return reply(false);
  } catch (error) {
    console.error(error);
    return reply(false);
  } finally {
    if (locked) lock.releaseLock();
  }
}

// 주소를 직접 열어도 아무 자료도 주지 않는다.
function doGet() {
  return reply(true);
}

function saveEvent(body) {
  if (EVENTS.indexOf(body.event) === -1) return reply(false);
  if (typeof body.sid !== 'string' || !/^[a-z0-9]{6,40}$/.test(body.sid)) return reply(false);
  if (tooMany()) return reply(false);
  const source = cleanSource(body.source);
  append('events', ['time', 'sid', 'source', 'test', 'event'],
    [new Date(), safe(body.sid), safe(source), isTest(body, source), body.event]);
  return reply(true);
}

function saveResponse(body) {
  if (!Object.prototype.hasOwnProperty.call(SPEC, body.role)) return reply(false);
  const role = body.role;
  const spec = SPEC[role];
  const answers = body.answers;
  if (!answers || typeof answers !== 'object') return reply(false);
  // 숨은 칸이 채워졌으면 봇으로 보고 저장하지 않는다.
  if (answers.website) return reply(true);

  const row = {};
  const keys = Object.keys(spec.choices);
  for (let i = 0; i < keys.length; i += 1) {
    const value = answers[keys[i]];
    // 선택형 문항은 모두 필수이고, 정해진 보기만 받는다.
    if (spec.choices[keys[i]].indexOf(value) === -1) return reply(false);
    row[keys[i]] = value;
  }
  Object.keys(spec.text).forEach(function (key) { row[key] = text(answers[key], spec.text[key]); });
  if (spec.contact) {
    const agreed = answers.consent === '동의';
    row.nickname = agreed ? text(answers.nickname, 30) : '';
    row.contact = agreed ? text(answers.contact, 80) : '';
    row.consent = agreed ? '동의' : '';
  }
  if (tooMany()) return reply(false);

  const source = cleanSource(body.source);
  const pilot = PILOT_VALUES[role].values.indexOf(row[PILOT_VALUES[role].key]) !== -1 ? 'Y' : 'N';
  // 직원·손님은 익명이므로 시각 대신 날짜만 남긴다. 방문 식별값(sid)은 어느 설문에도 저장하지 않는다.
  const time = role === 'owner' ? new Date() : safe(Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd'));
  const columns = columnsOf(role);
  append(role, ['time', 'source', 'test', 'pilot'].concat(columns),
    [time, safe(source), isTest(body, source), pilot].concat(columns.map(function (key) { return safe(row[key]); })));
  return reply(true);
}

function columnsOf(role) {
  const spec = SPEC[role];
  return Object.keys(spec.choices).concat(Object.keys(spec.text), spec.contact ? ['nickname', 'contact', 'consent'] : []);
}

function cleanSource(value) {
  if (value === undefined || value === null || value === '') return 'direct';
  return typeof value === 'string' && /^[a-z0-9_]{1,30}$/.test(value) ? value : 'other';
}

function isTest(body, source) {
  return body.test === 'Y' || source === 'test' ? 'Y' : '';
}

function text(value, max) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

// 앞에 ' 를 붙이면 시트가 글자 그대로 저장한다(수식 실행, 숫자·날짜 자동 변환을 막는다).
function safe(value) {
  const string = String(value || '').slice(0, 500);
  return string ? "'" + string : '';
}

function tooMany() {
  const cache = CacheService.getScriptCache();
  const key = 'w' + Math.floor(Date.now() / 60000);
  const count = Number(cache.get(key) || 0);
  if (count >= MAX_WRITES_PER_MINUTE) return true;
  cache.put(key, String(count + 1), 120);
  return false;
}

// 통과하면 '', 아니면 'setup'(암호 미설정) · 'locked'(잠김) · 'key'(틀림). 설정이 없으면 잠긴다.
function checkKey(key) {
  const props = PropertiesService.getScriptProperties();
  const ownerKey = props.getProperty('OWNER_KEY');
  if (!ownerKey || ownerKey.length < MIN_KEY_LENGTH) return 'setup';
  const now = Date.now();
  if (now < Number(props.getProperty('LOCK_UNTIL') || 0)) return 'locked';
  if (typeof key !== 'string' || key !== ownerKey) {
    const fails = Number(props.getProperty('FAIL_COUNT') || 0) + 1;
    if (fails >= MAX_FAILS) {
      props.setProperty('LOCK_UNTIL', String(now + LOCK_MINUTES * 60000));
      props.setProperty('FAIL_COUNT', '0');
      return 'locked';
    }
    props.setProperty('FAIL_COUNT', String(fails));
    return 'key';
  }
  props.setProperty('FAIL_COUNT', '0');
  return '';
}

// 합계만 만든다. 호칭, 연락처, 직접 쓴 글, sid, 응답 한 건 한 건은 돌려주지 않는다. 테스트 기록은 뺀다.
function summary() {
  const sources = Object.create(null);
  const bucket = function (name) {
    const source = cleanSource(String(name));
    if (!sources[source]) {
      sources[source] = { source: source, sids: Object.create(null), views: 0, owner: 0, worker: 0, customer: 0, ownerPilot: 0 };
    }
    return sources[source];
  };
  const events = Object.create(null);
  EVENTS.forEach(function (name) { events[name] = Object.create(null); });

  readSheet('events').forEach(function (row) {
    if (row.test === 'Y' || EVENTS.indexOf(row.event) === -1) return;
    const sid = String(row.sid);
    events[row.event][sid] = true;
    if (row.event === 'view') {
      const item = bucket(row.source);
      if (!item.sids[sid]) {
        item.sids[sid] = true;
        item.views += 1;
      }
    }
  });

  const roles = {};
  Object.keys(SPEC).forEach(function (role) {
    const counts = {};
    Object.keys(SPEC[role].choices).forEach(function (key) {
      if (key !== 'adult') counts[key] = {};
    });
    let total = 0;
    let pilot = 0;
    readSheet(role).forEach(function (row) {
      if (row.test === 'Y') return;
      total += 1;
      const item = bucket(row.source);
      item[role] += 1;
      if (row.pilot === 'Y') {
        pilot += 1;
        if (role === 'owner') item.ownerPilot += 1;
      }
      Object.keys(counts).forEach(function (key) {
        const value = String(row[key]);
        if (SPEC[role].choices[key].indexOf(value) !== -1) counts[key][value] = (counts[key][value] || 0) + 1;
      });
    });
    roles[role] = { total: total, pilot: pilot, counts: counts };
  });

  const list = Object.keys(sources).map(function (name) {
    const item = sources[name];
    delete item.sids;
    return item;
  }).sort(function (a, b) { return b.views - a.views; });
  // 주소의 ?src 는 누구나 바꿀 수 있으므로 종류가 너무 많으면 뒤쪽은 합친다.
  const shown = list.slice(0, MAX_SOURCES);
  if (list.length > MAX_SOURCES) {
    const rest = { source: '(그 밖 합산)', views: 0, owner: 0, worker: 0, customer: 0, ownerPilot: 0 };
    list.slice(MAX_SOURCES).forEach(function (item) {
      ['views', 'owner', 'worker', 'customer', 'ownerPilot'].forEach(function (key) { rest[key] += item[key]; });
    });
    shown.push(rest);
  }

  const eventTotals = {};
  EVENTS.forEach(function (name) { eventTotals[name] = Object.keys(events[name]).length; });
  return { ok: true, sources: shown, events: eventTotals, roles: roles };
}

function readSheet(name) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  const rows = sheet ? sheet.getDataRange().getValues() : [];
  const header = rows.shift() || [];
  return rows
    .filter(function (row) { return row[0]; })
    .map(function (row) {
      const item = {};
      header.forEach(function (key, i) { item[key] = row[i]; });
      return item;
    });
}

function append(name, header, row) {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = book.getSheetByName(name);
  if (!sheet) {
    sheet = book.insertSheet(name);
    sheet.appendRow(header);
  }
  sheet.appendRow(row);
}

function reply(ok) {
  return json({ ok: ok });
}

function json(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
