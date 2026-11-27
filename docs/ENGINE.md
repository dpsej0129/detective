# 달무리 — 엔진 구조와 데이터 작성법

2단계 결과물. 3~6단계(챕터 데이터)를 쓸 때 참고하는 문서입니다.

## 실행

- `index.html`을 브라우저로 열면 됩니다. 빌드·서버·외부 에셋이 필요 없습니다.
- ES 모듈 대신 일반 `<script>` 태그로 불러옵니다. 그래서 `file://`에서도 동작합니다. 모든 코드는 전역 `G`에 붙습니다.
- `index.html?debug`로 열면 개발용 단축키가 켜집니다.

| 키 | 디버그 기능 |
|---|---|
| F2 | 좌표·상태 표시 |
| F3 | 현재 챕터 단서 전부 지급 |
| F4 | 다음 시간대 |
| F6 | 현재 챕터 퀴즈 열기 |
| F7 | 다음 챕터로 |

## 파일 구조

```
index.html
src/engine/                 ← 엔진 (사건 내용 없음)
  core.js        전역 G, 데이터 정의 API, 유틸, 장면 스택, 조건식, 텍스트·패널
  input.js       키 입력 (방향키/WASD, Space, Esc, N/B/P/H/M …)
  audio.js       WebAudio 합성 효과음
  art_base.js    픽셀 그리기 도구, 바닥 타일, 실내 벽, 건물 외관
  art_props.js   소품 라이브러리 (가로등·공중전화·책상·TV·분필 윤곽선 …)
  art_chars.js   걷기 스프라이트, 초상화(표정), 단서 아이콘
  map.js         맵 생성 (문자 격자 / 빌더), 충돌, 문, 정적 레이어 캐시, 미니맵
  fx.js          페이드, 토스트, 타이틀 카드, 팁, 흔들림
  game.js        상태(G.st), 단서·추론, 목표, 감시 규칙, 시간대, 힌트, 챕터 시작
  save.js        localStorage 저장 (자동 1 + 수동 3, 모두 try/catch)
  script.js      대사 스크립트 실행기 + 대화창
  world.js       탐색 화면: 이동, 동료, NPC, 조사, 조명, HUD, 미니맵
  ui_notebook.js 수첩 (물증/증언/추론/목표, 제시 모드), 자세히 보기
  ui_board.js    추리 보드
  ui_people.js   인물 파일, 관계도
  ui_menu.js     메뉴, 저장/불러오기, 설정, 조작법, 전체 지도
  ui_story.js    타이틀, 브리핑(사건 파일), 중간 퀴즈
  main.js        캔버스 크기, 메인 루프, 부팅
src/data/                   ← 사건 데이터
  characters.js  인물 19명 (외형 명세 → 그림 자동 생성, 인물 파일)
  common.js      공통 대사 (수사본부 칠판 = 시간 넘기기, 전화 = 저장), 동료 잡담
  maps/*.js      마을 1 + 실내 맵
  chapter1.js …  챕터별 단서·추론·대사·NPC·목표·퀴즈
```

## 화면 구성

- 월드는 480×270 픽셀 캔버스에 그린 뒤 화면 크기에 맞춰 확대합니다. 글자 UI는 화면 해상도로 따로 그려서 선명합니다.
- 조명은 시간대에 따라 바뀝니다.
  - 아침·낮: 누런 색감
  - 저녁: 주황
  - 밤: 남색 어둠 + 가로등·창문·네온 불빛 + 플레이어 주변
  - 실내: 형광등 색, 가끔 깜빡임
- 마지막에 필름 색감 보정, 비네팅, 노이즈를 입힙니다 (설정에서 끌 수 있음).

## 데이터 작성법

### 인물 — `G.def.char(id, {...})`

```js
G.def.char('dh', { name: '임동하', role: '오복사진관 사장', age: 32, job: '…', color: '#b0d098',
  look: { height: 'tall', skin, hair, hairStyle: 'parted', glasses: 'round', top, topStyle: 'vest',
          shirt, bottom, shoes, acc: ['camera'] },
  file: { summary: '…',
          notes: [{ if: 'R3-5', t: '1986년 야학의 "찍사 형"과 인상이 비슷하다.' }],
          alibi: [{ label: '10.13 밤', if: 'T1-06', t: '목욕탕 보일러 수리 (문경자 확인)' }],
          rel:   [{ to: 'kj', if: 'R4-4', t: '서로 알리바이를 서 줌' }] },
  wrong: ['엉뚱한 단서를 내밀었을 때 반응'], idle: ['대사 없을 때'] });
```

- `look` 선택지
  - `hairStyle`: short · parted · slick · ponytail · bun · grandma · wave · bob · spiky · buzz · bald · balding · perm
  - `topStyle`: coat · longcoat · suit · shirt · jacket · denim · apron · vest · uniform · running · hanbok · work
  - `hat`: police · driver · helmet · capBack
  - `glasses`: round · horn · gold · sun
  - 그 밖에 `beard`(stubble · mustache), `old`, `belly`, `lip`, `earring`, `acc`(camera · notebook · bag · chain · cane · towel)
- 초상화 표정은 대사에서 `'id:표정'`으로 지정합니다: n · smile · angry · sad · surprise · think · sweat · shock

### 단서·증언·추론

```js
G.def.clue('C1-09', { ch: 1, name: '…', icon: 'photoTorn', view: 'photoPiece', desc: '…' });
G.def.clue('T1-04', { ch: 1, name: '서미진의 진술', icon: 'person', stages: ['처음 진술', '들통 1', '자백'] });
G.def.ded('R1-2', { ch: 1, a: 'R1-1', b: 'C1-04', name: '…', desc: '…', avail: '조건(선택)',
                    line: ['tp', '성공했을 때 동료 반응'], onMake: [ /* 단계 */ ] });
G.def.view('photoPiece', (P, ctx) => { /* 200×130 픽셀 그림 */ });
```

- ID 규칙: `C` 물증·기록, `T` 증언(대화로 단계가 늘어남), `R` 추론(보드에서 두 항목 연결)
- 아이콘 이름: ashtray · foot · video · vcr · calendar · envelope · cig · paper · photo · photoTorn · pager · person · bulb · bottle · pill · cap · chip · notebook · sched · fax · tape · news · key · camera · acid · letter · phone · window · yeontan · receipt

### 맵 — `G.def.map(id, {...})`

- **문자 격자 방식** (실내)
  - `grid: ['####', '#..#', …]`
  - `legend: { D: { tile: 'mat', door: { to: 'town', spawn: 'realestate' } }, E: { spawn: 'entry' } }`
  - `#` 벽(바로 아래가 바닥이면 벽면으로 그림), `.` 바닥(`floor`)
- **빌더 방식** (마을): `build(b)` 안에서 아래 함수를 씁니다.
  - `b.fill` · `b.rect`
  - `b.building({ id, name, short, x, y, w, h, fh, roof, wall, sign, door: { dx, to, when, closed } })`
  - `b.prop(type, x, y, { look })` · `b.obj` · `b.door` · `b.spawn` · `b.label` · `b.wire` · `b.emitter`
- **옵션**
  - `ambient`: outdoor · fluorescent · warm · dark · red
  - `wallStyle`: paper · office · tile · dark · wood · cafe · neon · red
  - `parent`: 하위 공간일 때 부모 맵
- **문**
  - `when` 조건이 거짓이면 `closed` 대사가 나옵니다 (영업시간 처리).
  - 대상 맵이 아직 없으면 "준비 중" 안내가 나옵니다.

### 챕터 — `G.def.chapter(n, {...})`

| 키 | 내용 |
|---|---|
| `no`, `title`, `date` | 표시용 (`'제1장'`, `'크리스탈 재떨이'`, `'10.14(월)'`) |
| `briefing` | `{ file, time, rows: [[항목, 내용]…], order }` — 사건 파일 화면 |
| `summary` | 칠판 "사건 개요 다시 듣기" 대사 |
| `start`, `onStart` | 시작 위치, 시작 직후 실행할 단계 |
| `objectives` | `{ id: { text, done: 조건, progress(G), marker, hints: [[동료, 대사]×3], next, onDone } }` |
| `watch` | `[{ id, when: 조건, run: [단계] }]` — 조건이 처음 참이 되면 한 번 실행 |
| `phases` | `[아침, 낮, 저녁, 밤]` 각각 `{ require: [목표 id], onEnter: [단계], final }` |
| `npcs` | `[{ id, map, x, y, dir, when, talk, wander, look4, noTurn }]` — 같은 id는 조건이 맞는 첫 항목만 |
| `objects` | `[{ map, x, y, w, prop, propOpts, name, clue, run, when, solid }]` — `clue`가 있으면 조사 전까지 반짝임 |
| `triggers` | `[{ id, map, x, y, w, h, when, run, once }]` — 밟으면 실행 |
| `quiz` | `{ title, intro, qs: [{ id, q, opts, a, ex } 또는 { type: 'evidence', accept: [...] }], after }` |

### 조건식

문자열로 씁니다.

- `'C1-02 & !flag | phase:낮'`
  - `&`가 `|`보다 먼저 묶입니다. 괄호는 쓸 수 없습니다.
- 쓸 수 있는 항목
  - `C1-02`(보유), `T2-01@3`(증언 단계 3 이상), `R1-3`
  - `phase:밤`, `ch>=2`, `map:town`, `met:dc`
  - `obj:id`, `done:id`, `quiz:1.Q2`
  - 그 외 단어는 플래그로 처리합니다.
- 함수 `(G) => boolean`도 됩니다.

### 대사 스크립트 단계

```js
['cr', '대사']                 ['cr:smile', '표정 지정']           '나레이션'
{ menu: [{ t, if, once, do: [...], end }], exit: '그만두기', id }   // 반복 선택지(심문)
{ choice: [{ t, do }] }                                             // 한 번 선택
{ present: { 'C1-07|R1-4': [...], 'C1-06': [...] }, wrong: [...] }  // 단서 제시
{ if: 조건, then: [...], else: [...] }
{ give: 'T1-04', stage: 2 }  { ded: 'R1-3' }  { set: 'flag' }  { unset: 'flag' }  { meet: 'hw' }
{ obj: 'id' }  { objDone: 'id' }  { run: '다른대사' }  { fn: (G, sc) => [...] | 'wait' }
{ advance: true }  { wait: 0.5 }  { fade: 'out'|'in' }  { title, sub }  { tip }  { toast }
{ warp: { map, spawn } }  { move: 'id', path: 'UULL' }  { face: 'id', dir }  { team: 'hide'|'show'|'gather' }
{ quiz: n }  { view: 'id', caption }  { open: 'note'|'board'|'people' }  { pager: '1103 2200', who }
{ save: 'auto' }  { chapter: n }  { mover: { prop: 'bus', x, y, vx, life } }  { shake }  { end: true }
```

## 저장 형식

- **키**
  - `dalmuri.save.auto`: 챕터 시작마다 자동 저장
  - `dalmuri.save.slot1`~`slot3`: 수동 저장
  - `dalmuri.settings`: 설정
- **내용**: `G.st` 전체를 JSON으로 저장합니다.
  - 챕터·시간대·위치
  - 플래그, 단서(획득 순서, 장소, 시각, 증언 단계), 추론
  - 목표, 퀴즈 결과, 힌트 사용, 만난 인물, 플레이 시간
- **실패 처리**: localStorage를 쓸 수 없으면 "저장 실패 (게임은 계속됩니다)" 토스트만 띄웁니다.
