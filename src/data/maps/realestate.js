'use strict';
/* =========================================================================
 * 실내: 대박부동산 (1차 사건 현장)
 * 사건 단서(분필 윤곽선, 재떨이 등)는 chapter1.js 의 objects 로 놓인다.
 * ========================================================================= */
G.def.map('realestate', {
  name: '대박부동산', interior: true, ambient: 'fluorescent', wallStyle: 'paper', floor: 'wood',
  grid: [
    '##############',
    '##############',
    '#............#',
    '#............#',
    '#............#',
    '#............#',
    '#............#',
    '#............#',
    '#.....E......#',
    '######D#######',
  ],
  legend: {
    E: { tile: 'wood', spawn: 'entry', dir: 'up' },
    D: { tile: 'mat', door: { to: 'town', spawn: 'realestate' } },
  },
  build(b) {
    b.prop('mapPoster', 2, 1, { look: '"달무리동 2차 재개발 조감도" — 산7번지 일대가 아파트 단지로 칠해져 있다. 백조목욕탕 자리도 들어 있다.' });
    b.prop('calendarWall', 5, 1, { look: '벽걸이 달력. 1996년 10월. 은행 이름이 찍혀 있다.' });
    b.prop('clock', 7, 1, { look: '벽시계는 정상적으로 가고 있다. 지금 시각과 맞다.' });
    b.prop('frame', 11, 1, { look: '"家和萬事成" 액자. 그 아래 피해자와 구청장이 악수하는 사진이 끼워져 있다.' });
    b.prop('windowInt', 12, 1, {});
    b.prop('cabinet', 1, 2, { open: true });
    b.prop('desk', 2, 3, { items: ['papers', 'phone', 'calendar', 'envelope', 'mess'] });
    b.prop('chair', 3, 2, { coat: true, face: 'down' });
    b.prop('trashcan', 4, 3);
    b.prop('tv', 9, 2, { counter: true });
    b.prop('safe', 12, 2, { look: 'safe_look' });
    b.prop('lowtable', 8, 4, { cups: true, look: '유리 탁자. 찻잔 두 개 중 하나는 깨끗하다. 손님을 맞을 준비를 했던 걸까.' });
    b.prop('sofa', 8, 5, { face: 'up', look: '가죽 소파. TV를 마주 보고 있다.' });
    b.prop('plant', 12, 7, { look: '"개업 축하 — 달무리동 상인회" 리본이 달린 행운목.' });
    b.prop('water', 1, 7, { look: '정수기. 물통이 반쯤 비었다.' });
    b.prop('stove', 12, 5, { look: '석유난로. 꺼져 있고 차갑다.' });
    b.prop('shelf', 1, 5, { binders: true, look: '매물 장부 바인더가 빼곡하다. "산7번지 매입 현황"이라는 바인더만 비어 있다.' });
  },
});
