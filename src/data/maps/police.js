'use strict';
/* =========================================================================
 * 실내: 달무리파출소 1층 · 2층 수사본부
 * 2층 칠판 = 시간대 넘기기, 검은 전화 = 수동 저장 (모든 챕터 공통)
 * ========================================================================= */
G.def.map('police', {
  name: '달무리파출소', interior: true, ambient: 'fluorescent', wallStyle: 'office', floor: 'lino',
  grid: [
    '################',
    '################',
    '#.............S#',
    '#..............#',
    '#..............#',
    '#..............#',
    '#..............#',
    '#..............#',
    '#..............#',
    '#......E.......#',
    '#######D########',
  ],
  legend: {
    E: { tile: 'lino', spawn: 'entry', dir: 'up' },
    D: { tile: 'mat', door: { to: 'town', spawn: 'police' } },
    S: { tile: 'lino', prop: 'stairsUp', door: { to: 'police2', spawn: 'entry' } },
  },
  build(b) {
    b.spawn('fromUp', 13, 2, 'left');
    b.prop('noticeBoard', 2, 1, { look: '게시판: 수배 전단, "자율방범대 모집", "불조심 강조의 달" 포스터.' });
    b.prop('flagKR', 6, 1, {});
    b.prop('clock', 8, 1, {});
    b.prop('poster', 10, 1, { color: '#b8372e', look: '"신고는 112" 포스터.' });
    b.prop('windowInt', 12, 1, {});
    b.prop('cabinet', 1, 2, { look: '서류 캐비닛. "근무일지", "민원 접수" 라벨이 붙어 있다.' });
    b.prop('desk', 3, 3, { items: ['typewriter'] , look: '타자기가 놓인 책상. 조서용이다.' });
    b.prop('chair', 3, 2, { face: 'down' });
    b.prop('desk', 11, 3, { items: ['papers', 'phone', 'ashtray'] , look: '소장 책상. 재떨이에 꽁초가 수북하다.' });
    b.prop('chair', 12, 2, { face: 'down', color: '#5a3a2a' });
    b.prop('counter', 4, 6, { w: 6, items: ['book', 'phone'], look: '민원 접수 창구.' });
    b.prop('chair', 6, 5, { face: 'down' });
    b.prop('water', 1, 8, { look: '정수기. 종이컵이 꽂혀 있다.' });
    b.prop('stove', 9, 8, { look: '석유난로 위 주전자에서 김이 오른다.' });
    b.prop('bench', 2, 9, { look: '민원인 대기 의자.' });
    b.prop('cellBars', 14, 9, { look: '보호실. 지금은 비어 있다.' });
    b.prop('cellBars', 13, 9, {});
    b.prop('plant', 11, 9, {});
  },
});

G.def.map('police2', {
  name: '수사본부 (파출소 2층)', parent: 'police', interior: true, ambient: 'fluorescent', wallStyle: 'office', floor: 'wood',
  grid: [
    '############',
    '############',
    '#..........#',
    '#..........#',
    '#..........#',
    '#..........#',
    '#..........#',
    '#S.........#',
    '############',
  ],
  legend: {
    S: { tile: 'wood', prop: 'stairsUp', door: { to: 'police', spawn: 'fromUp' } },
  },
  build(b) {
    b.spawn('entry', 2, 7, 'right');
    b.prop('blackboard', 4, 1, {});
    b.obj({ x: 4, y: 1, w: 3, name: '수사본부 칠판', run: 'hq_board' });
    b.prop('clock', 8, 1, {});
    b.prop('windowInt', 10, 1, {});
    b.prop('meetingTable', 4, 4, { solid: 'all', look: '회의 탁자. 사건 사진과 지도가 펼쳐져 있다.' });
    b.prop('chair', 3, 3, { face: 'down' }); b.prop('chair', 7, 3, { face: 'down' });
    b.prop('chair', 5, 5, { face: 'up' });
    b.prop('cabinet', 1, 2, { look: '수사반이 가져온 서류 상자.' });
    b.prop('phoneTable', 10, 2, {});
    b.obj({ x: 10, y: 2, name: '보고용 전화', run: 'hq_phone' });
    b.prop('coffee', 10, 5, { look: 'hq_coffee' });
    b.prop('sofa', 8, 7, { face: 'down', color: '#4a5a3a', look: '낡은 소파. 봉구 선배의 낮잠 자리라는 소문이 있다.' });
  },
});
